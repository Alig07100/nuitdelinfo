// Serveur MCP des Portails (défi Cyberg).
// Transport : Streamable HTTP sur http://localhost:3333/mcp (sans état, réponses JSON).
// Il expose 5 outils pour consulter le parcours et agir sur le site ouvert dans le navigateur,
// plus une petite API interne (/api/*) que le site interroge pour se synchroniser.
import http from 'node:http';
import { randomInt } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { chapters } from '../src/chapters/chapters.js';

const PORT = Number(process.env.PORT) || 3333;
const HOST = process.env.HOST || '127.0.0.1';
const MAX_BODY = 16 * 1024;
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173')
  .split(',').map((s) => s.trim()).filter(Boolean);

// ---- État partagé avec le site ----
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => 'MCP-' + Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
const state = {
  progress: { reached: 0, finished: false, mode: 'portal', chapter: 1 },
  finalCode: newCode(),
  finalOpened: false,
  attempts: [], // horodatages des essais de code (limitation de débit)
  commands: [],
};

const text = (t) => ({ content: [{ type: 'text', text: t }] });
const json = (o) => ({ content: [{ type: 'text', text: JSON.stringify(o, null, 2) }], structuredContent: o });
const isUnlocked = (n) => state.progress.finished || n - 1 <= state.progress.reached;

function buildServer() {
  const server = new McpServer({ name: 'portails-nuit-info', version: '1.0.0' });

  server.registerTool('lister_chapitres', {
    title: 'Lister les chapitres',
    description: 'Liste les cinq chapitres du site Les Portails, avec leur année, leur événement et leur état (débloqué ou non).',
    inputSchema: {},
  }, async () => json({
    chapitres: chapters.map((c) => ({ numero: c.id, annee: c.year, evenement: c.event, portail: c.portalName, defi: c.challenge, debloque: isUnlocked(c.id) })),
  }));

  server.registerTool('consulter_chapitre', {
    title: 'Consulter un chapitre',
    description: "Raconte l'histoire d'un chapitre (1 à 5). Un chapitre verrouillé ne révèle que son titre. Le chapitre 5 contient la clé du portail final.",
    inputSchema: { numero: z.number().int().min(1).max(5).describe('Numéro du chapitre, de 1 à 5') },
  }, async ({ numero }) => {
    const c = chapters[numero - 1];
    if (!isUnlocked(numero)) return json({ numero, annee: c.year, evenement: c.event, verrouille: true, message: 'Réussissez les défis précédents pour lire ce chapitre.' });
    const out = { numero, annee: c.year, evenement: c.event, histoire: c.steps.map((s) => `${s.year} · ${s.title} : ${s.text}`) };
    if (numero === 5) out.cle_portail_final = state.finalCode;
    return json(out);
  });

  server.registerTool('progression', {
    title: 'Progression du visiteur',
    description: 'Indique où en est le visiteur sur le site (chapitre en cours, chapitres débloqués, parcours terminé).',
    inputSchema: {},
  }, async () => json({
    chapitre_en_cours: state.progress.chapter,
    ecran: state.progress.mode,
    chapitres_debloques: chapters.filter((c) => isUnlocked(c.id)).map((c) => c.id),
    portail_final_ouvert: state.finalOpened,
    parcours_termine: !!state.progress.finished,
  }));

  server.registerTool('aller_au_chapitre', {
    title: 'Aller à un chapitre',
    description: 'Agit sur le site : fait voyager le navigateur du visiteur vers un chapitre déjà débloqué.',
    inputSchema: { numero: z.number().int().min(1).max(5).describe('Numéro du chapitre, de 1 à 5') },
  }, async ({ numero }) => {
    if (!isUnlocked(numero)) return { ...text(`Le chapitre ${numero} est encore verrouillé.`), isError: true };
    state.commands.push({ type: 'goto', chapter: numero });
    state.commands = state.commands.slice(-5);
    return text(`Le site part vers le chapitre ${numero} : ${chapters[numero - 1].event}.`);
  });

  server.registerTool('ouvrir_portail_final', {
    title: 'Ouvrir le portail final',
    description: 'Agit sur le site : ouvre le cinquième portail avec la clé trouvée dans le chapitre 5 et termine le défi. 5 essais par minute au maximum.',
    inputSchema: { cle: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,16}$/, 'Format attendu : MCP-XXXX').describe('Clé du portail, au format MCP-XXXX') },
  }, async ({ cle }) => {
    const now = Date.now();
    state.attempts = state.attempts.filter((t) => now - t < 60_000);
    if (state.attempts.length >= 5) return { ...text('Trop de tentatives. Patientez une minute.'), isError: true };
    state.attempts.push(now);
    if (!isUnlocked(5)) return { ...text('Le chapitre 5 doit être débloqué avant de toucher au portail final.'), isError: true };
    if (cle !== state.finalCode) return { ...text('Clé refusée. Consultez le chapitre 5 pour la trouver.'), isError: true };
    state.finalOpened = true;
    return text('Clé acceptée. Le portail final s’ouvre sur le site : le voyage est terminé !');
  });

  return server;
}

// ---- HTTP ----
function cors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Expose-Headers', 'Mcp-Session-Id');
  }
  return !origin || ALLOWED_ORIGINS.includes(origin);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > MAX_BODY) { reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : undefined); } catch { reject(new Error('bad_json')); } });
    req.on('error', reject);
  });
}

const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
const ProgressSchema = z.object({
  reached: z.number().int().min(0).max(4),
  finished: z.boolean().optional(),
  mode: z.enum(['portal', 'chapter', 'finale']).optional(),
  chapter: z.number().int().min(1).max(5).optional(),
}).strip();

const httpServer = http.createServer(async (req, res) => {
  const allowed = cors(req, res);
  if (!allowed) return send(res, 403, { error: 'origin_not_allowed' });
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, `http://${req.headers.host}`);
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
      const wasFinished = state.progress.finished;
      state.progress = { ...state.progress, ...parsed.data };
      // nouveau parcours : on remet le portail final à zéro avec une nouvelle clé
      if (wasFinished && !parsed.data.finished && parsed.data.reached === 0) { state.finalOpened = false; state.finalCode = newCode(); }
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/commands' && req.method === 'GET') {
      const commands = state.commands; state.commands = [];
      return send(res, 200, { commands });
    }
    if (url.pathname === '/api/state' && req.method === 'GET') {
      return send(res, 200, { finalOpened: state.finalOpened, progress: state.progress });
    }
    if (url.pathname === '/' && req.method === 'GET') {
      return send(res, 200, { name: 'portails-nuit-info', mcp: '/mcp', transport: 'streamable-http' });
    }
    send(res, 404, { error: 'not_found' });
  } catch (err) {
    if (!res.headersSent) send(res, err.message === 'too_large' ? 413 : 400, { error: err.message || 'bad_request' });
  }
});

httpServer.listen(PORT, HOST, () => {
  console.log(`Serveur MCP des Portails : http://${HOST}:${PORT}/mcp`);
});
