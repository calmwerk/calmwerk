import { getCollection } from 'astro:content';

/** Veröffentlichte Projekte einer Art, nach „Reihenfolge“ sortiert. */
async function projekte(art: 'referenz' | 'eigen') {
  const eintraege = await getCollection('referenzen', ({ data }) => data.published && data.art === art);
  return eintraege.sort((a, b) => a.data.order - b.data.order);
}

/** Kundenreferenzen: Abschnitt „Referenzen“ und Projektübersicht. */
export const kundenreferenzen = () => projekte('referenz');

/** Eigene Projekte: nur in der Projektübersicht. */
export const eigeneProjekte = () => projekte('eigen');
