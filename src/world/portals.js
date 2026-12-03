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

// Plus de voile lumineux : l'ouverture laisse voir directement la salle du musée.
// On garde la même interface pour ne pas toucher aux portails.
function addVeil() {
  return { mat: { uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color() } } }, light: { intensity: 0 } };
}
// Mur de façade percé de l'ouverture du portail : il cache la salle qui se trouve derrière.
function facade(group, hole, { color = 0xeef1f4, metalness = 0.1, roughness = 0.4, trim = null } = {}) {
  const outer = new THREE.Shape();
  outer.moveTo(-12, 0); outer.lineTo(12, 0); outer.lineTo(12, 9); outer.lineTo(-12, 9); outer.lineTo(-12, 0);
  outer.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.4, bevelEnabled: false, curveSegments: 48 }), new THREE.MeshStandardMaterial({ color, metalness, roughness }));
  wall.position.z = -0.85; wall.castShadow = wall.receiveShadow = true;
  group.add(wall);
  // joints de panneaux
  const seam = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.7), metalness, roughness });
  for (const y of [3, 6]) for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.04, 0.02), seam); l.position.set(s * 7.6, y, -0.44); group.add(l); }
  if (trim !== null) for (const y of [0.15, 8.85]) { const l = new THREE.Mesh(new THREE.BoxGeometry(24, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: trim })); l.position.set(0, y, -0.42); group.add(l); }
  return wall;
}
function unusedVeil(group, shape, color, center) {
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
function stoneTexture(base = '#d9d0bd', blocks = true) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  const img = x.getImageData(0, 0, 512, 512);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 18; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  x.putImageData(img, 0, 0);
  if (blocks) {
    x.strokeStyle = 'rgba(80,70,55,.35)'; x.lineWidth = 2;
    for (let r = 0; r < 8; r++) {
      x.beginPath(); x.moveTo(0, r * 64); x.lineTo(512, r * 64); x.stroke();
      for (let k = 0; k < 4; k++) { const xx = k * 128 + (r % 2) * 64; x.beginPath(); x.moveTo(xx, r * 64); x.lineTo(xx, r * 64 + 64); x.stroke(); }
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function textTexture(text, { w = 1024, h = 128, color = '#3b2f20', bg = null, font = 'Cinzel, serif', weight = 600 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  let size = h * 0.62;
  do { x.font = `${weight} ${size}px ${font}`; size -= 2; } while (x.measureText(text).width > w * 0.92 && size > 10);
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// Bâtiment du musée : soubassement et marches, colonnade, frise, fronton, ailes à fenêtres, toit.
function museumBuilding(W, H) {
  const b = new THREE.Group();
  const P = 0.75;                // hauteur du soubassement
  const FW = 22, FH = 8.6;       // largeur et hauteur de la façade
  const front = 0.35;            // plan de la façade
  const colZ = 2.7, colH = 7.0;  // colonnade
  const wallTex = stoneTexture('#dcd3c0'); wallTex.repeat.set(5, 2);
  const wall = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 });
  const smoothTex = stoneTexture('#e6dfcf', false); smoothTex.repeat.set(1, 3);
  const smooth = new THREE.MeshStandardMaterial({ map: smoothTex, roughness: 0.6 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x9d937f, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x5b6670, roughness: 0.7, metalness: 0.3 });
  const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); b.add(o); return o; };

  // soubassement, marches
  box(FW + 1, P, 14, dark, 0, P / 2, front - 7 + 3.3);
  const steps = 5, sh = P / steps;
  for (let k = 0; k < steps; k++) box(13 - k * 0.4, sh * (k + 1), 0.45, smooth, 0, sh * (k + 1) / 2, front + 3.3 + (steps - k) * 0.45 - 0.2);
  // corps du bâtiment
  // le bâtiment est creux : la salle du musée (src/world/museum.js) est placée juste derrière la porte

  // façade autour de la porte (encadrement en relief)
  const sideW = (FW - W) / 2;
  for (const s of [-1, 1]) box(sideW, FH, 0.4, wall, s * (W / 2 + sideW / 2), P + FH / 2, front - 0.15);
  box(W, FH - H, 0.4, wall, 0, P + H + (FH - H) / 2, front - 0.15);
  for (const s of [-1, 1]) box(0.35, H + 0.35, 0.55, smooth, s * (W / 2 + 0.17), P + (H + 0.35) / 2, front);
  box(W + 0.7, 0.35, 0.55, smooth, 0, P + H + 0.17, front);
  const doorCornice = box(W + 1.4, 0.18, 0.8, smooth, 0, P + H + 0.85, front + 0.1);
  const doorSign = new THREE.Mesh(new THREE.PlaneGeometry(W + 0.6, 0.42), new THREE.MeshStandardMaterial({ map: textTexture('ENTRÉE', { color: '#4a3a24', w: 512, h: 96 }), transparent: true, roughness: 0.7 }));
  doorSign.position.set(0, P + H + 0.55, front + 0.29); b.add(doorSign);

  // fenêtres cintrées éclairées de l'intérieur
  const glass = new THREE.MeshStandardMaterial({ color: 0x2b2216, emissive: 0xffb866, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.2 });
  const winShape = (w, h) => { const sh2 = new THREE.Shape(); sh2.moveTo(-w / 2, 0); sh2.lineTo(w / 2, 0); sh2.lineTo(w / 2, h); sh2.absarc(0, h, w / 2, 0, Math.PI, false); sh2.lineTo(-w / 2, 0); return sh2; };
  for (const s of [-1, 1]) for (const x of [4.4, 7.0, 9.6]) for (const lvl of [0, 1]) {
    const y = P + 0.9 + lvl * 3.9, w = 1.1, h = lvl ? 1.6 : 2.0;
    const g2 = new THREE.Mesh(new THREE.ShapeGeometry(winShape(w, h), 16), glass);
    g2.position.set(s * x, y, front + 0.06); b.add(g2);
    const frame = new THREE.Mesh(new THREE.ShapeGeometry(winShape(w + 0.3, h + 0.15), 16), smooth);
    frame.position.set(s * x, y - 0.1, front + 0.05); b.add(frame);
    box(w + 0.5, 0.12, 0.3, smooth, s * x, y - 0.14, front + 0.15); // appui
    box(0.06, h + w / 2 - 0.05, 0.04, smooth, s * x, y + (h + w / 2) / 2, front + 0.09); // meneau
  }

  // colonnade
  const prof = [];
  prof.push(new THREE.Vector2(0, 0), new THREE.Vector2(0.62, 0), new THREE.Vector2(0.62, 0.14), new THREE.Vector2(0.54, 0.2), new THREE.Vector2(0.5, 0.3));
  for (let k = 0; k <= 10; k++) prof.push(new THREE.Vector2(0.46 - k * 0.008, 0.35 + (k / 10) * (colH - 1.0)));
  prof.push(new THREE.Vector2(0.44, colH - 0.6), new THREE.Vector2(0.52, colH - 0.45), new THREE.Vector2(0.6, colH - 0.35), new THREE.Vector2(0.6, colH - 0.3), new THREE.Vector2(0, colH - 0.3));
  const colGeo = new THREE.LatheGeometry(prof, 24);
  const fluteTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#ece6d8'; x.fillRect(0, 0, 256, 32); for (let k = 0; k < 20; k++) { const g3 = x.createLinearGradient(k * 12.8, 0, k * 12.8 + 12.8, 0); g3.addColorStop(0, 'rgba(120,105,80,.35)'); g3.addColorStop(0.5, 'rgba(255,255,255,.1)'); g3.addColorStop(1, 'rgba(120,105,80,.35)'); x.fillStyle = g3; x.fillRect(k * 12.8, 0, 12.8, 32); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const colMat = new THREE.MeshStandardMaterial({ map: fluteTex, roughness: 0.55 });
  for (const x of [-7.8, -5.2, -2.6, 2.6, 5.2, 7.8]) {
    const col = new THREE.Mesh(colGeo, colMat); col.position.set(x, P, colZ); b.add(col);
    box(1.3, 0.3, 1.3, smooth, x, P + colH - 0.15, colZ); // abaque
    box(1.25, 0.12, 1.25, smooth, x, P + 0.06, colZ);    // plinthe
  }
  // plafond du portique, architrave, frise avec l'enseigne, corniche
  box(17.2, 0.2, colZ - front + 0.8, smooth, 0, P + colH + 0.05, (colZ + front) / 2);
  const entY = P + colH;
  box(17.6, 0.55, 1.5, smooth, 0, entY + 0.27, colZ);
  const frieze = box(17.6, 0.85, 1.4, wall, 0, entY + 0.97, colZ - 0.05);
  frieze.material = smooth;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.75), new THREE.MeshStandardMaterial({ map: textTexture('MUSÉE DES RÉUSSITES', { color: '#4a3a24' }), transparent: true, roughness: 0.6 }));
  sign.position.set(0, entY + 0.97, colZ + 0.66); b.add(sign);
  box(18.4, 0.28, 1.9, smooth, 0, entY + 1.53, colZ);
  for (let k = -16; k <= 16; k++) box(0.22, 0.16, 0.2, smooth, k * 0.54, entY + 1.33, colZ + 0.72); // denticules
  // fronton
  const triW = 18.4, triH = 2.9;
  const tri = new THREE.Shape(); tri.moveTo(-triW / 2, 0); tri.lineTo(triW / 2, 0); tri.lineTo(0, triH); tri.lineTo(-triW / 2, 0);
  const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: colZ - front + 1, bevelEnabled: false }), smooth);
  ped.position.set(0, entY + 1.67, front - 0.05); b.add(ped);
  const inner = new THREE.Shape(); inner.moveTo(-triW / 2 + 1.1, 0.25); inner.lineTo(triW / 2 - 1.1, 0.25); inner.lineTo(0, triH - 0.55); inner.lineTo(-triW / 2 + 1.1, 0.25);
  const tymp = new THREE.Mesh(new THREE.ShapeGeometry(inner), new THREE.MeshStandardMaterial({ color: 0xcfc5b0, roughness: 0.9 }));
  tymp.position.set(0, entY + 1.67, colZ + 0.96); b.add(tymp);
  // médaillon dans le tympan
  const medal = new THREE.Mesh(new THREE.CircleGeometry(0.75, 40), new THREE.MeshStandardMaterial({ map: textTexture('2006 · 2046', { w: 256, h: 256, color: '#f5e7c4', bg: '#8d7346', font: 'Cinzel, serif' }), metalness: 0.5, roughness: 0.4 }));
  medal.position.set(0, entY + 2.6, colZ + 0.98); b.add(medal);
  const medalRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.06, 8, 40), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.3 }));
  medalRing.position.copy(medal.position); b.add(medalRing);
  // rampants du fronton
  for (const s of [-1, 1]) {
    const len = Math.hypot(triW / 2, triH) + 0.4;
    const r = box(len, 0.25, 1.9, smooth, s * triW / 4, entY + 1.67 + triH / 2 + 0.12, colZ);
    r.rotation.z = -s * Math.atan2(triH, triW / 2);
  }
  // toit à deux pans derrière le fronton
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry((() => { const r = new THREE.Shape(); r.moveTo(-FW / 2 - 0.3, 0); r.lineTo(FW / 2 + 0.3, 0); r.lineTo(0, 3.2); r.lineTo(-FW / 2 - 0.3, 0); return r; })(), { depth: 12.4, bevelEnabled: false }), roofMat);
  roof.position.set(0, P + FH, front - 12.4); b.add(roof);
  box(FW + 0.6, 0.35, 12.6, smooth, 0, P + FH + 0.05, front - 6.2); // corniche du corps

  // bannières entre les colonnes
  const bannerTex = (txt) => textTexture(txt, { w: 128, h: 512, color: '#f6e7c1', bg: '#7a1d24', font: 'Cinzel, serif' });
  for (const [x, txt] of [[-3.9, 'MUSÉE'], [3.9, '2046']]) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 512;
    const cx = c.getContext('2d'); cx.fillStyle = '#7a1d24'; cx.fillRect(0, 0, 128, 512); cx.fillStyle = '#c9a24a'; cx.fillRect(10, 10, 108, 6); cx.fillRect(10, 496, 108, 6);
    cx.save(); cx.translate(64, 256); cx.rotate(Math.PI / 2); cx.fillStyle = '#f6e7c1'; cx.font = '600 64px Cinzel, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(txt, 0, 0); cx.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 3.4), new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));
    ban.position.set(x, P + colH - 2.2, colZ + 0.1); b.add(ban);
  }
  void bannerTex; void doorCornice;

  // haies, urnes et lampadaires
  const leafTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#2f4f22'; x.fillRect(0, 0, 256, 256); for (let k = 0; k < 2200; k++) { x.fillStyle = `hsl(${95 + Math.random() * 25},${35 + Math.random() * 25}%,${16 + Math.random() * 22}%)`; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 1 + Math.random() * 2, Math.random() * 3, 0, Math.PI * 2); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t; })();
  const hedge = new THREE.MeshStandardMaterial({ map: leafTex, bumpMap: leafTex, bumpScale: 2, roughness: 0.95 });
  const bushGeo = (() => { const geo = new THREE.IcosahedronGeometry(0.75, 4); const pa = geo.attributes.position; const v = new THREE.Vector3(); for (let k = 0; k < pa.count; k++) { v.fromBufferAttribute(pa, k); const n = 1 + Math.sin(v.x * 9) * 0.04 + Math.sin(v.y * 11 + v.z * 7) * 0.05 + (Math.random() - 0.5) * 0.05; v.multiplyScalar(n); pa.setXYZ(k, v.x, v.y, v.z); } geo.computeVertexNormals(); return geo; })();
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const h2 = new THREE.Mesh(bushGeo, hedge);
      h2.scale.set(1.3, 0.75, 0.9); h2.position.set(s * (7.2 + k * 1.6), 0.45, front + 3.9); b.add(h2);
    }
    const urnProf = [new THREE.Vector2(0, 0), new THREE.Vector2(0.3, 0), new THREE.Vector2(0.2, 0.15), new THREE.Vector2(0.18, 0.4), new THREE.Vector2(0.42, 0.75), new THREE.Vector2(0.46, 0.95), new THREE.Vector2(0, 0.95)];
    const urn = new THREE.Mesh(new THREE.LatheGeometry(urnProf, 20), smooth); urn.position.set(s * 6.7, P, front + 3.1); b.add(urn);
    const plant = new THREE.Mesh(bushGeo, hedge); plant.scale.setScalar(0.6); plant.position.set(s * 6.7, P + 1.2, front + 3.1); b.add(plant);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.2, 10), new THREE.MeshStandardMaterial({ color: 0x1d1f22, metalness: 0.8, roughness: 0.4 }));
    pole.position.set(s * 6.8, 1.6, front + 6.4); b.add(pole);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff0cf }));
    globe.position.set(s * 6.8, 3.35, front + 6.4); b.add(globe);
    const gl = new THREE.PointLight(0xffd9a0, 5, 9, 1.6); gl.position.copy(globe.position); b.add(gl);
  }

  b.traverse((o) => { if (o.isMesh && !(o.material && o.material.isMeshBasicMaterial)) { o.castShadow = true; o.receiveShadow = true; } });
  return { group: b, podium: P };
}

/* 1. Deux grandes portes en bois, entrée d'un vrai bâtiment de musée */
function doors() {
  const g = new THREE.Group();
  const W = 3.4, H = 4.4;
  const iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: 0.8, roughness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.85 });
  const building = museumBuilding(W, H);
  g.add(building.group);
  const d = new THREE.Group(); d.position.y = building.podium; g.add(d);
  // battants (pivot sur les bords extérieurs)
  const leaves = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * W / 2, 0, 0.05);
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
    d.add(pivot); leaves.push({ pivot, side });
  }
  // lanternes
  const flames = [];
  for (const side of [-1, 1]) {
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), new THREE.MeshBasicMaterial({ color: 0xffc46b }));
    lantern.position.set(side * (W / 2 + 0.75), H - 0.9, 0.62); d.add(lantern);
    const l = new THREE.PointLight(0xffa64d, 6, 7, 1.6); l.position.copy(lantern.position).add(new THREE.Vector3(0, 0, 0.3)); d.add(l);
    flames.push(l);
  }
  const center = { cx: 0, cy: H / 2, r: 2.6 };
  const vg = new THREE.Group(); vg.position.z = -0.45; d.add(vg);
  const v = addVeil(vg, shapeRect(W, H), 0xffd08a, center);
  v.light.intensity = 0;
  return {
    group: g,
    update: (t, open = 0) => {
      v.mat.uniforms.uTime.value = t;
      const o = Math.min(1, Math.max(0, (open - 0.55) * 2.6));
      leaves.forEach(({ pivot, side }) => { pivot.rotation.y = -side * o * 1.75; });
      v.light.intensity = 1 + o * 7;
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
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 0.6), concrete); wallL.position.set(-(W / 2 + 4), 4, -0.2); g.add(wallL);
  const wallR = wallL.clone(); wallR.position.x = W / 2 + 4; g.add(wallR);
  const top = new THREE.Mesh(new THREE.BoxGeometry(W, 8 - H, 0.6), concrete); top.position.set(0, H + (8 - H) / 2, -0.2); g.add(top);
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
  facade(g, shapeArch(W + 0.9, H), { color: 0xeef1f4, trim: 0x7ff6ff });
  const v = addVeil();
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
    r.position.set(0, cy, 0.15 + i * 0.06);
    g.add(r); rings.push(r);
  }
  const shards = [];
  for (let i = 0; i < 26; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 + Math.random() * 0.12), new THREE.MeshStandardMaterial({ color: 0xd9c8ff, emissive: 0x6a3cff, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.2 }));
    s.userData = { a: Math.random() * Math.PI * 2, r: 2.8 + Math.random() * 1.6, y: Math.random() * 2 - 1, s: 0.2 + Math.random() * 0.4 };
    g.add(s); shards.push(s);
  }
  facade(g, shapeCircle(cy, 2.15), { color: 0x14122a, metalness: 0.75, roughness: 0.3, trim: 0xb48cff });
  const v = addVeil();
  return {
    group: g,
    update: (t) => {
      v.mat.uniforms.uTime.value = t * 1.6;
      rings.forEach((r, i) => { r.rotation.z = t * (0.2 + i * 0.05) * (i % 2 ? -1 : 1); r.scale.setScalar(1 + Math.sin(t * 2 - i * 0.5) * 0.04); });
      shards.forEach((s) => { const d = s.userData; const a = d.a + t * d.s; s.position.set(Math.cos(a) * d.r, cy + Math.sin(a) * d.r * 0.8 + d.y, 0.9 + Math.sin(a * 2) * 0.4); s.rotation.set(t, t * 1.3, 0); });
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
  facade(g, shapeCircle(cy, R + 0.05), { color: 0x1c1626, metalness: 0.6, roughness: 0.25, trim: 0xff4fd8 });
  const v = addVeil();
  return {
    group: g,
    update: (t) => {
      v.mat.uniforms.uTime.value = t;
      segs.rotation.z = t * 0.15; outer.rotation.x = Math.sin(t * 0.5) * 0.3; outer2.rotation.y = Math.cos(t * 0.4) * 0.35;
      hexes.rotation.z = -t * 0.1;
    },
    color: 0x5ff2ff,
  };
}

const builders = { portes: doors, coulissantes: sliding, arche: archLight, anneau: future, vortex, industriel: industrial, neon };

export function createPortal(style) {
  return (builders[style] || doors)();
}
