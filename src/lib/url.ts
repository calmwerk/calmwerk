/**
 * Paths and absolute URLs that match where the site is published.
 * On calmwerk.de the base path is "/", on calmwerk.github.io/calmwerk/ it is "/calmwerk/".
 * The workflow sets both at build time (SITE_URL, BASE_PATH); locally calmwerk.de applies.
 */
const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

/** Path within the site, e.g. withBase('imprint.html') → "/calmwerk/imprint.html". */
export function withBase(path = ''): string {
  return BASE + path.replace(/^\//, '');
}

/** Absolute URL, e.g. for canonical links, social previews and structured data. */
export function absoluteUrl(path = ''): string {
  return new URL(withBase(path), import.meta.env.SITE).href;
}
