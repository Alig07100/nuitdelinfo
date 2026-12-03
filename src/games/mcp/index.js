// Défi Cyberg · serveur MCP branché sur le site.
// Le joueur utilise les outils du serveur MCP (server/mcp-server.js) pour trouver
// la clé du portail final dans le chapitre 5, puis l'ouvrir avec ouvrir_portail_final.
// Il peut passer par une vraie IA (Claude, etc.) branchée sur le serveur, ou par
// le petit client MCP intégré ci-dessous, qui envoie de vraies requêtes JSON-RPC.
// Sans serveur, une simulation locale reproduit les mêmes outils.
import { API } from '../../bridge.js';
import { chapters } from '../../chapters/chapters.js';

const MCP_URL = `${API}mcp`;
const PUBLIC_URL = (API || "http://localhost:3333/").replace(/\/$/, "");
const CSS = `
.mcp { min-height: 100%; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 18px; padding: 18px; max-width: 1200px; margin: 0 auto; }
@media (max-width: 880px) { .mcp { grid-template-columns: 1fr; } }
.mcp .panel { border: 1px solid var(--line); border-radius: 14px; padding: 18px; background: rgba(10,16,22,.85); }
.mcp h3 { font-family: var(--mono); font-size: 1rem; color: var(--accent); margin-bottom: 8px; }
.mcp p, .mcp li { color: #cfd8df; font-size: .92rem; }
.mcp ol { padding-left: 1.2rem; display: grid; gap: 6px; margin: 8px 0 14px; }
.mcp code, .mcp pre { font-family: var(--mono); font-size: .8rem; }
.mcp pre.cmd { background: #000; padding: 10px; border-radius: 8px; overflow-x: auto; color: #9ff9ff; margin: 6px 0; white-space: pre-wrap; word-break: break-all; }
.mcp .badge { display: inline-flex; gap: 6px; align-items: center; font-family: var(--mono); font-size: .78rem; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line); margin-bottom: 10px; }
.mcp .badge i { width: 8px; height: 8px; border-radius: 50%; background: #ffb347; }
.mcp .badge.on i { background: #4cd964; box-shadow: 0 0 8px #4cd964; }
.mcp .term { display: flex; flex-direction: column; gap: 10px; min-height: 480px; }
.mcp .tools { display: flex; flex-wrap: wrap; gap: 6px; }
.mcp .tools button { font-family: var(--mono); font-size: .78rem; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--line); background: #0e1a22; color: var(--ink); }
.mcp .tools button:hover { border-color: var(--accent); }
.mcp form { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
.mcp select, .mcp input { font-family: var(--mono); font-size: .85rem; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--line); background: #05080b; color: var(--ink); min-width: 0; }
.mcp form .row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
.mcp .send { padding: 9px 16px; border-radius: 8px; border: 1px solid var(--accent); background: var(--accent); color: #05080b; font-weight: 600; }
.mcp .log { flex: 1; min-height: 260px; max-height: 52vh; overflow: auto; background: #020405; border-radius: 10px; padding: 12px; font-family: var(--mono); font-size: .78rem; line-height: 1.45; }
.mcp .log .req { color: #7d8b96; } .mcp .log .res { color: #9ff9ff; white-space: pre-wrap; word-break: break-word; } .mcp .log .err { color: #ff8a8a; white-space: pre-wrap; }
.mcp .log .sys { color: #ffe08a; }
`;

// ---- Simulation locale (si le serveur MCP n'est pas lancé) ----
function createLocalServer() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code = 'MCP-' + Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
  let opened = false;
  const tools = [
    { name: 'lister_chapitres', description: 'Liste les cinq chapitres.', inputSchema: { type: 'object', properties: {} } },
    { name: 'consulter_chapitre', description: "Raconte l'histoire d'un chapitre (1 à 5). Le chapitre 5 contient la clé du portail final.", inputSchema: { type: 'object', properties: { numero: { type: 'integer', minimum: 1, maximum: 5 } }, required: ['numero'] } },
    { name: 'progression', description: 'Progression du visiteur.', inputSchema: { type: 'object', properties: {} } },
    { name: 'aller_au_chapitre', description: 'Fait voyager le site vers un chapitre.', inputSchema: { type: 'object', properties: { numero: { type: 'integer' } }, required: ['numero'] } },
    { name: 'ouvrir_portail_final', description: 'Ouvre le portail final avec la clé.', inputSchema: { type: 'object', properties: { cle: { type: 'string' } }, required: ['cle'] } },
  ];
  const out = (o, isError) => ({ content: [{ type: 'text', text: typeof o === 'string' ? o : JSON.stringify(o, null, 2) }], ...(isError ? { isError: true } : {}) });
  return {
    get opened() { return opened; },
    handle(msg) {
      if (msg.method === 'tools/list') return { tools };
      if (msg.method !== 'tools/call') throw { code: -32601, message: 'Méthode inconnue' };
      const { name, arguments: a = {} } = msg.params || {};
      const n = a.numero;
      const validN = Number.isInteger(n) && n >= 1 && n <= 5;
      switch (name) {
        case 'lister_chapitres': return out({ chapitres: chapters.map((c) => ({ numero: c.id, annee: c.year, evenement: c.event, debloque: true })) });
        case 'consulter_chapitre': {
          if (!validN) return out('Validation : numero doit être un entier entre 1 et 5.', true);
          const c = chapters[n - 1];
          const o = { numero: n, annee: c.year, evenement: c.event, histoire: c.steps.map((s) => `${s.title} : ${s.text}`) };
          if (n === 5) o.cle_portail_final = code;
          return out(o);
        }
        case 'progression': return out({ chapitre_en_cours: 5, portail_final_ouvert: opened });
        case 'aller_au_chapitre': return validN ? out(`(simulation) Le site irait au chapitre ${n}.`) : out('Validation : numero entre 1 et 5.', true);
        case 'ouvrir_portail_final': {
          const k = String(a.cle || '').trim().toUpperCase();
          if (!/^[A-Z0-9-]{4,16}$/.test(k)) return out('Validation : format attendu MCP-XXXX.', true);
          if (k !== code) return out('Clé refusée. Consultez le chapitre 5.', true);
          opened = true; return out('Clé acceptée. Le portail final s’ouvre !');
        }
        default: throw { code: -32602, message: `Outil inconnu : ${name}` };
      }
    },
  };
}

export function start(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style><div class="mcp">
    <section class="panel">
      <span class="badge"><i></i><span class="state">Recherche du serveur MCP…</span></span>
      <h3>Mission</h3>
      <p>Le dernier portail ne s'ouvre pas à la main : il faut passer par le <strong>Model Context Protocol</strong>, la prise qui relie une IA à un service.</p>
      <ol>
        <li>Listez les outils exposés par le serveur.</li>
        <li>Consultez le chapitre 5 pour y trouver la clé du portail.</li>
        <li>Appelez <code>ouvrir_portail_final</code> avec cette clé.</li>
      </ol>
      <h3>Brancher votre propre IA</h3>
      <p>Lancez le serveur (<code>npm run mcp</code>), puis ajoutez-le à votre client MCP. Avec Claude Code :</p>
      <pre class="cmd">claude mcp add --transport http portails ${PUBLIC_URL}/mcp</pre>
      <p>Demandez ensuite : « Ouvre le portail final du site Les Portails ». Le site réagira tout seul.</p>
    </section>
    <section class="panel term">
      <h3>Client MCP intégré</h3>
      <div class="tools">
        <button type="button" data-q='["tools/list"]'>tools/list</button>
        <button type="button" data-q='["lister_chapitres", {}]'>lister_chapitres</button>
        <button type="button" data-q='["consulter_chapitre", {"numero": 5}]'>consulter_chapitre</button>
        <button type="button" data-q='["progression", {}]'>progression</button>
        <button type="button" data-q='["aller_au_chapitre", {"numero": 1}]'>aller_au_chapitre</button>
        <button type="button" data-q='["ouvrir_portail_final", {"cle": "MCP-"}]'>ouvrir_portail_final</button>
      </div>
      <form>
        <div class="row">
          <select aria-label="Méthode ou outil">
            <option value="tools/list">tools/list</option>
            <option>lister_chapitres</option><option>consulter_chapitre</option><option>progression</option>
            <option>aller_au_chapitre</option><option>ouvrir_portail_final</option>
          </select>
          <input aria-label="Arguments JSON" value="{}" spellcheck="false" />
        </div>
        <button class="send">Envoyer</button>
      </form>
      <div class="log" aria-live="polite"></div>
    </section>
  </div>`;

  const badge = root.querySelector('.badge');
  const stateEl = root.querySelector('.state');
  const log = root.querySelector('.log');
  const select = root.querySelector('select');
  const argsInput = root.querySelector('input');
  let local = null; // simulation si le serveur ne répond pas
  let id = 0, done = false, stopped = false;

  const line = (cls, txt) => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; log.append(d); log.scrollTop = log.scrollHeight; };
  const win = () => { if (done) return; done = true; line('sys', '✦ Le portail final s’ouvre…'); setTimeout(onSuccess, 1200); };

  async function rpc(method, params) {
    const msg = { jsonrpc: '2.0', id: ++id, method, ...(params ? { params } : {}) };
    line('req', `→ ${JSON.stringify(msg)}`);
    if (local) {
      try { return { result: local.handle(msg) }; } catch (e) { return { error: e }; }
    }
    const r = await fetch(MCP_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }, body: JSON.stringify(msg) });
    return r.json();
  }

  async function send(name, args) {
    try {
      const res = name === 'tools/list' ? await rpc('tools/list') : await rpc('tools/call', { name, arguments: args });
      if (res.error) return line('err', `← erreur ${res.error.code} : ${res.error.message}`);
      if (res.result?.tools) return line('res', `← ${res.result.tools.length} outils :\n` + res.result.tools.map((t) => `  • ${t.name} : ${t.description}`).join('\n'));
      const txt = (res.result?.content || []).map((c) => c.text).join('\n');
      line(res.result?.isError ? 'err' : 'res', `← ${txt}`);
      if (local?.opened) win();
      if (name === 'ouvrir_portail_final' && !res.result?.isError && !local) check();
    } catch (e) {
      line('err', `← ${e.message}`);
    }
  }

  root.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    const [name, args] = JSON.parse(b.dataset.q);
    select.value = name; argsInput.value = args ? JSON.stringify(args) : '{}';
    if (name === 'ouvrir_portail_final') { argsInput.focus(); argsInput.setSelectionRange(argsInput.value.length - 2, argsInput.value.length - 2); }
    else send(name, args);
  }));
  root.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    let args;
    try { args = JSON.parse(argsInput.value || '{}'); } catch { return line('err', 'Arguments : JSON invalide.'); }
    if (typeof args !== 'object' || Array.isArray(args) || args === null) return line('err', 'Arguments : un objet JSON est attendu.');
    send(select.value, args);
  });

  async function check() {
    if (local || stopped) return;
    try {
      const r = await fetch(`${API}api/state`);
      if (!r.ok) throw new Error();
      const s = await r.json();
      if (s.finalOpened) win();
    } catch { /* ignore */ }
  }

  // détection du serveur
  (async () => {
    try {
      const r = await fetch(`${API}api/state`);
      if (!r.ok) throw new Error();
      badge.classList.add('on');
      stateEl.textContent = `Serveur MCP connecté · ${PUBLIC_URL}/mcp`;
      line('sys', 'Serveur MCP détecté. Les requêtes partent vraiment vers lui.');
    } catch {
      local = createLocalServer();
      stateEl.textContent = 'Serveur hors ligne · simulation locale';
      line('sys', 'Serveur MCP introuvable : simulation locale activée. Lancez « npm run mcp » pour le vrai serveur.');
    }
  })();
  const poll = setInterval(check, 1500);
  return () => { stopped = true; clearInterval(poll); };
}
