import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Objets 3D procéduraux des chapitres. Chacun renvoie { group, update(t) },
// centré sur l'origine et haut d'environ 2,5 unités.

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.1, ...o });

/* 1969 : l'IMP (Honeywell 516) et son télétype */
function imp() {
  const g = new THREE.Group();
  const cabinet = new THREE.Mesh(new RoundedBoxGeometry(1.1, 2.3, 0.8, 3, 0.04), std(0xb9b2a3, { roughness: 0.5 }));
  g.add(cabinet);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.02), std(0x23324a));
  panel.position.set(0, 0.55, 0.41); g.add(panel);
  // voyants
  const lights = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 64);
  const m = new THREE.Matrix4(); const col = new THREE.Color();
  for (let i = 0; i < 64; i++) {
    m.makeTranslation(-0.4 + (i % 16) * 0.053, 0.78 - Math.floor(i / 16) * 0.1, 0.43);
    lights.setMatrixAt(i, m); lights.setColorAt(i, col.setHex(0x331a00));
  }
  g.add(lights);
  // interrupteurs
  for (let i = 0; i < 16; i++) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.05), std(i % 4 === 0 ? 0xc23b22 : 0xeeeeee));
    sw.position.set(-0.4 + i * 0.053, 0.3, 0.44); g.add(sw);
  }
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.18), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8e0c8'; x.font = '600 34px monospace'; x.textAlign = 'center'; x.fillText('IMP  No 1', w / 2, 44); }),
  }));
  label.position.set(0, -0.05, 0.405); g.add(label);
  // grilles d'aération
  for (let i = 0; i < 8; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.025, 0.01), std(0x3a3833));
    slot.position.set(0, -0.4 - i * 0.07, 0.405); g.add(slot);
  }
  // télétype
  const tty = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.35, 0.6, 2, 0.05), std(0x9da39a));
  tty.add(body);
  const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 16), std(0xf3efe2));
  paper.rotation.z = Math.PI / 2; paper.position.set(0, 0.2, -0.15); tty.add(paper);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.45), new THREE.MeshStandardMaterial({
    side: THREE.DoubleSide,
    map: canvasTex(256, 210, (x, w, h) => { x.fillStyle = '#f3efe2'; x.fillRect(0, 0, w, h); x.fillStyle = '#222'; x.font = '28px monospace'; x.fillText('> L', 20, 70); x.fillText('> O', 20, 110); x.fillStyle = '#b3261e'; x.fillText('** CRASH **', 20, 160); }),
  }));
  sheet.position.set(0, 0.42, -0.12); sheet.rotation.x = -0.25; tty.add(sheet);
  const keys = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.22), std(0x2b2b2b));
  keys.position.set(0, 0.19, 0.15); tty.add(keys);
  tty.position.set(1.05, -0.95, 0.2); tty.rotation.y = -0.35;
  g.add(tty);
  g.position.x = -0.3;
  const wrapper = new THREE.Group(); wrapper.add(g);
  return {
    group: wrapper,
    update: (t) => {
      const step = Math.floor(t * 6);
      for (let i = 0; i < 64; i++) {
        const on = ((i * 2654435761 + step * 97) >>> 0) % 7 < 3;
        lights.setColorAt(i, col.setHex(on ? 0xffb347 : 0x3a1d00));
      }
      lights.instanceColor.needsUpdate = true;
    },
  };
}

/* 1981 : IBM PC 5150 */
function ibmpc() {
  const g = new THREE.Group();
  const beige = std(0xd8cfb8, { roughness: 0.55 });
  const unit = new THREE.Mesh(new RoundedBoxGeometry(2, 0.55, 1.5, 2, 0.03), beige);
  unit.position.y = -0.5; g.add(unit);
  for (const x of [0.15, 0.62]) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.02), std(0x3b3a37));
    bay.position.set(x, -0.5, 0.76); g.add(bay);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.02), std(0x111111));
    slot.position.set(x, -0.47, 0.775); g.add(slot);
  }
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.12), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 64, (x, w, h) => { x.fillStyle = '#d8cfb8'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f3f8f'; x.font = '700 34px sans-serif'; x.fillText('PC 5150', 40, 45); }),
  }));
  badge.position.set(-0.6, -0.42, 0.761); g.add(badge);
  // écran
  const mon = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.2, 1.1, 3, 0.08), beige);
  mon.position.set(0, 0.42, -0.1); g.add(mon);
  const screenTex = canvasTex(512, 384, (x, w, h) => {
    x.fillStyle = '#031a08'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#33ff66'; x.shadowColor = '#33ff66'; x.shadowBlur = 8; x.font = '28px monospace';
    ['IBM Personal Computer DOS', 'Version 1.00', '(C)Copyright IBM Corp 1981', '', 'A>dir', ' COMMAND  COM', ' BASIC    COM', '', 'A>_'].forEach((l, i) => x.fillText(l, 24, 48 + i * 36));
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.86), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.position.set(0, 0.45, 0.455); g.add(screen);
  // clavier
  const kb = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.08, 0.6, 2, 0.02), beige);
  kb.position.set(0, -0.85, 1.25); kb.rotation.x = 0.08; g.add(kb);
  const keyGeo = new THREE.BoxGeometry(0.1, 0.05, 0.1);
  const keys = new THREE.InstancedMesh(keyGeo, std(0x8f877a), 60);
  const m = new THREE.Matrix4(); let k = 0;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 15; c++) { m.makeTranslation(-0.8 + c * 0.115, -0.79 + r * 0.01, 1.05 + r * 0.12); keys.setMatrixAt(k++, m); }
  g.add(keys);
  g.position.y = 0.2;
  const w = new THREE.Group(); w.add(g);
  return { group: w, update: (t) => { screen.material.color.setScalar(0.85 + Math.sin(t * 30) * 0.03); } };
}

/* 1991 : NeXTcube, premier serveur web */
function nextcube() {
  const g = new THREE.Group();
  const black = std(0x16161a, { roughness: 0.35, metalness: 0.4 });
  const cube = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.4, 1.4, 2, 0.02), black);
  cube.position.set(0.6, -0.4, 0); g.add(cube);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), new THREE.MeshBasicMaterial({
    transparent: true,
    map: canvasTex(128, 128, (x) => {
      x.translate(64, 64); x.rotate(-0.25);
      const cs = ['#e6332a', '#f6a800', '#2a9d3f', '#8c3fb0'];
      x.fillStyle = cs[0]; x.fillRect(-40, -40, 40, 40); x.fillStyle = cs[1]; x.fillRect(0, -40, 40, 40);
      x.fillStyle = cs[2]; x.fillRect(-40, 0, 40, 40); x.fillStyle = cs[3]; x.fillRect(0, 0, 40, 40);
      x.fillStyle = '#000'; x.font = '700 26px sans-serif'; x.textAlign = 'center'; x.fillText('NeXT', 0, 10);
    }),
  }));
  logo.position.set(0.6 - 0.45, -0.4 + 0.45, 0.705); g.add(logo);
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.3), new THREE.MeshBasicMaterial({
    map: canvasTex(320, 140, (x, w, h) => {
      x.fillStyle = '#f7f3e3'; x.fillRect(0, 0, w, h); x.fillStyle = '#c0161b'; x.font = '700 24px sans-serif';
      x.fillText('This machine is a server.', 12, 40); x.fillText('DO NOT POWER IT', 12, 80); x.fillText('DOWN!!', 12, 118);
    }),
  }));
  sticker.position.set(0.75, -0.65, 0.706); sticker.rotation.z = 0.03; g.add(sticker);
  // écran MegaPixel
  const mon = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.15, 0.9, 3, 0.05), black);
  mon.position.set(-0.75, 0.55, -0.4); mon.rotation.y = 0.35; g.add(mon);
  const screenTex = canvasTex(512, 384, (x, w, h) => {
    x.fillStyle = '#d9d9d9'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.fillRect(30, 30, 452, 320); x.strokeStyle = '#222'; x.strokeRect(30, 30, 452, 320);
    x.fillStyle = '#222'; x.fillRect(30, 30, 452, 26); x.fillStyle = '#fff'; x.font = '16px sans-serif'; x.fillText('WorldWideWeb', 200, 48);
    x.fillStyle = '#000'; x.font = '700 26px serif'; x.fillText('World Wide Web', 50, 100);
    x.font = '17px serif';
    ['The WorldWideWeb (W3) is a wide-area', 'hypermedia information retrieval', 'initiative aiming to give universal', 'access to a large universe of documents.'].forEach((l, i) => x.fillText(l, 50, 140 + i * 26));
    x.fillStyle = '#0000ee'; x.fillText('What\'s out there?', 50, 270); x.fillRect(50, 274, 140, 1.5);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.92), new THREE.MeshBasicMaterial({ map: screenTex, color: 0x8a8a8a }));
  screen.position.set(0, 0, 0.452); mon.add(screen);
  const w = new THREE.Group(); w.add(g);
  return { group: w, update: () => {} };
}

/* 2007 : le smartphone tactile */
function iphone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.15, 2.2, 0.13, 6, 0.12), std(0xb8bcc2, { metalness: 0.9, roughness: 0.3 }));
  g.add(body);
  const front = new THREE.Mesh(new RoundedBoxGeometry(1.1, 2.15, 0.02, 6, 0.01), std(0x050505, { roughness: 0.1, metalness: 0.2 }));
  front.position.z = 0.06; g.add(front);
  const icons = ['#4cd964', '#5ac8fa', '#ffcc00', '#ff3b30', '#5856d6', '#ff9500', '#34aadc', '#8e8e93', '#ff2d55', '#007aff', '#4cd964', '#ffcc00', '#5ac8fa', '#ff9500', '#ff3b30', '#5856d6'];
  const screenTex = canvasTex(320, 480, (x, w, h) => {
    const grd = x.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0b2a5b'); grd.addColorStop(1, '#3a0f4a');
    x.fillStyle = grd; x.fillRect(0, 0, w, h);
    x.fillStyle = '#fff'; x.font = '600 14px sans-serif'; x.fillText('9:41', 145, 16);
    icons.forEach((c, i) => {
      const cx = 22 + (i % 4) * 74, cy = 36 + Math.floor(i / 4) * 86;
      x.fillStyle = c; x.beginPath(); x.roundRect(cx, cy, 56, 56, 12); x.fill();
      x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.roundRect(cx, cy, 56, 26, [12, 12, 0, 0]); x.fill();
    });
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, 395, w, 85);
    ['#4cd964', '#007aff', '#5ac8fa', '#ff9500'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.roundRect(22 + i * 74, 408, 56, 56, 12); x.fill(); });
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.32), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.position.z = 0.072; g.add(screen);
  const home = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.085, 32), new THREE.MeshBasicMaterial({ color: 0x555555 }));
  home.position.set(0, -0.88, 0.072); g.add(home);
  const speaker = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.025), new THREE.MeshBasicMaterial({ color: 0x333333 }));
  speaker.position.set(0, 0.88, 0.072); g.add(speaker);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.35), std(0x1c1c1c));
  back.position.set(0, -0.9, -0.071); back.rotation.y = Math.PI; g.add(back);
  // bulles de notifications
  const bubbles = [];
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), new THREE.MeshBasicMaterial({ color: [0x4cd964, 0x007aff, 0xff3b30][i % 3] }));
    g.add(b); bubbles.push(b);
  }
  const w = new THREE.Group(); w.add(g);
  return {
    group: w,
    update: (t) => {
      bubbles.forEach((b, i) => {
        const a = t * 0.8 + (i / 6) * Math.PI * 2;
        b.position.set(Math.cos(a) * 1.0, Math.sin(a * 1.3) * 0.9, Math.sin(a) * 0.5);
      });
    },
  };
}

/* 2022 : puce d'IA et réseau de neurones */
function aichip() {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 2), std(0x0f3d2a, { roughness: 0.7 }));
  g.add(board);
  const traces = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({
    transparent: true,
    map: canvasTex(512, 512, (x, w) => {
      x.strokeStyle = 'rgba(255,214,120,.8)'; x.lineWidth = 3;
      for (let i = 0; i < 40; i++) {
        const side = i % 4, o = 60 + (i * 37) % 392;
        x.beginPath();
        if (side === 0) { x.moveTo(o, 0); x.lineTo(o, 120); x.lineTo(256, 180); }
        if (side === 1) { x.moveTo(w, o); x.lineTo(w - 120, o); x.lineTo(330, 256); }
        if (side === 2) { x.moveTo(o, w); x.lineTo(o, w - 120); x.lineTo(256, 330); }
        if (side === 3) { x.moveTo(0, o); x.lineTo(120, o); x.lineTo(180, 256); }
        x.stroke();
      }
    }),
  }));
  traces.rotation.x = -Math.PI / 2; traces.position.y = 0.041; g.add(traces);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.14, 0.95, 2, 0.03), std(0xb9c0c8, { metalness: 0.95, roughness: 0.25 }));
  lid.position.y = 0.12; g.add(lid);
  const core = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 256, (x, w, h) => {
      x.fillStyle = '#071a1f'; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#5ff2ff'; x.lineWidth = 3; x.strokeRect(20, 20, 216, 216);
      x.fillStyle = '#5ff2ff'; x.font = '700 64px monospace'; x.textAlign = 'center'; x.fillText('LLM', 128, 150);
    }),
  }));
  core.rotation.x = -Math.PI / 2; core.position.y = 0.196; g.add(core);
  // réseau de neurones au-dessus
  const net = new THREE.Group();
  const nodes = [];
  const layers = [4, 6, 6, 3];
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0x9ff9ff });
  layers.forEach((n, li) => {
    for (let i = 0; i < n; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), nodeMat);
      s.position.set((i - (n - 1) / 2) * 0.32, 0.6 + li * 0.42, 0);
      net.add(s); nodes.push({ mesh: s, layer: li });
    }
  });
  const linePts = [];
  for (const a of nodes) for (const b of nodes) if (b.layer === a.layer + 1) linePts.push(a.mesh.position, b.mesh.position);
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(linePts), new THREE.LineBasicMaterial({ color: 0x5ff2ff, transparent: true, opacity: 0.35 }));
  net.add(lines); g.add(net);
  g.position.y = -0.9;
  const w = new THREE.Group(); w.add(g);
  return {
    group: w,
    update: (t) => {
      net.rotation.y = t * 0.4;
      lines.material.opacity = 0.25 + Math.sin(t * 3) * 0.15;
      nodes.forEach((n, i) => n.mesh.scale.setScalar(1 + Math.max(0, Math.sin(t * 4 - n.layer * 1.2 + i)) * 0.6));
    },
  };
}

/* Vitrine en attente : un hologramme « ? » en attendant l'invention */
function mystere() {
  const g = new THREE.Group();
  const cube = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), new THREE.MeshStandardMaterial({ color: 0x9ff9ff, emissive: 0x2a8fa0, emissiveIntensity: 0.6, transparent: true, opacity: 0.25, roughness: 0.1 }));
  g.add(cube);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry), new THREE.LineBasicMaterial({ color: 0x9ff9ff }));
  g.add(edges);
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
    map: canvasTex(256, 256, (x) => { x.fillStyle = '#ffffff'; x.font = '700 200px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 128, 140); }),
  }));
  g.add(q);
  return { group: g, update: (t) => { q.rotation.y = -t * 1.2; cube.material.opacity = 0.2 + Math.sin(t * 2) * 0.06; g.position.y = Math.sin(t * 1.3) * 0.08; } };
}

const builders = { imp, ibmpc, nextcube, iphone, aichip, mystere };

export function createObject(kind) {
  return (builders[kind] || imp)();
}
