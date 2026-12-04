// Serveur MCP « IA qu'à demander » (défi Cyberg) : le cerveau du Musée des réussites.
// Transport : Streamable HTTP sur http://localhost:3333/mcp (sans état, réponses JSON).
// Les outils (src/mcp/core.js) consultent le musée et agissent sur le site ouvert dans le navigateur :
// téléporter le visiteur, faire parler un personnage, ouvrir la vitrine secrète.
// Le site se synchronise par une petite API interne (/api/*).
// Avec un dossier dist/ (npm run build), ce même serveur sert aussi le site : `npm start` suffit pour héberger.
import { envInfo } from './env.js'; // en premier : lit .env avant tout le reste
import http from 'node:http';
import { randomInt } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { z } from 'zod';
import { createTools, newCode } from '../src/mcp/core.js';
import { createNpcChat, ChatSchema } from './npc-chat.js';

const PORT = Number(process.env.PORT) || 3333;
// par défaut : seulement cet ordinateur, en IPv4 ET IPv6 (sous Windows, « localhost » vise souvent ::1)
const HOSTS = process.env.HOST ? [process.env.HOST] : ['127.0.0.1', '::1'];
const MAX_BODY = 16 * 1024;
const DIST = resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173')
  .split(',').map((s) => s.trim()).filter(Boolean);

// ---- État partagé avec le site ----
const state = {
  progress: { reached: 0, finished: false, keys: 0, mode: 'exterior', room: -1, cyberg: false },
  secret: newCode(randomInt),
  attempts: [], says: [], commands: [],
};
const tools = createTools(state);
// les visiteurs IA sont des clients MCP branchés en mémoire sur ce même serveur MCP
async function connectMcp() {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await buildServer().connect(serverSide);
  const client = new Client({ name: 'visiteurs-du-musee', version: '1.0.0' });
  await client.connect(clientSide);
  return client;
}
const npc = createNpcChat(state, tools, connectMcp);

function buildServer() {
  const server = new McpServer({ name: 'musee-des-reussites', version: '2.0.0' }, {
    instructions: "Serveur du Musée des réussites de l'Humanité (2006-2046), un musée 3D en ligne. Vous pouvez consulter les salles et les visiteurs, et agir sur le site : téléporter le visiteur, faire parler un personnage, ouvrir la vitrine secrète (code dans les archives de la salle II).",
  });
  for (const t of tools) {
    server.registerTool(t.name, { title: t.title, description: t.description, inputSchema: t.input, annotations: { readOnlyHint: !t.acts } }, async (args) => t.run(args));
  }
  return server;
}

// ---- HTTP ----
function cors(req, res) {
  const origin = req.headers.origin;
  const self = origin && req.headers.host && (origin === `http://${req.headers.host}` || origin === `https://${req.headers.host}`);
  const ok = !origin || self || ALLOWED_ORIGINS.includes(origin);
  if (origin && ok) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');
  }
  return ok;
}

function readJson(req) {
  return new Promise((resolveBody, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolveBody(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : undefined); } catch { reject(new Error('bad_json')); } });
    req.on('error', reject);
  });
}

const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const ProgressSchema = z.object({
  reached: z.number().int().min(0).max(4),
  finished: z.boolean().optional(),
  keys: z.number().int().min(0).max(1).optional(),
  mode: z.enum(['exterior', 'hall', 'world', 'game']).optional(),
  room: z.number().int().min(-1).max(4).optional(),
  cyberg: z.boolean().optional(),
}).strip();

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.hdr': 'application/octet-stream', '.md': 'text/markdown; charset=utf-8', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg' };
async function serveStatic(pathname, req, res) {
  let rel;
  try { rel = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, ''); } catch { return false; }
  let file = resolve(join(DIST, rel || 'index.html'));
  if (file !== DIST && !file.startsWith(DIST + sep)) return false; // pas de sortie du dossier dist
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); } catch { return false; }
  const headers = {
    'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    // fichiers de Vite avec empreinte (nom-AbC123.js) : en cache pour un an ; le reste : revalidé
    'Cache-Control': /[\/\\]assets[\/\\].+-[A-Za-z0-9_-]{8}\.(js|css)$/.test(file) ? 'public, max-age=31536000, immutable' : /\.(webp|hdr|png|jpg|woff2)$/.test(file) ? 'public, max-age=604800' : 'no-cache',
    Vary: 'Accept-Encoding',
  };
  // version précompressée (npm run build) si le navigateur l'accepte
  const accept = String(req.headers['accept-encoding'] || '');
  for (const [enc, ext] of [['br', '.br'], ['gzip', '.gz']]) {
    if (!accept.includes(enc)) continue;
    try { const data = await readFile(file + ext); res.writeHead(200, { ...headers, 'Content-Encoding': enc }); res.end(data); return true; } catch { /* pas de version compressée */ }
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, headers);
    res.end(data); return true;
  } catch { return false; }
}

const httpServer = http.createServer(async (req, res) => {
  if (!cors(req, res)) return send(res, 403, { error: 'origin_not_allowed' });
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/mcp') {
      if (req.method !== 'POST') return send(res, 405, { jsonrpc: '2.0', error: { code: -32000, message: 'Méthode non autorisée' }, id: null });
      const body = await readJson(req);
      // tolérance : certains clients (curl, Postman, vieux SDK) n'envoient pas l'en-tête Accept exigé par le SDK
      const acc = String(req.headers.accept || '');
      if (!acc.includes('application/json') || !acc.includes('text/event-stream')) {
        req.headers.accept = 'application/json, text/event-stream';
        const i = req.rawHeaders.findIndex((h) => h.toLowerCase() === 'accept');
        if (i >= 0) req.rawHeaders[i + 1] = req.headers.accept; else req.rawHeaders.push('Accept', req.headers.accept);
      }
      if (body?.method && body.method !== 'tools/list' && !body.method.startsWith('notifications/')) console.log(`[MCP] ${body.method}${body.params?.name ? ` · ${body.params.name}` : ''}`);
      const server = buildServer();
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      res.on('close', () => { transport.close(); server.close(); });
      await server.connect(transport);
      return await transport.handleRequest(req, res, body);
    }
    if (url.pathname === '/api/progress' && req.method === 'POST') {
      const parsed = ProgressSchema.safeParse(await readJson(req));
      if (!parsed.success) return send(res, 400, { error: 'invalid_progress' });
      const restart = parsed.data.reached === 0 && !parsed.data.finished && state.progress.reached > 0;
      // la vitrine secrète est un état du serveur : le site ne peut pas l'ouvrir tout seul
      state.progress = { ...state.progress, ...parsed.data, cyberg: restart ? false : state.progress.cyberg || false };
      if (restart) state.secret = newCode(randomInt);
      return send(res, 200, { ok: true, cyberg: state.progress.cyberg });
    }
    if (url.pathname === '/api/npc-chat' && req.method === 'POST') {
      const parsed = ChatSchema.safeParse(await readJson(req));
      if (!parsed.success) return send(res, 400, { error: 'invalid_message' });
      const out = await npc.chat(parsed.data, req.socket.remoteAddress || '?');
      return send(res, out.status, out.body);
    }
    if (url.pathname === '/api/ia-status' && req.method === 'GET') {
      // diagnostic de l'IA des visiteurs (clé masquée) ; ?test=1 refait un appel d'essai
      const st = url.searchParams.has('test') ? await npc.test() : npc.status();
      if (!String(req.headers.accept || '').includes('text/html')) return send(res, 200, st);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(statusPage(st));
    }
    if (url.pathname === '/api/commands' && req.method === 'GET') {
      const commands = state.commands; state.commands = [];
      return send(res, 200, { commands });
    }
    if (url.pathname === '/api/state' && req.method === 'GET') {
      return send(res, 200, { cyberg: state.progress.cyberg, progress: state.progress, npcAi: npc.enabled, npcProblem: npc.enabled ? '' : (npc.provider ? npc.problem : 'aucune clé d’IA dans .env') });
    }
    if (req.method === 'GET' && await serveStatic(url.pathname, req, res)) return;
    if (url.pathname === '/' && req.method === 'GET') return send(res, 200, { name: 'musee-des-reussites', mcp: '/mcp', transport: 'streamable-http' });
    send(res, 404, { error: 'not_found' });
  } catch (err) {
    if (!res.headersSent) send(res, err.message === 'too_large' ? 413 : 400, { error: err.message === 'too_large' || err.message === 'bad_json' ? err.message : 'bad_request' });
  }
});

const escHtml = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function statusPage(st) {
  const row = (k, v, cls = '') => `<tr><th>${k}</th><td class="${cls}">${v}</td></tr>`;
  const ok = st.enabled && st.check?.ok !== false;
  const verdict = !st.provider ? ['ko', 'Aucune clé d’IA trouvée : les visiteurs utilisent leurs dialogues écrits.']
    : st.check?.ok === null ? ['wait', 'Vérification de la clé en cours… rechargez dans quelques secondes.']
    : ok ? ['ok', 'L’IA des visiteurs fonctionne.'] : ['ko', st.check?.problem || 'L’IA ne répond pas.'];
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>État de l'IA du musée</title>
<style>body{font:16px/1.5 system-ui,sans-serif;background:#0b0d12;color:#ece6d8;margin:0;padding:24px 16px}main{max-width:760px;margin:auto}h1{font-size:1.4rem}
.v{padding:14px 16px;border-radius:12px;margin:16px 0;font-weight:600}.v.ok{background:#12351f;color:#8ff0ad}.v.ko{background:#3a1416;color:#ffb3b3}.v.wait{background:#33290f;color:#ffe08a}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:8px 6px;border-bottom:1px solid #2a2d36;vertical-align:top}th{width:32%;color:#a9a39a;font-weight:500}td{word-break:break-word}
code{background:#1b1e26;padding:2px 6px;border-radius:6px}a.b{display:inline-block;margin-top:18px;padding:10px 18px;border-radius:999px;background:#ffc46b;color:#1a1206;font-weight:700;text-decoration:none}</style></head><body><main>
<h1>État de l’IA des visiteurs</h1>
<div class="v ${verdict[0]}">${escHtml(verdict[1])}</div>
<table>
${row('Fichier .env', st.env.found ? `trouvé : <code>${escHtml(st.env.file)}</code><br>réglages lus : ${escHtml(st.env.settings.join(', ') || 'aucun')}` : `<b>absent</b> (attendu ici : <code>${escHtml(st.env.file)}</code>)`)}
${row('Fournisseur', escHtml(st.provider || 'aucun'))}
${st.key ? row('Clé', st.key.found ? `${escHtml(st.key.variable)} = <code>${escHtml(st.key.preview)}</code>` : `${escHtml(st.key.variable)} vide`) : ''}
${row('Modèle', escHtml(st.model || '—') + (st.mode && st.provider !== 'claude' ? ` · API ${escHtml(st.mode)}` : ''))}
${st.check ? row('Essai de la clé', st.check.ok ? '✓ réussi' : st.check.ok === null ? 'en cours…' : `✗ ${escHtml(st.check.problem)}<br><small>${escHtml(st.check.detail)}</small>`) : ''}
${row('Dernière erreur d’un personnage', st.lastError ? `${escHtml(st.lastError.character)} (${escHtml(st.lastError.at)}) : ${escHtml(st.lastError.why)}<br><small>${escHtml(st.lastError.detail)}</small>` : 'aucune')}
</table>
<a class="b" href="?test=1">Refaire un essai maintenant</a>
<p><small>Après avoir modifié <code>.env</code>, arrêtez le serveur (Ctrl+C) et relancez <code>npm start</code> ou <code>npm run dev</code>.</small></p>
</main></body></html>`;
}

function start(host, first) {
  const srv = first ? httpServer : http.createServer(httpServer.listeners('request')[0]);
  srv.on('error', (err) => {
    if (!first && (err.code === 'EADDRNOTAVAIL' || err.code === 'EAFNOSUPPORT')) return; // pas d'IPv6 : pas grave
    if (err.code === 'EADDRINUSE') console.error(`✗ Le port ${PORT} est déjà utilisé : un autre serveur du musée tourne sans doute déjà (fermez l'autre terminal), ou lancez avec PORT=3334.`);
    else console.error(`✗ Impossible d'écouter sur ${host}:${PORT} : ${err.message}`);
    if (first) process.exit(1);
  });
  srv.listen(PORT, host, () => { if (first) ready(); });
}
function ready() {
  const shown = HOSTS.length > 1 ? 'localhost' : HOSTS[0].includes(':') ? `[${HOSTS[0]}]` : HOSTS[0];
  console.log(`Musée des réussites · serveur MCP : http://${shown}:${PORT}/mcp`);
  console.log(`Site : http://${shown}:${PORT}/ ${existsSync(DIST) ? '' : '(lancez npm start pour construire le site)'}`);
  console.log(envInfo.loaded ? `[.env] lu (${envInfo.keys.length} réglage${envInfo.keys.length > 1 ? 's' : ''})` : '[.env] absent');
  if (!npc.provider) console.log('Visiteurs IA : désactivés (aucune clé dans .env), dialogues écrits utilisés');
  else {
    if (npc.provider !== 'claude') console.log(`Visiteurs IA : ${npc.provider}, vérification de la clé…`);
    Promise.resolve(npc.ready).then(() => console.log(npc.enabled ? `Visiteurs IA : ${npc.problem ? '⚠ activés mais ' + npc.problem : `✓ activés (${npc.provider}, ${npc.model})`}` : `Visiteurs IA : ✗ désactivés (${npc.problem})`));
  }
}
HOSTS.forEach((h, i) => start(h, i === 0));
// lancé par « npm run dev » : on s'arrête avec Vite
if (process.env.MUSEE_PARENT_PID) {
  setInterval(() => { try { process.kill(Number(process.env.MUSEE_PARENT_PID), 0); } catch { process.exit(0); } }, 2000).unref();
}
