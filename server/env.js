// Lecture du fichier .env, sans option de Node (marche avec toutes les versions de Node).
// Tolère ce que produisent les éditeurs Windows : BOM, fins de ligne \r\n, guillemets, espaces,
// et signale le piège classique du Bloc-notes : un fichier « .env.txt » au lieu de « .env ».
// Les variables déjà définies dans l'environnement (hébergeur) restent prioritaires.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const file = `${root}.env`;
export const envInfo = { file, loaded: false, keys: [] };

if (existsSync(file)) {
  const text = readFileSync(file, 'utf8').replace(/^﻿/, '');
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (/^(['"]).*\1$/.test(v)) v = v.slice(1, -1);
    else v = v.replace(/(^|\s+)#.*$/, '').trim(); // commentaire en fin de ligne
    if (!v) continue;
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
    envInfo.keys.push(m[1]);
  }
  envInfo.loaded = true;
} else if (existsSync(`${file}.txt`)) {
  console.warn(`[.env] Le fichier s'appelle « .env.txt » : renommez-le en « .env » (sans .txt) pour qu'il soit lu.`);
} else if (existsSync(`${root}.env.example`)) {
  console.log('[.env] Pas de fichier .env : copiez .env.example en .env pour activer les visiteurs IA.');
}
