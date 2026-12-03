import * as THREE from 'three';

// Chaque portail renvoie { group, update(t), veilColor }.
// L'ouverture est centrée en x = 0, posée sur le sol (y = 0), dans le plan z = 0.

const rand = (a, b) => a + Math.random() * (b - a);

function veilMaterial(color, shape) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uCenter: { value: new THREE.Vector2(shape.cx, shape.cy) },
      uRadius: { value: shape.r },
    },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vP = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; uniform vec2 uCenter; uniform float uRadius;
      varying vec2 vP;
      void main() {
        vec2 p = (vP - uCenter) / uRadius;
        float r = length(p);
        float a = atan(p.y, p.x);
        float swirl = sin(a * 5.0 + r * 9.0 - uTime * 1.6) * 0.5 + 0.5;
        float ripple = sin(r * 18.0 - uTime * 3.0) * 0.5 + 0.5;
        vec3 col = uColor * (0.45 + 0.7 * swirl) + vec3(1.0) * pow(max(0.0, 1.0 - r), 4.0) * 1.4;
        float alpha = 0.5 + 0.35 * ripple * swirl;
        gl_FragColor = vec4(col, alpha);
      }`,
  });
}

function shapeArch(w, h) {
  // rectangle surmonté d'un demi-cercle
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h);
  s.absarc(0, h, r, 0, Math.PI, false);
  s.lineTo(-r, 0);
  return s;
}
function shapePointed(w, h) {
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h);
  s.quadraticCurveTo(r, h + w * 0.75, 0, h + w * 1.05);
  s.quadraticCurveTo(-r, h + w * 0.75, -r, h);
  s.lineTo(-r, 0);
  return s;
}
function shapeRect(w, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  return s;
}
function shapeCircle(cy, r) {
  const s = new THREE.Shape();
  s.absarc(0, cy, r, 0, Math.PI * 2, false);
  return s;
}

function addVeil(group, shape, color, center) {
  const mat = veilMaterial(color, center);
  const veil = new THREE.Mesh(new THREE.ShapeGeometry(shape, 48), mat);
  veil.position.z = 0;
  group.add(veil);
  const light = new THREE.PointLight(color, 18, 10, 1.6);
  light.position.set(0, center.cy, 0.6);
  group.add(light);
  return { mat, light };
}


function plankTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const x = c.getContext('2d');
  for (let i = 0; i < 4; i++) {
    const g = x.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
    g.addColorStop(0, '#4a2c17'); g.addColorStop(0.5, '#6b4224'); g.addColorStop(1, '#3f2513');
    x.fillStyle = g; x.fillRect(i * 64, 0, 64, 512);
    x.strokeStyle = 'rgba(0,0,0,.45)'; x.lineWidth = 3; x.strokeRect(i * 64, 0, 64, 512);
    for (let k = 0; k < 14; k++) { x.strokeStyle = 'rgba(30,15,5,.25)'; x.lineWidth = 1; x.beginPath(); const xx = i * 64 + 6 + Math.random() * 52; x.moveTo(xx, 0); x.bezierCurveTo(xx + 8, 170, xx - 8, 340, xx + 4, 512); x.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* 1. Deux grandes portes en bois dans un encadrement de pierre */
function doors() {
  const g = new THREE.Group();
  const W = 3.4, H = 4.4;
  const stone = new THREE.MeshStandardMaterial({ color: 0x8c8577, roughness: 0.95, flatShading: true });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.8, roughness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.85 });
  // encadrement
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.8, H + 0.4, 1), stone);
    pillar.position.set(side * (W / 2 + 0.4), (H + 0.4) / 2, 0); g.add(pillar);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.4, 1.2), stone);
    base.position.set(side * (W / 2 + 0.4), 0.2, 0); g.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 1.15), stone);
    cap.position.set(side * (W / 2 + 0.4), H + 0.55, 0); g.add(cap);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(W + 2.1, 0.7, 1.1), stone);
  lintel.position.set(0, H + 1.0, 0); g.add(lintel);
  const pediment = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.6, 1.1, 3, 1), stone);
  pediment.rotation.z = Math.PI / 2; pediment.rotation.y = Math.PI / 2; pediment.scale.set(1, 1, 0.35);
  pediment.position.set(0, H + 1.85, 0); g.add(pediment);
  // plaque
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), new THREE.MeshStandardMaterial({
    map: (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 84; const x = c.getContext('2d'); x.fillStyle = '#6f685c'; x.fillRect(0, 0, 512, 84); x.fillStyle = '#efe6cf'; x.font = '600 34px Cinzel, serif'; x.textAlign = 'center'; x.fillText('MVSÉE · 2006 — 2046', 256, 56); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(),
    roughness: 0.8,
  }));
  plaque.position.set(0, H + 1.0, 0.56); g.add(plaque);
  // battants (pivot sur les bords extérieurs)
  const leaves = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * W / 2, 0, 0.1);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(W / 2, H, 0.16), wood);
    leaf.position.set(-side * W / 4, H / 2, 0); pivot.add(leaf);
    for (const y of [0.7, H / 2, H - 0.7]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.05, 0.14, 0.04), iron);
      band.position.set(-side * W / 4, y, 0.1); pivot.add(band);
      for (let k = 0; k < 5; k++) {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), iron);
        stud.position.set(-side * (0.15 + k * 0.33), y, 0.13); pivot.add(stud);
      }
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 20), iron);
    ring.position.set(-side * (W / 2 - 0.3), H / 2 - 0.3, 0.16); pivot.add(ring);
    g.add(pivot); leaves.push({ pivot, side });
  }
  // lanternes
  const flames = [];
  for (const side of [-1, 1]) {
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), new THREE.MeshBasicMaterial({ color: 0xffc46b }));
    lantern.position.set(side * (W / 2 + 0.4), H - 0.6, 0.62); g.add(lantern);
    const l = new THREE.PointLight(0xffa64d, 6, 7, 1.6); l.position.copy(lantern.position).add(new THREE.Vector3(0, 0, 0.3)); g.add(l);
    flames.push(l);
  }
  const center = { cx: 0, cy: H / 2, r: 2.6 };
  const v = addVeil(g, shapeRect(W, H), 0xffd08a, center);
  v.light.intensity = 0;
  return {
    group: g,
    update: (t, open = 0) => {
      v.mat.uniforms.uTime.value = t;
      const o = Math.min(1, open * 1.8);
      leaves.forEach(({ pivot, side }) => { pivot.rotation.y = -side * o * 1.75; });
      v.light.intensity = 4 + o * 18;
      flames.forEach((f, i) => { f.intensity = 5 + Math.sin(t * 9 + i * 2) * 0.8 + Math.sin(t * 23 + i) * 0.4; });
    },
    color: 0xffd08a,
  };
}

/* 2. Portes coulissantes vitrées dans une façade moderne */
function sliding() {
  const g = new THREE.Group();
  const W = 3.2, H = 3.6;
  const concrete = new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.9 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xcfd3d8, metalness: 0.9, roughness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fd3ff, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.28 });
  // façade
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(4, H + 2.4, 0.6), concrete); wallL.position.set(-(W / 2 + 2), (H + 2.4) / 2, -0.2); g.add(wallL);
  const wallR = wallL.clone(); wallR.position.x = W / 2 + 2; g.add(wallR);
  const top = new THREE.Mesh(new THREE.BoxGeometry(W, 2.4, 0.6), concrete); top.position.set(0, H + 1.2, -0.2); g.add(top);
  // fenêtres de la façade
  const win = new THREE.MeshStandardMaterial({ color: 0x223040, metalness: 0.6, roughness: 0.2, emissive: 0x0d1a26 });
  for (const side of [-1, 1]) for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.4), win);
    w.position.set(side * (W / 2 + 1.1 + c * 1.6), 1.4 + r * 2.2, 0.11); g.add(w);
  }
  // auvent
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(W + 2.2, 0.12, 1.6), alu);
  canopy.position.set(0, H + 0.35, 0.7); g.add(canopy);
  const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(W + 2.2, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: 0xbfe8ff }));
  ledStrip.position.set(0, H + 0.28, 1.5); g.add(ledStrip);
  // enseigne
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({
    transparent: true,
    map: (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 100; const x = c.getContext('2d'); x.fillStyle = '#e9f6ff'; x.font = '600 40px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('ENTRÉE · SALLE 2', 256, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(),
  }));
  sign.position.set(0, H + 1.2, 0.12); g.add(sign);
  // rail et vantaux
  const rail = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, 0.18, 0.3), alu); rail.position.set(0, H + 0.05, 0.15); g.add(rail);
  const panels = [];
  for (const side of [-1, 1]) {
    const panel = new THREE.Group();
    const gl = new THREE.Mesh(new THREE.BoxGeometry(W / 2 - 0.06, H - 0.1, 0.04), glass); gl.position.y = H / 2; panel.add(gl);
    const frame = [
      [W / 2, 0.08, 0, H - 0.04], [W / 2, 0.08, 0, 0.04], [0.08, H, -side * (W / 4 - 0.04) * -1, H / 2],
    ];
    for (const [w, h, x, y] of frame) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), alu); f.position.set(x, y, 0); panel.add(f); }
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 0.08), alu); handle.position.set(-side * (W / 4 - 0.2), H / 2, 0.08); panel.add(handle);
    panel.position.set(side * W / 4, 0, 0.15);
    g.add(panel); panels.push({ panel, side });
  }
  const sensor = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4444 }));
  sensor.position.set(0, H + 0.2, 0.32); g.add(sensor);
  const center = { cx: 0, cy: H / 2, r: 2.4 };
  const v = addVeil(g, shapeRect(W, H), 0x7fd6ff, center);
  v.mat.uniforms.uColor.value.set(0x7fd6ff);
  return {
    group: g,
    update: (t, open = 0) => {
      v.mat.uniforms.uTime.value = t;
      const o = Math.min(1, Math.max(0, (open - 0.15) * 2.2));
      const e = o * o * (3 - 2 * o);
      panels.forEach(({ panel, side }) => { panel.position.x = side * (W / 4 + e * (W / 2 - 0.05)); });
      sensor.material.color.setHex(open > 0.15 ? 0x4cff88 : 0xff4444);
    },
    color: 0x7fd6ff,
  };
}

/* 3. Arche de lumière : le futur commence */
function archLight() {
  const g = new THREE.Group();
  const W = 3.2, H = 2.8, T = 0.45;
  const outer = new THREE.Shape();
  outer.moveTo(-W / 2 - T, 0); outer.lineTo(-W / 2 - T, H); outer.absarc(0, H, W / 2 + T, Math.PI, 0, true); outer.lineTo(W / 2 + T, 0); outer.lineTo(W / 2, 0); outer.lineTo(W / 2, H);
  outer.absarc(0, H, W / 2, 0, Math.PI, false); outer.lineTo(-W / 2, 0); outer.lineTo(-W / 2 - T, 0);
  const shell = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.7, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3, curveSegments: 48 }),
    new THREE.MeshStandardMaterial({ color: 0xf1f4f8, metalness: 0.2, roughness: 0.25 }));
  shell.position.z = -0.35; g.add(shell);
  // bandes LED
  const ledPts = [];
  for (let i = 0; i <= 60; i++) {
    const tt = i / 60;
    if (tt < 0.25) ledPts.push(new THREE.Vector3(-W / 2 - T / 2, tt / 0.25 * H, 0.42));
    else if (tt > 0.75) ledPts.push(new THREE.Vector3(W / 2 + T / 2, (1 - (tt - 0.75) / 0.25) * H, 0.42));
    else { const a = Math.PI - ((tt - 0.25) / 0.5) * Math.PI; ledPts.push(new THREE.Vector3(Math.cos(a) * (W / 2 + T / 2), H + Math.sin(a) * (W / 2 + T / 2), 0.42)); }
  }
  const led = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledPts), 160, 0.03, 8), new THREE.MeshBasicMaterial({ color: 0x7ff6ff }));
  g.add(led);
  // socle et panneaux flottants
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.15, 6), new THREE.MeshStandardMaterial({ color: 0xdfe5ec, metalness: 0.3, roughness: 0.3 }));
  pad.position.y = 0.07; g.add(pad);
  const padGlow = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.02, 6, 6), new THREE.MeshBasicMaterial({ color: 0x5ff2ff }));
  padGlow.rotation.x = Math.PI / 2; padGlow.rotation.z = Math.PI / 6; padGlow.position.y = 0.16; g.add(padGlow);
  const panels = [];
  for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x2fb7c7, emissiveIntensity: 0.6 }));
    p.position.set(side * (W / 2 + 1.2), 1 + k * 1.2, 0); p.userData.k = k + (side > 0 ? 3 : 0);
    g.add(p); panels.push(p);
  }
  const center = { cx: 0, cy: 2.2, r: 2.4 };
  const v = addVeil(g, shapeArch(W, H), 0x5ff2ff, center);
  return {
    group: g,
    update: (t) => {
      v.mat.uniforms.uTime.value = t;
      led.material.color.setHSL(0.5, 1, 0.6 + Math.sin(t * 2) * 0.1);
      panels.forEach((p) => { p.position.y = 1 + (p.userData.k % 3) * 1.2 + Math.sin(t + p.userData.k) * 0.12; p.rotation.y = t * 0.5 + p.userData.k; });
    },
    color: 0x5ff2ff,
  };
}

/* 5. Vortex de 2046 */
function vortex() {
  const g = new THREE.Group();
  const cy = 2.6;
  const rings = [];
  for (let i = 0; i < 14; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(2.2 - i * 0.06, 0.03 + (i === 0 ? 0.08 : 0), 8, 96),
      new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.72 - i * 0.02, 0.9, 0.6), transparent: true, opacity: 1 - i * 0.06 }));
    r.position.set(0, cy, -i * 0.6);
    g.add(r); rings.push(r);
  }
  const shards = [];
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 + Math.random() * 0.12), new THREE.MeshStandardMaterial({ color: 0xd9c8ff, emissive: 0x6a3cff, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.2 }));
    s.userData = { a: Math.random() * Math.PI * 2, r: 2.8 + Math.random() * 1.6, y: Math.random() * 2 - 1, s: 0.2 + Math.random() * 0.4 };
    g.add(s); shards.push(s);
  }
  const center = { cx: 0, cy, r: 2.1 };
  const v = addVeil(g, shapeCircle(cy, 2.1), 0xb48cff, center);
  return {
    group: g,
    update: (t) => {
      v.mat.uniforms.uTime.value = t * 1.6;
      rings.forEach((r, i) => { r.rotation.z = t * (0.2 + i * 0.05) * (i % 2 ? -1 : 1); r.scale.setScalar(1 + Math.sin(t * 2 - i * 0.5) * 0.04); });
      shards.forEach((s) => { const d = s.userData; const a = d.a + t * d.s; s.position.set(Math.cos(a) * d.r, cy + Math.sin(a) * d.r * 0.8 + d.y, Math.sin(a * 2) * 0.6); s.rotation.set(t, t * 1.3, 0); });
      g.position.y = Math.sin(t * 0.8) * 0.08;
    },
    color: 0xb48cff,
  };
}

function stripeTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 32;
  const x = c.getContext('2d');
  x.fillStyle = '#f2b705'; x.fillRect(0, 0, 128, 32);
  x.fillStyle = '#141414';
  for (let i = -32; i < 160; i += 32) { x.beginPath(); x.moveTo(i, 32); x.lineTo(i + 16, 32); x.lineTo(i + 32, 0); x.lineTo(i + 16, 0); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}

/* 3. Industriel */
function industrial() {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x5a5f66, metalness: 0.85, roughness: 0.45 });
  const rust = new THREE.MeshStandardMaterial({ color: 0x7a4a2c, metalness: 0.5, roughness: 0.8 });
  const W = 3.2, H = 4;
  const beam = (w, h, d) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel);
  for (const side of [-1, 1]) {
    const x = side * (W / 2 + 0.3);
    const web = beam(0.12, H + 0.6, 0.5); web.position.set(x, (H + 0.6) / 2, 0); g.add(web);
    for (const f of [-1, 1]) { const fl = beam(0.6, H + 0.6, 0.08); fl.position.set(x, (H + 0.6) / 2, f * 0.25); g.add(fl); }
  }
  const top = beam(W + 1.4, 0.6, 0.6); top.position.set(0, H + 0.6, 0); g.add(top);
  const stripes = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.4, 0.3), new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: 0.7 }));
  stripes.material.map.repeat.set(6, 1);
  stripes.position.set(0, H + 0.6, 0.31); g.add(stripes);
  // rivets
  const rivetGeo = new THREE.SphereGeometry(0.035, 8, 6);
  const rivets = new THREE.InstancedMesh(rivetGeo, steel, 80);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 18; i++) for (const f of [-0.2, 0.2]) {
    if (k >= 80) break;
    m4.makeTranslation(side * (W / 2 + 0.3) + f, 0.2 + i * 0.25, 0.3); rivets.setMatrixAt(k++, m4);
  }
  rivets.count = k; g.add(rivets);
  // engrenage
  const gear = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.18, 32), rust);
  disc.rotation.x = Math.PI / 2; gear.add(disc);
  for (let i = 0; i < 16; i++) {
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.18), rust);
    const a = (i / 16) * Math.PI * 2;
    tooth.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0); tooth.rotation.z = a; gear.add(tooth);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.3, 16), steel); hub.rotation.x = Math.PI / 2; gear.add(hub);
  gear.position.set(-1.3, H + 1.6, -0.1); g.add(gear);
  const gear2 = gear.clone(); gear2.scale.setScalar(0.6); gear2.position.set(0.15, H + 1.5, -0.1); g.add(gear2);
  // tuyaux
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.6, 0, 0.4), new THREE.Vector3(2.6, 3, 0.4), new THREE.Vector3(2.2, 4.2, 0.4), new THREE.Vector3(1.2, 5.2, 0.2), new THREE.Vector3(-0.4, 5.4, 0.2),
  ]), 40, 0.1, 10), new THREE.MeshStandardMaterial({ color: 0x9a6a3a, metalness: 0.9, roughness: 0.35 }));
  g.add(pipe);
  // lampes d'alerte
  const lamps = [];
  for (const side of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff7a1a }));
    lamp.position.set(side * (W / 2 + 0.3), H + 1.05, 0.3); g.add(lamp); lamps.push(lamp);
  }
  const center = { cx: 0, cy: 2, r: 2.4 };
  const v = addVeil(g, shapeRect(W, H), 0xff9b45, center);
  return {
    group: g,
    update: (t) => {
      v.mat.uniforms.uTime.value = t;
      gear.rotation.z = t * 0.4; gear2.rotation.z = -t * 0.67;
      const on = Math.sin(t * 4) > 0; lamps.forEach((l, i) => l.material.color.setHex((on ^ i) ? 0xff7a1a : 0x331100));
    },
    color: 0xff9b45,
  };
}

/* 4. Néon */
function neon() {
  const g = new THREE.Group();
  const W = 3.2, H = 4;
  const tube = (pts, color, r = 0.05) => {
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.01), 120, r, 8, true),
      new THREE.MeshBasicMaterial({ color })
    );
    g.add(mesh); return mesh;
  };
  const rect = (w, h, z) => [
    new THREE.Vector3(-w / 2, 0, z), new THREE.Vector3(-w / 2, h, z), new THREE.Vector3(w / 2, h, z), new THREE.Vector3(w / 2, 0, z),
  ];
  const frames = [];
  const colors = [0xff4fd8, 0x4ff0ff, 0xff4fd8, 0x9d5cff];
  for (let i = 0; i < 4; i++) frames.push(tube(rect(W + 0.3 + i * 0.5, H + 0.2 + i * 0.35, -i * 0.6), colors[i], 0.045));
  // cadre sombre
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x101018, metalness: 0.6, roughness: 0.3 });
  for (const side of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, H + 0.2, 0.3), frameMat); p.position.set(side * (W / 2 + 0.08), (H + 0.2) / 2, 0); g.add(p); }
  // enseigne
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.font = '700 72px Inter, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = '#4ff0ff'; x.shadowBlur = 20; x.fillStyle = '#c9fbff'; x.fillText('OPEN 24/7', 256, 64);
  const signTex = new THREE.CanvasTexture(c); signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: signTex, transparent: true }));
  sign.position.set(0, H + 0.9, 0.1); g.add(sign);
  const center = { cx: 0, cy: 2, r: 2.4 };
  const v = addVeil(g, shapeRect(W, H), 0xff4fd8, center);
  return {
    group: g,
    update: (t) => {
      v.mat.uniforms.uTime.value = t;
      frames.forEach((f, i) => { f.material.color.setHex(colors[i]).multiplyScalar(1.4 + Math.sin(t * 3 + i) * 0.6); });
      sign.material.opacity = Math.random() > 0.985 ? 0.2 : 1;
    },
    color: 0xff4fd8,
  };
}

/* 5. Futuriste */
function future() {
  const g = new THREE.Group();
  const cy = 2.5, R = 2.1;
  const white = new THREE.MeshStandardMaterial({ color: 0xe9eef5, metalness: 0.3, roughness: 0.25 });
  const segs = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const seg = new THREE.Mesh(new THREE.TorusGeometry(R, 0.16, 12, 24, Math.PI / 7), white);
    seg.rotation.z = (i / 12) * Math.PI * 2; segs.add(seg);
  }
  segs.position.y = cy; g.add(segs);
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(R - 0.22, 0.025, 8, 96), new THREE.MeshBasicMaterial({ color: 0x9ff9ff }));
  glowRing.position.y = cy; g.add(glowRing);
  const outer = new THREE.Mesh(new THREE.TorusGeometry(R + 0.5, 0.015, 8, 128), new THREE.MeshBasicMaterial({ color: 0x5ff2ff }));
  outer.position.y = cy; g.add(outer);
  const outer2 = outer.clone(); outer2.scale.setScalar(1.12); g.add(outer2);
  // socle
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2, 0.25, 48), white); base.position.y = 0.12; g.add(base);
  const baseGlow = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.03, 8, 96), new THREE.MeshBasicMaterial({ color: 0x5ff2ff }));
  baseGlow.rotation.x = Math.PI / 2; baseGlow.position.y = 0.26; g.add(baseGlow);
  // plaques hexagonales en orbite
  const hexes = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 6), new THREE.MeshBasicMaterial({ color: 0x5ff2ff, transparent: true, opacity: 0.6 }));
    const a = (i / 8) * Math.PI * 2;
    h.position.set(Math.cos(a) * (R + 1.1), Math.sin(a) * (R + 1.1), 0); h.rotation.x = Math.PI / 2;
    hexes.add(h);
  }
  hexes.position.y = cy; g.add(hexes);
  const center = { cx: 0, cy, r: R - 0.2 };
  const v = addVeil(g, shapeCircle(cy, R - 0.2), 0x5ff2ff, center);
  return {
    group: g,
    update: (t) => {
      v.mat.uniforms.uTime.value = t;
      segs.rotation.z = t * 0.15; outer.rotation.x = Math.sin(t * 0.5) * 0.3; outer2.rotation.y = Math.cos(t * 0.4) * 0.35;
      hexes.rotation.z = -t * 0.1; g.position.y = Math.sin(t) * 0.05;
    },
    color: 0x5ff2ff,
  };
}

const builders = { portes: doors, coulissantes: sliding, arche: archLight, anneau: future, vortex, industriel: industrial, neon };

export function createPortal(style) {
  return (builders[style] || doors)();
}
