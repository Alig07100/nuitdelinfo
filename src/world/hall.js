import * as THREE from 'three';
import { texture } from './assets.js';

// Grand hall circulaire du musée. L'entrée (venant de l'extérieur) est au sud (+z),
// les 5 portes de salles sont réparties sur l'arc nord, de la plus ancienne à la plus futuriste.
export const HALL_R = 14;
export const DOOR_ANGLES = [-56, -28, 0, 28, 56].map((d) => THREE.MathUtils.degToRad(d));
const DW = 2.4, DH = 3.4;     // ouverture d'une porte
const FRAME_W = 4.2, WALL_H = 7;

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function plankTex() {
  return canvasTex(256, 512, (x) => {
    for (let i = 0; i < 4; i++) {
      const g = x.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
      g.addColorStop(0, '#4a2c17'); g.addColorStop(0.5, '#6e4426'); g.addColorStop(1, '#3f2513');
      x.fillStyle = g; x.fillRect(i * 64, 0, 64, 512);
      x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 3; x.strokeRect(i * 64, 0, 64, 512);
      for (let k = 0; k < 12; k++) { x.strokeStyle = 'rgba(30,15,5,.25)'; x.lineWidth = 1; x.beginPath(); const xx = i * 64 + 6 + Math.random() * 52; x.moveTo(xx, 0); x.bezierCurveTo(xx + 8, 170, xx - 8, 340, xx + 4, 512); x.stroke(); }
    }
  });
}

// Pan de mur percé d'une ouverture, centré sur la porte (origine au sol, +z vers le centre du hall)
function framedWall(hole, mat) {
  const s = new THREE.Shape();
  s.moveTo(-FRAME_W / 2, 0); s.lineTo(FRAME_W / 2, 0); s.lineTo(FRAME_W / 2, WALL_H); s.lineTo(-FRAME_W / 2, WALL_H); s.lineTo(-FRAME_W / 2, 0);
  s.holes.push(hole);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false, curveSegments: 40 }), mat);
  m.position.z = -0.35; m.castShadow = m.receiveShadow = true;
  return m;
}
const rectHole = () => { const h = new THREE.Path(); h.moveTo(-DW / 2, 0); h.lineTo(-DW / 2, DH); h.lineTo(DW / 2, DH); h.lineTo(DW / 2, 0); h.lineTo(-DW / 2, 0); return h; };
const archHole = () => { const h = new THREE.Path(); h.moveTo(-DW / 2, 0); h.lineTo(-DW / 2, DH - DW / 2); h.absarc(0, DH - DW / 2, DW / 2, Math.PI, 0, true); h.lineTo(DW / 2, 0); h.lineTo(-DW / 2, 0); return h; };
const CY = 1.85, CR = 1.45; // portes rondes
const circleHole = () => { const h = new THREE.Path(); h.absarc(0, CY, CR, 0, Math.PI * 2, true); return h; };

// ---- Les 5 portes, de la plus ancienne à la plus futuriste ----
function doorWood() {
  const g = new THREE.Group();
  g.add(framedWall(rectHole(), new THREE.MeshStandardMaterial({ color: 0xd9cdb6, roughness: 0.8 })));
  const stone = new THREE.MeshStandardMaterial({ color: 0xc9bb9e, roughness: 0.7 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, DH + 0.3, 0.2), stone); p.position.set(s * (DW / 2 + 0.15), (DH + 0.3) / 2, 0.08); g.add(p); }
  const top = new THREE.Mesh(new THREE.BoxGeometry(DW + 0.9, 0.35, 0.3), stone); top.position.set(0, DH + 0.35, 0.1); g.add(top);
  const wood = new THREE.MeshStandardMaterial({ map: plankTex(), roughness: 0.7 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 });
  const leaves = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); pivot.position.set(s * DW / 2, 0, -0.1);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DW / 2, DH, 0.1), wood); leaf.position.set(-s * DW / 4, DH / 2, 0); pivot.add(leaf);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(DW / 2 - 0.3, DH * 0.38, 0.03), wood); panel.position.set(-s * DW / 4, DH * 0.7, 0.06); pivot.add(panel);
    const panel2 = panel.clone(); panel2.position.y = DH * 0.27; pivot.add(panel2);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), brass); knob.position.set(-s * (DW / 2 - 0.15), DH * 0.48, 0.08); pivot.add(knob);
    g.add(pivot); return { pivot, s };
  });
  return { group: g, open: (o) => leaves.forEach(({ pivot, s }) => { pivot.rotation.y = s * o * 1.7; }) };
}
function doorSliding() {
  const g = new THREE.Group();
  g.add(framedWall(rectHole(), new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.85 })));
  const alu = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, metalness: 0.9, roughness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd3ff, metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.3 });
  const head = new THREE.Mesh(new THREE.BoxGeometry(DW + 0.4, 0.22, 0.25), alu); head.position.set(0, DH + 0.11, 0.05); g.add(head);
  const panels = [-1, 1].map((s) => {
    const p = new THREE.Group();
    const gl = new THREE.Mesh(new THREE.BoxGeometry(DW / 2 - 0.04, DH - 0.06, 0.03), glass); gl.position.y = DH / 2; p.add(gl);
    for (const [w, h, x, y] of [[DW / 2, 0.06, 0, DH - 0.03], [DW / 2, 0.06, 0, 0.03], [0.06, DH, s * (DW / 4 - 0.03), DH / 2], [0.06, DH, -s * (DW / 4 - 0.03), DH / 2]]) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), alu); f.position.set(x, y, 0); p.add(f);
    }
    p.position.set(s * DW / 4, 0, -0.1); g.add(p); return { p, s };
  });
  return { group: g, open: (o) => panels.forEach(({ p, s }) => { p.position.x = s * (DW / 4 + o * (DW / 2 - 0.05)); }) };
}
function doorArch() {
  const g = new THREE.Group();
  g.add(framedWall(archHole(), new THREE.MeshStandardMaterial({ color: 0xf1f4f8, roughness: 0.3, metalness: 0.1 })));
  const pts = [];
  for (let i = 0; i <= 50; i++) {
    const t = i / 50;
    if (t < 0.3) pts.push(new THREE.Vector3(-DW / 2 - 0.06, (t / 0.3) * (DH - DW / 2), 0.02));
    else if (t > 0.7) pts.push(new THREE.Vector3(DW / 2 + 0.06, (1 - (t - 0.7) / 0.3) * (DH - DW / 2), 0.02));
    else { const a = Math.PI - ((t - 0.3) / 0.4) * Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * (DW / 2 + 0.06), DH - DW / 2 + Math.sin(a) * (DW / 2 + 0.06), 0.02)); }
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 100, 0.025, 6), new THREE.MeshBasicMaterial({ color: 0x7ff6ff })));
  // panneau blanc qui monte dans le mur
  const shape = new THREE.Shape(); shape.moveTo(-DW / 2, 0); shape.lineTo(-DW / 2, DH - DW / 2); shape.absarc(0, DH - DW / 2, DW / 2, Math.PI, 0, true); shape.lineTo(DW / 2, 0); shape.lineTo(-DW / 2, 0);
  const panel = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false, curveSegments: 32 }), new THREE.MeshStandardMaterial({ color: 0xdfe7ee, roughness: 0.25, metalness: 0.2 }));
  panel.position.z = -0.2; g.add(panel);
  // le panneau coulisse dans l'épaisseur du mur, au-dessus de l'ouverture
  return { group: g, open: (o) => { panel.position.y = o * (DH + 0.1); } };
}
function doorRing() {
  const g = new THREE.Group();
  g.add(framedWall(circleHole(), new THREE.MeshStandardMaterial({ color: 0x1c1626, metalness: 0.6, roughness: 0.25 })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(CR + 0.05, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: 0xff4fd8 }));
  ring.position.set(0, CY, 0.02); g.add(ring);
  const halves = [-1, 1].map((s) => {
    const sh = new THREE.Shape(); sh.absarc(0, 0, CR, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5, false); sh.lineTo(0, 0);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 32 }), new THREE.MeshStandardMaterial({ color: 0x2a2036, metalness: 0.8, roughness: 0.3 }));
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.03, CR * 2, 0.06), new THREE.MeshBasicMaterial({ color: 0xff4fd8 }));
    edge.position.set(0, 0, 0.03); m.add(edge);
    m.position.set(0, CY, -0.2); g.add(m); return { m, s };
  });
  return { group: g, open: (o) => halves.forEach(({ m, s }) => { m.position.x = s * o * (CR * 2 + 0.1); }) };
}
function doorIris() {
  const g = new THREE.Group();
  g.add(framedWall(circleHole(), new THREE.MeshStandardMaterial({ color: 0x14122a, metalness: 0.75, roughness: 0.3 })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(CR + 0.08, 0.08, 10, 64), new THREE.MeshStandardMaterial({ color: 0xd9c8ff, emissive: 0x6a3cff, emissiveIntensity: 0.6, metalness: 0.7, roughness: 0.2 }));
  ring.position.set(0, CY, 0.02); g.add(ring);
  const petals = [];
  const N = 8;
  for (let k = 0; k < N; k++) {
    const piv = new THREE.Group(); piv.position.set(0, CY, -0.2 - k * 0.002); piv.rotation.z = (k / N) * Math.PI * 2;
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(CR + 0.05, -0.2); sh.absarc(0, 0, CR + 0.05, -0.15, (Math.PI * 2) / N + 0.1, false); sh.lineTo(0, 0);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 12), new THREE.MeshStandardMaterial({ color: 0x2b2550, metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }));
    const arm = new THREE.Group(); arm.add(m); piv.add(arm); g.add(piv); petals.push(arm);
  }
  return { group: g, open: (o) => petals.forEach((a) => { a.position.x = o * (CR + 0.2); a.rotation.z = o * 0.6; a.scale.setScalar(1 - o * 0.3); }) };
}
const BUILDERS = { portes: doorWood, coulissantes: doorSliding, arche: doorArch, anneau: doorRing, vortex: doorIris };
// Porte isolée (dans les mondes) : même style que dans le hall, grande ouverte, avec sa plaque
export function createDoorFrame(style, text = 'RETOUR AU MUSÉE', sub = 'Le grand hall') {
  const d = (BUILDERS[style] || doorWood)();
  d.open(1);
  const g = new THREE.Group(); g.add(d.group);
  const pl = plaque(text, sub, '#4a3a24'); pl.position.set(0, DH + 1.05, 0.08); g.add(pl);
  const back = pl.clone(); back.rotation.y = Math.PI; back.position.z = -0.43; g.add(back);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

function plaque(text, sub, color) {
  return new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.62), new THREE.MeshStandardMaterial({
    roughness: 0.4, metalness: 0.5,
    map: canvasTex(640, 152, (x, w, h) => {
      x.fillStyle = '#b8955a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e3c78e'; x.fillRect(6, 6, w - 12, h - 12);
      x.fillStyle = '#2a1e0f'; x.textAlign = 'center';
      x.font = '600 44px Cinzel, serif'; x.fillText(text, w / 2, 62);
      let size = 34; do { x.font = `500 ${size}px Inter, sans-serif`; size -= 2; } while (x.measureText(sub).width > w - 40);
      x.fillStyle = color; x.fillText(sub, w / 2, 118);
    }),
  }));
}
function lockSign() {
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), new THREE.MeshBasicMaterial({
    transparent: true,
    map: canvasTex(128, 128, (x) => { x.fillStyle = 'rgba(20,16,10,.85)'; x.beginPath(); x.arc(64, 64, 62, 0, Math.PI * 2); x.fill(); x.font = '72px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🔒', 64, 70); }),
  }));
  return m;
}

export function createHall(chapters, roman, { entranceOpen = false } = {}) {
  const g = new THREE.Group();
  // sol en marbre et rosace centrale
  const floor = new THREE.Mesh(new THREE.CircleGeometry(HALL_R + 0.5, 96), new THREE.MeshStandardMaterial({
    map: texture('FloorsCheckerboard_S_Diffuse.webp', { repeat: [9, 9] }), normalMap: texture('FloorsCheckerboard_S_Normal.webp', { repeat: [9, 9], srgb: false }), roughness: 0.15, color: 0xf2ece0,
  }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; floor.receiveShadow = true; g.add(floor);
  const rosette = new THREE.Mesh(new THREE.CircleGeometry(3.4, 64), new THREE.MeshStandardMaterial({
    roughness: 0.2, metalness: 0.3,
    map: canvasTex(1024, 1024, (x, w) => {
      x.fillStyle = '#1d2a3a'; x.beginPath(); x.arc(512, 512, 510, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#c9a24a'; x.lineWidth = 14; x.beginPath(); x.arc(512, 512, 490, 0, Math.PI * 2); x.stroke();
      x.lineWidth = 6; x.beginPath(); x.arc(512, 512, 330, 0, Math.PI * 2); x.stroke();
      for (let k = 0; k < 16; k++) { x.save(); x.translate(512, 512); x.rotate((k / 16) * Math.PI * 2); x.fillStyle = k % 2 ? '#c9a24a' : '#e8dcc0'; x.beginPath(); x.moveTo(0, -320); x.lineTo(24, -200); x.lineTo(0, -120); x.lineTo(-24, -200); x.fill(); x.restore(); }
      x.fillStyle = '#e8dcc0'; x.font = '600 64px Cinzel, serif'; x.textAlign = 'center'; x.fillText('MUSÉE', 512, 500); x.font = '500 48px Cinzel, serif'; x.fillText('2006 · 2046', 512, 570);
      x.font = '600 40px Cinzel, serif';
      const txt = ' DES RÉUSSITES DE L’HUMANITÉ ✦ DES RÉUSSITES DE L’HUMANITÉ ✦';
      for (let k = 0; k < txt.length; k++) { x.save(); x.translate(512, 512); x.rotate((k / txt.length) * Math.PI * 2); x.fillText(txt[k], 0, -400); x.restore(); }
      void w;
    }),
  }));
  rosette.rotation.x = -Math.PI / 2; rosette.position.y = 0.02; rosette.receiveShadow = true; g.add(rosette);

  // murs circulaires, avec des trous pour l'entrée (sud) et les 5 portes (nord)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe9e0cc, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xc9b48a, roughness: 0.5, metalness: 0.2 });
  const SEG = 144, GAP = 1.665 / HALL_R;
  const gaps = [...DOOR_ANGLES.map((a) => ({ a, half: GAP })), { a: Math.PI, half: GAP }];
  for (let k = 0; k < SEG; k++) {
    const a = (k / SEG) * Math.PI * 2 - Math.PI;
    const near = gaps.some(({ a: ga, half }) => Math.abs(Math.atan2(Math.sin(a - ga), Math.cos(a - ga))) < half);
    const w = (2 * Math.PI * HALL_R) / SEG + 0.02;
    const pos = new THREE.Vector3(Math.sin(a) * HALL_R, 0, -Math.cos(a) * HALL_R);
    if (!near) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(w, WALL_H, 0.3), wallMat);
      panel.position.set(pos.x, WALL_H / 2, pos.z); panel.rotation.y = -a; panel.castShadow = panel.receiveShadow = true; g.add(panel);
    }
    for (const [y, h] of [[0.12, 0.24], [WALL_H - 0.2, 0.3]]) {
      if (near && y < 1) continue;
      const tr = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), trimMat);
      tr.position.set(pos.x * 0.995, y, pos.z * 0.995); tr.rotation.y = -a; g.add(tr);
    }
  }
  // pilastres entre les portes
  const pil = new THREE.MeshStandardMaterial({ color: 0xf2ebdc, roughness: 0.5 });
  for (const a of [-70, -42, -14, 14, 42, 70, -100, 100, -135, 135].map((d) => THREE.MathUtils.degToRad(d))) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, WALL_H - 0.4, 20), pil);
    p.position.set(Math.sin(a) * (HALL_R - 0.35), (WALL_H - 0.4) / 2, -Math.cos(a) * (HALL_R - 0.35)); p.castShadow = true; g.add(p);
  }
  // coupole à caissons et oculus
  const dome = new THREE.Mesh(new THREE.SphereGeometry(HALL_R + 0.2, 64, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({
    side: THREE.BackSide, roughness: 0.9,
    map: canvasTex(1024, 512, (x, w, h) => { x.fillStyle = '#efe6d2'; x.fillRect(0, 0, w, h); for (let r = 0; r < 7; r++) for (let c = 0; c < 32; c++) { x.fillStyle = 'rgba(150,125,85,.25)'; x.fillRect(c * (w / 32) + 5, r * (h / 7) + 5, w / 32 - 10, h / 7 - 10); x.strokeStyle = 'rgba(201,164,74,.5)'; x.strokeRect(c * (w / 32) + 5, r * (h / 7) + 5, w / 32 - 10, h / 7 - 10); } }),
  }));
  dome.scale.y = 0.45; dome.position.y = WALL_H; g.add(dome);
  // enveloppe extérieure de la rotonde (faces avant seulement : invisible depuis l'intérieur)
  const shellMat = new THREE.MeshStandardMaterial({ color: 0xd9cfbb, roughness: 0.85 });
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(HALL_R + 0.2, HALL_R + 0.2, WALL_H + 1.2, 96, 1, true, GAP, Math.PI * 2 - 2 * GAP), shellMat);
  drum.position.y = (WALL_H + 1.2) / 2 - 0.9; g.add(drum);
  const roofDome = new THREE.Mesh(new THREE.SphereGeometry(HALL_R + 0.5, 64, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6f8a86, roughness: 0.55, metalness: 0.4 }));
  roofDome.scale.y = 0.45; roofDome.position.y = WALL_H + 0.25; g.add(roofDome);
  const oculus = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshBasicMaterial({ color: 0xdff0ff }));
  oculus.rotation.x = Math.PI / 2; oculus.position.y = WALL_H + (HALL_R + 0.2) * 0.45 - 0.05; g.add(oculus);

  const furniture = furnish(g);

  // éclairage
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x5a4a38, 0.55); g.add(hemi);
  const sky = new THREE.PointLight(0xeaf4ff, 34, 24, 1.1); sky.position.set(0, WALL_H + 2, 0); g.add(sky);
  const lights = [hemi, sky];
  for (const a of [-2.2, 2.2, Math.PI]) { const l = new THREE.PointLight(0xffe2b8, 9, 12, 1.4); l.position.set(Math.sin(a) * 8, 5.5, -Math.cos(a) * 8); g.add(l); lights.push(l); }

  // entrée principale (côté extérieur), mêmes portes en bois que la salle I
  const entrance = new THREE.Group();
  entrance.position.set(0, 0, HALL_R - 0.05); entrance.rotation.y = -Math.PI;
  const ed = doorWood(); entrance.add(ed.group); ed.open(entranceOpen ? 1 : 0);
  const exitSign = plaque('GRAND HALL', 'Musée des réussites · 2006 – 2046', '#4a3a24');
  exitSign.position.set(0, DH + 1.05, 0.08); exitSign.rotation.y = Math.PI; exitSign.position.z = -0.4; entrance.add(exitSign);
  g.add(entrance);

  // portes
  const doors = chapters.map((c, i) => {
    const a = DOOR_ANGLES[i];
    const root = new THREE.Group();
    root.position.set(Math.sin(a) * (HALL_R - 0.05), 0, -Math.cos(a) * (HALL_R - 0.05));
    root.rotation.y = -a; // +z local vers le centre du hall
    const d = BUILDERS[c.portal] ? BUILDERS[c.portal]() : doorWood();
    root.add(d.group);
    const pl = plaque(`SALLE ${roman[i]}`, c.year.includes('?') ? 'Salle en préparation' : `${c.year} · ${c.event}`, '#4a3a24');
    pl.position.set(0, DH + 1.05, 0.08); root.add(pl);
    const lock = lockSign(); lock.position.set(0, DH * 0.5, 0.25); root.add(lock);
    const light = new THREE.SpotLight(0xfff1d6, 14, 9, 0.5, 0.6, 1.4);
    light.position.set(0, WALL_H - 0.6, 2.2); light.target.position.set(0, 1.2, 0); root.add(light, light.target); lights.push(light);
    g.add(root);
    let open = 0, target = 0;
    return {
      root, index: i,
      get open() { return open; },
      setTarget(v) { target = v; },
      setOpen(v) { open = target = v; d.open(v); },
      setLocked(v) { lock.visible = v; },
      update(dt) { if (open !== target) { open += Math.sign(target - open) * Math.min(Math.abs(target - open), dt * 0.9); d.open(open); } },
    };
  });
  const base = lights.map((l) => l.intensity);
  // k = 0 : éclairage éteint (vu de dehors), 1 : éclairage normal du hall
  const setLight = (k) => lights.forEach((l, n) => { l.intensity = base[n] * k; });

  // Guide : un chemin de lumière au sol et un liseré doré qui pulse autour de la porte à ouvrir
  const guide = new THREE.Group(); g.add(guide);
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9, depthWrite: false });
  const dots = [];
  const dotGeo = new THREE.CircleGeometry(0.09, 20);
  for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(dotGeo, dotMat.clone()); m.rotation.x = -Math.PI / 2; guide.add(m); dots.push(m); }
  const haloPts = [];
  for (let k = 0; k <= 40; k++) { const t = k / 40; haloPts.push(t < 0.25 ? new THREE.Vector3(-DW / 2 - 0.25, (t / 0.25) * (DH + 0.25), 0.3) : t < 0.75 ? new THREE.Vector3(-DW / 2 - 0.25 + ((t - 0.25) / 0.5) * (DW + 0.5), DH + 0.25, 0.3) : new THREE.Vector3(DW / 2 + 0.25, (1 - (t - 0.75) / 0.25) * (DH + 0.25), 0.3)); }
  const halo = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(haloPts, false, 'catmullrom', 0.01), 120, 0.035, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true }));
  const haloLight = new THREE.PointLight(0xffc870, 0, 6, 1.5); haloLight.position.set(0, DH * 0.6, 1.2);
  let guideDoor = -1;
  const from = new THREE.Vector3(0, 0.03, 1.6), to = new THREE.Vector3();
  function setGuide(i) {
    guideDoor = i;
    guide.visible = i >= 0;
    halo.removeFromParent(); haloLight.removeFromParent();
    if (i < 0) return;
    const d = doors[i];
    d.root.add(halo, haloLight);
    d.root.updateMatrixWorld(true);
    d.root.localToWorld(to.set(0, 0, 1.3)); to.y = 0.03;
    dots.forEach((m, k) => m.position.lerpVectors(from, to, k / (dots.length - 1)));
  }
  function updateGuide(t) {
    if (guideDoor < 0) return;
    dots.forEach((m, k) => { const w = (t * 1.2 - k / dots.length) % 1; m.material.opacity = 0.15 + 0.75 * Math.pow(Math.max(0, Math.sin(w * Math.PI)), 3); m.scale.setScalar(0.8 + 0.4 * m.material.opacity); });
    const p = 0.5 + 0.5 * Math.sin(t * 3);
    halo.material.color.setHSL(0.11, 1, 0.55 + p * 0.2);
    haloLight.intensity = 3 + p * 5;
  }
  return { group: g, doors, setLight, setGuide, updateGuide, colliders: furniture.colliders, sights: furniture.sights };
}

/* ---------- Mobilier du grand hall : vitrines d'objets d'avant 2006, bancs, plantes ---------- */
function relic(kind) {
  const g = new THREE.Group();
  const m = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
  if (kind === 'disquette') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.03), m(0x2b4a8a)));
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.035), m(0xc9ccd2, { metalness: 0.9, roughness: 0.3 })); sl.position.y = 0.12; g.add(sl);
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.034), m(0xf2efe6)); lb.position.y = -0.08; g.add(lb);
  } else if (kind === 'cassette') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.27, 0.05), m(0x1c1c1c)));
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.052), m(0xe8b24a)); lb.position.y = 0.04; g.add(lb);
    for (const x of [-0.09, 0.09]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.056, 12), m(0xf2f2f2)); r.rotation.x = Math.PI / 2; r.position.set(x, -0.05, 0); g.add(r); }
  } else if (kind === 'cd') {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.01, 48), m(0xdfe6ee, { metalness: 1, roughness: 0.12 })); d.rotation.x = Math.PI / 2; g.add(d);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16), m(0x222222)); h.rotation.x = Math.PI / 2; g.add(h);
  } else {
    // téléphone à clapet
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.03), m(0x8a8f98, { metalness: 0.7, roughness: 0.3 })); a.position.y = -0.1; g.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.03), m(0x8a8f98, { metalness: 0.7, roughness: 0.3 })); b.position.set(0, 0.1, -0.06); b.rotation.x = -0.5; g.add(b);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.12), new THREE.MeshBasicMaterial({ color: 0x8fd0ff })); sc.position.set(0, 0.11, -0.04); sc.rotation.x = -0.5; g.add(sc);
  }
  return g;
}
function furnish(g) {
  const colliders = [], sights = [];
  const stone = new THREE.MeshStandardMaterial({ color: 0xf0e8d8, roughness: 0.55 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.18, metalness: 0, depthWrite: false });
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.5 });
  const R = HALL_R;
  // vitrines entre les pilastres de la moitié sud
  const relics = [['disquette', 'Disquette', '1971 – 2010'], ['cassette', 'Cassette audio', '1963 – 2000'], ['cd', 'Disque compact', '1982'], ['clapet', 'Téléphone à clapet', '1996']];
  [-118, 118, -153, 153].forEach((deg, k) => {
    const a = THREE.MathUtils.degToRad(deg), r = R - 2.2;
    const x = Math.sin(a) * r, z = -Math.cos(a) * r;
    const v = new THREE.Group(); v.position.set(x, 0, z); v.rotation.y = -a + Math.PI; g.add(v);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), stone); base.position.y = 0.5; v.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.06, 1.08), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.8, roughness: 0.3 })); cap.position.y = 1.02; v.add(cap);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.8, 0.94), glass); box.position.y = 1.45; box.renderOrder = 2; v.add(box);
    const o = relic(relics[k][0]); o.position.y = 1.35; o.rotation.x = -0.2; v.add(o);
    const pl = plaque(relics[k][1].toUpperCase(), relics[k][2], '#4a3a24'); pl.scale.setScalar(0.34); pl.position.set(0, 0.8, 0.505); v.add(pl);
    const spot = new THREE.PointLight(0xfff0d0, 2.5, 3, 1.6); spot.position.set(0, 2.3, 0); v.add(spot);
    colliders.push({ x, z, r: 0.85 }); sights.push(new THREE.Vector3(x, 0, z));
  });
  // bancs tournés vers les portes
  for (const [x, z, ry] of [[-6.5, 3.2, 0.55], [6.5, 3.2, -0.55], [-3.2, 6.2, 0.2], [3.2, 6.2, -0.2]]) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.12, 0.6), wood); seat.position.y = 0.45; b.add(seat);
    for (const dx of [-0.8, 0.8]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.5), wood); l.position.set(dx, 0.22, 0); b.add(l); }
    colliders.push({ x: x + Math.cos(ry) * 0.55, z: z - Math.sin(ry) * 0.55, r: 0.45 }, { x: x - Math.cos(ry) * 0.55, z: z + Math.sin(ry) * 0.55, r: 0.45 });
  }
  // grandes plantes en pot le long des murs
  const pot = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.8 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x3f6f3a, roughness: 0.9, flatShading: true });
  for (const deg of [-84, 84, -128, 128, -166, 166, -14, 14, -42, 42, -70, 70]) {
    const a = THREE.MathUtils.degToRad(deg), r = R - 1.1;
    const x = Math.sin(a) * r, z = -Math.cos(a) * r;
    if (Math.abs(deg) < 75 && Math.abs(deg) % 28 !== 14) continue;
    const p = new THREE.Group(); p.position.set(x, 0, z); g.add(p);
    const pt = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.6, 14), pot); pt.position.y = 0.3; p.add(pt);
    for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42 - k * 0.06, 0), leaf); l.position.set(Math.sin(k * 2.3) * 0.12, 0.85 + k * 0.38, Math.cos(k * 2.3) * 0.12); p.add(l); }
    colliders.push({ x, z, r: 0.4 });
  }
  return { colliders, sights };
}

/* ---------- Vitrine secrète du défi Cyberg : seule une IA branchée au serveur MCP peut l'ouvrir ---------- */
export function createSecretVitrine() {
  const v = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x1d2433, roughness: 0.4, metalness: 0.3 });
  const gold = new THREE.MeshStandardMaterial({ color: 0x5ff2ff, emissive: 0x2ab8c8, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.3 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1, 1.2), stone); base.position.y = 0.5; v.add(base);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.06, 1.28), gold); cap.position.y = 1.02; v.add(cap);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.1, 1.12), new THREE.MeshStandardMaterial({ color: 0x9fdcff, roughness: 0.15, transparent: true, opacity: 0.45, depthWrite: false }));
  glass.position.y = 1.6; glass.renderOrder = 2; v.add(glass);
  // l'objet exposé : une puce d'IA et sa prise MCP
  const tilt = new THREE.Group(); tilt.position.y = 1.55; tilt.rotation.x = 0.5; v.add(tilt);
  const relic = new THREE.Group(); tilt.add(relic);
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.42), new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.8, roughness: 0.3 })); relic.add(chip);
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.2), gold); relic.add(core);
  for (let k = 0; k < 8; k++) for (const s of [-1, 1]) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.1), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3 }));
    pin.position.set(-0.175 + k * 0.05, 0, s * 0.25); relic.add(pin);
    const pin2 = pin.clone(); pin2.rotation.y = Math.PI / 2; pin2.position.set(s * 0.25, 0, -0.175 + k * 0.05); relic.add(pin2);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.015, 8, 48), new THREE.MeshBasicMaterial({ color: 0x5ff2ff, transparent: true, opacity: 0.8 })); ring.rotation.x = Math.PI / 2; relic.add(ring);
  const pl = plaque('IA QU’À DEMANDER', 'Vitrine secrète · défi Cyberg', '#1d4a5a'); pl.scale.setScalar(0.4); pl.position.set(0, 0.75, 0.605); v.add(pl);
  const lock = lockSign(); lock.scale.setScalar(0.8); lock.position.set(0, 1.6, 0.57); v.add(lock);
  const light = new THREE.PointLight(0x5ff2ff, 0, 4, 1.5); light.position.set(0, 2.4, 0.4); v.add(light);
  let open = 0, target = 0;
  return {
    group: v,
    setOpen(o, instant) { target = o ? 1 : 0; if (instant) open = target; lock.visible = !o; },
    update(t, dt) {
      open += (target - open) * Math.min(1, dt * 1.5);
      glass.position.y = 1.6 + open * 1.4; glass.material.opacity = 0.45 * (1 - open);
      glass.visible = open < 0.98;
      tilt.position.y = 1.55 + open * (0.35 + Math.sin(t * 2) * 0.06);
      relic.rotation.y = t * (0.3 + open * 0.9);
      ring.scale.setScalar(1 + open * 0.4 + Math.sin(t * 3) * 0.03 * open);
      light.intensity = open * 6;
    },
  };
}
