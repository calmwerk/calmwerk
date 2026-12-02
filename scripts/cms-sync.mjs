// Fetches the website content from the Calmwerk CMS (Payload) and writes it to src/content and src/assets.
// Runs in the deploy workflow before the build; locally with `npm run cms:sync` when needed.
//
// The files in the repository are the last synced state and are enough for `npm run dev` without the CMS.
// The website loads nothing live from the CMS: images are downloaded here and optimised by Astro,
// visitors never contact the CMS server.
//
// Mapping:
//   References (clients and own)   → src/content/references/*.md (+ images in src/assets/references)
//   Page "ueber-mich"              → src/content/about/philipp-kremer.md (1st paragraph intro, 2nd text, bold = highlight)
//   Settings                       → src/content/settings/company.json
//   Settings → additional data     → src/content/settings/pricing.json, region in company.json
//
// The CMS still uses German collection and field names. They are translated in the "CMS fields" section
// below and nowhere else.

import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const CMS = (process.env.CMS_URL || 'https://cms.calmwerk.de').replace(/\/$/, '');
/** ID of the tenant "Calmwerk" in the CMS (shown in the tenant's address bar). */
const TENANT = process.env.CMS_TENANT_ID || '2';

const root = process.cwd();
const content = join(root, 'src', 'content');
const assets = join(root, 'src', 'assets');

// ---------- CMS fields (German names in the CMS) ----------
const CMS_TENANT_FIELD = 'mandant';
const CMS_REFERENCES = 'referenzen';
const CMS_PAGES = 'seiten';
const CMS_SETTINGS = 'einstellungen';
const CMS_ABOUT_SLUG = 'ueber-mich';

const reference = (r) => ({
  title: r.title,
  kind: r.art === 'eigen' ? 'own' : 'client',
  industry: r.branche,
  location: r.ort,
  order: r.order,
  published: r.published !== false,
  scope: r.umfang,
  focus: r.fokus,
  tech: r.technik,
  image: r.image,
  text: r.text,
});

const aboutPage = (p) => ({ body: p.inhalt, image: p.bild });

const company = (s, extra) => ({
  email: s.email,
  phone: s.telefon,
  street: s.strasse,
  postalCode: s.plz,
  city: s.ort,
  region: extra.region,
});

// Additional data is free JSON in the CMS; German keys are translated, English keys are taken as they are.
const pick = (o, en, de) => o[en] ?? o[de];
const pricing = (extra) => {
  const p = pick(extra, 'pricing', 'preise');
  if (!p) throw new Error('Settings → additional data needs "preise" (pricing)');
  return {
    packages: pick(p, 'packages', 'pakete').map((x) => ({
      name: x.name,
      contents: pick(x, 'contents', 'inhalt'),
      duration: pick(x, 'duration', 'dauer'),
      price: pick(x, 'price', 'preis'),
      from: pick(x, 'from', 'ab'),
    })),
    care: pick(p, 'care', 'betreuung').map((x) => ({
      name: x.name,
      price: pick(x, 'price', 'preis'),
      from: pick(x, 'from', 'ab'),
      text: x.text,
    })),
    note: pick(p, 'note', 'hinweis'),
  };
};
// ---------- end of CMS fields ----------

async function api(collection, params) {
  const query = new URLSearchParams({ [`where[${CMS_TENANT_FIELD}][equals]`]: TENANT, depth: '1', limit: '100', ...params });
  const url = `${CMS}/api/${collection}?${query}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`CMS responded with HTTP ${res.status} to ${url}`);
  return (await res.json()).docs;
}

async function downloadImage(media, target) {
  if (!media?.url) throw new Error('Image missing in the CMS');
  const url = new URL(media.url, CMS);
  if (url.origin !== new URL(CMS).origin) throw new Error(`Image from a foreign server rejected: ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Image ${url} not loaded: HTTP ${res.status}`);
  await writeFile(target, Buffer.from(await res.arrayBuffer()));
}

/** File name from a title: "JD Cosmetics · TIMEOUT" → "jd-cosmetics-timeout". */
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const extension = (media) => (extname(media?.filename || '') || '.jpg').toLowerCase();

/** Write a YAML value safely (JSON strings are valid YAML). */
const yaml = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
const frontmatter = (data) =>
  `---\n${Object.entries(data)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}: ${yaml(v)}`)
    .join('\n')}\n---\n`;

// Lexical (rich text in Payload) → Markdown or plain text
const BOLD = 1;
const ITALIC = 2;
function inline(nodes, markdown = true) {
  return (nodes ?? [])
    .map((n) => {
      if (n.type === 'text') {
        if (!markdown) return n.text;
        let t = n.text.replace(/([*_`\[\]])/g, '\\$1');
        if (n.format & BOLD) t = `**${t}**`;
        if (n.format & ITALIC) t = `_${t}_`;
        return t;
      }
      if (n.type === 'linebreak') return markdown ? '  \n' : ' ';
      if (n.type === 'link' || n.type === 'autolink') {
        const text = inline(n.children, markdown);
        return markdown && n.fields?.url ? `[${text}](${n.fields.url})` : text;
      }
      return inline(n.children, markdown);
    })
    .join('');
}
function markdown(richText) {
  return (richText?.root?.children ?? [])
    .map((b) => {
      if (b.type === 'heading') return `${'#'.repeat(Number(b.tag?.slice(1)) || 3)} ${inline(b.children)}`;
      if (b.type === 'list') {
        return b.children.map((li, i) => `${b.listType === 'number' ? `${i + 1}.` : '-'} ${inline(li.children)}`).join('\n');
      }
      if (b.type === 'quote') return `> ${inline(b.children)}`;
      return inline(b.children);
    })
    .filter((s) => s.trim())
    .join('\n\n');
}
const paragraphs = (richText) => (richText?.root?.children ?? []).filter((b) => b.type === 'paragraph' && inline(b.children, false).trim());
const boldText = (paragraph) => (paragraph?.children ?? []).filter((n) => n.type === 'text' && n.format & BOLD).map((n) => n.text).join('');

async function clearExcept(folder, keep) {
  await mkdir(folder, { recursive: true });
  for (const file of await readdir(folder)) {
    if (!keep.has(file)) await rm(join(folder, file));
  }
}

// References
const references = (await api(CMS_REFERENCES, { sort: 'order' })).map(reference);
const refFolder = join(content, 'references');
const refImages = join(assets, 'references');
const refFiles = new Set();
const refImageFiles = new Set();
for (const r of references) {
  const name = slug(r.title);
  const image = `${name}${extension(r.image)}`;
  await downloadImage(r.image, join(refImages, image));
  const md = `${frontmatter({
    title: r.title,
    kind: r.kind,
    industry: r.industry,
    location: r.location,
    order: r.order,
    published: r.published,
    image: `../../assets/references/${image}`,
    imageAlt: r.image.alt,
    scope: r.scope,
    focus: r.focus,
    tech: r.tech,
  })}\n${markdown(r.text)}\n`;
  await writeFile(join(refFolder, `${name}.md`), md);
  refFiles.add(`${name}.md`);
  refImageFiles.add(image);
}
// Remove references here that were deleted in the CMS.
await clearExcept(refFolder, refFiles);
await clearExcept(refImages, refImageFiles);

// About me
const [aboutDoc] = await api(CMS_PAGES, { 'where[slug][equals]': CMS_ABOUT_SLUG });
if (!aboutDoc) throw new Error(`Page "${CMS_ABOUT_SLUG}" is missing in the CMS (tenant ${TENANT})`);
const about = aboutPage(aboutDoc);
const [intro, text] = paragraphs(about.body);
if (!intro || !text) throw new Error('"Über mich" needs two paragraphs: intro and text');
let photo;
if (about.image) {
  photo = `philipp-kremer${extension(about.image)}`;
  await clearExcept(join(assets, 'about'), new Set());
  await downloadImage(about.image, join(assets, 'about', photo));
}
await writeFile(
  join(content, 'about', 'philipp-kremer.md'),
  frontmatter({
    photo: photo && `../../assets/about/${photo}`,
    photoAlt: about.image?.alt ?? '',
    intro: inline(intro.children, false).trim(),
    text: inline(text.children, false).trim(),
    highlight: boldText(text),
  }),
);

// Settings
const [settings] = await api(CMS_SETTINGS, { depth: '0' });
if (!settings) throw new Error(`Settings are missing in the CMS (tenant ${TENANT})`);
const extra = settings.zusatz ?? {};
const json = (data) => `${JSON.stringify(data, null, 2)}\n`;
const settingsFolder = join(content, 'settings');
await writeFile(join(settingsFolder, 'company.json'), json(company(settings, extra)));
await writeFile(join(settingsFolder, 'pricing.json'), json(pricing(extra)));

console.log(`CMS content synced: ${references.length} references, about me, settings (${CMS}, tenant ${TENANT})`);
