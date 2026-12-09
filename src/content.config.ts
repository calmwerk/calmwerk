import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Client references and own projects: one Markdown file per project in src/content/references
 * (CMS entries in the area "Referenzen", see scripts/cms-sync.mjs). The body of the file is the project description.
 * The .describe() labels are the names of the area and its fields in the CMS.
 * Both appear in the project showcase on the homepage.
 */
const references = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/references' }),
  schema: ({ image }) =>
    z.object({
      title: z.string().describe('Titel'),
      /** client = client project, own = own project. */
      kind: z.enum(['client', 'own']).default('client').describe('Art (client = Kundenprojekt, own = eigenes Projekt)'),
      /** Industry; for own projects the kind of project (e.g. "Web-App fürs iPhone"). */
      industry: z.string().describe('Branche bzw. Projektart'),
      location: z.string().optional().describe('Ort'),
      /** Order on the homepage, ascending. */
      order: z.number().int().describe('Reihenfolge'),
      image: image().describe('Bild'),
      imageAlt: z.string().describe('Bildbeschreibung (Alternativtext)'),
      scope: z.string().optional().describe('Umfang'),
      focus: z.string().optional().describe('Fokus'),
      /** Own projects only, e.g. "Next.js · TypeScript · Postgres". */
      tech: z.string().optional().describe('Technik'),
      /** Set to false to hide a reference (e.g. until the client approves it). */
      published: z.boolean().default(true).describe('Veröffentlicht'),
    }).describe('Referenzen'),
});

/** "About me" on the homepage: one file, the CMS entry in the area "Über mich" (see scripts/cms-sync.mjs). */
const about = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/about' }),
  schema: ({ image }) =>
    z.object({
      /** Portrait; without a photo the section shows only text and facts. */
      photo: image().optional().describe('Foto'),
      photoAlt: z.string().default('').describe('Bildbeschreibung (Alternativtext)'),
      intro: z.string().min(1).describe('Einleitung'),
      text: z.string().min(1).describe('Text'),
      /** Part of the text shown as if selected with the mouse (empty = none). */
      highlight: z.string().default('').describe('Markierter Teil des Textes'),
    }).describe('Über mich'),
});

export const collections = { references, about };
