import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { chapters } from './chapters/chapters.js';
import { createPortal } from './world/portals.js';
import { createObject } from './world/objects.js';
import { createEnvironment, eras, TREE_SPOTS } from './world/environment.js';
import { createCrowd } from './world/npcs.js';
import { HALL_NPCS, HALL_SPOTS, EXT_NPCS, EXT_SPOTS, WORLD_NPCS, WORLD_SPOTS, AMBIENT_CHAT } from './world/dialogues.js';
import { createHall, createSecretVitrine, createDoorFrame, DOOR_ANGLES, HALL_R } from './world/hall.js';
import { createWorld } from './worlds/index.js';
import { loadSky } from './world/assets.js';
import { games } from './games/index.js';
import { loadProgress, saveProgress } from './progress.js';
import { startBridge, pushProgress, API } from './bridge.js';
import { createQuality } from './quality.js';
import { createPlayer } from './player.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

/* ---------- Écran de chargement (index.html) : progression réelle des textures et du ciel ---------- */
const loaderUi = window.__loader;
loaderUi?.set(35, 'Construction du musée…');
performance.mark('musee:code');
let assetsBusy = false;
THREE.DefaultLoadingManager.onStart = () => { assetsBusy = true; };
THREE.DefaultLoadingManager.onLoad = () => { assetsBusy = false; };
THREE.DefaultLoadingManager.onProgress = (url, loaded, total) => {
  assetsBusy = loaded < total;
  loaderUi?.set(35 + 50 * (loaded / Math.max(1, total)), /\.hdr$/.test(url) ? 'Lever du soleil sur le musée…' : 'Pose des sols et des pelouses…');
};

// Piédestal de musée avec son cartel (plaque descriptive)
function createPedestal(c, roman, top) {
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: 0xeeeae2, roughness: 0.45 });
  const h = top + 1.95;
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.25, h - 0.1, 1.25), white);
  body.position.y = -1.95 + (h - 0.1) / 2; g.add(body);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.1, 1.45), white);
  slab.position.y = top - 0.05; g.add(slab);
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 1.45), new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.6 }));
  plinth.position.y = -1.88; g.add(plinth);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 220;
  const x = cv.getContext('2d');
  x.fillStyle = '#b8955a'; x.fillRect(0, 0, 512, 220);
  x.fillStyle = '#d9bb84'; x.fillRect(8, 8, 496, 204);
  x.fillStyle = '#2a1e0f'; x.textAlign = 'center';
  x.font = '600 30px Cinzel, serif'; x.fillText(`SALLE ${roman} · ${c.year}`, 256, 70);
  x.font = '500 30px Inter, sans-serif';
  const words = c.event.split(' '); let line = '', y = 130;
  for (const w of words) { if (x.measureText(line + w).width > 440) { x.fillText(line.trim(), 256, y); line = ''; y += 38; } line += w + ' '; }
  x.fillText(line.trim(), 256, y);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.39), new THREE.MeshStandardMaterial({ map: tex, metalness: 0.6, roughness: 0.35 }));
  plaque.position.set(0, top - 0.45, 0.63); g.add(plaque);
  return g;
}

/* ---------- Rendu ---------- */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1400);
const globalHemi = new THREE.HemisphereLight(0x9fb3c8, 0x1a140f, 0.7);
scene.add(globalHemi);

let composer = null, bloom = null;
function ensureComposer() {
  if (composer) return;
  const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.3, 0.5, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
}
let bloomStrength = 0.1;
const setBloom = (v) => { bloomStrength = v; if (bloom) bloom.strength = v; };

/* ---------- État ---------- */
const ui = document.getElementById('scroll');
const flash = document.getElementById('flash');
const progressNav = document.getElementById('progress');
const keysEl = document.getElementById('keys');
const promptEl = document.getElementById('prompt');
const qualityBtn = document.getElementById('quality');
let progress = loadProgress();
let stage = null; // { mode, index, group, world, interact[], update(t, dt), rebuild() }
let busy = false;
const player = createPlayer(camera, canvas);
if (import.meta.env.DEV) window.__game = { player, camera, renderer, get stage() { return stage; } };

const Q = createQuality(renderer, (s, name) => {
  qualityBtn.textContent = `Qualité : ${s.label}`;
  qualityBtn.title = 'Changer la qualité graphique (automatique au départ)';
  if (s.bloom) ensureComposer();
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(window.innerWidth, window.innerHeight); }
  void name;
});
qualityBtn.addEventListener('click', () => { Q.cycle(); if (stage?.rebuild) transition(stage.rebuild, DEST.quality()); });

function disposeTree(obj) {
  obj.traverse((o) => {
    o.geometry?.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    // on libère les textures, mais pas les matériaux : leurs shaders compilés restent en mémoire,
    // et revenir dans une salle déjà visitée (le grand hall surtout) ne les recompile pas
    mats.forEach((m) => { if (m.map && !m.map.userData.shared) m.map.dispose(); });
  });
}

let sky = null;
loadSky(renderer, Q.name === 'haute').then((s) => { sky = s; if (s && stage?.mode === 'exterior') { scene.environment = s.environment; scene.background = s.background; scene.backgroundIntensity = 0.9; } });

function renderNav() {
  progressNav.innerHTML = '';
  chapters.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = ROMAN[i];
    const unlocked = i <= progress.reached || progress.finished;
    b.disabled = !unlocked;
    b.title = unlocked ? `Salle ${ROMAN[i]} · ${c.year} · ${c.event}` : 'Salle verrouillée';
    if (i < progress.reached || progress.finished) b.classList.add('done');
    if (stage && stage.mode === 'world' && stage.index === i) b.classList.add('current');
    b.addEventListener('click', () => unlocked && transition(() => showWorld(i), DEST.world(i)));
    progressNav.append(b);
  });
}

/* ---------- Transitions ---------- */
/* ---------- Écran de passage (porte, retour au hall…) : nom de la destination, progression, anecdote ---------- */
const HALL_FACTS = [
  'Le grand hall relie les cinq époques : chaque porte ne s’ouvre qu’avec la clé du défi précédent.',
  'Parlez aux visiteurs avec E : certains connaissent des secrets du musée.',
  'Aïda, l’IA du musée, garde une vitrine secrète près de la borne des défis.',
];
const EXT_FACTS = [
  'Le musée a été imaginé en 2046 pour se souvenir des inventions qui ont changé nos vies.',
  'Astuce : Maj pour courir, E pour interagir, Échap pour libérer la souris.',
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const DEST = {
  hall: () => ({ kicker: 'Musée des réussites', title: 'Le grand hall', fact: pick(HALL_FACTS) }),
  ext: () => ({ kicker: 'Retour de 2046', title: 'Devant le musée', fact: pick(EXT_FACTS) }),
  world: (i) => { const c = chapters[i]; const st = pick(c.steps); return { kicker: `Salle ${ROMAN[i]} · ${c.year}`, title: c.event, fact: `<b>${st.year}</b>${st.text}` }; },
  quality: () => ({ kicker: 'Réglages', title: `Qualité ${Q.s.label.toLowerCase()}`, fact: 'Plus la qualité est haute, plus il y a d’ombres, d’herbe et d’arbres détaillés.' }),
};
const travel = document.createElement('div');
travel.id = 'travel'; travel.setAttribute('role', 'status'); travel.setAttribute('aria-live', 'polite'); travel.hidden = true;
travel.innerHTML = `<div class="tv-box"><div class="tv-logo" aria-hidden="true"><i></i><i></i></div><p class="tv-kicker"></p><h2 class="tv-title"></h2>
  <div class="tv-bar"><i></i></div><div class="tv-step"><span class="tv-label"></span><span class="tv-pct"></span></div><p class="tv-fact"></p></div>`;
document.body.append(travel);
const tv = (q) => travel.querySelector(q);
function travelStep(p, text) { tv('.tv-bar i').style.width = `${p}%`; tv('.tv-pct').textContent = `${Math.round(p)} %`; if (text) tv('.tv-label').textContent = text; }
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function settleScene(from, to) {
  // textures encore en téléchargement, puis compilation des shaders et un premier rendu caché
  const t0 = performance.now();
  while (assetsBusy && performance.now() - t0 < 10000) { travelStep(from + (to - from) * 0.4 * Math.min(1, (performance.now() - t0) / 3000), 'Chargement des textures…'); await wait(80); }
  travelStep(from + (to - from) * 0.5, 'Préparation des lumières…'); await frame();
  try { await Promise.race([renderer.compileAsync(scene, camera), wait(6000)]); } catch { /* ignore */ }
  travelStep(to, 'Presque prêt…'); await frame();
  renderer.render(scene, camera); // envoie les textures à la carte graphique pendant que l'écran est caché
}

let covered = false;
async function transition(fn, dest = DEST.hall()) {
  if (busy) return;
  busy = true;
  player.enabled = false;
  const t0 = performance.now();
  tv('.tv-kicker').textContent = dest.kicker; tv('.tv-title').textContent = dest.title;
  tv('.tv-fact').innerHTML = dest.fact.includes('<b>') ? dest.fact : esc(dest.fact);
  travelStep(0, 'Ouverture de la porte…');
  travel.hidden = false; travel.classList.remove('out');
  await frame(); travel.classList.add('in');
  await wait(260); // fondu au noir visible avant le gros calcul
  covered = true; // écran couvert : on arrête de dessiner la scène derrière
  closeGame(true);
  closePanel();
  travelStep(15, 'Construction de la salle…'); await frame(); await frame();
  performance.mark('passage:debut');
  fn();
  performance.mark('passage:scene');
  travelStep(45); await frame();
  await settleScene(45, 95);
  performance.mark('passage:pret');
  travelStep(100, 'Bienvenue !');
  await wait(Math.max(120, 700 - (performance.now() - t0))); // pas de clignotement si tout va très vite
  covered = false;
  travel.classList.add('out'); travel.classList.remove('in');
  await wait(350);
  travel.hidden = true;
  busy = false;
  player.enabled = true;
}

const syncServer = () => pushProgress({ reached: progress.reached, finished: !!progress.finished, keys: progress.keys, cyberg: !!progress.cyberg, mode: stage?.mode || 'exterior', room: stage?.mode === 'world' ? stage.index : -1 });
const MCP_PUBLIC = (() => { try { return new URL(`${API}mcp`, location.href).href; } catch { return '/mcp'; } })();
function swapStage(next) {
  if (stage) { scene.remove(stage.group); stage.dispose?.(); disposeTree(stage.group); }
  stage = next;
  scene.add(stage.group);
  Q.resetGrace();
  renderNav();
  syncServer();
}

/* ---------- Interactions (touche E ou clic) ---------- */
let current = null;
const tmp = new THREE.Vector3();
function updatePrompt() {
  current = null;
  if (!stage?.interact || !player.enabled) { promptEl.hidden = true; return; }
  const f = player.forward();
  let best = Infinity;
  for (const it of stage.interact) {
    tmp.set(it.pos.x - player.pos.x, 0, it.pos.z - player.pos.z);
    const d = tmp.length();
    if (d > it.r) continue;
    const facing = d < 1.2 || tmp.normalize().dot(f) > 0.35;
    if (facing && d < best) { best = d; current = it; }
  }
  const label = current?.label();
  if (!label) { current = null; promptEl.hidden = true; return; }
  promptEl.hidden = false;
  promptEl.innerHTML = `<kbd>E</kbd> ${label}`;
  promptEl.classList.toggle('disabled', !!current.locked?.());
}
player.onAct = () => { if (!busy && current && !current.locked?.()) current.act(); };
promptEl.addEventListener('click', () => player.onAct());

/* ---------- Panneau (histoire, borne des défis, fin) ---------- */
let panel = null;
let panelClose = null;
function openPanel(html, wire, onClose) {
  closePanel();
  panelClose = onClose || null;
  player.enabled = false;
  panel = document.createElement('section');
  panel.className = 'panel';
  panel.setAttribute('role', 'dialog');
  panel.innerHTML = `<div class="panel-card">${html}<button type="button" class="panel-x" aria-label="Fermer">✕</button></div>`;
  ui.append(panel);
  panel.querySelector('.panel-x').onclick = () => closePanel(true);
  wire?.(panel);
  panel.querySelector('.cta, .q, button')?.focus({ preventScroll: true }); panel.querySelector('.panel-card').scrollTop = 0;
}
function closePanel(resume) {
  if (!panel) return;
  panel.remove(); panel = null;
  const f = panelClose; panelClose = null; f?.();
  if (resume) player.enabled = true;
}
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel) closePanel(true); });

function storyPanel(i) {
  const c = chapters[i];
  openPanel(`
    <p class="kicker">Salle ${ROMAN[i]} · ${c.year}</p>
    <h2>${c.event}</h2>
    <div class="story">${c.steps.map((s) => `<article class="card"><p class="year">${s.year}</p><h3>${s.title}</h3><p>${s.text}</p></article>`).join('')}</div>
    <div class="panel-actions"><button type="button" class="cta" data-play>🎮 Relever le défi · ${c.challenge}</button></div>`,
  (p) => { p.querySelector('[data-play]').onclick = () => { closePanel(); openGame(i); }; });
}
/* ---------- Conversation avec un visiteur ---------- */
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
let npcAi = false; // vrai si le serveur a une IA qui marche : les visiteurs répondent librement
let npcCheck = 0;
let npcWhy = ''; // pourquoi l'IA est coupée (affiché en bas des dialogues écrits)
function checkNpcAi() {
  if (Date.now() - npcCheck < 8000) return Promise.resolve(npcAi);
  npcCheck = Date.now();
  return fetch(`${API}api/state`, { cache: 'no-store' })
    .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
    .then((d) => { npcAi = !!d.npcAi; npcWhy = d.npcProblem || ''; return npcAi; })
    .catch(() => { npcAi = false; npcWhy = 'le serveur du musée ne répond pas (lancez npm start ou npm run dev)'; return false; });
}
const IA_STATUS = `${API}api/ia-status`;
checkNpcAi();

function aiTalk(n) {
  const d = n.def;
  n.aiHistory ||= [];
  let open = true, fails = 0;
  const quick = d.talk.start.choices.map(([label]) => label).filter((l) => !l.startsWith('Ouvrir'));
  openPanel(`
    <p class="kicker">${esc(d.role || 'Visiteur')} · IA</p>
    <h2>${esc(d.name)}</h2>
    <div class="chat-log" aria-live="polite"></div>
    <div class="chat-quick">${quick.map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}${d.talk.start.choices.some(([, nx]) => nx === '@terminal') ? '<button type="button" data-term>Ouvrir le Terminal MCP</button>' : ''}<button type="button" data-written>Questions écrites</button></div>
    <form class="chat-form"><input type="text" maxlength="300" placeholder="Écrivez à ${esc(d.name)}… (Échap pour fermer)" aria-label="Votre message" autocomplete="off" /><button type="submit" class="q">Envoyer</button></form>`,
  (p) => {
    const log = p.querySelector('.chat-log'), input = p.querySelector('input'), form = p.querySelector('form'), sendBtn = form.querySelector('button');
    const add = (who, text) => { const el = document.createElement('p'); el.className = `msg ${who}`; el.textContent = text; log.append(el); log.scrollTop = log.scrollHeight; return el; };
    if (!n.aiHistory.length) add('npc', typeof d.talk.start.text === 'function' ? d.talk.start.text({ progress, chapters, roman: ROMAN, next: Math.max(0, guideDoor()), mcpUrl: MCP_PUBLIC }) : d.talk.start.text);
    for (const h of n.aiHistory) add(h.role === 'user' ? 'me' : 'npc', h.text);
    let busyChat = false;
    const setBusy = (v) => { busyChat = v; sendBtn.disabled = v; p.querySelectorAll('[data-q]').forEach((b) => { b.disabled = v; }); };
    const written = () => { if (!open) return; npcAi = false; npcCheck = Date.now(); talkPanel(n, true); };
    const ask = async (text) => {
      text = text.trim().slice(0, 300);
      if (!text || busyChat) return;
      setBusy(true); input.value = '';
      add('me', text);
      const wait = add('npc wait', `${d.name} réfléchit`);
      let dots = 0; const anim = setInterval(() => { wait.textContent = `${d.name} réfléchit${'.'.repeat(1 + (dots++ % 3))}`; }, 400);
      const ctrl = new AbortController(); const tmo = setTimeout(() => ctrl.abort(), 60000);
      let r = null, data = {};
      try {
        r = await fetch(`${API}api/npc-chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: d.name, message: text, history: n.aiHistory.slice(-12) }), signal: ctrl.signal });
        data = await r.json().catch(() => ({}));
      } catch { /* serveur arrêté ou délai dépassé */ }
      clearTimeout(tmo); clearInterval(anim); wait.remove();
      if (!open) return;
      if (r?.ok && data.reply) {
        fails = 0;
        for (const t of data.trace || []) add('tool', `⚙ MCP · ${t.tool}(${t.args === '{}' ? '' : t.args}) ${t.ok ? '✓' : '✗'}`);
        add('npc', data.reply);
        n.aiHistory.push({ role: 'user', text }, { role: 'assistant', text: String(data.reply).slice(0, 600) });
        for (const a of data.actions || []) {
          if (a.type === 'goto') { setTimeout(() => { if (open) closePanel(true); aiGoto(a.room); }, 1600); }
          else if (a.type === 'say') aiSay(a.name, a.text);
          else if (a.type === 'vitrine') aiVitrine();
        }
      } else if (r?.status === 429 && data.reply) {
        add('npc wait', data.reply);
      } else if (!r || r.status === 503 || (!r.ok && !data.error)) {
        npcWhy = r?.status === 503 ? (data.detail || 'IA non configurée sur le serveur') : 'le serveur du musée ne répond pas (lancez npm start ou npm run dev)';
        add('npc wait', r?.status === 503 ? `(${d.name} n'a pas d'IA sur ce serveur : on passe aux questions écrites.)` : '(Le serveur du musée ne répond pas : on passe aux questions écrites.)');
        setBusy(false); setTimeout(written, 1600); return;
      } else {
        fails++;
        add('npc wait', `(${d.name} n'a pas pu répondre${data.detail ? ` : ${data.detail}` : ''}. Réessayez, ou choisissez « Questions écrites ».)`);
        if (fails >= 2) { setBusy(false); setTimeout(written, 2200); return; }
      }
      setBusy(false); input.focus({ preventScroll: true });
    };
    form.addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
    p.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => ask(b.dataset.q); });
    p.querySelector('[data-written]').onclick = written;
    p.querySelector('[data-term]')?.addEventListener('click', () => { closePanel(); openTerminal(); });
    setTimeout(() => input.focus({ preventScroll: true }), 50);
  }, () => { open = false; n.talking = false; });
  n.talking = true;
}
function talkPanel(n, forceWritten) {
  const d = n.def;
  if (!forceWritten) {
    if (npcAi) return aiTalk(n);
    // le serveur a peut-être été lancé après le site : on revérifie en arrière-plan
    checkNpcAi(); // prise en compte à la prochaine conversation
  }
  n.talking = true;
  const ctx = { progress, chapters, roman: ROMAN, next: Math.max(0, guideDoor()), mcpUrl: MCP_PUBLIC };
  const render = (id) => {
    const node = d.talk[id];
    const text = typeof node.text === 'function' ? node.text(ctx) : node.text;
    const choices = [...node.choices, ['Au revoir', null]];
    openPanel(`
      <p class="kicker">${esc(d.role || 'Visiteur')}</p>
      <h2>${esc(d.name)}</h2>
      <p class="talk-text" aria-live="polite">${esc(text)}</p>
      <div class="talk-choices">${choices.map(([label], k) => `<button type="button" class="${k === choices.length - 1 ? 'bye' : 'q'}" data-c="${k}"><kbd>${k + 1}</kbd> ${esc(label)}</button>`).join('')}</div>
      ${npcWhy ? `<p class="talk-ia">Réponses libres par IA désactivées : ${esc(npcWhy)}. <a href="${IA_STATUS}" target="_blank" rel="noopener">Voir le diagnostic</a></p>` : ''}`,
    (p) => {
      p.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { const nx = choices[Number(b.dataset.c)][1]; if (nx === '@terminal') { closePanel(); openTerminal(); } else if (nx) render(nx); else closePanel(true); }; });
      p.onkeydown = (e) => { if (e.target.tagName === 'INPUT') return; const k = Number(e.key); if (k >= 1 && k <= choices.length) { e.preventDefault(); p.querySelector(`[data-c="${k - 1}"]`).click(); } };
      p.tabIndex = -1;
    }, () => { n.talking = false; });
    n.talking = true;
  };
  render('start');
}
function addCrowd(group, world, interact, defs, opts) {
  const crowd = createCrowd(defs, { shadows: Q.s.shadows && Q.name === 'haute', seed: 7, obstacles: world.colliders, ...opts });
  group.add(crowd.group);
  world.colliders.push(...crowd.colliders);
  for (const n of crowd.list) {
    if (!n.def.talk) continue;
    interact.push({ pos: n.pos, r: 2.2, label: () => `Parler à ${n.def.name}`, act: () => talkPanel(n) });
  }
  return crowd;
}
// figurants sans dialogue : peu nombreux en qualité basse pour aller vite
const extraVisitors = (base) => Math.round(base * (Q.name === 'basse' ? 0.2 : Q.name === 'moyenne' ? 0.6 : 1));

function kioskPanel() {
  openPanel(`
    <p class="kicker">Borne des défis</p>
    <h2>Choisissez un mini-jeu</h2>
    <p class="muted">Les défis des salles déjà ouvertes peuvent être rejoués ici.</p>
    <ul class="kiosk">${chapters.map((c, i) => { const ok = i <= progress.reached || progress.finished; return `<li class="${ok ? '' : 'off'}"><span><b>Salle ${ROMAN[i]} · ${c.year}</b>${c.event}<small>${c.challenge}</small></span><button type="button" data-g="${i}" ${ok ? '' : 'disabled'}>${ok ? 'Jouer' : '🔒'}</button></li>`; }).join('')}</ul>`,
  (p) => p.querySelectorAll('[data-g]').forEach((b) => { b.onclick = () => { closePanel(); openGame(Number(b.dataset.g)); }; }));
}
function finalePanel() {
  openPanel(`
    <p class="kicker">Fin de la visite</p>
    <h2>Le musée vous remercie</h2>
    <p class="muted">Des premiers écrans tactiles jusqu'à 2046, vous avez ouvert toutes les salles. À vous de construire la suite.</p>
    <ul class="recap">${chapters.map((c) => `<li><b>${c.year}</b><span>${c.event}</span></li>`).join('')}</ul>
    <div class="panel-actions"><button type="button" data-stay>Continuer la visite</button><button type="button" class="cta" data-restart>Recommencer le voyage</button></div>`,
  (p) => {
    p.querySelector('[data-stay]').onclick = () => closePanel(true);
    p.querySelector('[data-restart]').onclick = () => { progress = { reached: 0, finished: false, keys: 0 }; saveProgress(progress); renderKeys(); transition(showExterior, DEST.ext()); };
  });
}
// petite borne lumineuse (dehors et dans le hall)
function kiosk() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.45), new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 0.6, roughness: 0.35 }));
  base.position.y = 0.55; g.add(base);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const x = cv.getContext('2d');
  x.fillStyle = '#0d1420'; x.fillRect(0, 0, 256, 192); x.fillStyle = '#ffc46b'; x.font = '700 34px Inter, sans-serif'; x.textAlign = 'center';
  x.fillText('DÉFIS', 128, 80); x.font = '500 22px Inter, sans-serif'; x.fillStyle = '#e2dccd'; x.fillText('Appuyez sur E', 128, 130);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map: t }));
  scr.position.set(0, 1.3, 0.05); scr.rotation.x = -0.35; g.add(scr);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.56, 0.06), base.material); frame.position.set(0, 1.3, 0.01); frame.rotation.x = -0.35; g.add(frame);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

/* ---------- Le hall ---------- */
const HALL_POS_EXT = new THREE.Vector3(0, 0.77, -(HALL_R + 2));  // le hall derrière la façade, vu de dehors
const KIOSK_HALL = new THREE.Vector3(7.4, 0, 9.2);
const SECRET_POS = new THREE.Vector3(-7.4, 0, 9.2);
const HALL_EXPOSURE = 0.9, HALL_ENV = 0.2;
function doorState(d) {
  if (progress.finished || d <= progress.reached) return 'open';
  if (d === progress.reached + 1 && progress.keys > 0) return 'key';
  return 'locked';
}
const guideDoor = () => (progress.finished ? -1 : progress.keys > 0 ? Math.min(4, progress.reached + 1) : progress.reached);
const doorLook = (door, out) => door.root.localToWorld(out.set(0, 1.7, 0));
const applyLocks = (hall) => hall.doors.forEach((d) => d.setLocked(doorState(d.index) !== 'open'));
function renderKeys() {
  const has = progress.keys > 0 && !progress.finished && progress.reached < 4;
  keysEl.hidden = !has;
  if (has) keysEl.textContent = `🔑 Clé de la salle ${ROMAN[progress.reached + 1]}`;
}

/* ---------- Étape : dehors, devant le musée ---------- */
function vestibule() {
  const v = new THREE.Group();
  const wall = new THREE.MeshStandardMaterial({ color: 0xe2d8c4, roughness: 0.85 });
  const floor = new THREE.MeshStandardMaterial({ color: 0xcfc4ad, roughness: 0.4 });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; v.add(o); };
  const L = 2.1, zc = -0.8;
  add(new THREE.BoxGeometry(4.4, 0.04, L), floor, 0, 0.77, zc);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.2, 4.7, L), wall, s * 2.2, 0.75 + 2.35, zc);
  add(new THREE.BoxGeometry(4.6, 0.2, L), wall, 0, 0.75 + 4.6, zc);
  return v;
}


function showExterior({ from = 'start' } = {}) {
  const e0 = eras[0];
  document.body.dataset.era = '0';
  scene.background = sky ? sky.background : new THREE.Color(e0.bg);
  scene.backgroundIntensity = 0.9;
  scene.environment = sky ? sky.environment : null;
  scene.environmentIntensity = 0.45;
  scene.fog = new THREE.FogExp2(e0.fog, e0.density * 0.7);
  renderer.toneMappingExposure = e0.exposure;
  setBloom(e0.bloom);
  globalHemi.intensity = 0.7;
  const S = Q.s;
  const group = new THREE.Group();
  const portal = createPortal('portes');
  group.add(portal.group);
  const env = createEnvironment(0, { grassCount: S.grass, realTrees: S.realTrees, shadowMap: S.shadowMap, shadows: S.shadows });
  group.add(env.group);
  const hall = createHall(chapters, ROMAN, { entranceOpen: true });
  hall.group.position.copy(HALL_POS_EXT);
  if (S.shadows) hall.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.add(hall.group, vestibule());
  const k = kiosk(); k.position.set(3.2, 0, 13); k.rotation.y = -0.5; group.add(k);
  group.updateMatrixWorld(true);
  applyLocks(hall);
  hall.setGuide(guideDoor());
  portal.update(0, 1); // les grandes portes du bâtiment sont ouvertes
  const HZ = HALL_POS_EXT.z;
  const world = {
    colliders: [
      { minX: 1.75, maxX: 11.6, minZ: -0.1, maxZ: 0.5 }, { minX: -11.6, maxX: -1.75, minZ: -0.1, maxZ: 0.5 },
      { minX: 6.5, maxX: 11.6, minZ: 3.4, maxZ: 3.9 }, { minX: -11.6, maxX: -6.5, minZ: 3.4, maxZ: 3.9 },
      ...[-7.8, -5.2, -2.6, 2.6, 5.2, 7.8].map((x) => ({ x, z: 2.7, r: 0.55 })),
      { x: 3.2, z: 13, r: 0.5 },
      ...hall.colliders.map((c) => ({ ...c, x: c.x + HALL_POS_EXT.x, z: c.z + HALL_POS_EXT.z })),
      ...TREE_SPOTS.map(([x, z]) => ({ x, z, r: 0.6 })),
    ],
    constrain(p) {
      if (p.z < 0.5 && p.z > -2.2) p.x = Math.max(-1.85, Math.min(1.85, p.x)); // vestibule
      if (p.z <= -1.6 && p.z > -2.6) p.x = Math.max(-1.0, Math.min(1.0, p.x));  // porte du hall
      if (p.z <= -2.6) { const dx = p.x, dz = p.z - HZ, d = Math.hypot(dx, dz); if (d > HALL_R - 0.7) { p.x = dx * (HALL_R - 0.7) / d; p.z = HZ + dz * (HALL_R - 0.7) / d; } }
      p.x = Math.max(-45, Math.min(45, p.x)); p.z = Math.min(45, p.z);
      if (p.z < 0.5 && Math.abs(p.x) > 11.6) p.z = 0.5;
    },
    heightAt(x, z) {
      if (z < 0.5) return 0.77;
      if (Math.abs(x) < 6.5 && z >= 3.65 && z < 5.95) return 0.75 * (5.95 - z) / 2.3;
      if (Math.abs(x) < 11.6 && z < 3.65) return 0.75;
      return 0;
    },
  };
  if (from === 'hall') player.place(0, 0.77, -0.5, Math.PI); else player.place(0, 0, 24, 0);
  const interact = [{ pos: new THREE.Vector3(3.2, 0, 13), r: 2.4, label: () => 'Ouvrir la borne des défis', act: kioskPanel }];
  const crowd = addCrowd(group, world, interact, EXT_NPCS, { spots: EXT_SPOTS, lookAt: [new THREE.Vector3(0, 0, 0)], extra: extraVisitors(6), extraChat: AMBIENT_CHAT });
  swapStage({ crowd,
    mode: 'exterior', index: 0, group, world, rebuild: () => showExterior({ from }), interact,
    update(t, dt) {
      env.update(t); hall.updateGuide(t); crowd.update(t, dt, player.pos);
      // on éclaire le hall à mesure qu'on s'en approche
      const inK = THREE.MathUtils.clamp((0.5 - player.pos.z) / 3, 0, 1);
      hall.setLight(0.25 + 0.75 * inK);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(e0.exposure, HALL_EXPOSURE, inK);
      if (scene.fog) scene.fog.density = e0.density * 0.7 * (1 - inK);
      if (!busy && player.pos.z < -3.4) {
        // on entre dans le musée : écran de chargement, puis le grand hall
        const p = player.pos.clone().sub(HALL_POS_EXT), yaw = player.yaw;
        transition(() => showHall({ at: p, yaw, arrive: true }), { kicker: 'Bienvenue au musée', title: 'Le grand hall', fact: pick(HALL_FACTS) });
      }
    },
  });
  if (from === 'start') showHelp();
}

/* ---------- Étape : le grand hall, on va de porte en porte ---------- */
function showHall({ at = null, yaw = 0, arrive = false, door = -1, finale = false } = {}) {
  scene.background = new THREE.Color(0x111111);
  scene.environment = sky ? sky.environment : null;
  scene.fog = null;
  renderer.toneMappingExposure = HALL_EXPOSURE;
  scene.environmentIntensity = HALL_ENV;
  setBloom(0.05);
  globalHemi.intensity = 0.3;
  const group = new THREE.Group();
  const hall = createHall(chapters, ROMAN);
  group.add(hall.group);
  const k = kiosk(); k.position.copy(KIOSK_HALL); k.rotation.y = -2.4; group.add(k);
  group.updateMatrixWorld(true);
  applyLocks(hall);
  hall.setGuide(guideDoor());
  document.body.dataset.era = String(Math.max(0, guideDoor()));
  const look = new THREE.Vector3();
  if (at) player.place(at.x, 0, at.z, yaw);
  else if (door >= 0) {
    const d = hall.doors[door]; const p = d.root.localToWorld(new THREE.Vector3(0, 0, 2.4));
    player.place(p.x, 0, p.z, Math.atan2(p.x, p.z));
    d.setOpen(1); d.setTarget(0);
  } else player.place(0, 0, HALL_R - 2.5, 0);
  if (arrive || door >= 0) { const gd = guideDoor(); if (gd >= 0) player.lookAtSmooth(doorLook(hall.doors[gd], look), arrive ? 1.4 : 2); }
  const pil = [-70, -42, -14, 14, 42, 70, -100, 100, -135, 135].map((d) => THREE.MathUtils.degToRad(d)).map((a) => ({ x: Math.sin(a) * (HALL_R - 0.35), z: -Math.cos(a) * (HALL_R - 0.35), r: 0.4 }));
  const world = {
    colliders: [...pil, { x: KIOSK_HALL.x, z: KIOSK_HALL.z, r: 0.5 }, ...hall.colliders],
    constrain(p) { const d = Math.hypot(p.x, p.z), m = HALL_R - 0.7; if (d > m) { p.x *= m / d; p.z *= m / d; } },
  };
  const interact = hall.doors.map((d) => ({
    pos: d.root.localToWorld(new THREE.Vector3(0, 0, 1.2)), r: 2.8,
    locked: () => doorState(d.index) === 'locked',
    label: () => {
      const c = chapters[d.index], st = doorState(d.index);
      if (st === 'open') return `Entrer · Salle ${ROMAN[d.index]} · ${c.year} · ${c.event}`;
      if (st === 'key') return `Utiliser la clé 🔑 · Salle ${ROMAN[d.index]}`;
      return d.index === progress.reached + 1 ? `🔒 Verrouillée : réussissez le défi de la salle ${ROMAN[d.index - 1]} pour gagner la clé` : `🔒 Salle ${ROMAN[d.index]} verrouillée`;
    },
    act: () => {
      if (doorState(d.index) === 'key') {
        progress.reached = d.index; progress.keys = 0; saveProgress(progress); renderKeys();
        syncServer();
        d.setLocked(false); hall.setGuide(-1); renderNav();
      }
      d.setTarget(1);
      busy = true; player.enabled = false;
      setTimeout(() => { busy = false; transition(() => showWorld(d.index), DEST.world(d.index)); }, 900);
    },
  }));
  interact.push({ pos: new THREE.Vector3(0, 0, HALL_R - 0.6), r: 2.2, label: () => 'Sortir du musée', act: () => transition(() => showExterior({ from: 'hall' }), DEST.ext()) });
  interact.push({ pos: KIOSK_HALL.clone(), r: 2.2, label: () => 'Ouvrir la borne des défis', act: kioskPanel });
  // vitrine secrète du défi Cyberg, ouverte par une IA via le serveur MCP
  const secret = createSecretVitrine();
  secret.group.position.copy(SECRET_POS); secret.group.rotation.y = Math.atan2(-SECRET_POS.x, -SECRET_POS.z); group.add(secret.group);
  secret.setOpen(!!progress.cyberg, true);
  world.colliders.push({ x: SECRET_POS.x, z: SECRET_POS.z, r: 0.95 });
  interact.push({ pos: SECRET_POS.clone(), r: 2.4,
    label: () => (progress.cyberg ? 'Vitrine « IA qu\'à demander » : ouverte par votre IA' : '🔒 Vitrine secrète : seule une IA branchée au musée peut l\'ouvrir'),
    act: () => openTerminal() });
  const sights = [...hall.sights, SECRET_POS, ...hall.doors.map((d) => d.root.position)];
  const crowd = addCrowd(group, world, interact, HALL_NPCS, { spots: HALL_SPOTS, lookAt: sights, extra: extraVisitors(10), extraChat: AMBIENT_CHAT });
  swapStage({ crowd,
    mode: 'hall', index: Math.max(0, guideDoor()), group, world, interact,
    rebuild: () => showHall({}),
    secret,
    update(t, dt) { hall.doors.forEach((d) => d.update(dt)); hall.updateGuide(t); crowd.update(t, dt, player.pos); secret.update(t, dt); },
  });
  if (finale) finalePanel();
}

/* ---------- Étape : le monde derrière une porte ---------- */
function showWorld(i) {
  const c = chapters[i];
  const S = Q.s;
  document.body.dataset.era = String(i);
  const w = createWorld(i, S);
  scene.background = null;
  scene.environment = sky ? sky.environment : null;
  scene.environmentIntensity = w.env;
  scene.fog = new THREE.Fog(...w.fog);
  renderer.toneMappingExposure = w.exposure;
  setBloom(i >= 2 ? 0.35 : 0.08);
  globalHemi.intensity = 0;
  const group = w.group;
  // piédestal et invention, au centre de l'esplanade
  const holder = new THREE.Group(); holder.position.y = 1.95; group.add(holder);
  const TOP = -0.55;
  holder.add(createPedestal(c, ROMAN[i], TOP));
  const obj = createObject(c.object);
  const spin = new THREE.Group(); spin.add(obj.group);
  const box = new THREE.Box3().setFromObject(obj.group);
  spin.position.y = TOP - box.min.y + 0.05; holder.add(spin);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.12, 48), new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 0.5 }));
  disc.position.y = 0.06; disc.receiveShadow = true; group.add(disc);
  const halo = new THREE.Mesh(new THREE.RingGeometry(2.62, 2.85, 64), new THREE.MeshBasicMaterial({ color: c.color, transparent: true, opacity: 0.8 }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = 0.125; group.add(halo);
  const glow = new THREE.PointLight(c.color, 6, 7); glow.position.set(0, 3.2, 1.2); group.add(glow);
  holder.traverse((o) => { if (o.isMesh) { o.castShadow = S.shadows && !o.material.transparent; o.receiveShadow = true; } });
  // porte du retour au musée, derrière le visiteur
  const back = createDoorFrame(c.portal); back.position.set(0, 0, 14); back.rotation.y = Math.PI; group.add(back);
  w.colliders.push({ minX: -2.1, maxX: -1.2, minZ: 13.5, maxZ: 14.5 }, { minX: 1.2, maxX: 2.1, minZ: 13.5, maxZ: 14.5 }, { x: 0, z: 0, r: 1.1 });
  player.place(0, 0, 9.5, 0);
  const skyMesh = group.children.find((o) => o.material?.isShaderMaterial);
  const interact = [
    { pos: new THREE.Vector3(0, 0, 0), r: 3.6, label: () => `Découvrir « ${c.event} » et relever le défi`, act: () => storyPanel(i) },
    { pos: new THREE.Vector3(0, 0, 14), r: 2.6, label: () => 'Retour au grand hall', act: () => transition(() => showHall({ door: i }), DEST.hall()) },
  ];
  const crowd = addCrowd(group, w, interact, WORLD_NPCS[i] || [], { spots: WORLD_SPOTS, lookAt: [new THREE.Vector3(0, 0, 0)], extra: extraVisitors(5), extraChat: ['Incroyable !', `On se croirait en ${c.year}`, 'Regarde le piédestal !', 'Tu as relevé le défi ?'], seed: 11 + i });
  swapStage({ crowd,
    mode: 'world', index: i, group, world: w, rebuild: () => showWorld(i),
    interact,
    update(t, dt) {
      spin.rotation.y += dt * 0.5; obj.update(t);
      halo.material.opacity = 0.5 + Math.sin(t * 2.5) * 0.3;
      w.up.forEach((f) => f(t, dt));
      crowd.update(t, dt, player.pos);
      w.sun?.follow?.(player.pos);
      skyMesh?.position.copy(camera.position);
    },
  });
  showToast(`${w.title} · Salle ${ROMAN[i]} : approchez-vous du piédestal`);
}

/* ---------- Aide et messages ---------- */
function showToast(text) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = text;
  ui.append(t); setTimeout(() => t.remove(), 4200);
}
function showHelp() {
  openPanel(`
    <p class="kicker">Nuit de l'Info 2026 · Retour de 2046</p>
    <h2>Le Musée des réussites</h2>
    <p class="muted">Projeté vingt ans dans le futur, vous en avez rapporté les plus belles inventions de l'Humanité. Entrez dans le musée : chaque porte du grand hall mène à une autre époque. Seule la première est ouverte ; réussissez le défi de chaque monde pour gagner la clé de la suivante.</p>
    <ul class="controls">
      <li><kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> ou flèches : se déplacer (<kbd>Maj</kbd> pour courir)</li>
      <li>Souris : regarder (cliquez dans la scène pour la capturer, <kbd>Échap</kbd> pour la libérer)</li>
      <li><kbd>E</kbd> ou clic : interagir (portes, piédestaux, borne des défis)</li>
      <li>Sur écran tactile : glissez à gauche pour marcher, à droite pour regarder</li>
    </ul>
    <div class="panel-actions"><button type="button" class="cta" data-go>Entrer</button></div>`,
  (p) => { p.querySelector('[data-go]').onclick = () => { closePanel(true); if (!matchMedia('(pointer: coarse)').matches) canvas.requestPointerLock?.()?.catch?.(() => {}); }; });
}

/* ---------- Mini-jeux ---------- */
const gameEl = document.getElementById('game');
const gameRoot = document.getElementById('game-root');
const winEl = document.getElementById('game-win');
let cleanupGame = null;
let gameIndex = -1;

async function openGame(i, special = null) {
  const c = special || chapters[i];
  gameIndex = i;
  document.getElementById('game-kicker').textContent = special ? special.kicker : `Défi ${ROMAN[i]} · ${c.challenge}`;
  document.getElementById('game-title').textContent = c.event;
  // bouton « passer » pour le jury, sauf en salle V : la bombe Oméga doit être jouée jusqu'à l'explosion
  document.getElementById('game-skip').hidden = c.game === 'bombe';
  winEl.hidden = true;
  gameRoot.innerHTML = '';
  gameEl.hidden = false;
  player.enabled = false;
  document.body.classList.add('locked');
  let won = false;
  const onSuccess = () => {
    if (won || gameIndex !== i) return;
    won = true;
    if (special) special.onWin(); else winGame(i);
  };
  try {
    const mod = await games[c.game]();
    if (gameIndex !== i) return;
    cleanupGame = mod.start(gameRoot, { onSuccess, chapter: c, index: i, progress, mcpUrl: MCP_PUBLIC }) || null;
  } catch (err) {
    console.error(err);
    gameRoot.innerHTML = `<p style="padding:24px">Ce mini-jeu n'a pas pu se charger.</p>`;
  }
  document.getElementById('game-skip').onclick = onSuccess;
}

/* ---------- Défi Cyberg : Terminal MCP et vitrine secrète ---------- */
function openTerminal() {
  closePanel();
  openGame('mcp', {
    kicker: "Défi Cyberg · IA qu'à demander", event: 'Le cerveau du musée', game: 'mcp',
    onWin: () => { unlockSecret(); showCyberWin(); },
  });
}
function showCyberWin() {
  document.getElementById('win-title').textContent = 'Vitrine secrète ouverte';
  document.getElementById('win-text').textContent = "Votre IA a parlé au musée par le protocole MCP : la vitrine « IA qu'à demander » est ouverte dans le grand hall.";
  const next = document.getElementById('win-next');
  next.textContent = 'Voir la vitrine';
  next.onclick = () => { closeGame(true); transition(() => showHall({ at: new THREE.Vector3(SECRET_POS.x + 1.6, 0, SECRET_POS.z - 2.6), yaw: 0 })); setTimeout(() => player.lookAtSmooth(new THREE.Vector3(SECRET_POS.x, 1.6, SECRET_POS.z), 2), 900); };
  winEl.hidden = false; next.focus();
}
function unlockSecret() {
  if (progress.cyberg) return;
  progress.cyberg = true; saveProgress(progress); syncServer();
  if (stage?.secret) stage.secret.setOpen(true);
  if (stage?.crowd) stage.crowd.say('Aïda', 'Bravo ! Votre IA a ouvert la vitrine secrète !', 8);
}
// commandes envoyées par une IA via le serveur MCP
function aiGoto(room) {
  if (room === 0) return transition(() => showHall({}));
  const i = room - 1;
  if (i >= 0 && i < chapters.length && (i <= progress.reached || progress.finished)) { if (!gameEl.hidden) closeGame(false); transition(() => showWorld(i), DEST.world(i)); showToast(`🤖 Votre IA vous emmène dans la salle ${ROMAN[i]}`); }
}
function aiSay(name, text) {
  const n = stage?.crowd?.say(name, text, 8);
  showToast(n ? `🤖 ${name} : « ${text} »` : `🤖 ${name} (ailleurs dans le musée) : « ${text} »`);
}
function aiVitrine() {
  const was = progress.cyberg;
  unlockSecret();
  if (!was) {
    if (gameIndex === 'mcp' && winEl.hidden) { showCyberWin(); return; }
    showToast('🤖 Votre IA a ouvert la vitrine secrète du grand hall !');
  }
}

function closeGame(silent) {
  if (cleanupGame) { try { cleanupGame(); } catch (e) { console.error(e); } }
  cleanupGame = null;
  gameIndex = -1;
  gameRoot.innerHTML = '';
  gameEl.hidden = true;
  document.body.classList.remove('locked');
  if (!silent) { renderNav(); player.enabled = true; }
}

/* ---------- Salle V : la bombe Oméga explose et « casse » le site ---------- */
let exploded = false;
function explode() {
  if (exploded) return; exploded = true;
  document.exitPointerLock?.();
  import('./effects/detonation.js').then(({ detonate }) => detonate({
    snapshot: () => {
      try {
        renderer.render(scene, camera);
        const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
        c.getContext('2d').drawImage(canvas, 0, 0); return c;
      } catch { return null; }
    },
    beforeBreak: () => {
      closeGame(true); closePanel();
      player.enabled = false;
      renderer.setAnimationLoop(null);
      canvas.style.visibility = 'hidden';
      document.getElementById('scroll').hidden = true;
    },
    onRestart: () => {
      // retour au tout début de la visite, quand tout allait bien
      progress = { reached: 0, finished: false, keys: 0, cyberg: false };
      saveProgress(progress);
      pushProgress({ reached: 0, finished: false, keys: 0, cyberg: false, mode: 'exterior', room: -1 }).finally(() => location.replace(location.pathname));
    },
  }));
}

function winGame(i) {
  if (chapters[i].game === 'bombe') return explode(); // on ne gagne pas contre Oméga
  const last = i === chapters.length - 1;
  let gotKey = false;
  if (last) progress.finished = true;
  else if (i === progress.reached && !progress.finished && !progress.keys) { progress.keys = 1; gotKey = true; }
  saveProgress(progress);
  renderKeys();
  syncServer();
  const nextOpen = !last && doorState(i + 1) === 'open';
  document.getElementById('win-title').textContent = last ? 'Toutes les salles sont ouvertes'
    : nextOpen ? 'Défi réussi' : `Vous obtenez la clé de la salle ${ROMAN[i + 1]} 🔑`;
  document.getElementById('win-text').textContent = last
    ? 'Vous avez relevé les cinq défis. Il est temps de regarder le chemin parcouru.'
    : nextOpen ? `La salle ${ROMAN[i + 1]} est déjà ouverte.`
    : `Retournez dans le grand hall et utilisez-la sur la porte de la salle ${ROMAN[i + 1]}.`;
  const next = document.getElementById('win-next');
  next.textContent = last ? 'Voir la fin du voyage' : 'Retour au grand hall';
  next.onclick = () => transition(() => showHall({ door: i, finale: last }));
  winEl.hidden = false;
  next.focus();
}

document.getElementById('game-close').addEventListener('click', () => closeGame(false));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !gameEl.hidden && winEl.hidden) closeGame(false); });
document.getElementById('brand').addEventListener('click', () => transition(() => showExterior({ from: 'start' }), DEST.ext()));

/* ---------- Boucle ---------- */
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer?.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let time = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.1, clock.getDelta()); time += dt;
  if (!gameEl.hidden || covered) return;
  if (stage) {
    player.update(dt, stage.world || {});
    stage.update(time, dt);
    updatePrompt();
  }
  Q.tick(dt);
  if (Q.s.bloom && composer) { bloom.strength = bloomStrength; composer.render(); }
  else renderer.render(scene, camera);
});

/* ---------- Démarrage ---------- */
// Une commande du serveur MCP (outil « aller_au_chapitre ») peut piloter le site.
startBridge({
  goto: aiGoto,
  say: aiSay,
  vitrine: aiVitrine,
  sync: syncServer,
});

renderKeys();
showExterior();
// on retire l'écran de chargement quand les textures et le ciel sont là et les shaders compilés
(async () => {
  performance.mark('musee:scene');
  const t0 = performance.now();
  await new Promise((r) => setTimeout(r, 50));
  while (assetsBusy && performance.now() - t0 < 20000) await new Promise((r) => setTimeout(r, 100));
  performance.mark('musee:ressources');
  loaderUi?.set(90, 'Allumage des lumières…');
  try { await Promise.race([renderer.compileAsync(scene, camera), new Promise((r) => setTimeout(r, 4000))]); } catch { /* ignore */ }
  performance.mark('musee:shaders');
  requestAnimationFrame(() => requestAnimationFrame(() => { performance.mark('musee:pret'); loaderUi?.done(); }));
})();
// accès direct pour les tests : ?monde=3
{ const m = Number(new URLSearchParams(location.search).get('monde')); if (m >= 1 && m <= 5) { closePanel(true); showWorld(m - 1); } }
