// Kopiert Sveltia CMS aus node_modules nach dist/admin/, damit /admin/ kein Skript von einem fremden Server lädt.
// Version und Prüfsumme kommen aus package-lock.json (npm prüft das Paket beim Installieren).
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Das Paket gibt seine Dateien nicht über „exports“ frei, deshalb direkt aus node_modules.
const from = join(process.cwd(), 'node_modules', '@sveltia', 'cms', 'dist');
const to = join(process.cwd(), 'dist', 'admin');

if (!existsSync(to)) mkdirSync(to, { recursive: true });
cpSync(join(from, 'sveltia-cms.js'), join(to, 'sveltia-cms.js'));
cpSync(join(from, 'chunks'), join(to, 'chunks'), { recursive: true, filter: (src) => !src.endsWith('.map') });
console.log('Sveltia CMS nach dist/admin/ kopiert');
