import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { betreuung, faq, pakete, schichten, site, zahlungshinweis } from '../data/site';
import { eigeneProjekte } from '../data/showcase';
import { absoluteUrl } from '../lib/url';
import { formatEuro } from '../lib/format';

/**
 * llms.txt: kurze, klare Zusammenfassung für KI-Assistenten (Vorschlag von llmstxt.org).
 * Alles kommt aus denselben Daten wie die Website, damit nichts auseinanderläuft.
 */
export const GET: APIRoute = async () => {
  const referenzen = (await getCollection('referenzen', ({ data }) => data.published)).sort((a, b) => a.data.order - b.data.order);
  const { address } = site;

  const text = [
    `# ${site.name}`,
    '',
    `> ${site.shortDescription}`,
    '',
    `${site.name} ist ein Einzelunternehmen von ${site.founder.name} in ${address.locality} (${address.region}). Calmwerk baut Websites und Shopify-Shops für kleine und mittlere Unternehmen und ergänzt sie um Automatisierung und KI. Einsatzgebiet: ${site.areaServed.join(', ')}. Das Erstgespräch ist kostenlos und dauert 30 Minuten, vor Ort oder online.`,
    '',
    '## Kontakt',
    '',
    `- Website: ${absoluteUrl()}`,
    `- Telefon: ${site.phone}`,
    `- Anschrift: ${address.street}, ${address.postalCode} ${address.locality}`,
    '- E-Mail: siehe Impressum',
    '',
    '## Leistungen',
    '',
    ...schichten.map((s) => `- ${s.titel}: ${s.text} (${s.punkte.join(', ')})`),
    '',
    '## Pakete und Preise (netto, Festpreis)',
    '',
    ...pakete.map((p) => `- ${p.name}: ${formatEuro(p.preis, p.ab)}, ${p.dauer}. ${p.inhalt}`),
    '',
    '## Betreuung nach dem Livegang (pro Monat)',
    '',
    ...betreuung.map((b) => `- ${b.name}: ${formatEuro(b.preis, b.ab)}. ${b.text}`),
    '',
    zahlungshinweis,
    '',
    '## Referenzen',
    '',
    ...referenzen.map((r) => `- ${r.data.title} (${r.data.branche}, ${r.data.ort}): ${r.data.umfang}. ${r.data.fokus}.`),
    ...eigeneProjekte.map((e) => `- ${e.name} (eigenes Projekt, ${e.art}): ${e.text}`),
    '',
    '## Häufige Fragen',
    '',
    ...faq.flatMap((f) => [`### ${f.frage}`, '', f.antwort, '']),
    '## Gründer',
    '',
    `${site.founder.name}, Fachinformatiker für Anwendungsentwicklung, 8 Jahre Softwareentwicklung. Zertifikate: ${site.founder.credentials.join(', ')}.`,
    '',
    '## Seiten',
    '',
    `- [Startseite](${absoluteUrl()})`,
    `- [Impressum](${absoluteUrl('impressum')})`,
    `- [Datenschutz](${absoluteUrl('datenschutz')})`,
    '',
  ].join('\n');

  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
