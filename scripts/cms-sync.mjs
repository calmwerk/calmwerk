// Fetches the website content from the Calmwerk CMS (Payload) and writes it to src/content and src/assets.
// Runs in the deploy workflow before the build; locally with `npm run cms:sync` when needed.
//
// The files in the repository are the last synced state and are enough for `npm run dev` without the CMS.
// The website loads nothing live from the CMS: images are downloaded here and optimised by Astro,
// visitors never contact the CMS server.
//
// Mapping:
//   Entries "references" (areas from src/content.config.ts) → src/content/references/<slug>.md (+ images in src/assets/references)
//   Entry in "about"                                          → src/content/about/philipp-kremer.md (+ photo in src/assets/about)
//   Settings                       → src/content/settings/company.json
//   Settings → additional data     → src/content/settings/pricing.json, region in company.json
//
// Since CMS 0.5 all names are English. Until every CMS server is updated, the former German names
// are still accepted here; the fallbacks can be removed afterwards (marked "legacy").

import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const CMS = (process.env.CMS_URL || 'https://cms.calmwerk.de').replace(/\/$/, '');
/** ID of the tenant "Calmwerk" in the CMS (shown in the tenant's address bar). */
const TENANT = process.env.CMS_TENANT_ID || '2';

const root = process.cwd();
const content = join(root, 'src', 'content');
const assets = join(root, 'src', 'assets');

// ---------- CMS fields ----------
/** File of "about me" (the page reads the entry "philipp-kremer" of the collection "about"). */
const ABOUT_FILE = 'philipp-kremer';
/** [current, legacy] collection names and tenant field. */
const COLLECTIONS = {
  settings: ['settings', 'einstellungen'],
};
const TENANT_FIELD = ['tenant', 'mandant'];

const pick = (o, en, de) => o?.[en] ?? o?.[de];



const company = (s, extra) => ({
  email: s.email,
  phone: pick(s, 'phone', 'telefon'),
  street: pick(s, 'street', 'strasse'),
  postalCode: pick(s, 'postalCode', 'plz'),
  city: pick(s, 'city', 'ort'),
  region: extra.region,
});

const settingsExtra = (s) => pick(s, 'extra', 'zusatz') ?? {};

// Pricing in the additional data: English keys, legacy German keys accepted.
const pricing = (extra) => {
  const p = pick(extra, 'pricing', 'preise');
  if (!p) throw new Error('Settings → additional data needs "pricing"');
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

/** Fetch a collection of the tenant; falls back to the legacy German names (CMS before 0.5). */
async function api(kind, params) {
  const [current, legacy] = COLLECTIONS[kind];
  for (const [collection, tenantField] of [[current, TENANT_FIELD[0]], [legacy, TENANT_FIELD[1]]]) {
    const query = new URLSearchParams({ [`where[${tenantField}][equals]`]: TENANT, depth: '1', limit: '100', ...params });
    const url = `${CMS}/api/${collection}?${query}`;
    const res = await fetch(url);
    if (res.status === 404 && collection === current) continue;
    if (!res.ok) throw new Error(`CMS responded with HTTP ${res.status} to ${url}`);
    return (await res.json()).docs;
  }
  throw new Error(`Collection "${current}" not found in the CMS`);
}

/**
 * Entries of one content area of this website (src/content.config.ts), with their images (depth 1).
 * The CMS reads the areas from that file; an entry's fields are in `data`, its images in `images` (key = field).
 */
async function entries(area) {
  const query = new URLSearchParams({
    'where[tenant][equals]': TENANT,
    'where[collection][equals]': area,
    depth: '1',
    limit: '500',
    sort: 'order',
  });
  const url = `${CMS}/api/entries?${query}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`CMS responded with HTTP ${res.status} to ${url}`);
  return (await res.json()).docs;
}

const imageOf = (entry, key) => entry.images?.find((i) => i.key === key)?.file;

async function downloadImage(media, target) {
  if (!media?.url) throw new Error('Image missing in the CMS');
  const url = new URL(media.url, CMS);
  if (url.origin !== new URL(CMS).origin) throw new Error(`Image from a foreign server rejected: ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Image ${url} not loaded: HTTP ${res.status}`);
  await writeFile(target, Buffer.from(await res.arrayBuffer()));
}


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

async function clearExcept(folder, keep) {
  await mkdir(folder, { recursive: true });
  for (const file of await readdir(folder)) {
    if (!keep.has(file)) await rm(join(folder, file));
  }
}

// References
const references = await entries('references');
const refFolder = join(content, 'references');
const refImages = join(assets, 'references');
const refFiles = new Set();
const refImageFiles = new Set();
for (const entry of references) {
  const d = entry.data ?? {};
  const media = imageOf(entry, 'image');
  const image = `${entry.slug}${extension(media)}`;
  await downloadImage(media, join(refImages, image));
  const md = `${frontmatter({
    title: d.title,
    kind: d.kind,
    industry: d.industry,
    location: d.location,
    order: d.order,
    published: d.published !== false,
    image: `../../assets/references/${image}`,
    imageAlt: d.imageAlt,
    scope: d.scope,
    focus: d.focus,
    tech: d.tech,
  })}
${markdown(entry.content)}
`;
  await writeFile(join(refFolder, `${entry.slug}.md`), md);
  refFiles.add(`${entry.slug}.md`);
  refImageFiles.add(image);
}
// Remove references here that were deleted in the CMS.
await clearExcept(refFolder, refFiles);
await clearExcept(refImages, refImageFiles);

// About me
const [aboutEntry] = await entries('about');
if (!aboutEntry) throw new Error(`No entry in the area "about" in the CMS (tenant ${TENANT})`);
const about = aboutEntry.data ?? {};
const photoMedia = imageOf(aboutEntry, 'photo');
let photo;
if (photoMedia) {
  photo = `${ABOUT_FILE}${extension(photoMedia)}`;
  await clearExcept(join(assets, 'about'), new Set());
  await downloadImage(photoMedia, join(assets, 'about', photo));
}
await writeFile(
  join(content, 'about', `${ABOUT_FILE}.md`),
  frontmatter({
    photo: photo && `../../assets/about/${photo}`,
    photoAlt: about.photoAlt ?? '',
    intro: about.intro,
    text: about.text,
    highlight: about.highlight ?? '',
  }),
);

// Settings
const [settings] = await api('settings', { depth: '0' });
if (!settings) throw new Error(`Settings are missing in the CMS (tenant ${TENANT})`);
const extra = settingsExtra(settings);
const json = (data) => `${JSON.stringify(data, null, 2)}\n`;
const settingsFolder = join(content, 'settings');
await writeFile(join(settingsFolder, 'company.json'), json(company(settings, extra)));
await writeFile(join(settingsFolder, 'pricing.json'), json(pricing(extra)));

console.log(`CMS content synced: ${references.length} references, about me, settings (${CMS}, tenant ${TENANT})`);
