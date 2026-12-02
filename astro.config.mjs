// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Where the site is published: the workflow passes the values from GitHub Pages
// (calmwerk.github.io/calmwerk/ or calmwerk.de). Locally calmwerk.de applies.
const site = process.env.SITE_URL || 'https://calmwerk.de';
const base = process.env.BASE_PATH || '/';

// Pages that do not belong in the sitemap (noindex), including the redirects from the former German URLs.
const NOINDEX = ['imprint', 'privacy', '404', 'card', 'impressum', 'datenschutz', 'karte'];

export default defineConfig({
  site,
  base,
  // Output imprint.html instead of imprint/index.html.
  build: { format: 'file' },
  // Former German URLs keep working (business cards, e-mail signatures, links elsewhere).
  redirects: {
    '/impressum': '/imprint',
    '/datenschutz': '/privacy',
    '/karte': '/card',
  },
  trailingSlash: 'ignore',
  integrations: [
    sitemap({
      filter: (page) => !NOINDEX.some((name) => new URL(page).pathname.includes(`/${name}`)),
    }),
  ],
});
