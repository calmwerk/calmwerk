import type { APIRoute } from 'astro';
import { carePlans, faq, layers, packages, paymentNote, site } from '../data/site';
import { clientReferences, ownProjects } from '../lib/references';
import { absoluteUrl } from '../lib/url';
import { formatEuro } from '../lib/format';

/**
 * llms.txt: a short, clear summary for AI assistants (proposal from llmstxt.org).
 * Everything comes from the same data as the website so nothing drifts apart.
 */
export const GET: APIRoute = async () => {
  const clients = await clientReferences();
  const own = await ownProjects();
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
    ...layers.map((l) => `- ${l.title}: ${l.text} (${l.items.join(', ')})`),
    '',
    '## Pakete und Preise (Endpreise, Festpreis, keine Umsatzsteuer nach § 19 UStG)',
    '',
    ...packages.map((p) => `- ${p.name}: ${formatEuro(p.price, p.from)}, ${p.duration}. ${p.contents}`),
    '',
    '## Betreuung nach dem Livegang (pro Monat)',
    '',
    ...carePlans.map((c) => `- ${c.name}: ${formatEuro(c.price, c.from)}. ${c.text}`),
    '',
    paymentNote,
    '',
    '## Referenzen',
    '',
    ...clients.map((r) => `- ${r.data.title} (${r.data.industry}, ${r.data.location}): ${r.data.scope}. ${r.data.focus}.`),
    ...own.map((p) => `- ${p.data.title} (eigenes Projekt, ${p.data.industry}): ${(p.body ?? '').trim()}`),
    '',
    '## Häufige Fragen',
    '',
    ...faq.flatMap((f) => [`### ${f.question}`, '', f.answer, '']),
    '## Gründer',
    '',
    `${site.founder.name}, Fachinformatiker für Anwendungsentwicklung, 8 Jahre Softwareentwicklung. Zertifikate: ${site.founder.credentials.join(', ')}.`,
    '',
    '## Seiten',
    '',
    `- [Startseite](${absoluteUrl()})`,
    `- [Impressum](${absoluteUrl('imprint')})`,
    `- [Datenschutz](${absoluteUrl('privacy')})`,
    '',
  ].join('\n');

  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
