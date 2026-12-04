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

/* 2024 : l'implant cérébral Neuralink (N1), maquette agrandie : boîtier en titane, 64 fils souples plantés dans le cortex */
function neuralink() {
  const g = new THREE.Group();
  // surface du cerveau (sillons et circonvolutions), légèrement translucide pour voir les fils
  const EX = 0.82, EY = 0.5, EZ = 0.62;
  const cortexGeo = new THREE.SphereGeometry(1, 128, 64, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = cortexGeo.attributes.position, v = new THREE.Vector3();
  for (let k = 0; k < pos.count; k++) {
    v.fromBufferAttribute(pos, k);
    const gyri = Math.sin(v.x * 11 + Math.sin(v.z * 7) * 2) * Math.cos(v.z * 10 + Math.sin(v.y * 6) * 1.5);
    v.multiplyScalar(1 + gyri * 0.035 * Math.min(1, v.y * 4));
    pos.setXYZ(k, v.x * EX, v.y * EY, v.z * EZ);
  }
  cortexGeo.computeVertexNormals();
  const cortex = new THREE.Mesh(cortexGeo, new THREE.MeshPhysicalMaterial({
    color: 0xe9a3a7, roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.25, transparent: true, opacity: 0.85, side: THREE.DoubleSide,
  }));
  g.add(cortex);
  const base = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshStandardMaterial({ color: 0xb87a80, roughness: 0.7 }));
  base.rotation.x = -Math.PI / 2; base.scale.set(EX, EZ, 1); base.position.y = 0.002; g.add(base);
  // l'implant : un disque de titane de la taille d'une pièce, coque transparente et bobine de recharge
  const puck = new THREE.Group();
  puck.position.set(0, 1.35, 0); puck.rotation.x = 0.5;
  const R = 0.5;
  const prof = [[0, -0.11], [R - 0.04, -0.11], [R, -0.07], [R, 0.05], [R - 0.03, 0.09], [0, 0.09]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 72), new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 1, roughness: 0.28 }));
  body.castShadow = true; puck.add(body);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(R * 0.72, 0.035, 10, 72), new THREE.MeshStandardMaterial({ color: 0xc87533, metalness: 1, roughness: 0.3 }));
  coil.rotation.x = Math.PI / 2; coil.position.y = 0.12; puck.add(coil);
  const board = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.55, R * 0.55, 0.03, 48), new THREE.MeshStandardMaterial({
    roughness: 0.5, metalness: 0.3,
    map: canvasTex(256, 256, (x) => {
      x.fillStyle = '#1b3b2a'; x.fillRect(0, 0, 256, 256);
      x.strokeStyle = 'rgba(230,190,110,.9)'; x.lineWidth = 2;
      for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(128, 128); const a = (i / 26) * Math.PI * 2; x.lineTo(128 + Math.cos(a) * 60, 128 + Math.sin(a) * 60); x.lineTo(128 + Math.cos(a + 0.2) * 120, 128 + Math.sin(a + 0.2) * 120); x.stroke(); }
      x.fillStyle = '#111'; x.fillRect(96, 96, 64, 64); x.fillStyle = '#9aa'; x.font = '700 18px monospace'; x.textAlign = 'center'; x.fillText('N1', 128, 134);
    }),
  }));
  board.position.y = 0.105; puck.add(board);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(R * 1.05, 64, 16, 0, Math.PI * 2, 0, 0.5), new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.05, transmission: 0, transparent: true, opacity: 0.22, clearcoat: 1, depthWrite: false,
  }));
  cap.scale.y = 0.55; cap.position.y = 0.09 - R * 1.05 * Math.cos(0.5) * 0.55; puck.add(cap);
  g.add(puck);
  g.updateMatrixWorld(true);
  // 64 fils, plus fins qu'un cheveu dans la réalité, qui partent du bord et plongent dans le cortex
  const threadMat = new THREE.MeshStandardMaterial({ color: 0xd8c27a, metalness: 0.6, roughness: 0.35 });
  const tipMat = new THREE.MeshBasicMaterial({ color: 0x7ff6ff });
  const curves = [];
  const threads = new THREE.Group();
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2 + Math.sin(k * 12.9) * 0.05;
    const start = puck.localToWorld(new THREE.Vector3(Math.cos(a) * (R - 0.06), -0.11, Math.sin(a) * (R - 0.06)));
    // point d'insertion sur la surface du cerveau, autour du sommet
    const el = 0.15 + (((k * 37) % 13) / 13) * 0.75, az = a + Math.sin(k * 3.1) * 0.4;
    const end = new THREE.Vector3(Math.sin(el) * Math.cos(az) * EX, Math.cos(el) * EY, Math.sin(el) * Math.sin(az) * EZ).multiplyScalar(0.98);
    const mid1 = start.clone().lerp(end, 0.35); mid1.x *= 1.5; mid1.z *= 1.5; mid1.y += 0.05;
    const mid2 = end.clone().multiplyScalar(1.12); mid2.y += 0.08;
    const c = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
    curves.push(c);
    threads.add(new THREE.Mesh(new THREE.TubeGeometry(c, 28, 0.005, 4), threadMat));
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 4), tipMat); tip.position.copy(end); threads.add(tip);
  }
  g.add(threads);
  // influx nerveux qui remontent les fils jusqu'à l'implant
  const pulses = [];
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0x9ffcff });
  for (let k = 0; k < 18; k++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), pulseMat);
    g.add(m); pulses.push({ m, c: curves[(k * 23) % 64], o: k / 18 });
  }
  const glow = new THREE.PointLight(0x7ff6ff, 1.2, 2.5); glow.position.set(0, 0.75, 0); g.add(glow);
  g.position.y = -0.9;
  const w = new THREE.Group(); w.add(g);
  return {
    group: w,
    update: (t) => {
      pulses.forEach((p) => { const u = 1 - ((t * 0.35 + p.o) % 1); p.c.getPointAt(u, p.m.position); p.m.scale.setScalar(0.6 + Math.sin(u * Math.PI) * 0.8); });
      glow.intensity = 1 + Math.sin(t * 2.4) * 0.4;
    },
  };
}

/* 2039 : le traducteur universel des animaux (appareil de poche, onde du cri, sens proposés) */
function traducteur() {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(1.05, 1.7, 0.22, 6, 0.12), new THREE.MeshPhysicalMaterial({ color: 0xbdb8b0, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 }));
  shell.castShadow = true; g.add(shell);
  const screenTex = canvasTex(512, 640, () => {});
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.08), new THREE.MeshBasicMaterial({ map: screenTex }));
  scr.position.set(0, 0.2, 0.112); g.add(scr);
  const grille = new THREE.Mesh(new THREE.CircleGeometry(0.17, 40), new THREE.MeshStandardMaterial({
    color: 0x2a2f38, roughness: 0.8, map: canvasTex(128, 128, (x) => { x.fillStyle = '#2a2f38'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#0d0f13'; for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { x.beginPath(); x.arc(10 + i * 13.5, 10 + j * 13.5, 3.5, 0, 7); x.fill(); } }),
  }));
  grille.position.set(0, -0.6, 0.112); g.add(grille);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.015, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff4fd8 }));
  ring.position.copy(grille.position); g.add(ring);
  // hologrammes d'animaux au-dessus de l'appareil
  const holo = new THREE.Group(); holo.position.y = 1.35; g.add(holo);
  const animals = ['🐋', '🐘', '🦜', '🐺', '🐬'];
  const sprites = animals.map((a, k) => {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (x) => { x.font = '96px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(a, 64, 70); }), transparent: true, opacity: 0.9, depthWrite: false }));
    sp.scale.setScalar(0.42); holo.add(sp); return { sp, a: (k / animals.length) * Math.PI * 2 };
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.9, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false }));
  cone.rotation.x = Math.PI; cone.position.y = 1.15; g.add(cone);
  const glow = new THREE.PointLight(0xff4fd8, 0.6, 2.5); glow.position.set(0, 1.3, 0.3); g.add(glow);
  g.position.y = -0.2;
  const w = new THREE.Group(); w.add(g);
  const cx = screenTex.image.getContext('2d');
  let lastDraw = -1;
  const meanings = [['« J’ai faim »', 62], ['« Danger ! »', 27], ['« Viens jouer »', 11]];
  return {
    group: w,
    update: (t) => {
      sprites.forEach(({ sp, a }) => { const an = a + t * 0.6; sp.position.set(Math.cos(an) * 0.55, Math.sin(t * 1.5 + a) * 0.08, Math.sin(an) * 0.55); });
      ring.scale.setScalar(1 + Math.sin(t * 6) * 0.06);
      if (t - lastDraw < 0.08) return; lastDraw = t;
      const W = 512, H = 640;
      cx.fillStyle = '#0b0f1a'; cx.fillRect(0, 0, W, H);
      cx.fillStyle = '#ff9ae8'; cx.font = '600 30px Inter, sans-serif'; cx.fillText('TRADUCTEUR · 2039', 28, 52);
      cx.strokeStyle = '#ff4fd8'; cx.lineWidth = 4; cx.beginPath();
      for (let x = 0; x <= W; x += 6) { const y = 200 + Math.sin(x * 0.05 + t * 6) * 50 * Math.sin(x * 0.012 + t) * Math.sin(t * 2 + x * 0.003); x ? cx.lineTo(x, y) : cx.moveTo(x, y); }
      cx.stroke();
      cx.fillStyle = '#c9d3e3'; cx.font = '26px Inter, sans-serif'; cx.fillText('Cri analysé :', 28, 330);
      meanings.forEach(([m, pct], k) => {
        const y = 380 + k * 80, p = pct + Math.sin(t * 2 + k) * 3;
        cx.fillStyle = '#1d2536'; cx.fillRect(28, y, W - 56, 56);
        cx.fillStyle = k ? '#5c3d7a' : '#b048a0'; cx.fillRect(28, y, (W - 56) * p / 100, 56);
        cx.fillStyle = '#fff'; cx.font = '600 26px Inter, sans-serif'; cx.fillText(`${m}  ${Math.round(p)} %`, 44, y + 37);
      });
      screenTex.needsUpdate = true;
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

// Salle V : Oméga, bombe quantique fictive de 2046 (noyau lumineux, anneaux de confinement, compte à rebours)
function bombe() {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x23262d, metalness: 0.9, roughness: 0.28 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa1ab, metalness: 1, roughness: 0.22 });
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xff3b3b, emissive: 0xff2020, emissiveIntensity: 2.2, roughness: 0.2 });
  // socle hexagonal
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.18, 6), metal); base.position.y = -0.62; g.add(base);
  // noyau dans une cage de verre
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 2), coreMat); g.add(core);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 20), new THREE.MeshStandardMaterial({ color: 0xffb0b0, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.2, depthWrite: false }));
  g.add(shell);
  // montants de la cage
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.08, 8), steel);
    bar.position.set(Math.cos(a) * 0.48, -0.06, Math.sin(a) * 0.48); g.add(bar);
  }
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.1, 6), metal); cap.position.y = 0.5; g.add(cap);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 8), steel); ant.position.y = 0.72; g.add(ant);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4040 })); tip.position.y = 0.9; g.add(tip);
  // anneaux de confinement
  const rings = [0, 1, 2].map((k) => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.36 + k * 0.05, 0.012, 8, 64), new THREE.MeshBasicMaterial({ color: k === 1 ? 0xffd27a : 0xff5a5a, transparent: true, opacity: 0.85 }));
    g.add(r); return r;
  });
  // écran du compte à rebours sur le socle
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const ctx = c.getContext('2d'); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), new THREE.MeshBasicMaterial({ map: tex }));
  screen.position.set(0, -0.62, 0.56); screen.rotation.x = -0.1; g.add(screen);
  let last = -1;
  const draw = (t) => {
    const s = Math.floor(t * 4); if (s === last) return; last = s;
    ctx.fillStyle = '#100405'; ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = s % 4 < 2 ? '#ff4545' : '#a02020'; ctx.font = '700 54px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const left = 99 - (Math.floor(t) % 100);
    ctx.fillText(`Ω 00:${String(left).padStart(2, '0')}`, 128, 50);
    tex.needsUpdate = true;
  };
  const light = new THREE.PointLight(0xff3030, 3, 3, 1.6); g.add(light);
  return {
    group: g,
    update: (t) => {
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);
      core.material.emissiveIntensity = 1.6 + pulse * 1.6; core.rotation.set(t * 0.7, t * 1.1, 0);
      core.scale.setScalar(1 + pulse * 0.06);
      rings[0].rotation.set(t * 1.3, 0, t * 0.4); rings[1].rotation.set(Math.PI / 2, t * 1.7, 0); rings[2].rotation.set(t * 0.6, t * 0.9, Math.PI / 3);
      tip.material.color.setHex(Math.floor(t * 2) % 2 ? 0xff4040 : 0x400808);
      light.intensity = 2 + pulse * 3;
      draw(t);
    },
  };
}

const builders = { imp, ibmpc, nextcube, iphone, aichip, neuralink, traducteur, mystere, bombe };

export function createObject(kind) {
  return (builders[kind] || imp)();
}
