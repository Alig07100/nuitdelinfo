import * as THREE from 'three';
import { texture } from './assets.js';

// Salle de musée où l'on arrive après chaque portail : parquet, murs, tableaux,
// cordons autour du piédestal, rails d'éclairage. Le style évolue avec les salles.
const STYLES = [
  { wall: 0xe9dfcc, trim: 0x8a6a45, floor: ['#7a5232', '#8c6040', '#6c472b'], ceiling: 0xf2ece0, rope: 0x9b1b2a, light: 0xffe6c0 },
  { wall: 0xdfe3e8, trim: 0x6f7781, floor: ['#9a948a', '#a8a298', '#8e887e'], ceiling: 0xf4f6f8, rope: 0x1d3f7a, light: 0xf3f6ff },
  { wall: 0xf3f5f7, trim: 0xc9d3dc, floor: ['#d9dee3', '#e3e7eb', '#cfd5da'], ceiling: 0xffffff, rope: 0x1aa6b8, light: 0xeafcff },
  { wall: 0x2a2433, trim: 0xff4fd8, floor: ['#1b1722', '#221d2b', '#16131c'], ceiling: 0x17131d, rope: 0xff4fd8, light: 0xffe0f6 },
  { wall: 0x1a1930, trim: 0xb48cff, floor: ['#141326', '#19172e', '#100f1f'], ceiling: 0x0f0e1c, rope: 0xb48cff, light: 0xeee6ff },
];

function tex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

function painting(seed, w, h) {
  return tex(256, Math.round(256 * h / w), (x, W, H) => {
    const hue = (seed * 67) % 360;
    const g = x.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, `hsl(${hue},45%,35%)`); g.addColorStop(1, `hsl(${(hue + 60) % 360},55%,60%)`);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) {
      x.fillStyle = `hsla(${(hue + i * 40) % 360},70%,${50 + i * 5}%,.55)`;
      x.beginPath(); x.arc(((seed * 31 + i * 53) % W), ((seed * 17 + i * 71) % H), 20 + ((seed + i) * 13) % 60, 0, Math.PI * 2); x.fill();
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
  const floorMat = index < 2
    ? new THREE.MeshStandardMaterial({ map: texture('hardwood2_diffuse.jpg', { repeat: [4, 4] }), roughnessMap: texture('hardwood2_roughness.jpg', { repeat: [4, 4], srgb: false }), bumpMap: texture('hardwood2_bump.jpg', { repeat: [4, 4], srgb: false }), bumpScale: 0.6, color: index === 0 ? 0xffffff : 0xd8d2c8 })
    : new THREE.MeshStandardMaterial({ map: texture('FloorsCheckerboard_S_Diffuse.jpg', { repeat: [5, 5] }), normalMap: texture('FloorsCheckerboard_S_Normal.jpg', { repeat: [5, 5], srgb: false }), roughness: 0.18, metalness: 0.05, color: index >= 3 ? 0x5a5866 : 0xffffff });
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
  const trim = new THREE.MeshStandardMaterial({ color: s.trim, roughness: 0.6, metalness: index >= 3 ? 0.4 : 0, emissive: index >= 3 ? s.trim : 0x000000, emissiveIntensity: index >= 3 ? 0.6 : 0 });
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
      x.fillStyle = index >= 3 ? '#f2e9ff' : '#3a2e22'; x.textAlign = 'center'; x.textBaseline = 'middle';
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
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: painting(index * 7 + k + 3, w, h), roughness: 0.8 }));
    pic.position.set(x, FLOOR + y + 0.2, backZ + 0.08); g.add(pic);
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.16), new THREE.MeshStandardMaterial({ color: 0xf6f2ea }));
    label.position.set(x + w / 2 + 0.3, FLOOR + 1.45, backZ + 0.03); g.add(label);
  });
  // tableaux des murs latéraux
  for (const side of [-1, 1]) for (let k = 0; k < 2; k++) {
    const z = backZ + 3 + k * 4;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 2.1), frameMat);
    frame.position.set(side * (W / 2 - 0.04), FLOOR + 2.3, z); g.add(frame);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3), new THREE.MeshStandardMaterial({ map: painting(index * 11 + k * 5 + (side > 0 ? 2 : 0), 1.9, 1.3) }));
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

  return { group: g, floorY: FLOOR };
}
