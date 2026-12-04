// Défi Cyberg · « IA qu'à demander » : le Terminal MCP du musée. Rien à configurer :
// - à gauche, on parle à Aïda, l'IA du musée, déjà branchée en client MCP sur le serveur du musée ;
//   chacun de ses appels d'outils MCP s'affiche dans le terminal ;
// - à droite, un client MCP intégré envoie de vraies requêtes JSON-RPC au serveur (/mcp).
// Objectif : ouvrir la vitrine secrète du hall avec le code caché dans les archives de la salle II.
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
.mcp .aida-log { display: grid; gap: 6px; max-height: 30vh; overflow: auto; margin: 8px 0; }
.mcp .aida-log p { margin: 0; padding: 8px 12px; border-radius: 12px; font-size: .88rem; max-width: 92%; }
.mcp .aida-log .me { justify-self: end; background: rgba(255,210,122,.14); }
.mcp .aida-log .npc { justify-self: start; background: rgba(159,249,255,.1); border: 1px solid var(--line); }
.mcp .aida-log .wait { opacity: .65; font-style: italic; }
.mcp form.aida { margin-bottom: 8px; }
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

export function start(root, { onSuccess, progress = {}, mcpUrl } = {}) {
  void mcpUrl;
  root.innerHTML = `<style>${CSS}</style><div class="mcp">
    <section class="box">
      <span class="badge"><i></i><span class="state">Recherche du serveur MCP…</span></span>
      <h3>Mission</h3>
      <p>La vitrine secrète du grand hall ne s'ouvre pas à la main : seule une IA branchée au musée par le <strong>Model Context Protocol</strong> peut le faire.</p>
      <ol>
        <li>Demandez à Aïda d'ouvrir la vitrine : elle fouillera elle-même les archives par MCP.</li>
        <li>Ou faites-le vous-même avec le terminal : <code>consulter_salle</code> numéro 2, puis <code>ouvrir_vitrine_secrete</code> avec le code.</li>
      </ol>
      <h3>Demander à Aïda</h3>
      <p>Aïda est l'IA du musée : elle est déjà branchée sur le serveur MCP. Écrivez-lui en français, ses appels d'outils MCP s'affichent dans le terminal.</p>
      <div class="aida-log" aria-live="polite"></div>
      <form class="aida"><input aria-label="Message pour Aïda" maxlength="300" placeholder="Ex. : « Ouvre la vitrine secrète du musée »" autocomplete="off" /><button class="send">Envoyer</button></form>
      <div class="tools aida-ex">${['Ouvre la vitrine secrète du musée', 'Fais dire bonjour à Gérard', 'Que contiennent les archives de la salle II ?'].map((q) => `<button type="button" data-ask="${q}">${q}</button>`).join('')}</div>
    </section>
    <section class="box term">
      <h3>Terminal MCP intégré</h3>
      <div class="tools">${EXAMPLES.map(([n, a]) => `<button type="button" class="${ACTS.includes(n) ? 'act' : ''}" data-q='${JSON.stringify([n, a]).replace(/'/g, '&#39;')}'>${n}</button>`).join('')}</div>
      <form class="rpc">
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
  const badge = $('.badge'), stateEl = $('.state'), log = $('.log'), select = $('select'), argsInput = $('form.rpc input');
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
  $('form.rpc').addEventListener('submit', (e) => {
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

  // conversation avec Aïda (client MCP côté serveur)
  const aidaLog = $('.aida-log'), aidaInput = $('form.aida input');
  const say = (who, txt) => { const d = document.createElement('p'); d.className = who; d.textContent = txt; aidaLog.append(d); aidaLog.scrollTop = aidaLog.scrollHeight; };
  const history = []; let asking = false;
  async function ask(text) {
    text = text.trim().slice(0, 300);
    if (!text || asking) return;
    asking = true; aidaInput.value = ''; say('me', text); say('wait', 'Aïda réfléchit…');
    try {
      const r = await fetch(`${API}api/npc-chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Aïda', message: text, history: history.slice(-8) }) });
      const data = await r.json().catch(() => ({}));
      aidaLog.querySelector('.wait')?.remove();
      for (const t of data.trace || []) { line('req', `→ (Aïda) tools/call ${t.tool} ${t.args}`); line(t.ok ? 'res' : 'err', `← ${t.result}`); }
      if (data.reply) { say('npc', data.reply); history.push({ role: 'user', text }, { role: 'assistant', text: String(data.reply).slice(0, 600) }); }
      else say('wait', r.status === 503 ? `Aïda n'a pas d'IA sur ce serveur (${data.detail || 'aucune clé'}). Utilisez le terminal à droite.` : `Aïda n'a pas pu répondre${data.detail ? ` : ${data.detail}` : ''}.`);
      check();
    } catch { aidaLog.querySelector('.wait')?.remove(); say('wait', 'Serveur du musée injoignable : utilisez le terminal (simulation).'); }
    asking = false;
  }
  $('form.aida').addEventListener('submit', (e) => { e.preventDefault(); ask(aidaInput.value); });
  root.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => ask(b.dataset.ask)));

  // détection du serveur
  (async () => {
    try {
      const r = await fetch(`${API}api/state`, { cache: 'no-store' });
      if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw new Error();
      badge.classList.add('on');
      stateEl.textContent = 'Serveur MCP du musée connecté';
      line('sys', 'Serveur MCP détecté : les requêtes partent vraiment vers lui.');
    } catch {
      const state = { progress: { reached: progress.reached || 0, finished: !!progress.finished, keys: progress.keys || 0, mode: 'hall', room: -1, cyberg: false }, secret: newCode((n) => Math.floor(Math.random() * n)), attempts: [], says: [], commands: [] };
      local = { state, tools: createTools(state) };
      stateEl.textContent = 'Serveur hors ligne · simulation locale';
      line('sys', 'Serveur MCP introuvable : simulation locale activée (Aïda ne peut pas répondre sans le serveur).');
    }
  })();
  const poll = setInterval(check, 1500);
  return () => { stopped = true; clearInterval(poll); };
}
