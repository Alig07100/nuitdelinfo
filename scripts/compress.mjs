// Après « vite build » : crée une version Brotli (.br) et Gzip (.gz) de chaque fichier texte de dist/.
// Le serveur (server/mcp-server.js) envoie la version compressée quand le navigateur l'accepte.
// Nginx/Caddy peuvent aussi les servir (gzip_static / precompressed).
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { brotliCompressSync, gzipSync, constants } from 'node:zlib';

const DIST = new URL('../dist/', import.meta.url).pathname;
const OK = /\.(js|css|html|svg|json|hdr|md|txt|wasm)$/i;
let before = 0, after = 0;
async function walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const f = join(dir, e.name);
    if (e.isDirectory()) { await walk(f); continue; }
    if (!OK.test(f) || (await stat(f)).size < 1024) continue;
    const buf = await readFile(f);
    const br = brotliCompressSync(buf, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: buf.length } });
    const gz = gzipSync(buf, { level: 9 });
    if (br.length < buf.length * 0.95) await writeFile(`${f}.br`, br);
    if (gz.length < buf.length * 0.95) await writeFile(`${f}.gz`, gz);
    before += buf.length; after += Math.min(br.length, buf.length);
  }
}
await walk(DIST);
console.log(`Compression : ${(before / 1e6).toFixed(2)} Mo → ${(after / 1e6).toFixed(2)} Mo (Brotli)`);
