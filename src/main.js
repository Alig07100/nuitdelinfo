import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { chapters } from './chapters/chapters.js';
import { createPortal } from './world/portals.js';
import { createObject } from './world/objects.js';
import { createEnvironment, eras } from './world/environment.js';
import { games } from './games/index.js';
import { loadProgress, saveProgress } from './progress.js';
import { startBridge, pushProgress } from './bridge.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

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
const isMobile = () => window.innerWidth < 760;

/* ---------- Rendu ---------- */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 120);
camera.position.set(0, 1.7, 13);
scene.add(new THREE.HemisphereLight(0x9fb3c8, 0x1a140f, 0.7));

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.5, 0.6, 0.82);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------- État ---------- */
const scrollEl = document.getElementById('scroll');
const flash = document.getElementById('flash');
const progressNav = document.getElementById('progress');
let progress = loadProgress();
let stage = null; // { mode, index, group, update(p, t), dispose() }
let busy = false;
const mouse = new THREE.Vector2();
const camTarget = new THREE.Vector3(0, 1.7, 13);

function disposeTree(obj) {
  obj.traverse((o) => {
    o.geometry?.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    mats.forEach((m) => { m.map?.dispose(); m.dispose(); });
  });
}

function setEra(i) {
  document.body.dataset.era = String(i);
  const e = eras[Math.min(i, eras.length - 1)];
  scene.background = new THREE.Color(e.bg);
  scene.fog = new THREE.FogExp2(e.fog, e.density);
  bloom.strength = e.bloom;
  renderer.toneMappingExposure = e.exposure ?? 1.1;
}

function scrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
}

function renderNav() {
  progressNav.innerHTML = '';
  chapters.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = ROMAN[i];
    const unlocked = i <= progress.reached || progress.finished;
    b.disabled = !unlocked;
    b.title = unlocked ? `${c.year} · ${c.event}` : 'Portail verrouillé';
    if (i < progress.reached || progress.finished) b.classList.add('done');
    if (stage && stage.index === i && stage.mode !== 'finale') b.classList.add('current');
    b.addEventListener('click', () => unlocked && transition(() => showPortal(i)));
    progressNav.append(b);
  });
}

/* ---------- Transitions ---------- */
async function transition(fn) {
  if (busy) return;
  busy = true;
  flash.style.transition = 'opacity .45s ease';
  flash.style.opacity = '1';
  await new Promise((r) => setTimeout(r, 480));
  closeGame(true);
  fn();
  window.scrollTo(0, 0);
  await new Promise((r) => setTimeout(r, 120));
  flash.style.opacity = '0';
  await new Promise((r) => setTimeout(r, 450));
  busy = false;
}

function swapStage(next) {
  if (stage) { scene.remove(stage.group); stage.dispose?.(); disposeTree(stage.group); }
  stage = next;
  scene.add(stage.group);
  renderNav();
  pushProgress({ ...progress, mode: stage.mode, chapter: stage.index + 1 });
}

/* ---------- Étape : portail ---------- */
function showPortal(i) {
  const c = chapters[i];
  setEra(i);
  const group = new THREE.Group();
  const portal = createPortal(c.portal);
  group.add(portal.group);
  const env = createEnvironment(i);
  group.add(env.group);
  if (i > 0) {
    const moon = new THREE.DirectionalLight(0xc8d8ff, i < 3 ? 1.4 : 0.6);
    moon.position.set(-4, 8, 10);
    group.add(moon);
  }
  const intro = i === 0
    ? `<p class="kicker">Nuit de l'Info 2026 · Retour de 2046</p><h1>Le Musée des réussites</h1>
       <p class="lede">Projeté vingt ans dans le futur, vous en avez rapporté les plus belles inventions de l'Humanité. Cinq portails mènent à cinq salles ; réussissez le défi de chacune pour ouvrir la suivante.</p>`
    : `<p class="kicker">Portail ${ROMAN[i]} · ${c.year}</p><h2>${c.portalName}</h2>
       <p class="lede">Plus vous avancez, plus les portails viennent du futur. Derrière celui-ci : ${c.event.toLowerCase() === 'salle en préparation' ? 'une salle encore en préparation' : c.event}.</p>`;
  scrollEl.innerHTML = `
    <section class="screen top">${intro}<p class="hint">Faites défiler pour avancer ↓</p></section>
    <section class="spacer"></section>`;
  camera.position.set(0, 1.7, 13);
  camTarget.set(0, 1.7, 13);
  swapStage({
    mode: 'portal', index: i, group,
    update(p, t) {
      const e = p * p * (3 - 2 * p);
      camTarget.set(mouse.x * 0.4 * (1 - e), 1.7 + mouse.y * 0.2 * (1 - e) + e * 0.4, 13 - e * 14.5);
      camera.position.lerp(camTarget, 0.08);
      camera.lookAt(0, 3.1 - e * 0.9, camera.position.z - 8);
      portal.update(t, e); env.update(t);
      const z = camera.position.z;
      if (!busy) flash.style.opacity = String(Math.min(1, Math.max(0, (3.2 - z) / 3)));
      if (z < 0.4 && !busy) transition(() => showChapter(i));
    },
  });
}

/* ---------- Étape : chapitre ---------- */
function showChapter(i) {
  const c = chapters[i];
  setEra(i);
  const group = new THREE.Group();
  // salle de musée : fond sombre quelle que soit l'époque
  scene.background = new THREE.Color(0x0b0c10);
  scene.fog = new THREE.FogExp2(0x0b0c10, 0.035);
  renderer.toneMappingExposure = 1.0;
  bloom.strength = Math.min(bloom.strength, 0.6);
  const obj = createObject(c.object);
  const holder = new THREE.Group();
  const spin = new THREE.Group();
  spin.add(obj.group);
  obj.group.scale.setScalar(0.85);
  const box = new THREE.Box3().setFromObject(obj.group);
  const PEDESTAL_TOP = -0.55;
  spin.position.y = PEDESTAL_TOP - box.min.y + 0.05;
  holder.add(spin);
  holder.add(createPedestal(c, ROMAN[i], PEDESTAL_TOP));
  group.add(holder);
  // sol du musée et faisceau de projecteur
  const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.35, metalness: 0.4 }));
  floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.y = -1.95; group.add(floorMesh);
  const spot = new THREE.SpotLight(0xfff4e0, 32, 14, 0.42, 0.55, 1.2);
  spot.position.set(0, 5.5, 1); holder.add(spot); spot.target = spin; holder.add(spot.target);
  const env = createEnvironment(i, { floor: false });
  group.add(env.group);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 5, 6); group.add(key);
  const rim = new THREE.PointLight(c.color, 30, 15); rim.position.set(-3, 2, -3); group.add(rim);
  const fill = new THREE.PointLight(c.color, 8, 10); fill.position.set(2, -1, 3); group.add(fill);
  // halo derrière l'objet
  const haloTex = (() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const x = cv.getContext('2d');
    const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(cv);
  })();
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({ map: haloTex, color: c.color, transparent: true, opacity: 0.35, depthWrite: false }));
  halo.position.set(0, 0.3, -2.5); holder.add(halo);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 6.5, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff4e0, transparent: true, opacity: 0.03, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  beam.position.set(0, 1.7, 0.3); holder.add(beam);

  scrollEl.innerHTML = `
    <section class="screen">
      <p class="kicker">Salle ${ROMAN[i]} · ${c.year}</p>
      <h2>${c.event}</h2>
      <p class="hint">Faites défiler pour découvrir l'histoire ↓</p>
    </section>
    ${c.steps.map((s) => `
      <section class="step"><article class="card">
        <p class="year">${s.year}</p><h3>${s.title}</h3><p>${s.text}</p>
      </article></section>`).join('')}
    <section class="end"><article class="card">
      <p class="year">Défi ${ROMAN[i]} · ${c.challenge}</p>
      <h3>${i === 4 ? 'Ouvrez le dernier portail' : 'La salle suivante est verrouillée'}</h3>
      <p>${i === 4 ? 'Réussissez ce dernier défi pour clore le voyage.' : 'Réussissez le mini-jeu pour le déverrouiller.'}</p>
      <button type="button" class="cta" id="play">Relever le défi</button>
    </article></section>`;
  document.getElementById('play').addEventListener('click', () => openGame(i));
  const cards = [...scrollEl.querySelectorAll('.card')];
  camera.position.set(0, 0.3, 6.5);
  camTarget.set(0, 0.3, 6.5);
  swapStage({
    mode: 'chapter', index: i, group,
    update(p, t) {
      const m = isMobile();
      holder.position.set(m ? 0 : 1.8, m ? 0.75 : 0.05, 0);
      holder.scale.setScalar((m ? 0.7 : 1) * (0.85 + 0.15 * Math.min(1, p * 8)));
      spin.rotation.y += ((-0.5 + p * Math.PI * 2.2) - spin.rotation.y) * 0.1;
      spin.rotation.x = Math.sin(p * Math.PI) * 0.12;
      obj.update(t); env.update(t);
      camTarget.set(mouse.x * 0.3, 0.3 + mouse.y * 0.2, 6.5);
      camera.position.lerp(camTarget, 0.05);
      camera.lookAt(0, 0.2, 0);
      const vh = window.innerHeight;
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - vh / 2) / (vh * 0.6);
        const o = Math.max(0, Math.min(1, 1.4 - d * 1.4));
        card.style.opacity = o.toFixed(3);
        card.style.transform = `translateY(${(1 - o) * 24}px)`;
      }
    },
  });
}

/* ---------- Étape : fin ---------- */
function showFinale() {
  setEra(4);
  bloom.strength = 0.8;
  const group = new THREE.Group();
  const portals = chapters.map((c, i) => {
    const p = createPortal(c.portal);
    const a = Math.PI * (0.15 + (i / 4) * 0.7);
    p.group.position.set(Math.cos(a) * -9, 0, -Math.sin(a) * 9 + 2);
    p.group.lookAt(0, 0, 2);
    p.group.scale.setScalar(0.8);
    group.add(p.group);
    return p;
  });
  const env = createEnvironment(4);
  group.add(env.group);
  scrollEl.innerHTML = `
    <section class="screen top">
      <p class="kicker">Fin de la visite</p>
      <h2>Le musée vous remercie</h2>
      <p class="lede">Des premiers écrans tactiles jusqu'à 2046, vous avez parcouru les réussites qui façonnent notre avenir. À vous de construire la suite.</p>
      <ul class="recap">${chapters.map((c) => `<li><b>${c.year}</b><span>${c.event}</span></li>`).join('')}</ul>
      <div><button type="button" class="cta" id="restart">Recommencer le voyage</button></div>
    </section>`;
  document.getElementById('restart').addEventListener('click', () => {
    progress = { reached: 0, finished: false }; saveProgress(progress);
    transition(() => showPortal(0));
  });
  camera.position.set(0, 2.5, 6);
  swapStage({
    mode: 'finale', index: 4, group,
    update(p, t) {
      portals.forEach((po) => po.update(t));
      env.update(t);
      camera.position.set(Math.sin(t * 0.1) * 2, 2.4, 6 + Math.cos(t * 0.1));
      camera.lookAt(0, 2, -4);
    },
  });
}

/* ---------- Mini-jeux ---------- */
const gameEl = document.getElementById('game');
const gameRoot = document.getElementById('game-root');
const winEl = document.getElementById('game-win');
let cleanupGame = null;
let gameIndex = -1;

async function openGame(i) {
  const c = chapters[i];
  gameIndex = i;
  document.getElementById('game-kicker').textContent = `Défi ${ROMAN[i]} · ${c.challenge}`;
  document.getElementById('game-title').textContent = c.event;
  document.getElementById('game-skip').hidden = false; // TEMPORAIRE : bouton pour passer les mini-jeux
  winEl.hidden = true;
  gameRoot.innerHTML = '';
  gameEl.hidden = false;
  document.body.classList.add('locked');
  let won = false;
  const onSuccess = () => {
    if (won || gameIndex !== i) return;
    won = true;
    winGame(i);
  };
  try {
    const mod = await games[c.game]();
    if (gameIndex !== i) return;
    cleanupGame = mod.start(gameRoot, { onSuccess, chapter: c, index: i }) || null;
  } catch (err) {
    console.error(err);
    gameRoot.innerHTML = `<p style="padding:24px">Ce mini-jeu n'a pas pu se charger.</p>`;
  }
  document.getElementById('game-skip').onclick = onSuccess;
}

function closeGame(silent) {
  if (cleanupGame) { try { cleanupGame(); } catch (e) { console.error(e); } }
  cleanupGame = null;
  gameIndex = -1;
  gameRoot.innerHTML = '';
  gameEl.hidden = true;
  document.body.classList.remove('locked');
  if (!silent) renderNav();
}

function winGame(i) {
  const last = i === chapters.length - 1;
  if (last) progress.finished = true;
  else progress.reached = Math.max(progress.reached, i + 1);
  saveProgress(progress);
  pushProgress({ ...progress, mode: 'chapter', chapter: i + 1 });
  document.getElementById('win-title').textContent = last ? 'Le dernier portail est ouvert' : `${chapters[i + 1].portalName} s'éveille`;
  document.getElementById('win-text').textContent = last
    ? 'Vous avez relevé les cinq défis. Il est temps de regarder le chemin parcouru.'
    : `Direction ${chapters[i + 1].year} : ${chapters[i + 1].event}.`;
  const next = document.getElementById('win-next');
  next.textContent = last ? 'Voir la fin du voyage' : 'Traverser le portail suivant';
  next.onclick = () => transition(() => (last ? showFinale() : showPortal(i + 1)));
  winEl.hidden = false;
  next.focus();
}

document.getElementById('game-close').addEventListener('click', () => closeGame(false));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !gameEl.hidden && winEl.hidden) closeGame(false); });
document.getElementById('brand').addEventListener('click', () => transition(() => showPortal(0)));

/* ---------- Boucle ---------- */
window.addEventListener('pointermove', (e) => {
  mouse.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  if (stage && gameEl.hidden) stage.update(scrollProgress(), t);
  if (gameEl.hidden || stage?.mode === 'finale') composer.render();
});

/* ---------- Démarrage ---------- */
// Une commande du serveur MCP (outil « aller_au_chapitre ») peut piloter le site.
startBridge({
  goto(n) {
    const i = n - 1;
    if (i >= 0 && i < chapters.length && (i <= progress.reached || progress.finished)) transition(() => showChapter(i));
  },
  getProgress: () => progress,
});

if (progress.finished) showFinale();
else showPortal(progress.reached);
