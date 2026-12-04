/**
 * Central website data. The homepage and the structured data for search engines both read from this file.
 */

import { z } from 'astro/zod';
import companyJson from '../content/settings/company.json';
import pricingJson from '../content/settings/pricing.json';

/*
 * Content from the Calmwerk CMS (cms.calmwerk.de) is stored as JSON in src/content/settings/ (scripts/cms-sync.mjs).
 * It is validated at build time: a typo in the CMS fails the build with a clear message
 * instead of publishing a broken page. Validation messages stay German for the editors.
 */

const company = z
  .object({
    email: z.email(),
    phone: z.string().regex(/^\+?[\d\s/()-]+$/, 'Telefonnummer nur mit Ziffern, Leerzeichen, +, -, /'),
    street: z.string().min(1),
    postalCode: z.string().regex(/^\d{5}$/, 'Postleitzahl mit fünf Ziffern'),
    city: z.string().min(1),
    region: z.array(z.string().min(1)).min(1),
  })
  .parse(companyJson);

const packageSchema = z.object({
  name: z.string().min(1),
  contents: z.string().min(1),
  duration: z.string().min(1),
  /** Price in euros. */
  price: z.number().int().nonnegative(),
  /** true = "from" price. */
  from: z.boolean(),
});

const careSchema = z.object({
  name: z.string().min(1),
  /** Monthly price in euros. */
  price: z.number().int().nonnegative(),
  from: z.boolean(),
  text: z.string().min(1),
});

const pricing = z
  .object({
    packages: z.array(packageSchema).min(1),
    care: z.array(careSchema),
    note: z.string(),
  })
  .parse(pricingJson);

export type Package = z.infer<typeof packageSchema>;
export type CarePlan = z.infer<typeof careSchema>;

export const packages: Package[] = pricing.packages;
export const carePlans: CarePlan[] = pricing.care;
export const paymentNote = pricing.note;

export const site = {
  name: 'Calmwerk',
  /** Website statistics with Umami on our own server (statistics.calmwerk.de): no cookies, no IP addresses stored. */
  statistics: {
    scriptUrl: 'https://statistics.calmwerk.de/script.js',
    websiteId: '4bab8ba2-eb19-43c2-b9e5-3e53b79c3c26',
    /** Count only on the live domain, not locally or in previews. */
    domain: 'calmwerk.de',
  },
  legalName: 'Calmwerk – Philipp Kremer',
  claim: 'Digitale Systeme, die ruhig laufen.',
  description:
    'Calmwerk baut Websites, Shops, Automatisierung und KI für kleine Unternehmen in Karlsruhe. Zum Festpreis, in 3–4 Wochen, mit einem Ansprechpartner.',
  shortDescription:
    'Websites, Shops und Automatisierung für kleine und mittlere Unternehmen in Karlsruhe. Festpreis, 3–4 Wochen, ein Ansprechpartner.',
  email: company.email,
  /** As shown in the imprint. */
  phone: company.phone,
  /** For structured data (E.164), derived from the display value: "+49 163 …" → "+49163…". */
  phoneE164: company.phone.replace(/[^\d+]/g, '').replace(/^0/, '+49'),
  founder: {
    name: 'Philipp Kremer',
    jobTitle: 'Gründer',
    credentials: ['GitHub Foundations', 'Claude Certified Architect'],
  },
  address: {
    street: company.street,
    postalCode: company.postalCode,
    locality: company.city,
    region: 'Baden-Württemberg',
    country: 'DE',
  },
  areaServed: company.region,
  /** Path relative to the site. */
  ogImage: 'assets/img/og-home.png',
  ogImageAlt: 'Calmwerk: Digitale Systeme, die ruhig laufen. Vorschau der Startseite',
  themeColor: '#F3F3F0',
} as const;

export interface Layer {
  number: number;
  title: string;
  text: string;
  items: string[];
}

export const layers: Layer[] = [
  { number: 1, title: 'Präsenz', text: 'Der Auftritt, mit dem Kunden Sie finden und Ihnen vertrauen.', items: ['Website mit eigenem Design', 'Shopify-Shop mit eigenem Theme', 'Domain, E-Mail und Hosting', 'Barrierefreiheit nach WCAG'] },
  { number: 2, title: 'Prozesse', text: 'Abläufe, die heute Zeit kosten, laufen automatisch.', items: ['Online-Terminbuchung', 'Anfragen automatisch beantworten', 'Daten zwischen Ihren Tools verbinden', 'Wöchentliche Berichte'] },
  { number: 3, title: 'Intelligenz', text: 'KI-Assistenten übernehmen Routinearbeit, mit Kosten im Blick.', items: ['Ein Dashboard für Postfach, Kalender und Aufträge', 'Antwortentwürfe und Zusammenfassungen', 'Passendes KI-Modell je Aufgabe', 'Ihre Daten bleiben unter Ihrer Kontrolle'] },
];

export interface Step {
  title: string;
  text: string;
  duration: string;
}

export const processSteps: Step[] = [
  { title: 'Erstgespräch', text: 'Ziele, Budget und Zeitrahmen. Vor Ort in Karlsruhe oder online.', duration: '30 Min. · kostenlos' },
  { title: 'Konzept und Festpreis', text: 'Seitenstruktur, Funktionen und Ideen für Automatisierung, mit verbindlichem Angebot.', duration: 'ca. 1 Woche' },
  { title: 'Design und Umsetzung', text: 'Entwurf nach Ihrem Erscheinungsbild, eine Korrekturschleife inklusive, Umsetzung mit Live-Vorschau.', duration: '2–3 Wochen' },
  { title: 'Übergabe und Betreuung', text: 'Prüfung auf Smartphone, Ladezeit und Rechtliches, Schulung und auf Wunsch laufende Betreuung.', duration: 'Livegang' },
];

export const facts: [string, string][] = [
  ['Ausbildung', 'Fachinformatiker Anwendungsentwicklung'],
  ['Erfahrung', '8 Jahre Softwareentwicklung'],
  ['Technik', '.NET · TypeScript · Vue · Shopify'],
  ['Zertifikate', site.founder.credentials.join(' · ')],
  ['Standort', site.address.locality],
];

export const navigation = [
  { href: '#references', label: 'Referenzen' },
  { href: '#pricing', label: 'Preise' },
  { href: '#services', label: 'Leistungen' },
  { href: '#process', label: 'Ablauf' },
  { href: '#about', label: 'Über mich' },
  { href: '#faq', label: 'Fragen' },
];

/*
 * Frequently asked questions. Prices and durations come from the CMS settings so that FAQ, price list,
 * structured data and llms.txt always say the same thing.
 */
const findPackage = (name: string): Package => {
  const p = packages.find((x) => x.name === name);
  if (!p) throw new Error(`Package "${name}" is missing in src/content/settings/pricing.json`);
  return p;
};
const euro = (n: number): string => `${new Intl.NumberFormat('de-DE').format(n)} €`;
const priceText = (p: Package): string => `${p.from ? 'ab ' : ''}${euro(p.price)}`;

export interface Question {
  question: string;
  answer: string;
}

const start = findPackage('Start-Website');
const business = findPackage('Business-Website');
const shop = findPackage('Shopify-Shop');
const automation = findPackage('Automatisierung');
const care = carePlans[0];

export const faq: Question[] = [
  {
    question: 'Was kostet eine Website bei Calmwerk?',
    answer: `Eine Start-Website kostet ${priceText(start)}, eine Business-Website ${priceText(business)}, ein Shopify-Shop ${priceText(shop)}. Nach dem kostenlosen Erstgespräch erhalten Sie ein Angebot zum Festpreis. Alle Preise sind Endpreise, es wird keine Umsatzsteuer berechnet (Kleinunternehmer nach § 19 UStG).`,
  },
  {
    question: 'Wie lange dauert es, bis meine Website online ist?',
    answer: `Eine Start-Website ist in ${start.duration} fertig, eine Business-Website oder ein Shop in ${business.duration}. Die Zeit läuft, sobald Texte, Bilder und Zugänge vorliegen.`,
  },
  {
    question: 'Für wen arbeitet Calmwerk?',
    answer: `Für kleine und mittlere Unternehmen in ${site.areaServed.join(', ')} und Umgebung, zum Beispiel Handwerk, Praxen, Studios, Handel und Dienstleister. Termine finden vor Ort in Karlsruhe oder online statt.`,
  },
  {
    question: 'Was bedeutet Automatisierung konkret?',
    answer: `Abläufe, die heute von Hand laufen, erledigen sich selbst: Online-Terminbuchung, automatische Antworten auf Anfragen, Daten zwischen Ihren Programmen verbinden oder wöchentliche Berichte. Eine Automatisierung kostet ${priceText(automation)}.`,
  },
  {
    question: 'Baut Calmwerk auch Online-Shops?',
    answer: `Ja, mit Shopify und einem eigenen Theme statt einer Standardvorlage. Zahlung, Versand und Rechtstexte sind eingebunden. Ein Shop kostet ${priceText(shop)}.`,
  },
  {
    question: 'Kann ich die Website später selbst pflegen?',
    answer: 'Ja. Texte, Bilder und Preise ändern Sie selbst über eine einfache Oberfläche. Zur Übergabe gehören eine Schulung und eine kurze Anleitung.',
  },
  {
    question: 'Was passiert nach dem Livegang?',
    answer: `Auf Wunsch übernimmt Calmwerk Updates, Backups, Sicherheit und kleine Änderungen, ab ${euro(care!.price)} im Monat und monatlich kündbar.`,
  },
  {
    question: 'Wie läuft die Bezahlung?',
    answer: paymentNote,
  },
];
