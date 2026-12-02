import { getCollection } from 'astro:content';

/** Published projects of one kind, sorted by order. */
async function projects(kind: 'client' | 'own') {
  const entries = await getCollection('references', ({ data }) => data.published && data.kind === kind);
  return entries.sort((a, b) => a.data.order - b.data.order);
}

export const clientReferences = () => projects('client');

export const ownProjects = () => projects('own');
