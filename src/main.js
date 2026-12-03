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
import { createHall } from './world/hall.js';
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
const keysEl = document.getElementById('keys');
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
loadSky(renderer).then((s) => { sky = s; if (s) { scene.environment = s.environment; scene.environmentIntensity = 0.45; if (stage?.mode === 'exterior') setEra(0); } });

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
    b.title = unlocked ? `Salle ${ROMAN[i]} · ${c.year} · ${c.event}` : 'Salle verrouillée';
    if (i < progress.reached || progress.finished) b.classList.add('done');
    if (stage && stage.index === i && stage.mode !== 'exterior') b.classList.add('current');
    b.addEventListener('click', () => unlocked && transition(() => showHall(i)));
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

/* ---------- Constantes du hall ---------- */
const HALL_CAM = new THREE.Vector3(0, 1.7, 2.5);       // point de vue au centre du hall
const HALL_POS_EXT = new THREE.Vector3(0, 0.77, -11);  // le hall derrière la façade, vu de dehors
const ROOM_OFF = new THREE.Vector3(0, 1.98, -10.9);    // salle placée derrière une porte du hall
const HALL_EXPOSURE = 0.9, HALL_ENV = 0.2;
const sstep = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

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

/* ---------- Étape : l'extérieur, on entre dans le musée ---------- */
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

function showExterior() {
  setEra(0);
  const group = new THREE.Group();
  const portal = createPortal('portes');
  group.add(portal.group);
  const env = createEnvironment(0);
  group.add(env.group);
  // le grand hall est vraiment derrière les portes du bâtiment : on y entre sans coupure
  const hall = createHall(chapters, ROMAN, { entranceOpen: true });
  hall.group.position.copy(HALL_POS_EXT);
  hall.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.add(hall.group, vestibule());
  group.updateMatrixWorld(true);
  applyLocks(hall);
  const focus = Math.min(progress.reached, 4);
  hall.setGuide(guideDoor());
  scrollEl.innerHTML = `
    <section class="screen top">
      <p class="kicker">Nuit de l'Info 2026 · Retour de 2046</p><h1>Le Musée des réussites</h1>
      <p class="lede">Projeté vingt ans dans le futur, vous en avez rapporté les plus belles inventions de l'Humanité. Dans le grand hall, cinq salles vous attendent : seule la première est ouverte. Réussissez le défi de chaque salle pour gagner la clé de la suivante.</p>
      <p class="hint">Faites défiler pour entrer ↓</p>
    </section>
    <section class="spacer"></section>`;
  camera.fov = isMobile() ? 70 : 55; camera.updateProjectionMatrix();
  const endCam = HALL_CAM.clone().add(HALL_POS_EXT);
  // on arrive en regardant droit devant ; le hall oriente ensuite le regard vers la bonne porte
  const endLook = endCam.clone().add(new THREE.Vector3(0, 0, -8));
  const start = new THREE.Vector3(0, 2.4, 26);
  const crossE = (start.z - 0.35) / (start.z - endCam.z); // moment où l'on franchit la porte du bâtiment
  const e0 = eras[0];
  camera.position.copy(start);
  camTarget.copy(start);
  const look = new THREE.Vector3(), ahead = new THREE.Vector3();
  swapStage({
    mode: 'exterior', index: 0, group,
    update(p, t) {
      const e = p * p * (3 - 2 * p);
      camTarget.lerpVectors(start, endCam, e);
      camTarget.x += mouse.x * 0.4 * (1 - e);
      camTarget.y += mouse.y * 0.2 * (1 - e);
      const dt = Math.min(0.1, t - (this.lastT ?? t)); this.lastT = t;
      camera.position.lerp(camTarget, 1 - Math.exp(-dt * 5));
      ahead.set(camera.position.x, 4.6 - e * 2.2, camera.position.z - 8);
      look.lerpVectors(ahead, endLook, sstep(crossE - 0.2, crossE + 0.15, e));
      camera.lookAt(look);
      // en entrant, l'éclairage glisse vers celui du hall
      const inK = sstep(crossE - 0.12, crossE + 0.08, e);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(e0.exposure ?? 1.1, HALL_EXPOSURE, inK);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.45, HALL_ENV, inK);
      bloom.strength = THREE.MathUtils.lerp(e0.bloom, 0.05, inK);
      if (scene.fog) scene.fog.density = e0.density * (1 - inK);
      hall.setLight(0.25 + 0.75 * inK);
      portal.update(t, e + 0.2); env.update(t); hall.updateGuide(t);
      if (!busy && p > 0.995 && camera.position.distanceTo(endCam) < 0.1) { busy = true; showHall(focus, { arrive: true }); window.scrollTo(0, 0); busy = false; }
    },
  });
}

/* ---------- Étape : le grand hall, on navigue de salle en salle ---------- */
function showHall(focus = progress.reached, { exitFrom = -1, finale = false, arrive = false } = {}) {
  focus = Math.max(0, Math.min(4, focus));
  scene.background = new THREE.Color(0x111111);
  scene.fog = null;
  renderer.toneMappingExposure = HALL_EXPOSURE;
  scene.environmentIntensity = HALL_ENV;
  bloom.strength = 0.05;
  camera.fov = isMobile() ? 70 : 55; camera.updateProjectionMatrix();
  const group = new THREE.Group();
  const hall = createHall(chapters, ROMAN);
  group.add(hall.group);
  group.updateMatrixWorld(true);
  applyLocks(hall);
  hall.setGuide(guideDoor());

  let cur = arrive && guideDoor() >= 0 ? guideDoor() : focus, anim = null, exitRoom = null;
  let introUntil = -1; // à l'arrivée : la caméra se tourne doucement vers la porte à ouvrir, puis on rend la main
  const look = new THREE.Vector3(), lookTarget = new THREE.Vector3();
  doorLook(hall.doors[cur], look);
  if (arrive) look.copy(HALL_CAM).add(new THREE.Vector3(0, 0, -8));
  camera.position.copy(HALL_CAM);
  if (exitFrom >= 0) {
    // on ressort de la salle : sa porte se referme derrière nous
    const door = hall.doors[exitFrom];
    const r = buildRoom(exitFrom); r.group.position.copy(ROOM_OFF); door.root.add(r.group);
    door.setOpen(1); door.setTarget(0);
    group.updateMatrixWorld(true);
    exitRoom = { door, r };
    camera.position.copy(door.root.localToWorld(new THREE.Vector3(0, 1.75, 1.6)));
    doorLook(door, look);
  }
  camTarget.copy(camera.position);

  const recap = finale ? `
    <section class="hall-finale card">
      <p class="kicker">Fin de la visite</p>
      <h2>Le musée vous remercie</h2>
      <p>Des premiers écrans tactiles jusqu'à 2046, vous avez ouvert toutes les salles. À vous de construire la suite.</p>
      <ul class="recap">${chapters.map((c) => `<li><b>${c.year}</b><span>${c.event}</span></li>`).join('')}</ul>
      <div class="hall-finale-actions"><button type="button" id="finale-close">Continuer la visite</button><button type="button" class="cta" id="restart">Recommencer le voyage</button></div>
    </section>` : '';
  scrollEl.innerHTML = `${recap}
    <section class="hall-ui" aria-label="Grand hall du musée">
      <p class="kicker" id="hall-kicker">Grand hall · choisissez une salle</p>
      <div class="hall-row">
        <button type="button" class="hall-nav" id="hall-prev" aria-label="Salle précédente">◀</button>
        <div class="hall-info" aria-live="polite">
          <p class="hall-room" id="hall-room"></p>
          <h2 id="hall-name"></h2>
          <p class="hall-status" id="hall-status"></p>
        </div>
        <button type="button" class="hall-nav" id="hall-next" aria-label="Salle suivante">▶</button>
      </div>
      <button type="button" class="cta" id="hall-act"></button>
    </section>`;
  const ui = scrollEl.querySelector('.hall-ui');
  const $ = (id) => document.getElementById(id);
  if (arrive) { ui.classList.add('leaving'); introUntil = 0; }
  if (finale) {
    ui.classList.add('leaving'); // le hall réapparaît quand on ferme le bilan
    $('finale-close').onclick = () => { scrollEl.querySelector('.hall-finale').remove(); ui.classList.remove('leaving'); };
    $('restart').onclick = () => {
      progress = { reached: 0, finished: false, keys: 0 }; saveProgress(progress); renderKeys();
      transition(showExterior);
    };
  }

  function refresh() {
    const c = chapters[cur];
    const st = doorState(cur);
    document.body.dataset.era = String(cur);
    const gd = guideDoor();
    $('hall-kicker').textContent = gd < 0 ? 'Grand hall · toutes les salles sont ouvertes'
      : gd === cur ? 'Grand hall · la lumière vous guide' : `Grand hall · suivez le chemin lumineux vers la salle ${ROMAN[gd]}`;
    $('hall-room').textContent = `Salle ${ROMAN[cur]} · ${c.year}`;
    $('hall-name').textContent = c.event;
    $('hall-status').textContent = st === 'open'
      ? (progress.finished || cur < progress.reached ? 'Défi réussi ✓' : 'Salle ouverte')
      : st === 'key' ? 'Verrouillée · vous avez la clé 🔑'
      : cur === progress.reached + 1 ? `Verrouillée · réussissez le défi de la salle ${ROMAN[cur - 1]} pour gagner la clé`
      : 'Verrouillée 🔒';
    const act = $('hall-act');
    act.textContent = st === 'open' ? 'Entrer dans la salle' : st === 'key' ? 'Utiliser la clé 🔑' : 'Porte verrouillée 🔒';
    act.disabled = st === 'locked';
    act.classList.toggle('key', st === 'key');
    $('hall-prev').disabled = cur === 0;
    $('hall-next').disabled = cur === chapters.length - 1;
    doorLook(hall.doors[cur], lookTarget);
    if (stage) { stage.index = cur; renderNav(); }
  }
  function select(d) {
    if (anim || introUntil !== -1 || d < 0 || d >= chapters.length) return;
    cur = d; refresh();
  }
  function enter(d) {
    const door = hall.doors[d];
    const r = buildRoom(d); r.group.position.copy(ROOM_OFF); door.root.add(r.group);
    group.updateMatrixWorld(true);
    door.setTarget(1);
    const V = THREE.Vector3;
    anim = {
      d, r, t0: null,
      A: camera.position.clone(), B: door.root.localToWorld(new V(0, 1.75, 1.8)),
      C: door.root.localToWorld(ROOM_CAM.clone().add(ROOM_OFF)),
      L0: look.clone(), Ld: doorLook(door, new V()),
      L1: door.root.localToWorld(ROOM_LOOK.clone().add(ROOM_OFF)),
    };
    ui.classList.add('leaving');
    scrollEl.querySelector('.hall-finale')?.remove();
  }
  function act() {
    if (anim || busy || introUntil !== -1) return;
    const st = doorState(cur);
    if (st === 'key') {
      // la clé ouvre la salle suivante
      progress.reached = cur; progress.keys = 0; saveProgress(progress);
      pushProgress({ ...progress, mode: 'hall', chapter: cur + 1 });
      renderKeys(); hall.doors[cur].setLocked(false); hall.setGuide(-1); refresh();
      setTimeout(() => stage?.hall === hall && enter(cur), 500);
    } else if (st === 'open') enter(cur);
  }
  $('hall-prev').onclick = () => select(cur - 1);
  $('hall-next').onclick = () => select(cur + 1);
  $('hall-act').onclick = act;

  const ray = new THREE.Raycaster();
  const roots = hall.doors.map((d) => d.root);
  swapStage({
    mode: 'hall', index: cur, group, hall,
    onKey(e) {
      if (e.key === 'ArrowLeft') { select(cur - 1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { select(cur + 1); e.preventDefault(); }
      else if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) { act(); e.preventDefault(); }
    },
    onClick(ndc) {
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(roots, true)[0];
      if (!hit) return;
      let o = hit.object; while (o && !roots.includes(o)) o = o.parent;
      const d = roots.indexOf(o);
      if (d < 0) return;
      if (d === cur) act(); else select(d);
    },
    update(p, t) {
      const dt = Math.min(0.1, t - (this.lastT ?? t)); this.lastT = t;
      hall.doors.forEach((d) => d.update(dt));
      hall.updateGuide(t);
      if (introUntil === 0) introUntil = t + 3.2;
      if (introUntil > 0 && t > introUntil) { introUntil = -1; ui.classList.remove('leaving'); $('hall-act').focus({ preventScroll: true }); }
      if (exitRoom) {
        exitRoom.r.obj.update(t);
        if (exitRoom.door.open === 0) { exitRoom.door.root.remove(exitRoom.r.group); disposeTree(exitRoom.r.group); exitRoom = null; }
      }
      if (anim) {
        anim.t0 ??= t;
        const s = Math.min(1, (t - anim.t0) / 3.4);
        const s1 = sstep(0, 0.38, s), s2 = sstep(0.38, 1, s);
        if (s < 0.38) { camera.position.lerpVectors(anim.A, anim.B, s1); look.lerpVectors(anim.L0, anim.Ld, s1); }
        else { camera.position.lerpVectors(anim.B, anim.C, s2); look.lerpVectors(anim.Ld, anim.L1, s2); }
        camera.lookAt(look);
        const inK = sstep(0.5, 0.75, s);
        renderer.toneMappingExposure = THREE.MathUtils.lerp(HALL_EXPOSURE, ROOM_EXPOSURE(anim.d), inK);
        scene.environmentIntensity = THREE.MathUtils.lerp(HALL_ENV, 0.15, inK);
        bloom.strength = THREE.MathUtils.lerp(0.05, ROOM_BLOOM(anim.d), inK);
        anim.r.obj.update(t);
        if (s >= 1) { const d = anim.d; anim = null; showChapter(d); window.scrollTo(0, 0); }
        return;
      }
      camTarget.set(HALL_CAM.x + mouse.x * 0.25, HALL_CAM.y + mouse.y * 0.12, HALL_CAM.z);
      camera.position.lerp(camTarget, 1 - Math.exp(-dt * (exitRoom ? 2.5 : 4)));
      // pendant l'arrivée, le regard pivote lentement (après une courte pause) vers la porte guidée
      const turn = introUntil > 0 ? (t > introUntil - 2.6 ? 1.6 : 0) : 4;
      look.lerp(lookTarget, 1 - Math.exp(-dt * turn));
      camera.lookAt(look);
    },
  });
  refresh();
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
  // ombres douces de l'objet sur le piédestal et le sol
  spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; spot.shadow.radius = 4;
  holder.traverse((o) => { if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
  room.group.traverse((o) => { if (o.isMesh && !o.material.transparent) o.receiveShadow = true; });
  const rim = new THREE.PointLight(c.color, 10, 6); rim.position.set(-1.5, 1.5, -1.5); group.add(rim);
  return { group, spin, obj };
}
// Caméra dans la salle (coordonnées locales de la salle)
const ROOM_CAM = new THREE.Vector3(0, 0.4, 6.4);
const ROOM_LOOK = new THREE.Vector3(0, -0.55, 0);
const ROOM_EXPOSURE = (i) => [0.85, 0.9, 0.85, 0.9, 1.0][i] ?? 0.9;
const ROOM_BLOOM = (i) => [0.05, 0.2, 0.1, 0.12, 0.35][i] ?? 0.1;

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
  bloom.strength = ROOM_BLOOM(i);
  const { group: roomGroup, spin, obj } = buildRoom(i);
  group.add(roomGroup);

  scrollEl.innerHTML = `
    <button type="button" class="back-hall" id="back-hall">← Retour au grand hall</button>
    <button type="button" class="play-now" id="play-now">🎮 Relever le défi</button>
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
      <h3>${i === 4 ? 'Le dernier défi' : `La salle ${ROMAN[i + 1]} est verrouillée`}</h3>
      <p>${i === 4 ? 'Réussissez ce dernier défi pour clore le voyage.' : `Réussissez le mini-jeu pour gagner la clé de la salle ${ROMAN[i + 1]}.`}</p>
      <button type="button" class="cta" id="play">Relever le défi</button>
    </article></section>`;
  document.getElementById('play').addEventListener('click', () => openGame(i));
  document.getElementById('play-now').addEventListener('click', () => openGame(i));
  document.getElementById('back-hall').addEventListener('click', () => transition(() => showHall(i, { exitFrom: i })));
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
  let gotKey = false;
  if (last) progress.finished = true;
  else if (i === progress.reached && !progress.finished && !progress.keys) { progress.keys = 1; gotKey = true; }
  saveProgress(progress);
  renderKeys();
  pushProgress({ ...progress, mode: 'chapter', chapter: i + 1 });
  const nextOpen = !last && doorState(i + 1) === 'open';
  document.getElementById('win-title').textContent = last ? 'Toutes les salles sont ouvertes'
    : nextOpen ? 'Défi réussi' : `Vous obtenez la clé de la salle ${ROMAN[i + 1]} 🔑`;
  document.getElementById('win-text').textContent = last
    ? 'Vous avez relevé les cinq défis. Il est temps de regarder le chemin parcouru.'
    : nextOpen ? `La salle ${ROMAN[i + 1]} est déjà ouverte.`
    : `Retournez dans le grand hall et utilisez-la sur la porte de la salle ${ROMAN[i + 1]}.`;
  const next = document.getElementById('win-next');
  next.textContent = last ? 'Voir la fin du voyage' : 'Retour au grand hall';
  next.onclick = () => transition(() => showHall(last ? i : i + 1, { exitFrom: i, finale: last }));
  winEl.hidden = false;
  next.focus();
}

document.getElementById('game-close').addEventListener('click', () => closeGame(false));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !gameEl.hidden && winEl.hidden) closeGame(false);
  else if (gameEl.hidden && !busy) stage?.onKey?.(e);
});
// clic sur une porte du hall
window.addEventListener('click', (e) => {
  if (!gameEl.hidden || busy || !stage?.onClick) return;
  if (e.target.closest('button, a, .card, .hall-ui, #hud')) return;
  stage.onClick(new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1));
});
document.getElementById('brand').addEventListener('click', () => transition(showExterior));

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
  if (gameEl.hidden) composer.render();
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

renderKeys();
showExterior();
