import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Client references and own projects: one Markdown file per project in src/content/references
 * (from the CMS, see scripts/cms-sync.mjs). The body of the file is the project description.
 * Both appear in the project showcase on the homepage.
 */
const references = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/references' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      /** client = client project, own = own project. */
      kind: z.enum(['client', 'own']).default('client'),
      /** Industry; for own projects the kind of project (e.g. "Web-App fürs iPhone"). */
      industry: z.string(),
      location: z.string().optional(),
      /** Order on the homepage, ascending. */
      order: z.number().int(),
      image: image(),
      imageAlt: z.string(),
      scope: z.string().optional(),
      focus: z.string().optional(),
      /** Own projects only, e.g. "Next.js · TypeScript · Postgres". */
      tech: z.string().optional(),
      /** Set to false to hide a reference (e.g. until the client approves it). */
      published: z.boolean().default(true),
    }),
});

/** "About me" on the homepage: one file, the page "Über mich" in the CMS (see scripts/cms-sync.mjs). */
const about = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/about' }),
  schema: ({ image }) =>
    z.object({
      /** Portrait; without a photo the section shows only text and facts. */
      photo: image().optional(),
      photoAlt: z.string().default(''),
      intro: z.string().min(1),
      text: z.string().min(1),
      /** Part of the text shown as if selected with the mouse (empty = none). */
      highlight: z.string().default(''),
    }),
});

export const collections = { references, about };
