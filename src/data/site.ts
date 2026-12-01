/**
 * Zentrale Inhalte der Website. Startseite und strukturierte Daten für Google lesen beide aus dieser Datei.
 */

import { z } from 'astro/zod';
import firmaJson from '../content/einstellungen/firma.json';
import preiseJson from '../content/einstellungen/preise.json';
import startseiteJson from '../content/einstellungen/startseite.json';

/*
 * Inhalte aus dem Calmwerk CMS (cms.calmwerk.de) liegen als JSON in src/content/einstellungen/ (scripts/cms-sync.mjs).
 * Hier werden sie beim Build geprüft – ein Tippfehler im CMS bricht den Build mit klarer Meldung ab,
 * statt eine kaputte Seite zu veröffentlichen.
 */

const firma = z
  .object({
    email: z.email(),
    telefon: z.string().regex(/^\+?[\d\s/()-]+$/, 'Telefonnummer nur mit Ziffern, Leerzeichen, +, -, /'),
    strasse: z.string().min(1),
    plz: z.string().regex(/^\d{5}$/, 'Postleitzahl mit fünf Ziffern'),
    ort: z.string().min(1),
    region: z.array(z.string().min(1)).min(1),
  })
  .parse(firmaJson);

const paketSchema = z.object({
  name: z.string().min(1),
  inhalt: z.string().min(1),
  dauer: z.string().min(1),
  /** Preis in Euro. */
  preis: z.number().int().nonnegative(),
  /** true = „ab“-Preis. */
  ab: z.boolean(),
});

const betreuungSchema = z.object({
  name: z.string().min(1),
  /** Preis pro Monat in Euro. */
  preis: z.number().int().nonnegative(),
  ab: z.boolean(),
  text: z.string().min(1),
});

const preise = z
  .object({
    pakete: z.array(paketSchema).min(1),
    betreuung: z.array(betreuungSchema),
    hinweis: z.string(),
  })
  .parse(preiseJson);

export const startseite = z
  .object({
    referenzenIntro: z.string().min(1),
    /** Teil des Intros, der wie mit der Maus markiert erscheint (leer = keine Markierung). */
    referenzenMarkierung: z.string().default(''),
  })
  .parse(startseiteJson);

export type Paket = z.infer<typeof paketSchema>;
export type Betreuung = z.infer<typeof betreuungSchema>;

export const pakete: Paket[] = preise.pakete;
export const betreuung: Betreuung[] = preise.betreuung;
export const zahlungshinweis = preise.hinweis;

export const site = {
  name: 'Calmwerk',
  legalName: 'Calmwerk – Philipp Kremer',
  claim: 'Digitale Systeme, die ruhig laufen.',
  description:
    'Calmwerk baut Websites, Shops, Automatisierung und KI für kleine Unternehmen in Karlsruhe. Zum Festpreis, in 3–4 Wochen, mit einem Ansprechpartner.',
  shortDescription:
    'Websites, Shops und Automatisierung für kleine und mittlere Unternehmen in Karlsruhe. Festpreis, 3–4 Wochen, ein Ansprechpartner.',
  email: firma.email,
  /** Anzeige im Impressum. */
  phone: firma.telefon,
  /** Für strukturierte Daten (E.164), aus der Anzeige abgeleitet: „+49 163 …“ → „+49163…“. */
  phoneE164: firma.telefon.replace(/[^\d+]/g, '').replace(/^0/, '+49'),
  founder: {
    name: 'Philipp Kremer',
    jobTitle: 'Gründer',
    credentials: ['GitHub Foundations', 'Claude Certified Architect'],
  },
  address: {
    street: firma.strasse,
    postalCode: firma.plz,
    locality: firma.ort,
    region: 'Baden-Württemberg',
    country: 'DE',
  },
  areaServed: firma.region,
  /** Pfad relativ zur Website. */
  ogImage: 'assets/img/og-startseite.png',
  ogImageAlt: 'Calmwerk: Digitale Systeme, die ruhig laufen. Vorschau der Startseite',
  themeColor: '#F3F3F0',
} as const;

export interface Schicht {
  nummer: number;
  titel: string;
  text: string;
  punkte: string[];
}

export const schichten: Schicht[] = [
  { nummer: 1, titel: 'Präsenz', text: 'Der Auftritt, mit dem Kunden Sie finden und Ihnen vertrauen.', punkte: ['Website mit eigenem Design', 'Shopify-Shop mit eigenem Theme', 'Domain, E-Mail und Hosting', 'Barrierefreiheit nach WCAG'] },
  { nummer: 2, titel: 'Prozesse', text: 'Abläufe, die heute Zeit kosten, laufen automatisch.', punkte: ['Online-Terminbuchung', 'Anfragen automatisch beantworten', 'Daten zwischen Ihren Tools verbinden', 'Wöchentliche Berichte'] },
  { nummer: 3, titel: 'Intelligenz', text: 'KI-Assistenten übernehmen Routinearbeit, mit Kosten im Blick.', punkte: ['Ein Dashboard für Postfach, Kalender und Aufträge', 'Antwortentwürfe und Zusammenfassungen', 'Passendes KI-Modell je Aufgabe', 'Ihre Daten bleiben unter Ihrer Kontrolle'] },
];

export interface Schritt {
  titel: string;
  text: string;
  dauer: string;
}

export const ablauf: Schritt[] = [
  { titel: 'Erstgespräch', text: 'Ziele, Budget und Zeitrahmen. Vor Ort in Karlsruhe oder online.', dauer: '30 Min. · kostenlos' },
  { titel: 'Konzept und Festpreis', text: 'Seitenstruktur, Funktionen und Ideen für Automatisierung, mit verbindlichem Angebot.', dauer: 'ca. 1 Woche' },
  { titel: 'Design und Umsetzung', text: 'Entwurf nach Ihrem Erscheinungsbild, eine Korrekturschleife inklusive, Umsetzung mit Live-Vorschau.', dauer: '2–3 Wochen' },
  { titel: 'Übergabe und Betreuung', text: 'Prüfung auf Smartphone, Ladezeit und Rechtliches, Schulung und auf Wunsch laufende Betreuung.', dauer: 'Livegang' },
];

export const prinzipien = [
  { titel: 'Festpreis', text: 'Keine Abrechnung nach Stunden, keine Überraschungen auf der Rechnung.' },
  { titel: 'Ein Ansprechpartner', text: 'Von der Beratung bis zum Code sprechen Sie mit derselben Person.' },
  { titel: 'Gebaut zum Wachsen', text: 'Jede Website ist von Anfang an bereit für Automatisierungen.' },
];

export const fakten: [string, string][] = [
  ['Ausbildung', 'Fachinformatiker Anwendungsentwicklung'],
  ['Erfahrung', '8 Jahre Softwareentwicklung'],
  ['Technik', '.NET · TypeScript · Vue · Shopify'],
  ['Zertifikate', site.founder.credentials.join(' · ')],
  ['Standort', site.address.locality],
];

export const navigation = [
  { href: '#referenzen', label: 'Referenzen' },
  { href: '#preise', label: 'Preise' },
  { href: '#leistungen', label: 'Leistungen' },
  { href: '#ablauf', label: 'Ablauf' },
  { href: '#ueber', label: 'Über mich' },
  { href: '#fragen', label: 'Fragen' },
];

/*
 * Häufige Fragen. Preise und Dauer kommen aus den CMS-Einstellungen, damit FAQ, Preisliste,
 * strukturierte Daten und llms.txt immer dasselbe sagen.
 */
const paket = (name: string): Paket => {
  const p = pakete.find((x) => x.name === name);
  if (!p) throw new Error(`Paket „${name}“ fehlt in src/content/einstellungen/preise.json`);
  return p;
};
const euro = (n: number): string => `${new Intl.NumberFormat('de-DE').format(n)} €`;
const preisText = (p: Paket): string => `${p.ab ? 'ab ' : ''}${euro(p.preis)}`;

export interface Frage {
  frage: string;
  antwort: string;
}

const start = paket('Start-Website');
const business = paket('Business-Website');
const shop = paket('Shopify-Shop');
const automatisierung = paket('Automatisierung');
const care = betreuung[0];

export const faq: Frage[] = [
  {
    frage: 'Was kostet eine Website bei Calmwerk?',
    antwort: `Eine Start-Website kostet ${preisText(start)}, eine Business-Website ${preisText(business)}, ein Shopify-Shop ${preisText(shop)}. Nach dem kostenlosen Erstgespräch erhalten Sie ein Angebot zum Festpreis. Alle Preise sind netto.`,
  },
  {
    frage: 'Wie lange dauert es, bis meine Website online ist?',
    antwort: `Eine Start-Website ist in ${start.dauer} fertig, eine Business-Website oder ein Shop in ${business.dauer}. Die Zeit läuft, sobald Texte, Bilder und Zugänge vorliegen.`,
  },
  {
    frage: 'Für wen arbeitet Calmwerk?',
    antwort: `Für kleine und mittlere Unternehmen in ${site.areaServed.join(', ')} und Umgebung, zum Beispiel Handwerk, Praxen, Studios, Handel und Dienstleister. Termine finden vor Ort in Karlsruhe oder online statt.`,
  },
  {
    frage: 'Was bedeutet Automatisierung konkret?',
    antwort: `Abläufe, die heute von Hand laufen, erledigen sich selbst: Online-Terminbuchung, automatische Antworten auf Anfragen, Daten zwischen Ihren Programmen verbinden oder wöchentliche Berichte. Eine Automatisierung kostet ${preisText(automatisierung)}.`,
  },
  {
    frage: 'Baut Calmwerk auch Online-Shops?',
    antwort: `Ja, mit Shopify und einem eigenen Theme statt einer Standardvorlage. Zahlung, Versand und Rechtstexte sind eingebunden. Ein Shop kostet ${preisText(shop)}.`,
  },
  {
    frage: 'Kann ich die Website später selbst pflegen?',
    antwort: 'Ja. Texte, Bilder und Preise ändern Sie selbst über eine einfache Oberfläche. Zur Übergabe gehören eine Schulung und eine kurze Anleitung.',
  },
  {
    frage: 'Was passiert nach dem Livegang?',
    antwort: `Auf Wunsch übernimmt Calmwerk Updates, Backups, Sicherheit und kleine Änderungen, ab ${euro(care!.preis)} im Monat und monatlich kündbar.`,
  },
  {
    frage: 'Wie läuft die Bezahlung?',
    antwort: zahlungshinweis,
  },
];
