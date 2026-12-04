import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rand, canvasTex, skyDome, ground, windowTexture, facadeMaterial, instanced, unitBox, trees, lamps, traffic, carShape, roadTexture, textPlane, sunLight } from './kit.js';
import { texture } from '../world/assets.js';
import { grass, addRealTrees } from '../world/environment.js';

// Les cinq mondes derrière les portes du musée, de plus en plus futuristes.
// Disposition commune : le visiteur arrive en (0, 0, 10) face au piédestal placé en (0, 0, 0) ;
// la porte du retour au musée est derrière lui, en (0, 0, 14).
// Chaque monde renvoie { group, update(t, dt, camera), colliders, constrain, look }.
const clampRadius = (R) => (p) => { const d = Math.hypot(p.x, p.z); if (d > R) { p.x *= R / d; p.z *= R / d; } };
const n = (base, Q) => Math.max(1, Math.round(base * Q.density));
const boxCollider = (x, z, w, d, pad = 0) => ({ minX: x - w / 2 - pad, maxX: x + w / 2 + pad, minZ: z - d / 2 - pad, maxZ: z + d / 2 + pad });
const freeAround = (x, z, r) => Math.hypot(x, z) < r || (Math.abs(x) < 3 && z > 0 && z < 18);

/* ---------- I · 2007 : un parc, de l'herbe et des arbres ---------- */
function nature(Q) {
  const g = new THREE.Group(), up = [], colliders = [];
  const r = rand(11);
  g.add(skyDome({ top: 0x3f7fc8, horizon: 0xcfe3ef, bottom: 0x7a9a6a, sun: [-0.5, 0.55, -0.6] }));
  const sun = sunLight(0xfff0d6, 2.2, [-0.5, 0.75, -0.45], Q); g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight(0xcfe6ff, 0x4a5a2a, 0.9));
  g.add(ground(260, new THREE.MeshStandardMaterial({ map: texture('grass.webp', { repeat: [70, 70] }), color: 0x9fb07a, roughness: 1 })));
  // allée et esplanade
  const sand = new THREE.MeshStandardMaterial({ color: 0xcdbb98, roughness: 0.95 });
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(6.5, 48), sand); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.012; plaza.receiveShadow = true; g.add(plaza);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(3, 60), sand); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, 34); path.receiveShadow = true; g.add(path);
  const path2 = new THREE.Mesh(new THREE.PlaneGeometry(80, 2.4), sand); path2.rotation.x = -Math.PI / 2; path2.position.set(0, 0.011, -14); path2.receiveShadow = true; g.add(path2);
  if (Q.grass) { const gr = grass(Q.grass, { inner: 6.6, outer: 45, exclude: (x, z) => (Math.abs(x) < 1.8 && z > 0) || Math.abs(z + 14) < 1.4 || Math.hypot(x + 20, z + 22) < 9 }); g.add(gr.mesh); up.push((t) => (gr.uniforms.uTime.value = t)); }
  // étang
  const pond = new THREE.Mesh(new THREE.CircleGeometry(8, 40), new THREE.MeshStandardMaterial({ color: 0x3a6f86, roughness: 0.08, metalness: 0.6 }));
  pond.rotation.x = -Math.PI / 2; pond.position.set(-20, 0.03, -22); g.add(pond);
  const shore = new THREE.Mesh(new THREE.RingGeometry(8, 9, 40), new THREE.MeshStandardMaterial({ color: 0x8a7f6a, roughness: 1 }));
  shore.rotation.x = -Math.PI / 2; shore.position.set(-20, 0.025, -22); g.add(shore);
  colliders.push({ x: -20, z: -22, r: 8.2 });
  // arbres
  const spots = [];
  for (let k = 0; k < n(220, Q); k++) {
    const a = r() * Math.PI * 2, d = 12 + Math.pow(r(), 0.7) * 110, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x) < 4 && z > 0) continue; if (Math.abs(z + 14) < 3) continue; if (Math.hypot(x + 20, z + 22) < 11) continue;
    spots.push([x, z, 1 + r() * 0.8]);
    if (d < 45) colliders.push({ x, z, r: 0.45 });
  }
  g.add(trees(spots, { leaf: 0x4f8a38, seed: 5, shadow: Q.shadows }));
  if (Q.realTrees) addRealTrees(g, up, [[-9, -8, 10], [10, -9, 11], [-11, 6, 9], [12, 5, 10], [-7, -20, 12], [8, -24, 12]]);
  [[-9, -8], [10, -9], [-11, 6], [12, 5], [-7, -20], [8, -24]].forEach(([x, z]) => Q.realTrees && colliders.push({ x, z, r: 0.6 }));
  // buissons, rochers, fleurs
  const bush = []; for (let k = 0; k < n(160, Q); k++) { const a = r() * 6.3, d = 8 + r() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 2.5 && z > 0) continue; bush.push({ x, z, y: 0.2, sx: 0.8 + r(), sy: 0.6 + r() * 0.5, sz: 0.8 + r(), color: new THREE.Color().setHSL(0.27 + r() * 0.05, 0.45, 0.22 + r() * 0.1).getHex() }); }
  g.add(instanced(new THREE.IcosahedronGeometry(0.7, 1), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), bush, { shadow: Q.shadows }));
  const rocks = []; for (let k = 0; k < n(60, Q); k++) { const a = r() * 6.3, d = 9 + r() * 70; rocks.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, s: 0.3 + r() * 0.9, ry: r() * 6, sy: 0.5 + r() * 0.4, color: 0x8a8780 }); }
  g.add(instanced(new THREE.DodecahedronGeometry(0.8, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), rocks));
  const flowers = []; for (let k = 0; k < n(700, Q); k++) { const a = r() * 6.3, d = 7 + r() * 35, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 2 && z > 0) continue; flowers.push({ x, z, y: 0.25 + r() * 0.2, s: 0.07 + r() * 0.05, color: [0xffffff, 0xffd23a, 0xff7eb6, 0xb48cff, 0xff6b4a][k % 5] }); }
  g.add(instanced(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), flowers, { shadow: false }));
  // bancs et lampadaires autour de l'esplanade
  const bench = mergeGeometries([new THREE.BoxGeometry(1.8, 0.08, 0.5).translate(0, 0.45, 0), new THREE.BoxGeometry(1.8, 0.45, 0.06).translate(0, 0.75, -0.24), new THREE.BoxGeometry(0.08, 0.45, 0.45).translate(-0.8, 0.22, 0), new THREE.BoxGeometry(0.08, 0.45, 0.45).translate(0.8, 0.22, 0)]);
  const benches = [0.6, 1.4, 2.2, 4.0, 4.8, 5.6].map((a) => ({ x: Math.sin(a) * 7.6, z: Math.cos(a) * 7.6, ry: a + Math.PI }));
  g.add(instanced(bench, new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 0.7 }), benches));
  g.add(lamps([0.3, 1.1, 1.9, 2.7, 3.5, 4.3, 5.1, 5.9].map((a) => [Math.sin(a) * 8.6, Math.cos(a) * 8.6, a]), { color: 0x1e2a22 }));
  // collines lointaines
  const hills = []; for (let k = 0; k < 26; k++) { const a = (k / 26) * 6.3, d = 210 + r() * 40; hills.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, sx: 50 + r() * 40, sy: 18 + r() * 25, sz: 40, color: new THREE.Color().setHSL(0.3, 0.3, 0.3 + r() * 0.08).getHex() }); }
  g.add(instanced(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 1 }), hills, { shadow: false }));
  // oiseaux
  const birdGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.5, 0.1, 0), new THREE.Vector3(0, 0, 0.1), new THREE.Vector3(0, 0, -0.1), new THREE.Vector3(0.5, 0.1, 0), new THREE.Vector3(0, 0, 0.1), new THREE.Vector3(0, 0, -0.1)]);
  const birds = new THREE.InstancedMesh(birdGeo, new THREE.MeshBasicMaterial({ color: 0x222222, side: THREE.DoubleSide }), 14); g.add(birds);
  const bm = new THREE.Matrix4();
  up.push((t) => { for (let k = 0; k < 14; k++) { const a = t * 0.15 + k * 0.45; bm.makeRotationY(-a); bm.setPosition(Math.cos(a) * (30 + k), 22 + Math.sin(t + k) * 2, Math.sin(a) * (30 + k) - 20); birds.setMatrixAt(k, bm.multiply(new THREE.Matrix4().makeScale(1, 1 + Math.sin(t * 8 + k) * 0.6, 1))); } birds.instanceMatrix.needsUpdate = true; });
  return { group: g, sun, up, colliders, constrain: clampRadius(70), exposure: 0.85, env: 0.4, fog: [0xcfe0ea, 60, 260], title: 'Un parc, en 2007' };
}

/* ---------- II · 2022 : une ville d'aujourd'hui ---------- */
function ville(Q) {
  const g = new THREE.Group(), up = [], colliders = [];
  const r = rand(22);
  g.add(skyDome({ top: 0x4d86c6, horizon: 0xd9e4ea, bottom: 0x8a8a8a, sun: [0.4, 0.5, -0.6] }));
  const sun = sunLight(0xfff2dc, 2.4, [0.45, 0.75, -0.5], Q); g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight(0xdde9ff, 0x5a5550, 0.85));
  g.add(ground(400, new THREE.MeshStandardMaterial({ color: 0x9a978f, roughness: 0.95 })));
  // esplanade dallée
  const tiles = canvasTex(256, 256, (x) => { x.fillStyle = '#cfc8bb'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#b3ab9c'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 256); x.moveTo(0, i * 64); x.lineTo(256, i * 64); x.stroke(); } }, [10, 10]);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.8 })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; plaza.receiveShadow = true; g.add(plaza);
  // rues en grille, pâtés de 36 m
  const S = 36, rt = roadTexture(); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.repeat.set(1, 40);
  const roadMat = new THREE.MeshStandardMaterial({ map: rt, roughness: 0.9 });
  const lines = [-3, -2, -1, 0, 1, 2].map((k) => k * S + S / 2);
  lines.forEach((c) => {
    const a = new THREE.Mesh(new THREE.PlaneGeometry(10, 320), roadMat); a.rotation.x = -Math.PI / 2; a.position.set(c, 0.015, 0); a.receiveShadow = true; g.add(a);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(10, 320), roadMat); b.rotation.set(-Math.PI / 2, 0, Math.PI / 2); b.position.set(0, 0.016, c); b.receiveShadow = true; g.add(b);
  });
  // immeubles : trois types de façades (brique, béton, verre)
  const kinds = [
    facadeMaterial(windowTexture({ wall: '#9b5a44', glass: '#2c3440', lit: '#e9d7a8', litRatio: 0.1, seed: 2 }), { cell: [3, 3.2] }),
    facadeMaterial(windowTexture({ wall: '#c9c3b8', glass: '#3a4654', lit: '#f2e3bc', litRatio: 0.08, seed: 3 }), { cell: [2.8, 3.3] }),
    facadeMaterial(windowTexture({ wall: '#5f7486', glass: '#8fb3cf', lit: '#cfe6ff', litRatio: 0.2, seed: 4, band: true, frame: 0.08 }), { cell: [2.2, 3.6], metalness: 0.6, roughness: 0.2 }),
  ];
  const lists = [[], [], []];
  const R = Q.density < 0.6 ? 2 : 3;
  for (let bx = -R; bx <= R; bx++) for (let bz = -R; bz <= R; bz++) {
    if (bx === 0 && bz === 0) continue; // l'esplanade
    const cx = bx * S, cz = bz * S, far = Math.max(Math.abs(bx), Math.abs(bz));
    const cnt = far >= 3 ? 1 : 2 + Math.floor(r() * 3);
    for (let k = 0; k < cnt; k++) {
      const w = cnt === 1 ? 22 : 9 + r() * 6, d = cnt === 1 ? 22 : 9 + r() * 6;
      const x = cnt === 1 ? cx : cx + (k % 2 ? 1 : -1) * 6.5, z = cnt === 1 ? cz : cz + (k < 2 ? -1 : 1) * 6.5;
      const h = 10 + r() * (far >= 2 ? 70 : 35);
      const t = Math.floor(r() * 3);
      lists[t].push({ x, z, sx: w, sy: h, sz: d });
      if (far <= 2) colliders.push(boxCollider(x, z, w, d));
    }
  }
  lists.forEach((l, k) => g.add(instanced(unitBox(), kinds[k], l, { shadow: Q.shadows })));
  // trottoirs : arbres d'alignement et lampadaires
  const st = [], lp = [];
  lines.forEach((c) => { for (let z = -100; z <= 100; z += 12) { if (Math.abs(z - c) < 8) continue; if (Math.abs(c) < 60 && Math.abs(z) < 60) { st.push([c + 6.5, z + 3]); lp.push([c - 6, z, Math.PI]); } } });
  g.add(trees(st.filter((_, k) => k % (Q.density < 0.6 ? 2 : 1) === 0).map(([x, z]) => [x, z, 0.8]), { leaf: 0x557f3a, seed: 9, shadow: Q.shadows }));
  g.add(lamps(lp));
  st.forEach(([x, z]) => Math.abs(x) < 70 && Math.abs(z) < 70 && colliders.push({ x, z, r: 0.35 }));
  // feux tricolores
  const tl = []; [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => tl.push({ x: sx * 13.5, z: sz * 13.5 })));
  g.add(instanced(mergeGeometries([new THREE.CylinderGeometry(0.07, 0.07, 3.2, 6).translate(0, 1.6, 0), new THREE.BoxGeometry(0.3, 0.9, 0.3).translate(0, 3.4, 0)]), new THREE.MeshStandardMaterial({ color: 0x222 }), tl));
  // circulation : voitures normales
  const lanes = [];
  lines.forEach((c) => { lanes.push({ a: new THREE.Vector3(c - 2.4, 0, -150), b: new THREE.Vector3(c - 2.4, 0, 150) }, { a: new THREE.Vector3(c + 2.4, 0, 150), b: new THREE.Vector3(c + 2.4, 0, -150) }, { a: new THREE.Vector3(-150, 0, c + 2.4), b: new THREE.Vector3(150, 0, c + 2.4) }, { a: new THREE.Vector3(150, 0, c - 2.4), b: new THREE.Vector3(-150, 0, c - 2.4) }); });
  const cars = traffic(carShape(), lanes, n(70, Q), { colors: [0xe8e8e8, 0x1d1d1f, 0xb3122a, 0x1f4f99, 0x7a7d80, 0xd9b44a, 0x2c6e49] });
  g.add(cars.group); up.push((t, dt) => cars.update(dt));
  // panneau publicitaire
  const bb = textPlane('NOUVEAU · ChatGPT', 10, 3, { bg: '#0f1b2d', color: '#7fd6ff', font: '700 52px Inter, sans-serif' }); bb.position.set(-18 + 0.1, 14, -12); bb.rotation.y = Math.PI / 2; g.add(bb);
  return { group: g, sun, up, colliders, constrain: (p) => { p.x = Math.max(-90, Math.min(90, p.x)); p.z = Math.max(-90, Math.min(90, p.z)); }, exposure: 0.9, env: 0.4, fog: [0xd4dde4, 80, 330], title: 'Une ville, en 2022' };
}

/* ---------- III · 2024 : une mégapole façon Shenzhen ---------- */
function megapole(Q) {
  const g = new THREE.Group(), up = [], colliders = [];
  const r = rand(33);
  g.add(skyDome({ top: 0x1a1440, horizon: 0xff9a6b, bottom: 0x221a2a, sun: [0.1, 0.04, -1], stars: 0.6 }));
  const sun = sunLight(0xffb48a, 1.2, [0.2, 0.35, -1], Q); g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight(0x8a7ad8, 0x2a1c22, 0.9));
  const plazaTex = canvasTex(256, 256, (x) => { x.fillStyle = '#2b2a30'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#3c3b44'; x.lineWidth = 2; for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, 256); x.moveTo(0, i * 32); x.lineTo(256, i * 32); x.stroke(); } }, [60, 60]);
  g.add(ground(500, new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.5, metalness: 0.25 })));
  const glassT = facadeMaterial(windowTexture({ wall: '#1d2533', glass: '#1a2a3e', lit: '#9fd0ff', litRatio: 0.45, seed: 31, band: true, frame: 0.1 }), { cell: [2.5, 3.5], emissive: 0.9, metalness: 0.7, roughness: 0.2 });
  const goldT = facadeMaterial(windowTexture({ wall: '#3a2c1e', glass: '#3a2a18', lit: '#ffd08a', litRatio: 0.5, seed: 32, frame: 0.12 }), { cell: [2.5, 3.4], emissive: 0.9, metalness: 0.6, roughness: 0.3 });
  // tours torsadées : tranches empilées qui tournent progressivement (un seul appel de dessin)
  const slices = [], slicesB = [];
  const twisted = [[-40, -70, 240, 22, 1.6], [45, -85, 280, 24, -1.2], [-90, -20, 200, 20, 1.0], [95, -30, 220, 20, 2.0], [-30, 70, 180, 18, -1.4], [60, 60, 210, 22, 1.2]];
  twisted.slice(0, Q.density < 0.6 ? 4 : 6).forEach(([x, z, h, w, tw], k) => {
    const N = Math.round(h / 4);
    for (let i = 0; i < N; i++) { const f = i / N; const s = w * (1 - f * 0.35); (k % 2 ? slicesB : slices).push({ x, z, y: i * 4, sx: s, sy: 3.8, sz: s * 0.8, ry: f * tw }); }
    colliders.push({ x, z, r: w * 0.6 });
  });
  g.add(instanced(unitBox(), glassT, slices, { shadow: false }), instanced(unitBox(), goldT, slicesB, { shadow: false }));
  // tour effilée à flèche (façon Ping An) et tour « pantalon »
  const spire = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [16, 0], [15, 120], [12, 300], [8, 380], [2, 420], [0.4, 470], [0, 470]].map(([a, b]) => new THREE.Vector2(a, b)), 8), glassT.clone());
  spire.material.onBeforeCompile = () => {}; spire.material.map = windowTexture({ wall: '#1d2533', glass: '#202c40', lit: '#c8e6ff', litRatio: 0.5, seed: 35, band: true }); spire.material.map.repeat.set(4, 60); spire.material.map.wrapS = spire.material.map.wrapT = THREE.RepeatWrapping; spire.material.emissiveMap = spire.material.map; spire.material.needsUpdate = true;
  spire.position.set(10, 0, -160); g.add(spire);
  const pants = [{ x: -110, z: -120, sx: 18, sy: 160, sz: 22 }, { x: -70, z: -120, sx: 18, sy: 160, sz: 22 }, { x: -90, z: -120, y: 160, sx: 58, sy: 26, sz: 22 }];
  g.add(instanced(unitBox(), goldT, pants, { shadow: false }));
  // forêt de tours ordinaires lumineuses
  const towers = [];
  for (let k = 0; k < n(140, Q); k++) {
    const a = r() * 6.3, d = 45 + Math.pow(r(), 0.8) * 260, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x) < 16 && z > -20 && z < 40) continue;
    const w = 14 + r() * 14, h = 40 + r() * (d > 120 ? 220 : 120);
    towers.push({ x, z, sx: w, sy: h, sz: w * (0.7 + r() * 0.5), ry: r() * 0.4 });
    if (d < 80) colliders.push(boxCollider(x, z, w, w));
  }
  g.add(instanced(unitBox(), glassT, towers, { shadow: false }));
  // bandeaux LED en haut des tours
  g.add(instanced(new THREE.BoxGeometry(1, 0.6, 1).translate(0, 0.3, 0), new THREE.MeshBasicMaterial({ color: 0x5ff2ff }), towers.filter((_, k) => k % 3 === 0).map((t) => ({ ...t, y: t.sy - 2, sx: t.sx * 1.02, sy: 1, sz: t.sz * 1.02 })), { shadow: false }));
  // autoroute surélevée circulaire et voitures électriques de luxe
  const RR = 34, H = 7;
  const seg = []; const pil = [];
  for (let k = 0; k < 64; k++) { const a = (k / 64) * Math.PI * 2; seg.push({ x: Math.cos(a) * RR, y: H, z: Math.sin(a) * RR, sx: 3.5, sy: 0.6, sz: 12, ry: -a }); if (k % 4 === 0) { pil.push({ x: Math.cos(a) * RR, z: Math.sin(a) * RR, sx: 1.2, sy: H, sz: 1.2 }); colliders.push({ x: Math.cos(a) * RR, z: Math.sin(a) * RR, r: 0.9 }); } }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x6a6a74, roughness: 0.6 }), seg.map((s) => ({ ...s, sx: 8, sz: 3.6, ry: -Math.atan2(s.z, s.x) }))));
  g.add(instanced(unitBox(), new THREE.MeshStandardMaterial({ color: 0x4a4a52 }), pil));
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff5fd0 }), seg.map((s) => ({ ...s, y: H - 0.32, sx: 8.1, sy: 0.12, sz: 3.7, ry: -Math.atan2(s.z, s.x) })), { shadow: false }));
  const ring = (rad, y) => ({ a: new THREE.Vector3(rad, y, 0), b: new THREE.Vector3(-rad, y, 0), curve: new THREE.EllipseCurve(0, 0, rad, rad) });
  const ell = (rad, y, cw) => { const pts = []; for (let k = 0; k < 64; k++) { const a = (cw ? -1 : 1) * (k / 64) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad)); } const c = new THREE.CatmullRomCurve3(pts, true); return { a: pts[0], b: pts[32], curve: c }; };
  void ring;
  const ev = (() => {
    const body = mergeGeometries([new THREE.SphereGeometry(1, 20, 10).scale(1, 0.35, 2.4).translate(0, 0.55, 0), new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.75, 0.42, 1.3).translate(0, 0.7, -0.2)]);
    const bars = mergeGeometries([new THREE.BoxGeometry(1.7, 0.06, 0.06).translate(0, 0.6, 2.35)]);
    const rear = new THREE.BoxGeometry(1.7, 0.08, 0.06).translate(0, 0.62, -2.35);
    return { body, mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15, metalness: 0.9 }), extra: [{ geo: bars, mat: new THREE.MeshBasicMaterial({ color: 0xbff8ff }) }, { geo: rear, mat: new THREE.MeshBasicMaterial({ color: 0xff2a4a }) }] };
  })();
  const evLanes = [ell(RR - 1.5, H + 0.3, false), ell(RR + 1.5, H + 0.3, true)];
  [-1, 1].forEach((s) => evLanes.push({ a: new THREE.Vector3(s * 22, 0, -200), b: new THREE.Vector3(s * 22, 0, 200) }, { a: new THREE.Vector3(-200, 0, s * 60 - 40), b: new THREE.Vector3(200, 0, s * 60 - 40) }));
  evLanes.forEach((l) => { if (!l.curve) return; l.a = new THREE.Vector3(0, 0, 0); l.b = new THREE.Vector3(2 * Math.PI * (RR), 0, 0); });
  const evs = traffic(ev, evLanes, n(50, Q), { colors: [0xf2f2f2, 0x0d0d10, 0x1f3a8a, 0x8a1f2c, 0x9aa3ad, 0x2a6a5a], speed: [10, 18] });
  g.add(evs.group); up.push((t, dt) => evs.update(dt));
  // routes au sol
  const rd = roadTexture(); rd.wrapS = rd.wrapT = THREE.RepeatWrapping; rd.repeat.set(1, 50);
  [-1, 1].forEach((s) => { const a = new THREE.Mesh(new THREE.PlaneGeometry(9, 400), new THREE.MeshStandardMaterial({ map: rd, roughness: 0.4, metalness: 0.3 })); a.rotation.x = -Math.PI / 2; a.position.set(s * 22, 0.02, 0); g.add(a); });
  // enseignes lumineuses
  [['深圳 · 2024', 0xff4fd8, -26, 18, -8, Math.PI / 2], ['未来 FUTURE', 0x5ff2ff, 26, 22, -14, -Math.PI / 2], ['EV ⚡ 100 %', 0x7dff9a, -14, 30, -60, 0]].forEach(([txt, c, x, y, z, ry]) => {
    const col = '#' + new THREE.Color(c).getHexString();
    const p = textPlane(txt, 16, 4, { color: col, font: '800 80px Inter, sans-serif', glow: true, bg: 'rgba(5,5,15,.6)' }); p.position.set(x, y, z); p.rotation.y = ry; g.add(p);
  });
  // lanternes et arbres taillés sur l'esplanade
  g.add(trees([[-9, -6], [9, -6], [-9, 6], [9, 6], [-12, 0], [12, 0]].map(([x, z]) => [x, z, 0.7]), { leaf: 0x2f6a4a, seed: 4, shadow: Q.shadows }));
  [[-9, -6], [9, -6], [-9, 6], [9, 6], [-12, 0], [12, 0]].forEach(([x, z]) => colliders.push({ x, z, r: 0.4 }));
  g.add(lamps([[-5, -10], [5, -10], [-5, 10], [5, 10], [-14, -14], [14, -14]].map(([x, z]) => [x, z, 0]), { light: 0xff9ad8, color: 0x111 }));
  return { group: g, sun, up, colliders, constrain: clampRadius(80), exposure: 1.0, env: 0.3, fog: [0x3a2a44, 90, 520], title: 'Une mégapole, en 2024' };
}

/* ---------- IV · 2039 : ville verte et voitures volantes ---------- */
function volante(Q) {
  const g = new THREE.Group(), up = [], colliders = [];
  const r = rand(44);
  g.add(skyDome({ top: 0x3aa6e0, horizon: 0xe6f6ff, bottom: 0xa9c9b8, sun: [-0.3, 0.6, -0.7] }));
  const sun = sunLight(0xfff6e6, 2.3, [-0.35, 0.8, -0.5], Q); g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight(0xe6f6ff, 0x5f7a5a, 1.0));
  g.add(ground(500, new THREE.MeshStandardMaterial({ map: texture('grass.webp', { repeat: [90, 90] }), color: 0x8fbf7a, roughness: 1 })));
  const walk = new THREE.Mesh(new THREE.RingGeometry(5, 8, 48), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 })); walk.rotation.x = -Math.PI / 2; walk.position.y = 0.02; walk.receiveShadow = true; g.add(walk);
  const canal = new THREE.Mesh(new THREE.PlaneGeometry(10, 500), new THREE.MeshStandardMaterial({ color: 0x3d8fb0, roughness: 0.05, metalness: 0.7 })); canal.rotation.x = -Math.PI / 2; canal.position.set(-30, 0.03, 0); g.add(canal);
  colliders.push({ minX: -35, maxX: -25, minZ: -250, maxZ: 250 });
  // tours rondes blanches à terrasses végétalisées
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.35, metalness: 0.1 });
  const glass = facadeMaterial(windowTexture({ wall: '#e9eef0', glass: '#6fb7d6', lit: '#bfe8ff', litRatio: 0.3, seed: 41, band: true, frame: 0.06 }), { cell: [2.4, 3.6], metalness: 0.5, roughness: 0.15 });
  const cores = [], decks = [], greens = [], bridges = [];
  const towerSpots = [];
  for (let k = 0; k < n(70, Q); k++) {
    const a = r() * 6.3, d = 40 + Math.pow(r(), 0.8) * 220, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.abs(x + 30) < 14) continue;
    const rad = 7 + r() * 8, h = 60 + r() * 170;
    towerSpots.push({ x, z, rad, h });
    cores.push({ x, z, sx: rad, sy: h, sz: rad });
    for (let y = 14; y < h - 6; y += 14 + Math.floor(r() * 2) * 7) { decks.push({ x, z, y, sx: rad * 1.35, sy: 1, sz: rad * 1.35 }); greens.push({ x, z, y: y + 1, sx: rad * 1.3, sy: 0.8, sz: rad * 1.3, color: new THREE.Color().setHSL(0.28 + r() * 0.06, 0.5, 0.3).getHex() }); }
    if (d < 90) colliders.push({ x, z, r: rad * 1.05 });
  }
  g.add(instanced(new THREE.CylinderGeometry(1, 1, 1, 24).translate(0, 0.5, 0), glass, cores, { shadow: Q.shadows }));
  g.add(instanced(new THREE.CylinderGeometry(1, 1, 1, 24), white, decks, { shadow: false }));
  g.add(instanced(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.9 }), greens, { shadow: false }));
  for (let k = 0; k < towerSpots.length - 1; k += 2) {
    const A = towerSpots[k], B = towerSpots[k + 1]; const dist = Math.hypot(A.x - B.x, A.z - B.z); if (dist > 90) continue;
    const y = Math.min(A.h, B.h) * 0.55;
    bridges.push({ x: (A.x + B.x) / 2, y, z: (A.z + B.z) / 2, sx: 3.5, sy: 2.5, sz: dist, ry: Math.atan2(B.x - A.x, B.z - A.z) });
  }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), glass, bridges, { shadow: false }));
  // arbres et jardins au sol
  const sp = []; for (let k = 0; k < n(160, Q); k++) { const a = r() * 6.3, d = 10 + r() * 80, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x) < 3 && z > 0) continue; if (Math.abs(x + 30) < 7) continue; if (towerSpots.some((t) => Math.hypot(t.x - x, t.z - z) < t.rad + 3)) continue; sp.push([x, z, 0.9 + r() * 0.5]); if (d < 40) colliders.push({ x, z, r: 0.45 }); }
  g.add(trees(sp, { leaf: 0x5aa046, seed: 6, shadow: Q.shadows }));
  // voitures volantes sur des couloirs aériens
  const fly = (() => {
    const body = mergeGeometries([new THREE.SphereGeometry(1, 20, 12).scale(1.1, 0.55, 2.2), new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.8, 0.55, 1.2).translate(0, 0.3, 0.2)]);
    const ringGeo = new THREE.TorusGeometry(1.2, 0.12, 8, 24).rotateX(Math.PI / 2).translate(0, -0.45, 0);
    return { body, mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.7 }), extra: [{ geo: ringGeo, mat: new THREE.MeshBasicMaterial({ color: 0x7ff6ff }) }] };
  })();
  const air = [];
  for (let k = 0; k < 10; k++) {
    const rad = 25 + k * 14, y = 10 + (k % 5) * 12 + r() * 6, pts = [];
    for (let i = 0; i < 48; i++) { const a = (k % 2 ? -1 : 1) * (i / 48) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * rad, y + Math.sin(a * 3) * 3, Math.sin(a) * rad * 0.8)); }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    air.push({ a: new THREE.Vector3(), b: new THREE.Vector3(curve.getLength(), 0, 0), curve });
  }
  const flyers = traffic(fly, air, n(90, Q), { colors: [0xffffff, 0xff7a59, 0x2f80ed, 0xf2c94c, 0x27ae60, 0xbb6bd9], speed: [12, 22], loop: true });
  g.add(flyers.group); up.push((t, dt) => flyers.update(dt));
  // hologrammes d'animaux (le traducteur de 2039)
  const holo = ['🐋', '🐘', '🦜', '🐺', '🐬'].map((e, k) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (x) => { x.font = '200px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 128, 140); }), transparent: true, opacity: 0.55, depthWrite: false }));
    const a = -1.2 + k * 0.6; s.position.set(Math.sin(a) * 60, 30 + k * 6, -Math.cos(a) * 60); s.scale.setScalar(14); g.add(s); return s;
  });
  up.push((t) => holo.forEach((s, k) => { s.position.y = 30 + k * 6 + Math.sin(t + k) * 1.5; }));
  // train magnétique en hauteur
  const rail = []; for (let k = -12; k <= 12; k++) { rail.push({ x: 50, y: 14, z: k * 10, sx: 2, sy: 0.8, sz: 10.2 }); if (k % 2 === 0) rail.push({ x: 50, y: 0, z: k * 10, sx: 1, sy: 14, sz: 1, py: true }); }
  g.add(instanced(unitBox(), white, rail));
  const train = new THREE.Mesh(new THREE.CapsuleGeometry(1.5, 40, 6, 16).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.6, roughness: 0.2 }));
  train.position.set(50, 16.5, 0); g.add(train);
  up.push((t) => { train.position.z = ((t * 30) % 300) - 150; });
  return { group: g, sun, up, colliders, constrain: clampRadius(80), exposure: 0.85, env: 0.45, fog: [0xdcefff, 90, 520], title: 'Une ville volante, en 2039' };
}

/* ---------- V · 2046 : îles flottantes, anneau géant et cristaux ---------- */
function horizon(Q) {
  const g = new THREE.Group(), up = [], colliders = [];
  const r = rand(55);
  g.add(skyDome({ top: 0x05031a, horizon: 0x3a1a6a, bottom: 0x0a0618, sun: [0.3, 0.2, -1], stars: 1 }));
  const sun = sunLight(0xd9c8ff, 1.4, [0.3, 0.6, -0.8], Q); g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight(0x9a7aff, 0x140a2a, 0.9));
  const gridTex = canvasTex(256, 256, (x) => { x.fillStyle = '#0c0a1c'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#6a4cff'; x.lineWidth = 2; x.strokeRect(0, 0, 256, 256); x.strokeStyle = 'rgba(180,140,255,.25)'; x.strokeRect(64, 64, 128, 128); }, [80, 80]);
  g.add(ground(500, new THREE.MeshStandardMaterial({ map: gridTex, emissiveMap: gridTex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.8 })));
  // aurore
  const aur = new THREE.Mesh(new THREE.CylinderGeometry(400, 400, 160, 64, 1, true), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uT; varying vec2 vUv; void main(){ float w = sin(vUv.x * 40.0 + uT * 0.5 + sin(vUv.x * 13.0 + uT) * 2.0) * 0.5 + 0.5; float a = smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.4, vUv.y) * w * 0.35; gl_FragColor = vec4(mix(vec3(0.2,1.0,0.7), vec3(0.6,0.3,1.0), vUv.y), a); }',
  }));
  aur.position.y = 140; g.add(aur); up.push((t) => (aur.material.uniforms.uT.value = t));
  // anneau orbital géant
  const ring = new THREE.Mesh(new THREE.TorusGeometry(160, 5, 12, 120), new THREE.MeshStandardMaterial({ color: 0xcfc6ff, emissive: 0x6a3cff, emissiveIntensity: 0.4, metalness: 0.9, roughness: 0.3 }));
  ring.position.set(0, 60, -220); ring.rotation.set(1.1, 0.2, 0); g.add(ring);
  up.push((t) => (ring.rotation.z = t * 0.02));
  // tours de cristal
  const crystals = [];
  for (let k = 0; k < n(90, Q); k++) { const a = r() * 6.3, d = 40 + Math.pow(r(), 0.7) * 230, x = Math.cos(a) * d, z = Math.sin(a) * d; const w = 6 + r() * 10, h = 50 + r() * 220; crystals.push({ x, z, y: h / 2, sx: w, sy: h / 2, sz: w, ry: r() * 3, color: new THREE.Color().setHSL(0.72 + r() * 0.12, 0.7, 0.55).getHex() }); if (d < 80) colliders.push({ x, z, r: w * 0.8 }); }
  g.add(instanced(new THREE.OctahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.1, metalness: 0.3, emissive: 0x2a1060, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }), crystals, { shadow: false }));
  // îles flottantes avec arbres
  const isl = [], top = [], islandTrees = [];
  for (let k = 0; k < n(24, Q); k++) { const a = r() * 6.3, d = 50 + r() * 160, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 25 + r() * 70, s = 6 + r() * 10; isl.push({ x, y, z, s, sy: s * 1.4 }); top.push({ x, y: y + 0.2, z, s: s * 0.98, sy: 1 }); islandTrees.push([x, z, y]); }
  g.add(instanced(new THREE.ConeGeometry(1, 1, 7).rotateX(Math.PI).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: 0x4a3a5a, roughness: 1, flatShading: true }), isl, { shadow: false }));
  g.add(instanced(new THREE.CylinderGeometry(1, 1, 0.6, 7), new THREE.MeshStandardMaterial({ color: 0x5fbf7a, roughness: 1, flatShading: true }), top, { shadow: false }));
  const tr = trees(islandTrees.map(([x, z]) => [x, z, 1.2]), { leaf: 0x7fe0a0, seed: 8, shadow: false });
  tr.children.forEach((m) => { const mat = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, mat); mat.decompose(p, q, s); p.y = islandTrees[i][2] + 0.4; mat.compose(p, q, s); m.setMatrixAt(i, mat); } m.instanceMatrix.needsUpdate = true; });
  g.add(tr);
  // essaim de drones lumineux
  const D = n(260, Q);
  const drones = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.35, 0), new THREE.MeshBasicMaterial({ color: 0xbff8ff }), D); drones.frustumCulled = false; g.add(drones);
  const dm = new THREE.Matrix4();
  up.push((t) => { for (let k = 0; k < D; k++) { const a = t * 0.2 + k * 0.37, b = t * 0.13 + k * 0.91; dm.makeTranslation(Math.sin(a) * (40 + (k % 40)), 30 + Math.sin(b) * 20 + (k % 7) * 3, Math.cos(a * 1.3) * (40 + (k % 30)) - 30); drones.setMatrixAt(k, dm); } drones.instanceMatrix.needsUpdate = true; });
  // ascenseur spatial et ponts de lumière
  const lift = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.5, 900, 12), new THREE.MeshBasicMaterial({ color: 0xd9c8ff }));
  lift.position.set(-120, 450, -260); g.add(lift);
  const beams = [];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; beams.push({ x: Math.cos(a) * 30, y: 0.06, z: Math.sin(a) * 30, sx: 0.6, sy: 0.05, sz: 50, ry: -a + Math.PI / 2 }); }
  g.add(instanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x8a6aff }), beams, { shadow: false }));
  return { group: g, sun, up, colliders, constrain: clampRadius(80), exposure: 1.0, env: 0.3, fog: [0x1a0f3a, 100, 560], title: 'Un horizon, en 2046' };
}

const BUILDERS = [nature, ville, megapole, volante, horizon];
export function createWorld(i, Q) {
  const w = (BUILDERS[i] || nature)(Q);
  // on garde dégagés l'esplanade et le chemin vers la porte
  w.colliders = w.colliders.filter((c) => (c.r !== undefined ? !freeAround(c.x, c.z, 6 + c.r) : true));
  w.group.traverse((o) => { if (o.isMesh && o.material?.transparent) o.castShadow = false; });
  return w;
}
