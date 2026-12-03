import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { chapters } from './chapters/chapters.js';
import { createPortal } from './world/portals.js';
import { createObject } from './world/objects.js';
import { createEnvironment, eras } from './world/environment.js';
import { createMuseumRoom } from './world/museum.js';
import { loadSky } from './world/assets.js';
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
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 120);
camera.position.set(0, 1.7, 13);
scene.add(new THREE.HemisphereLight(0x9fb3c8, 0x1a140f, 0.7));

// rendu multi-échantillonné (anti-crénelage) même avec le post-traitement
const rt = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.5, 0.5, 0.92);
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
    mats.forEach((m) => { if (m.map && !m.map.userData.shared) m.map.dispose(); m.dispose(); });
  });
}

let sky = null;
loadSky(renderer).then((s) => { sky = s; if (s) { scene.environment = s.environment; scene.environmentIntensity = 0.45; if (stage?.mode === 'portal' && stage.index === 0) setEra(0); } });

function setEra(i) {
  document.body.dataset.era = String(i);
  const e = eras[Math.min(i, eras.length - 1)];
  scene.background = new THREE.Color(e.bg);
  scene.backgroundIntensity = 1;
  if (i === 0 && sky) { scene.background = sky.background; scene.backgroundIntensity = 0.9; }
  scene.fog = new THREE.FogExp2(e.fog, e.density);
  bloom.strength = e.bloom;
  renderer.toneMappingExposure = e.exposure ?? 1.1;
  scene.environmentIntensity = 0.45;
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
  camera.fov = 55; camera.updateProjectionMatrix();
  // la vraie salle du musée est juste derrière la porte : on y entre sans coupure
  const floorY = i === 0 ? 0.75 : 0;
  const roomPos = new THREE.Vector3(0, floorY + 1.95 + 0.05, -10.9);
  const inside = buildRoom(i);
  inside.group.position.copy(roomPos);
  inside.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.add(inside.group);
  const endCam = ROOM_CAM.clone().add(roomPos);
  const endLook = ROOM_LOOK.clone().add(roomPos);
  // le musée (portail I) est un grand bâtiment : on part de plus loin pour le voir en entier
  const startZ = i === 0 ? 26 : 13, startY = i === 0 ? 2.4 : 1.7;
  const start = new THREE.Vector3(0, startY, startZ);
  const crossE = startZ / (startZ - endCam.z); // moment où l'on franchit la porte
  const e0 = eras[i];
  camera.position.copy(start);
  camTarget.copy(start);
  const look = new THREE.Vector3(), ahead = new THREE.Vector3();
  const sstep = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  swapStage({
    mode: 'portal', index: i, group,
    update(p, t) {
      const e = p * p * (3 - 2 * p);
      camTarget.lerpVectors(start, endCam, e);
      camTarget.x += mouse.x * 0.4 * (1 - e);
      camTarget.y += mouse.y * 0.2 * (1 - e);
      const dt = Math.min(0.1, t - (this.lastT ?? t)); this.lastT = t;
      camera.position.lerp(camTarget, 1 - Math.exp(-dt * 5));
      ahead.set(camera.position.x, i === 0 ? 4.6 - e * 1.8 : 3.1 - e * 0.9, camera.position.z - 8);
      const k = sstep(crossE - 0.3, crossE - 0.03, e);
      look.lerpVectors(ahead, endLook, k);
      camera.lookAt(look);
      // en entrant, l'éclairage glisse vers celui de la salle
      const inK = sstep(crossE - 0.1, Math.min(1, crossE + 0.1), e);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(e0.exposure ?? 1.1, ROOM_EXPOSURE(i), inK);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.45, 0.15, inK);
      bloom.strength = THREE.MathUtils.lerp(e0.bloom, i >= 3 ? 0.35 : 0.05, inK);
      if (scene.fog) scene.fog.density = e0.density * (1 - inK);
      portal.update(t, e); env.update(t); inside.obj.update(t);
      if (!busy && p > 0.995 && camera.position.distanceTo(endCam) < 0.1) { busy = true; showChapter(i); window.scrollTo(0, 0); busy = false; }
    },
  });
}

/* ---------- Salle de musée (partagée par le portail et le chapitre) ---------- */
function buildRoom(i) {
  const c = chapters[i];
  const group = new THREE.Group();
  const room = createMuseumRoom(i, c, ROMAN[i]);
  group.add(room.group);
  const obj = createObject(c.object);
  const holder = new THREE.Group();
  const spin = new THREE.Group();
  spin.add(obj.group);
  const box = new THREE.Box3().setFromObject(obj.group);
  const PEDESTAL_TOP = -0.55;
  spin.position.y = PEDESTAL_TOP - box.min.y + 0.05;
  holder.add(spin);
  holder.add(createPedestal(c, ROMAN[i], PEDESTAL_TOP));
  group.add(holder);
  const spot = new THREE.SpotLight(0xfff4e0, 40, 12, 0.38, 0.6, 1.2);
  spot.position.set(0, 4.1, 1.2); holder.add(spot); spot.target = spin;
  const rim = new THREE.PointLight(c.color, 10, 6); rim.position.set(-1.5, 1.5, -1.5); group.add(rim);
  return { group, spin, obj };
}
// Caméra dans la salle (coordonnées locales de la salle)
const ROOM_CAM = new THREE.Vector3(0, 0.4, 6.4);
const ROOM_LOOK = new THREE.Vector3(0, -0.55, 0);
const ROOM_EXPOSURE = (i) => (i >= 3 ? 1.0 : 0.85);

/* ---------- Étape : chapitre ---------- */
function showChapter(i) {
  const c = chapters[i];
  setEra(i);
  const group = new THREE.Group();
  // salle de musée
  scene.background = new THREE.Color(0x111111);
  scene.fog = null;
  renderer.toneMappingExposure = ROOM_EXPOSURE(i);
  scene.environmentIntensity = 0.15;
  bloom.strength = i >= 3 ? 0.35 : 0.05;
  const { group: roomGroup, spin, obj } = buildRoom(i);
  group.add(roomGroup);

  scrollEl.innerHTML = `
    <section class="screen top">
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
  camera.position.copy(ROOM_CAM);
  camTarget.copy(ROOM_CAM);
  swapStage({
    mode: 'chapter', index: i, group,
    update(p, t) {
      const m = isMobile();
      // objet centré ; la caméra recule un peu sur téléphone pour tout cadrer
      camera.fov = m ? 70 : 55; camera.updateProjectionMatrix();
      spin.rotation.y += ((-0.5 + p * Math.PI * 2.2) - spin.rotation.y) * 0.1;
      obj.update(t);
      camTarget.set(mouse.x * 0.3, 0.4 + mouse.y * 0.12, 6.4 - Math.min(1, p * 1.5) * 0.6);
      camera.position.lerp(camTarget, 0.05);
      camera.lookAt(0, -0.55, 0);
      const vh = window.innerHeight;
      for (const card of cards) {
        const r = card.getBoundingClientRect();
        const d = Math.abs(r.top + r.height / 2 - vh * 0.78) / (vh * 0.6);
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
