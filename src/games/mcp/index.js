// Défi Cyberg · « IA qu'à demander » : le Terminal MCP du musée.
// Le joueur branche sa propre IA (Claude, Cursor…) sur le serveur MCP du musée
// (server/mcp-server.js), ou utilise le petit client intégré ci-dessous, qui envoie
// de vraies requêtes JSON-RPC au serveur. Objectif : ouvrir la vitrine secrète du hall
// avec le code caché dans les archives de la salle II.
// Sans serveur (site hébergé en statique), une simulation locale reproduit les mêmes outils.
import { API } from '../../bridge.js';
import { createTools, callTool, toolList, newCode } from '../../mcp/core.js';

const CSS = `
.mcp { min-height: 100%; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 18px; padding: 18px; max-width: 1200px; margin: 0 auto; }
@media (max-width: 880px) { .mcp { grid-template-columns: 1fr; } }
.mcp .box { border: 1px solid var(--line); border-radius: 14px; padding: 18px; background: rgba(10,16,22,.88); }
.mcp h3 { font-family: var(--mono); font-size: 1rem; color: var(--accent); margin: 14px 0 8px; }
.mcp h3:first-of-type { margin-top: 0; }
.mcp p, .mcp li { color: #cfd8df; font-size: .92rem; line-height: 1.5; }
.mcp ol { padding-left: 1.2rem; display: grid; gap: 6px; margin: 8px 0 6px; }
.mcp code, .mcp pre { font-family: var(--mono); font-size: .8rem; }
.mcp pre.cmd { position: relative; background: #000; padding: 10px 70px 10px 10px; border-radius: 8px; overflow-x: auto; color: #9ff9ff; margin: 6px 0; white-space: pre-wrap; word-break: break-all; }
.mcp pre.cmd button { position: absolute; top: 6px; right: 6px; font: 600 .72rem var(--mono); padding: 4px 8px; border-radius: 6px; border: 1px solid var(--line); background: #0e1a22; color: var(--ink); cursor: pointer; }
.mcp .tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px; }
.mcp .tabs button { font: 600 .78rem var(--mono); padding: 6px 10px; border-radius: 999px; border: 1px solid var(--line); background: transparent; color: var(--ink); cursor: pointer; }
.mcp .tabs button[aria-selected="true"] { background: var(--accent); color: #05080b; border-color: var(--accent); }
.mcp .badge { display: inline-flex; gap: 6px; align-items: center; font-family: var(--mono); font-size: .78rem; padding: 4px 10px; border-radius: 999px; border: 1px solid var(--line); margin-bottom: 10px; }
.mcp .badge i { width: 8px; height: 8px; border-radius: 50%; background: #ffb347; }
.mcp .badge.on i { background: #4cd964; box-shadow: 0 0 8px #4cd964; }
.mcp .term { display: flex; flex-direction: column; gap: 10px; min-height: 480px; }
.mcp .tools { display: flex; flex-wrap: wrap; gap: 6px; }
.mcp .tools button { font-family: var(--mono); font-size: .76rem; padding: 6px 10px; border-radius: 8px; border: 1px solid var(--line); background: #0e1a22; color: var(--ink); cursor: pointer; }
.mcp .tools button.act { border-color: #ffb347; }
.mcp .tools button:hover, .mcp .tools button:focus-visible { border-color: var(--accent); outline: none; }
.mcp form { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
.mcp select, .mcp input { font-family: var(--mono); font-size: .85rem; padding: 9px 10px; border-radius: 8px; border: 1px solid var(--line); background: #05080b; color: var(--ink); min-width: 0; }
.mcp form .row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
.mcp .send { padding: 9px 16px; border-radius: 8px; border: 1px solid var(--accent); background: var(--accent); color: #05080b; font-weight: 600; cursor: pointer; }
.mcp .log { flex: 1; min-height: 260px; max-height: 52vh; overflow: auto; background: #020405; border-radius: 10px; padding: 12px; font-family: var(--mono); font-size: .78rem; line-height: 1.45; }
.mcp .log .req { color: #7d8b96; } .mcp .log .res { color: #9ff9ff; white-space: pre-wrap; word-break: break-word; } .mcp .log .err { color: #ff8a8a; white-space: pre-wrap; }
.mcp .log .sys { color: #ffe08a; }
`;

// exemples d'appels proposés en un clic (le code de la vitrine reste à trouver)
const EXAMPLES = [
  ['tools/list', null],
  ['lister_salles', {}],
  ['consulter_salle', { numero: 2 }],
  ['progression', {}],
  ['lister_visiteurs', {}],
  ['interroger_visiteur', { nom: 'Gérard' }],
  ['teleporter', { numero: 1 }],
  ['faire_parler', { nom: 'Aïda', message: 'Bonjour depuis mon IA !' }],
  ['ouvrir_vitrine_secrete', { code: 'IA-' }],
];
const ACTS = ['teleporter', 'faire_parler', 'ouvrir_vitrine_secrete'];

const configs = (url) => ({
  'Claude Code': { hint: 'Dans un terminal :', code: `claude mcp add --transport http musee ${url}` },
  Cursor: { hint: 'Dans ~/.cursor/mcp.json (ou Paramètres → MCP → Add new server) :', code: JSON.stringify({ mcpServers: { musee: { url } } }, null, 2) },
  'Claude Desktop': { hint: 'Paramètres → Développeur → Modifier la config (claude_desktop_config.json), puis redémarrer Claude Desktop. Node.js doit être installé :', code: JSON.stringify({ mcpServers: { musee: { command: 'npx', args: ['-y', 'mcp-remote', url, ...(url.startsWith('http://') && !/\/\/(localhost|127\.0\.0\.1)/.test(url) ? ['--allow-http'] : [])] } } }, null, 2) },
  'VS Code': { hint: 'Dans .vscode/mcp.json, puis Agent Copilot :', code: JSON.stringify({ servers: { musee: { type: 'http', url } } }, null, 2) },
});

export function start(root, { onSuccess, progress = {}, mcpUrl } = {}) {
  const url = mcpUrl || new URL(`${API}mcp`, location.href).href;
  const C = configs(url);
  root.innerHTML = `<style>${CSS}</style><div class="mcp">
    <section class="box">
      <span class="badge"><i></i><span class="state">Recherche du serveur MCP…</span></span>
      <h3>Mission</h3>
      <p>La vitrine secrète du grand hall ne s'ouvre pas à la main : seule une IA branchée au musée par le <strong>Model Context Protocol</strong> peut le faire.</p>
      <ol>
        <li>Branchez votre IA sur le serveur du musée (ou utilisez le terminal à droite).</li>
        <li>Demandez-lui de fouiller les archives de la salle II pour trouver le code.</li>
        <li>Demandez-lui d'ouvrir la vitrine secrète avec ce code.</li>
      </ol>
      <h3>Brancher votre IA</h3>
      <p>Adresse du serveur : <code>${url}</code></p>
      <div class="tabs" role="tablist">${Object.keys(C).map((k, i) => `<button type="button" role="tab" aria-selected="${i === 0}" data-tab="${k}">${k}</button>`).join('')}</div>
      <p class="hint"></p>
      <pre class="cmd"><span class="code"></span><button type="button" class="copy">Copier</button></pre>
      <p>Puis demandez-lui en français : <em>« Ouvre la vitrine secrète du musée »</em>, <em>« Fais dire bonjour à Gérard »</em> ou <em>« Emmène-moi dans la salle I »</em>. Le site réagit tout seul.</p>
    </section>
    <section class="box term">
      <h3>Terminal MCP intégré</h3>
      <div class="tools">${EXAMPLES.map(([n, a]) => `<button type="button" class="${ACTS.includes(n) ? 'act' : ''}" data-q='${JSON.stringify([n, a]).replace(/'/g, '&#39;')}'>${n}</button>`).join('')}</div>
      <form>
        <div class="row">
          <select aria-label="Méthode ou outil">${EXAMPLES.map(([n]) => `<option>${n}</option>`).join('')}</select>
          <input aria-label="Arguments JSON" value="{}" spellcheck="false" />
        </div>
        <button class="send">Envoyer</button>
      </form>
      <div class="log" aria-live="polite"></div>
    </section>
  </div>`;

  const $ = (q) => root.querySelector(q);
  const badge = $('.badge'), stateEl = $('.state'), log = $('.log'), select = $('select'), argsInput = $('input');
  const showTab = (k) => {
    root.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === k)));
    $('.hint').textContent = C[k].hint; $('.code').textContent = C[k].code;
  };
  root.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => showTab(b.dataset.tab)));
  showTab(Object.keys(C)[0]);
  $('.copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('.code').textContent); $('.copy').textContent = 'Copié'; setTimeout(() => { $('.copy').textContent = 'Copier'; }, 1500); } catch { /* ignore */ } });

  let local = null; // simulation si le serveur ne répond pas
  let id = 0, done = false, stopped = false;
  const line = (cls, txt) => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; log.append(d); log.scrollTop = log.scrollHeight; };
  const win = () => { if (done || stopped) return; done = true; line('sys', '✦ La vitrine secrète s’ouvre dans le grand hall…'); setTimeout(onSuccess, 1200); };

  async function rpc(method, params) {
    const msg = { jsonrpc: '2.0', id: ++id, method, ...(params ? { params } : {}) };
    line('req', `→ ${JSON.stringify(msg)}`);
    if (local) {
      if (method === 'tools/list') return { result: { tools: toolList(local.tools) } };
      const out = callTool(local.tools, params.name, params.arguments);
      for (const c of local.state.commands.splice(0)) {
        if (c.type === 'say') line('sys', `(simulation) ${c.name} affiche une bulle : « ${c.text} »`);
        if (c.type === 'goto') line('sys', `(simulation) Le site emmènerait le visiteur vers la salle ${c.room}.`);
      }
      return out;
    }
    const r = await fetch(`${API}mcp`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' }, body: JSON.stringify(msg) });
    return r.json();
  }

  async function send(name, args) {
    try {
      const res = name === 'tools/list' ? await rpc('tools/list') : await rpc('tools/call', { name, arguments: args });
      if (res.error) return line('err', `← erreur ${res.error.code} : ${res.error.message}`);
      if (res.result?.tools) return line('res', `← ${res.result.tools.length} outils :\n` + res.result.tools.map((t) => `  • ${t.name}${ACTS.includes(t.name) ? ' (agit sur le site)' : ''} : ${t.description}`).join('\n'));
      const txt = (res.result?.content || []).map((c) => c.text).join('\n');
      line(res.result?.isError ? 'err' : 'res', `← ${txt}`);
      if (local?.state.progress.cyberg) win();
      else if (name === 'ouvrir_vitrine_secrete' && !res.result?.isError) check();
    } catch (e) {
      line('err', `← ${e.message}`);
    }
  }

  root.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
    const [name, args] = JSON.parse(b.dataset.q);
    select.value = name; argsInput.value = args ? JSON.stringify(args) : '{}';
    if (name === 'ouvrir_vitrine_secrete') { argsInput.focus(); argsInput.setSelectionRange(argsInput.value.length - 2, argsInput.value.length - 2); }
    else send(name, args);
  }));
  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    let args;
    try { args = JSON.parse(argsInput.value || '{}'); } catch { return line('err', 'Arguments : JSON invalide.'); }
    if (typeof args !== 'object' || Array.isArray(args) || args === null) return line('err', 'Arguments : un objet JSON est attendu.');
    send(select.value, args);
  });

  async function check() {
    if (local || stopped) return;
    try {
      const r = await fetch(`${API}api/state`, { cache: 'no-store' });
      if (!r.ok) throw new Error();
      if ((await r.json()).cyberg) win();
    } catch { /* ignore */ }
  }

  // détection du serveur
  (async () => {
    try {
      const r = await fetch(`${API}api/state`, { cache: 'no-store' });
      if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw new Error();
      badge.classList.add('on');
      stateEl.textContent = 'Serveur MCP du musée connecté';
      line('sys', 'Serveur MCP détecté : les requêtes partent vraiment vers lui, et votre propre IA peut s\'y brancher.');
    } catch {
      const state = { progress: { reached: progress.reached || 0, finished: !!progress.finished, keys: progress.keys || 0, mode: 'hall', room: -1, cyberg: false }, secret: newCode((n) => Math.floor(Math.random() * n)), attempts: [], says: [], commands: [] };
      local = { state, tools: createTools(state) };
      stateEl.textContent = 'Serveur hors ligne · simulation locale';
      line('sys', 'Serveur MCP introuvable : simulation locale activée. Lancez « npm start » (ou « npm run mcp ») pour le vrai serveur et pouvoir y brancher votre IA.');
    }
  })();
  const poll = setInterval(check, 1500);
  return () => { stopped = true; clearInterval(poll); };
}
