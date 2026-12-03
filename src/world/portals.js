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

/* 1. Pierre antique */
function stone() {
  const g = new THREE.Group();
  const mats = [0x726c62, 0x6a645a, 0x7d776b, 0x5f5a52].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true })
  );
  const block = (w, h, d) => {
    const geo = new THREE.BoxGeometry(w, h, d, 2, 2, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) + rand(-0.04, 0.04), pos.getY(i) + rand(-0.03, 0.03), pos.getZ(i) + rand(-0.04, 0.04));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mats[(Math.random() * mats.length) | 0]);
  };
  const W = 3, H = 2.6;
  for (const side of [-1, 1]) {
    let y = 0;
    while (y < H) {
      const h = rand(0.42, 0.6);
      const b = block(0.9, h, 0.95);
      b.position.set(side * (W / 2 + 0.45) + rand(-0.03, 0.03), y + h / 2, 0);
      b.rotation.y = rand(-0.05, 0.05);
      g.add(b); y += h + 0.02;
    }
  }
  const n = 11, R = W / 2 + 0.45;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (i + 0.5) / n;
    const b = block(0.86, 0.5, 0.95);
    b.position.set(Math.cos(a) * R, H + Math.sin(a) * R, 0);
    b.rotation.z = a - Math.PI / 2;
    if (i === (n - 1) / 2) b.scale.set(1.1, 1.25, 1.1);
    g.add(b);
  }
  // pierres éboulées et lierre
  for (let i = 0; i < 14; i++) {
    const b = block(rand(0.2, 0.6), rand(0.15, 0.4), rand(0.2, 0.6));
    const a = rand(0, Math.PI * 2), d = rand(2.6, 6);
    b.position.set(Math.cos(a) * d, 0.1, Math.sin(a) * d * 0.6 - 0.5);
    b.rotation.set(rand(-0.3, 0.3), rand(0, 3), rand(-0.3, 0.3));
    g.add(b);
  }
  const moss = new THREE.MeshStandardMaterial({ color: 0x3d5a2e, roughness: 1, flatShading: true });
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rand(0.06, 0.14), 0), moss);
    const a = rand(0.1, Math.PI - 0.1);
    m.position.set(Math.cos(a) * (R + 0.3), H + Math.sin(a) * (R + 0.3), rand(-0.45, 0.5));
    g.add(m);
  }
  const center = { cx: 0, cy: 1.9, r: 2.2 };
  const v = addVeil(g, shapeArch(W, H), 0x8fd3ff, center);
  return { group: g, update: (t) => { v.mat.uniforms.uTime.value = t; v.light.intensity = 16 + Math.sin(t * 2) * 4; }, color: 0x8fd3ff };
}

/* 2. Gothique */
function gothic() {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5d5a66, roughness: 0.85, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3b3944, roughness: 0.9 });
  const W = 2.8, H = 2.8;
  for (const side of [-1, 1]) {
    const x = side * (W / 2 + 0.35);
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.9), dark);
    base.position.set(x, 0.25, 0); g.add(base);
    for (let k = -1; k <= 1; k++) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, H + 1.5, 10), stoneMat);
      col.position.set(x + k * 0.22, 0.5 + (H + 1.5) / 2, k === 0 ? 0.12 : 0); g.add(col);
    }
    const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.6, 6), stoneMat);
    pinnacle.position.set(x, H + 2.9, 0); g.add(pinnacle);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.25, 0.75), dark);
    cap.position.set(x, H + 2.05, 0); g.add(cap);
  }
  // arc brisé en voussoirs
  const curve = new THREE.CatmullRomCurve3([]);
  const pts = [];
  const r = W / 2 + 0.2;
  for (let i = 0; i <= 20; i++) {
    const tt = i / 20;
    const s = tt < 0.5 ? -1 : 1;
    const u = tt < 0.5 ? tt * 2 : (1 - tt) * 2; // 0 en bas, 1 au sommet
    const x = s * r * (1 - Math.pow(u, 1.6));
    const y = H + 0.5 + Math.sin(u * Math.PI / 2) * W * 0.95;
    pts.push(new THREE.Vector3(x, y, 0));
  }
  curve.points = pts;
  const arch = new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.22, 8, false), stoneMat);
  g.add(arch);
  // rosace
  const rose = new THREE.Group();
  const glassColors = [0xb33cff, 0x3c6bff, 0xff3c6b, 0xffc23c];
  for (let i = 0; i < 12; i++) {
    const petal = new THREE.Mesh(
      new THREE.CircleGeometry(0.17, 12),
      new THREE.MeshBasicMaterial({ color: glassColors[i % 4], transparent: true, opacity: 0.9 })
    );
    const a = (i / 12) * Math.PI * 2;
    petal.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
    rose.add(petal);
  }
  rose.add(new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a8 })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.07, 6, 32), stoneMat);
  rose.add(ring);
  rose.position.set(0, H + 3.2, 0.25);
  g.add(rose);
  // gargouilles stylisées
  for (const side of [-1, 1]) {
    const garg = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 4), dark);
    garg.rotation.z = side * Math.PI / 2;
    garg.position.set(side * (W / 2 + 0.95), H + 1.9, 0.2);
    g.add(garg);
  }
  const center = { cx: 0, cy: 2.2, r: 2.4 };
  const v = addVeil(g, shapePointed(W, H + 0.4), 0xc9a2ff, center);
  return { group: g, update: (t) => { v.mat.uniforms.uTime.value = t; rose.rotation.z = t * 0.05; }, color: 0xc9a2ff };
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

const builders = { pierre: stone, gothique: gothic, industriel: industrial, neon, futuriste: future };

export function createPortal(style) {
  return (builders[style] || stone)();
}
