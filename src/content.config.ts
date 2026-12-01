import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Referenzen / Fallstudien und eigene Projekte: eine Markdown-Datei pro Projekt in src/content/referenzen
 * (aus dem CMS, scripts/cms-sync.mjs). Der Fließtext der Datei ist die Projektbeschreibung.
 * Kundenreferenzen erscheinen im Abschnitt „Referenzen“ und in der Projektübersicht,
 * eigene Projekte nur in der Projektübersicht.
 */
const referenzen = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/referenzen' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** referenz = Kundenprojekt, eigen = eigenes Projekt (nur Projektübersicht). */
      art: z.enum(['referenz', 'eigen']).default('referenz'),
      /** Branche, bei eigenen Projekten die Projektart (z. B. „Web-App fürs iPhone“). */
      branche: z.string(),
      ort: z.string().optional(),
      /** Reihenfolge auf der Startseite, aufsteigend. */
      order: z.number().int(),
      image: image(),
      imageAlt: z.string(),
      umfang: z.string().optional(),
      fokus: z.string().optional(),
      /** Nur bei eigenen Projekten, z. B. „Next.js · TypeScript · Postgres“. */
      technik: z.string().optional(),
      /** Auf false setzen, um eine Referenz auszublenden (z. B. bis zur Freigabe). */
      published: z.boolean().default(true),
    }),
});

/** „Über mich“ auf der Startseite: eine Datei, im CMS die Seite „Über mich“ (scripts/cms-sync.mjs). */
const ueber = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/ueber' }),
  schema: ({ image }) =>
    z.object({
      /** Porträt; ohne Foto zeigt die Seite nur Text und Eckdaten. */
      foto: image().optional(),
      fotoAlt: z.string().default(''),
      einleitung: z.string().min(1),
      text: z.string().min(1),
      markierung: z.string().default(''),
    }),
});

export const collections = { referenzen, ueber };
