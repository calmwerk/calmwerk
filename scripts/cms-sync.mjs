// Holt die Inhalte der Website aus dem Calmwerk CMS (Payload) und schreibt sie nach src/content und src/assets.
// Läuft im Deploy-Workflow vor dem Build; lokal bei Bedarf mit `npm run cms:sync`.
//
// Die Dateien im Repository sind der letzte Stand und reichen für `npm run dev` ohne CMS.
// Die Website lädt nichts live vom CMS: Bilder werden hier heruntergeladen und von Astro optimiert,
// Besucher haben keinen Kontakt zum CMS-Server.
//
// Zuordnung:
//   Referenzen (Kunden und eigene)   → src/content/referenzen/*.md (+ Bilder in src/assets/referenzen)
//   Seite „ueber-mich“               → src/content/ueber/philipp-kremer.md (1. Absatz Einleitung, 2. Absatz Text, Fett = Markierung)
//   Einstellungen                    → src/content/einstellungen/firma.json
//   Einstellungen → Weitere Daten    → preise.json, startseite.json, Region in firma.json

import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const CMS = (process.env.CMS_URL || 'https://cms.calmwerk.de').replace(/\/$/, '');
/** ID des Mandanten „Calmwerk“ im CMS (steht in der Adresszeile des Mandanten). */
const MANDANT = process.env.CMS_MANDANT_ID || '2';

const root = process.cwd();
const content = join(root, 'src', 'content');
const assets = join(root, 'src', 'assets');

async function api(pfad, params) {
  const url = `${CMS}/api/${pfad}?${new URLSearchParams({ 'where[mandant][equals]': MANDANT, depth: '1', limit: '100', ...params })}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`CMS antwortet mit HTTP ${res.status} auf ${url}`);
  return (await res.json()).docs;
}

async function bildLaden(medium, ziel) {
  if (!medium?.url) throw new Error('Bild fehlt im CMS');
  const url = new URL(medium.url, CMS);
  if (url.origin !== new URL(CMS).origin) throw new Error(`Bild von fremdem Server abgelehnt: ${url}`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Bild ${url} nicht geladen: HTTP ${res.status}`);
  await writeFile(ziel, Buffer.from(await res.arrayBuffer()));
}

/** Dateiname aus einem Titel: „JD Cosmetics · TIMEOUT“ → „jd-cosmetics-timeout“. */
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const endung = (medium) => (extname(medium?.filename || '') || '.jpg').toLowerCase();

/** YAML-Wert sicher schreiben (JSON-Strings sind gültiges YAML). */
const yaml = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
const frontmatter = (daten) =>
  `---\n${Object.entries(daten)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}: ${yaml(v)}`)
    .join('\n')}\n---\n`;

// Lexical (Rich Text in Payload) → Markdown bzw. Klartext
const FETT = 1;
const KURSIV = 2;
function inline(knoten, markdown = true) {
  return (knoten ?? [])
    .map((k) => {
      if (k.type === 'text') {
        if (!markdown) return k.text;
        let t = k.text.replace(/([*_`\[\]])/g, '\\$1');
        if (k.format & FETT) t = `**${t}**`;
        if (k.format & KURSIV) t = `_${t}_`;
        return t;
      }
      if (k.type === 'linebreak') return markdown ? '  \n' : ' ';
      if (k.type === 'link' || k.type === 'autolink') {
        const text = inline(k.children, markdown);
        return markdown && k.fields?.url ? `[${text}](${k.fields.url})` : text;
      }
      return inline(k.children, markdown);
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
const absaetze = (richText) => (richText?.root?.children ?? []).filter((b) => b.type === 'paragraph' && inline(b.children, false).trim());
const fettText = (absatz) => (absatz?.children ?? []).filter((k) => k.type === 'text' && k.format & FETT).map((k) => k.text).join('');

async function leeren(ordner, behalten) {
  await mkdir(ordner, { recursive: true });
  for (const datei of await readdir(ordner)) {
    if (!behalten.has(datei)) await rm(join(ordner, datei));
  }
}

// Referenzen
const referenzen = await api('referenzen', { sort: 'order' });
const refOrdner = join(content, 'referenzen');
const refBilder = join(assets, 'referenzen');
const refDateien = new Set();
const refBildDateien = new Set();
for (const r of referenzen) {
  const name = slug(r.title);
  const bild = `${name}${endung(r.image)}`;
  await bildLaden(r.image, join(refBilder, bild));
  const md = `${frontmatter({
    title: r.title,
    art: r.art === 'eigen' ? 'eigen' : 'referenz',
    branche: r.branche,
    ort: r.ort,
    order: r.order,
    published: r.published !== false,
    image: `../../assets/referenzen/${bild}`,
    imageAlt: r.image.alt,
    umfang: r.umfang,
    fokus: r.fokus,
    technik: r.technik,
  })}\n${markdown(r.text)}\n`;
  await writeFile(join(refOrdner, `${name}.md`), md);
  refDateien.add(`${name}.md`);
  refBildDateien.add(bild);
}
// Im CMS gelöschte Referenzen auch hier entfernen.
await leeren(refOrdner, refDateien);
await leeren(refBilder, refBildDateien);

// Über mich
const [ueber] = await api('seiten', { 'where[slug][equals]': 'ueber-mich' });
if (!ueber) throw new Error('Seite „ueber-mich“ fehlt im CMS (Mandant ' + MANDANT + ')');
const [einleitung, text] = absaetze(ueber.inhalt);
if (!einleitung || !text) throw new Error('„Über mich“ braucht zwei Absätze: Einleitung und Text');
let foto;
if (ueber.bild) {
  foto = `philipp-kremer${endung(ueber.bild)}`;
  await leeren(join(assets, 'ueber'), new Set());
  await bildLaden(ueber.bild, join(assets, 'ueber', foto));
}
await writeFile(
  join(content, 'ueber', 'philipp-kremer.md'),
  frontmatter({
    foto: foto && `../../assets/ueber/${foto}`,
    fotoAlt: ueber.bild?.alt ?? '',
    einleitung: inline(einleitung.children, false).trim(),
    text: inline(text.children, false).trim(),
    markierung: fettText(text),
  }),
);

// Einstellungen
const [einst] = await api('einstellungen', { depth: '0' });
if (!einst) throw new Error('Einstellungen fehlen im CMS (Mandant ' + MANDANT + ')');
const zusatz = einst.zusatz ?? {};
const json = (daten) => `${JSON.stringify(daten, null, 2)}\n`;
const einstOrdner = join(content, 'einstellungen');
await writeFile(
  join(einstOrdner, 'firma.json'),
  json({ email: einst.email, telefon: einst.telefon, strasse: einst.strasse, plz: einst.plz, ort: einst.ort, region: zusatz.region }),
);
if (!zusatz.preise || !zusatz.startseite) throw new Error('„Weitere Daten“ in den Einstellungen braucht preise und startseite');
await writeFile(join(einstOrdner, 'preise.json'), json(zusatz.preise));
await writeFile(join(einstOrdner, 'startseite.json'), json(zusatz.startseite));

console.log(`CMS-Inhalte übernommen: ${referenzen.length} Referenzen, Über mich, Einstellungen (${CMS}, Mandant ${MANDANT})`);
