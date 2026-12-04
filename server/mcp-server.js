// Serveur MCP « IA qu'à demander » (défi Cyberg) : le cerveau du Musée des réussites.
// Transport : Streamable HTTP sur http://localhost:3333/mcp (sans état, réponses JSON).
// Les outils (src/mcp/core.js) consultent le musée et agissent sur le site ouvert dans le navigateur :
// téléporter le visiteur, faire parler un personnage, ouvrir la vitrine secrète.
// Le site se synchronise par une petite API interne (/api/*).
// Avec un dossier dist/ (npm run build), ce même serveur sert aussi le site : `npm start` suffit pour héberger.
import http from 'node:http';
import { randomInt } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { createTools, newCode } from '../src/mcp/core.js';
import { createNpcChat, ChatSchema } from './npc-chat.js';

const PORT = Number(process.env.PORT) || 3333;
const HOST = process.env.HOST || '127.0.0.1';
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
const npc = createNpcChat(state, tools);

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

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.hdr': 'application/octet-stream', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg' };
async function serveStatic(pathname, res) {
  let rel;
  try { rel = normalize(decodeURIComponent(pathname)).replace(/^([/\\])+/, ''); } catch { return false; }
  let file = resolve(join(DIST, rel || 'index.html'));
  if (file !== DIST && !file.startsWith(DIST + sep)) return false; // pas de sortie du dossier dist
  try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); } catch { return false; }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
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
    if (url.pathname === '/api/commands' && req.method === 'GET') {
      const commands = state.commands; state.commands = [];
      return send(res, 200, { commands });
    }
    if (url.pathname === '/api/state' && req.method === 'GET') {
      return send(res, 200, { cyberg: state.progress.cyberg, progress: state.progress, npcAi: npc.enabled });
    }
    if (req.method === 'GET' && await serveStatic(url.pathname, res)) return;
    if (url.pathname === '/' && req.method === 'GET') return send(res, 200, { name: 'musee-des-reussites', mcp: '/mcp', transport: 'streamable-http' });
    send(res, 404, { error: 'not_found' });
  } catch (err) {
    if (!res.headersSent) send(res, err.message === 'too_large' ? 413 : 400, { error: err.message === 'too_large' || err.message === 'bad_json' ? err.message : 'bad_request' });
  }
});

httpServer.listen(PORT, HOST, () => {
  console.log(`Musée des réussites · serveur MCP : http://${HOST}:${PORT}/mcp`);
  console.log(`Site : http://${HOST}:${PORT}/ (si npm run build a été lancé)`);
  if (!npc.enabled) console.log('Visiteurs IA : désactivés (aucune clé dans .env), dialogues écrits utilisés');
  else Promise.resolve(npc.ready).then(() => console.log(`Visiteurs IA : activés (${npc.provider}, ${npc.model})`));
});
