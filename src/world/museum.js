import * as THREE from 'three';
import { texture } from './assets.js';

// Salle de musée où l'on arrive après chaque portail : parquet, murs, tableaux,
// cordons autour du piédestal, rails d'éclairage. Le style évolue avec les salles.
const STYLES = [
  { wall: 0xe9dfcc, trim: 0x8a6a45, floor: ['#7a5232', '#8c6040', '#6c472b'], ceiling: 0xf2ece0, rope: 0x9b1b2a, light: 0xffe6c0 },
  { wall: 0x1c2533, trim: 0x7fd6ff, floor: ['#9a948a', '#a8a298', '#8e887e'], ceiling: 0xf4f6f8, rope: 0x1d3f7a, light: 0xf3f6ff },
  { wall: 0xf3f5f7, trim: 0xc9d3dc, floor: ['#d9dee3', '#e3e7eb', '#cfd5da'], ceiling: 0xffffff, rope: 0x1aa6b8, light: 0xeafcff },
  { wall: 0x2f4536, trim: 0xc8a26a, floor: ['#1b1722', '#221d2b', '#16131c'], ceiling: 0x223328, rope: 0x2f7a4a, light: 0xfff1d6 },
  { wall: 0x1a1930, trim: 0xb48cff, floor: ['#141326', '#19172e', '#100f1f'], ceiling: 0x0f0e1c, rope: 0xb48cff, light: 0xeee6ff },
];

function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// Œuvres exposées aux murs, liées à l'invention de la salle
function themed(index, seed, w, h) {
  const rnd = (k) => { const v = Math.sin(seed * 91.7 + k * 13.1) * 43758.5; return v - Math.floor(v); };
  return tex(384, Math.round(384 * h / w), (x, W, H) => {
    if (index === 0) {
      // affiches : téléphones, icônes et gestes tactiles
      x.fillStyle = ['#f4efe6', '#1d1d1f', '#e8f0fb'][seed % 3]; x.fillRect(0, 0, W, H);
      const pw = Math.min(W, H) * 0.42, ph = pw * 1.9, px = W / 2 - pw / 2, py = H / 2 - ph / 2;
      x.fillStyle = '#111'; x.beginPath(); x.roundRect(px, py, pw, ph, pw * 0.16); x.fill();
      const g = x.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, '#2b6be0'); g.addColorStop(1, '#8a2be2');
      x.fillStyle = g; x.fillRect(px + pw * 0.08, py + ph * 0.12, pw * 0.84, ph * 0.72);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { x.fillStyle = `hsl(${(i * 70 + j * 40 + seed * 30) % 360},75%,60%)`; x.beginPath(); x.roundRect(px + pw * (0.13 + i * 0.2), py + ph * (0.16 + j * 0.13), pw * 0.14, pw * 0.14, 4); x.fill(); }
      x.strokeStyle = seed % 3 === 1 ? '#fff' : '#222'; x.lineWidth = 3;
      x.beginPath(); x.arc(px + pw * 1.25, py + ph * 0.6, 16, 0, 7); x.stroke();
      x.font = `600 ${Math.round(W / 14)}px Inter, sans-serif`; x.fillStyle = seed % 3 === 1 ? '#fff' : '#222'; x.textAlign = 'center';
      x.fillText(['2007', 'Glisser', 'Pincer', 'Toucher'][seed % 4], W / 2, H - 14);
    } else if (index === 1) {
      // écrans : réseaux de neurones et texte généré
      x.fillStyle = '#06101d'; x.fillRect(0, 0, W, H);
      const layers = [3, 5, 5, 2], nodes = [];
      layers.forEach((n, l) => { for (let i = 0; i < n; i++) nodes.push({ l, x: W * (0.15 + l * 0.23), y: H * ((i + 1) / (n + 1)) }); });
      x.strokeStyle = 'rgba(127,214,255,.25)'; x.lineWidth = 1;
      nodes.forEach((a) => nodes.forEach((b) => { if (b.l === a.l + 1) { x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } }));
      nodes.forEach((n, k) => { x.fillStyle = rnd(k) > 0.5 ? '#7fd6ff' : '#ffd23a'; x.beginPath(); x.arc(n.x, n.y, 7, 0, 7); x.fill(); });
      x.fillStyle = '#7fd6ff'; x.font = '14px monospace'; x.fillText('> ' + ['Bonjour ! Comment puis-je aider ?', 'Traduction : terminée', 'Résumé en 3 points…'][seed % 3], 12, H - 14);
    } else if (index === 2) {
      // neurones et imagerie du cerveau
      x.fillStyle = seed % 2 ? '#f6fbfc' : '#0b1c24'; x.fillRect(0, 0, W, H);
      const col = seed % 2 ? 'rgba(20,120,140,.8)' : 'rgba(95,242,255,.85)';
      const branch = (bx, by, a, len, d) => { if (d > 6 || len < 4) return; const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len; x.strokeStyle = col; x.lineWidth = 7 - d; x.beginPath(); x.moveTo(bx, by); x.lineTo(ex, ey); x.stroke(); branch(ex, ey, a - 0.4 - rnd(d) * 0.3, len * 0.72, d + 1); branch(ex, ey, a + 0.4 + rnd(d + 9) * 0.3, len * 0.72, d + 1); };
      for (let k = 0; k < 2; k++) { const cx = W * (0.3 + k * 0.4), cy = H * (0.4 + rnd(k) * 0.2); x.fillStyle = col; x.beginPath(); x.arc(cx, cy, 12, 0, 7); x.fill(); for (let a = 0; a < 5; a++) branch(cx, cy, (a / 5) * Math.PI * 2 + rnd(a), 34, 1); }
    } else if (index === 3) {
      // animaux dans la nature et ondes sonores
      const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, ['#bfe3f2', '#f5d7a1', '#cde8d0'][seed % 3]); sky.addColorStop(1, ['#2f6f8f', '#c2763d', '#3d7a4f'][seed % 3]);
      x.fillStyle = sky; x.fillRect(0, 0, W, H);
      x.font = `${Math.round(H * 0.42)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(['🐋', '🐘', '🦜', '🐺', '🐬', '🦉'][seed % 6], W / 2, H * 0.52);
      x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3;
      for (let r = 1; r <= 3; r++) { x.beginPath(); x.arc(W / 2 + H * 0.28, H * 0.42, r * 16, -0.7, 0.7); x.stroke(); }
    } else {
      const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1a0f3a'); g.addColorStop(1, '#5b2ca0');
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${rnd(i) * 0.8})`; x.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 2, 2); }
      x.strokeStyle = '#b48cff'; x.lineWidth = 2; x.beginPath(); x.arc(W / 2, H / 2, Math.min(W, H) * 0.3, 0, 7); x.stroke();
    }
  });
}

export function createMuseumRoom(index, chapter, roman) {
  const s = STYLES[Math.min(index, STYLES.length - 1)];
  const g = new THREE.Group();
  const FLOOR = -1.95, W = 16, D = 16, H = 6.2;
  const backZ = -5.5;

  // parquet à lames
  const floorTex = tex(512, 512, (x, w, h) => {
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      let off = (r % 2) * 90;
      for (let c = -1; c < 4; c++) {
        x.fillStyle = s.floor[(r + c + 3) % 3];
        x.fillRect(c * 180 + off, r * (h / rows), 180, h / rows);
        x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.strokeRect(c * 180 + off, r * (h / rows), 180, h / rows);
      }
    }
  }, [6, 6]);
  // sols réalistes : parquet ancien pour les premières salles, dallage poli ensuite
  const floorMat = index < 2 || index === 3
    ? new THREE.MeshStandardMaterial({ map: texture('hardwood2_diffuse.webp', { repeat: [4, 4] }), roughnessMap: texture('hardwood2_roughness.webp', { repeat: [4, 4], srgb: false }), bumpMap: texture('hardwood2_bump.webp', { repeat: [4, 4], srgb: false }), bumpScale: 0.6, color: index === 0 ? 0xffffff : index === 3 ? 0xb8a68c : 0x8f939c })
    : new THREE.MeshStandardMaterial({ map: texture('FloorsCheckerboard_S_Diffuse.webp', { repeat: [5, 5] }), normalMap: texture('FloorsCheckerboard_S_Normal.webp', { repeat: [5, 5], srgb: false }), roughness: 0.18, metalness: 0.05, color: index >= 4 ? 0x5a5866 : 0xffffff });
  void floorTex;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
  floor.receiveShadow = true;
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, FLOOR, backZ + D / 2); g.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: s.wall, roughness: 0.9 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); back.position.set(0, FLOOR + H / 2, backZ); g.add(back);
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat);
    wall.rotation.y = -side * Math.PI / 2; wall.position.set(side * W / 2, FLOOR + H / 2, backZ + D / 2); g.add(wall);
  }
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); front.rotation.y = Math.PI; front.position.set(0, FLOOR + H / 2, backZ + D); g.add(front);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: s.ceiling, roughness: 1 }));
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, FLOOR + H, backZ + D / 2); g.add(ceiling);

  // plinthes et cimaise
  const trim = new THREE.MeshStandardMaterial({ color: s.trim, roughness: 0.6, metalness: index >= 3 ? 0.4 : 0, emissive: index === 1 || index >= 4 ? s.trim : 0x000000, emissiveIntensity: index === 1 || index >= 4 ? 0.6 : 0 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, 0.22, 0.06), trim); base.position.set(0, FLOOR + 0.11, backZ + 0.03); g.add(base);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(W, 0.06, 0.06), trim); rail.position.set(0, FLOOR + 3.9, backZ + 0.03); g.add(rail);
  for (const side of [-1, 1]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, D), trim); b.position.set(side * (W / 2 - 0.03), FLOOR + 0.11, backZ + D / 2); g.add(b);
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, D), trim); r.position.set(side * (W / 2 - 0.03), FLOOR + 3.9, backZ + D / 2); g.add(r);
  }

  // titre de la salle sur le mur du fond
  const title = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.8), new THREE.MeshBasicMaterial({
    transparent: true,
    map: tex(1024, 128, (x, w, h) => {
      x.fillStyle = index === 1 ? '#bfeaff' : index === 3 ? '#f3ead6' : index >= 4 ? '#f2e9ff' : '#3a2e22'; x.textAlign = 'center'; x.textBaseline = 'middle';
      const label = `SALLE ${roman} · ${chapter.event.toUpperCase()}`;
      let size = 56;
      do { x.font = `${index < 1 ? '600' : '500'} ${size}px ${index < 1 ? 'Cinzel, serif' : 'Inter, sans-serif'}`; size -= 2; } while (x.measureText(label).width > w - 40 && size > 20);
      x.fillText(label, w / 2, h / 2);
    }),
  }));
  title.position.set(0, FLOOR + 4.6, backZ + 0.02); g.add(title);

  // tableaux et leurs cartels
  const frameMat = new THREE.MeshStandardMaterial({ color: index < 1 ? 0xb08a3c : index < 3 ? 0x2b2f36 : s.trim, metalness: 0.6, roughness: 0.4 });
  const art = [
    [-5.2, 1.9, 1.6, 1.2], [5.2, 1.9, 1.6, 1.2], [-3, 2.1, 1.1, 1.5], [3, 2.1, 1.1, 1.5],
  ];
  art.forEach(([x, y, w, h], k) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.06), frameMat);
    frame.position.set(x, FLOOR + y + 0.2, backZ + 0.04); g.add(frame);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), index === 1 ? new THREE.MeshBasicMaterial({ map: themed(index, k, w, h) }) : new THREE.MeshStandardMaterial({ map: themed(index, k, w, h), roughness: 0.8 }));
    pic.position.set(x, FLOOR + y + 0.2, backZ + 0.08); g.add(pic);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.16), new THREE.MeshStandardMaterial({ color: 0xf6f2ea }));
    label.position.set(x + w / 2 + 0.3, FLOOR + 1.45, backZ + 0.03); g.add(label);
  });
  // tableaux des murs latéraux
  for (const side of [-1, 1]) for (let k = 0; k < 2; k++) {
    const z = backZ + 3 + k * 4;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 2.1), frameMat);
    frame.position.set(side * (W / 2 - 0.04), FLOOR + 2.3, z); g.add(frame);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), index === 1 ? new THREE.MeshBasicMaterial({ map: themed(index, 4 + k + (side > 0 ? 2 : 0), 1.9, 1.3) }) : new THREE.MeshStandardMaterial({ map: themed(index, 4 + k + (side > 0 ? 2 : 0), 1.9, 1.3) }));
    pic.rotation.y = -side * Math.PI / 2; pic.position.set(side * (W / 2 - 0.08), FLOOR + 2.3, z); g.add(pic);
  }

  // bancs
  const benchMat = new THREE.MeshStandardMaterial({ color: index < 2 ? 0x3a2a1e : 0xe8ecf0, roughness: 0.5 });
  for (const side of [-1, 1]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.6), benchMat); seat.position.set(side * 5, FLOOR + 0.45, 1.5); g.add(seat);
    for (const dx of [-0.9, 0.9]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.5), benchMat); leg.position.set(side * 5 + dx, FLOOR + 0.22, 1.5); g.add(leg); }
  }

  // potelets et cordons autour du piédestal
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.25 });
  const posts = [[-1.4, 1.4], [1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]].map(([x, z]) => new THREE.Vector3(x, FLOOR, z));
  posts.forEach((p) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 10), brass); post.position.set(p.x, FLOOR + 0.48, p.z); g.add(post);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 20), brass); foot.position.set(p.x, FLOOR + 0.03, p.z); g.add(foot);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), brass); knob.position.set(p.x, FLOOR + 0.98, p.z); g.add(knob);
  });
  const ropeMat = new THREE.MeshStandardMaterial({ color: s.rope, roughness: 0.8 });
  for (let k = 0; k < 4; k++) {
    if (k === 0) continue; // côté visiteur ouvert, pour ne pas cacher le cartel
    const a = posts[k], b = posts[(k + 1) % 4];
    const mid = a.clone().lerp(b, 0.5); mid.y = FLOOR + 0.62;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a.x, FLOOR + 0.9, a.z), mid, new THREE.Vector3(b.x, FLOOR + 0.9, b.z));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.025, 6), ropeMat));
  }

  // rails de spots au plafond
  const railMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.7, roughness: 0.4 });
  for (const z of [-3.5, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(12, 0.06, 0.08), railMat); r.position.set(0, FLOOR + H - 0.1, z); g.add(r);
    for (let k = -2; k <= 2; k++) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.3, 12), railMat);
      can.position.set(k * 2.4, FLOOR + H - 0.3, z); can.rotation.x = z < 0 ? 0.5 : -0.4; g.add(can);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), new THREE.MeshBasicMaterial({ color: s.light }));
      lens.position.set(k * 2.4, FLOOR + H - 0.46, z + (z < 0 ? 0.07 : -0.06)); lens.rotation.x = Math.PI / 2 + (z < 0 ? 0.5 : -0.4); g.add(lens);
    }
  }

  // éclairage : ambiance douce, lumières qui lèchent les murs
  g.add(new THREE.HemisphereLight(s.light, 0x3a3028, index >= 3 ? 0.5 : 0.45));
  for (const x of [-5, 0, 5]) {
    const wash = new THREE.PointLight(s.light, index >= 3 ? 5 : 4, 8, 1.6);
    wash.position.set(x, FLOOR + H - 1, backZ + 1.6); g.add(wash);
  }
  const fill = new THREE.PointLight(s.light, 2.5, 14, 1.2); fill.position.set(0, FLOOR + 3.5, 4); g.add(fill);

  // halo de lumière au sol autour du piédestal : on repère l'invention dès l'entrée
  const c = new THREE.Color(chapter.color);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.3, 64), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    map: tex(256, 256, (x) => { const r = x.createRadialGradient(128, 128, 30, 128, 128, 128); r.addColorStop(0, `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},.45)`); r.addColorStop(0.55, `rgba(${c.r * 255 | 0},${c.g * 255 | 0},${c.b * 255 | 0},.18)`); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); }),
  }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(0, FLOOR + 0.01, 0); g.add(pool);

  return { group: g, floorY: FLOOR };
}
