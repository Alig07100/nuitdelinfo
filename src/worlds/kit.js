import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Boîte à outils des mondes : tout est instancié (un seul appel de dessin par famille d'objets)
// pour tourner sur des PC modestes.
export const rand = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// Ciel en dégradé (un seul shader, pas de texture)
export function skyDome({ top, horizon, bottom = horizon, sun = null, stars = 0 }) {
  return new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color(top) }, uHor: { value: new THREE.Color(horizon) }, uBot: { value: new THREE.Color(bottom) },
      uSun: { value: sun ? new THREE.Vector3(...sun).normalize() : new THREE.Vector3(0, -1, 0) }, uStars: { value: stars } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = vec4(p.xy, p.w * 0.9999, p.w); }',
    fragmentShader: `uniform vec3 uTop, uHor, uBot, uSun; uniform float uStars; varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      void main(){ float y = vP.y; vec3 c = y > 0.0 ? mix(uHor, uTop, pow(clamp(y * 1.6, 0.0, 1.0), 0.6)) : mix(uHor, uBot, clamp(-y * 4.0, 0.0, 1.0));
        float s = max(dot(vP, uSun), 0.0); c += vec3(1.0, 0.85, 0.6) * (pow(s, 600.0) * 2.0 + pow(s, 8.0) * 0.25);
        if (uStars > 0.0 && y > 0.05) { vec3 q = floor(vP * 420.0); float st = step(0.997, h(q)); c += st * uStars * (0.5 + 0.5 * h(q + 1.0)); }
        gl_FragColor = vec4(c, 1.0); }`,
  }));
}

// Sol : grand disque avec une texture répétée
export function ground(radius, mat) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), mat);
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}

// Façades : texture de fenêtres plaquée à l'échelle de chaque immeuble instancié
export function windowTexture({ wall = '#8a8f96', glass = '#26313d', lit = '#ffd89a', litRatio = 0.25, cols = 8, rows = 16, frame = 0.18, seed = 1, band = false }) {
  const r = rand(seed);
  return canvasTex(cols * 32, rows * 32, (x, W, H) => {
    x.fillStyle = wall; x.fillRect(0, 0, W, H);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const on = r() < litRatio;
      x.fillStyle = on ? lit : glass;
      const p = 32 * frame;
      if (band) x.fillRect(i * 32, j * 32 + p, 32, 32 - 2 * p);
      else x.fillRect(i * 32 + p, j * 32 + p, 32 - 2 * p, 32 - 2 * p);
    }
    x.fillStyle = wall; x.fillRect(0, 0, 2, 2); // coin = couleur du mur (toits)
  }, [1, 1]);
}
// cell = taille (m) d'une fenêtre ; la texture contient cols × rows fenêtres
export function facadeMaterial(tex, { cell = [3, 3.4], cols = 8, rows = 16, emissive = 0, roughness = 0.6, metalness = 0.2, color = 0xffffff } = {}) {
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness, metalness, color });
  if (emissive) { mat.emissiveMap = tex; mat.emissive = new THREE.Color(0xffffff); mat.emissiveIntensity = emissive; }
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        float fw = abs(normal.x) > 0.5 ? sc.z : sc.x;
        vec2 off = floor(fract(sin(vec2(instanceMatrix[3].x * 0.731, instanceMatrix[3].z * 1.37)) * 437.58) * vec2(${cols}.0, ${rows}.0)) / vec2(${cols}.0, ${rows}.0);
        vec2 fuv = abs(normal.y) > 0.5 ? vec2(0.001, 0.001) : uv * vec2(fw / ${cell[0].toFixed(2)}, sc.y / ${cell[1].toFixed(2)}) / vec2(${cols}.0, ${rows}.0) + off;
        #ifdef USE_MAP
          vMapUv = fuv;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv = fuv;
        #endif
      #endif`);
  };
  return mat;
}

// Instancie une géométrie : items = [{ x, y, z, sx, sy, sz, ry, rx, rz, color }]
export function instanced(geo, mat, items, { shadow = true } = {}) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
  mesh.count = items.length;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  items.forEach((it, i) => {
    e.set(it.rx || 0, it.ry || 0, it.rz || 0); q.setFromEuler(e);
    s.set(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1); p.set(it.x, it.y || 0, it.z);
    mesh.setMatrixAt(i, m.compose(p, q, s));
    if (it.color !== undefined) mesh.setColorAt(i, c.set(it.color));
  });
  mesh.castShadow = shadow; mesh.receiveShadow = true;
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

// Boîte posée au sol (origine en bas)
export const unitBox = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

// Arbres simplifiés mais variés : tronc + 3 masses de feuillage, deux appels de dessin pour tous
export function trees(spots, { leaf = 0x4a7a32, trunk = 0x5a3d26, seed = 3, shadow = true } = {}) {
  const r = rand(seed);
  const g = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 2.2, 6).translate(0, 1.1, 0);
  const parts = [];
  const crown = mergeGeometries([
    new THREE.IcosahedronGeometry(1.25, 1).translate(0, 2.9, 0),
    new THREE.IcosahedronGeometry(0.95, 1).translate(0.7, 2.5, 0.3),
    new THREE.IcosahedronGeometry(0.9, 1).translate(-0.6, 2.6, -0.35),
    new THREE.IcosahedronGeometry(0.8, 1).translate(0.1, 3.6, 0.1),
  ]);
  // léger bruit pour casser la symétrie
  const p = crown.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 5.1 + p.getY(i) * 3.7) * 0.08; p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k); }
  crown.computeVertexNormals();
  const items = spots.map(([x, z, s = 1]) => ({ x, z, s: s * (0.8 + r() * 0.5), ry: r() * 6.3 }));
  g.add(instanced(trunkGeo, new THREE.MeshStandardMaterial({ color: trunk, roughness: 1 }), items, { shadow }));
  const lc = new THREE.Color(leaf);
  items.forEach((it) => parts.push({ ...it, color: lc.clone().offsetHSL((r() - 0.5) * 0.06, (r() - 0.5) * 0.1, (r() - 0.5) * 0.12).getHex() }));
  g.add(instanced(crown, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }), parts, { shadow }));
  return g;
}

// Lampadaires (mât + tête), instanciés
export function lamps(spots, { color = 0x2b2f36, light = 0xffe2a8, h = 4.5 } = {}) {
  const g = new THREE.Group();
  const pole = new THREE.CylinderGeometry(0.06, 0.09, h, 6).translate(0, h / 2, 0);
  const head = new THREE.BoxGeometry(0.5, 0.12, 0.25).translate(0.2, h, 0);
  g.add(instanced(mergeGeometries([pole, head]), new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.4 }), spots.map(([x, z, ry = 0]) => ({ x, z, ry }))));
  g.add(instanced(new THREE.BoxGeometry(0.4, 0.04, 0.18).translate(0.2, h - 0.08, 0), new THREE.MeshBasicMaterial({ color: light }), spots.map(([x, z, ry = 0]) => ({ x, z, ry })), { shadow: false }));
  return g;
}

// Véhicules qui roulent (ou volent) le long de trajets : lanes = [{ a: Vector3, b: Vector3 }]
// shape = { body: BufferGeometry, mat, extra?: [{ geo, mat }] }
export function traffic(shape, lanes, count, { speed = [6, 11], colors = [0xffffff], seed = 7, loop = false } = {}) {
  const r = rand(seed);
  const meshes = [shape, ...(shape.extra || [])].map((s) => { const m = new THREE.InstancedMesh(s.body || s.geo, s.mat, count); m.castShadow = s === shape; m.frustumCulled = false; return m; });
  const cars = Array.from({ length: count }, (_, i) => ({ lane: lanes[i % lanes.length], t: r(), v: speed[0] + r() * (speed[1] - speed[0]) }));
  const c = new THREE.Color();
  cars.forEach((car, i) => meshes[0].setColorAt(i, c.set(colors[Math.floor(r() * colors.length)])));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const g = new THREE.Group(); meshes.forEach((x) => g.add(x));
  return {
    group: g,
    update(dt) {
      cars.forEach((car, i) => {
        const L = car.lane.a.distanceTo(car.lane.b);
        car.t = (car.t + (car.v * dt) / L) % 1;
        if (car.lane.curve) { car.lane.curve.getPointAt(car.t, p); car.lane.curve.getTangentAt(car.t, dir); }
        else { p.lerpVectors(car.lane.a, car.lane.b, car.t); dir.subVectors(car.lane.b, car.lane.a).normalize(); }
        q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.setY(loop ? dir.y : 0).normalize());
        void up;
        m.compose(p, q, one);
        meshes.forEach((x) => x.setMatrixAt(i, m));
      });
      meshes.forEach((x) => { x.instanceMatrix.needsUpdate = true; });
    },
  };
}

// Silhouette de voiture « normale » (orientée +z)
export function carShape() {
  const body = mergeGeometries([
    new THREE.BoxGeometry(1.8, 0.6, 4.2).translate(0, 0.55, 0),
    new THREE.BoxGeometry(1.6, 0.55, 2.2).translate(0, 1.1, -0.2),
  ]);
  const wheels = mergeGeometries([[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]].map(([x, z]) => new THREE.CylinderGeometry(0.33, 0.33, 0.25, 10).rotateZ(Math.PI / 2).translate(x, 0.33, z)));
  const glass = new THREE.BoxGeometry(1.62, 0.42, 2.0).translate(0, 1.12, -0.2);
  const lights = mergeGeometries([new THREE.BoxGeometry(1.5, 0.12, 0.05).translate(0, 0.62, 2.11), new THREE.BoxGeometry(1.5, 0.12, 0.05).translate(0, 0.62, -2.11)]);
  return {
    body, mat: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.5 }),
    extra: [
      { geo: wheels, mat: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9 }) },
      { geo: glass, mat: new THREE.MeshStandardMaterial({ color: 0x1b2633, roughness: 0.1, metalness: 0.8 }) },
      { geo: lights, mat: new THREE.MeshBasicMaterial({ color: 0xfff1cc }) },
    ],
  };
}

// Route droite avec marquage
export function roadTexture() {
  return canvasTex(256, 256, (x) => {
    x.fillStyle = '#2d2f33'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    x.fillStyle = '#e8e2c8'; x.fillRect(124, 0, 8, 120);
    x.fillStyle = '#d0d0d0'; x.fillRect(6, 0, 4, 256); x.fillRect(246, 0, 4, 256);
  });
}

// Cartel lumineux / panneau texte
export function textPlane(text, w, h, { bg = 'rgba(0,0,0,0)', color = '#fff', font = '600 64px Inter, sans-serif', glow = false } = {}) {
  const tex = canvasTex(512, Math.round(512 * h / w), (x, W, H) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.fillStyle = color; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (glow) { x.shadowColor = color; x.shadowBlur = 18; }
    x.fillText(text, W / 2, H / 2);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
}

// Lumière du soleil qui suit le joueur (ombres limitées autour de lui)
export function sunLight(color, intensity, dir, Q) {
  const sun = new THREE.DirectionalLight(color, intensity);
  sun.userData.dir = new THREE.Vector3(...dir).normalize();
  sun.castShadow = Q.shadows;
  sun.shadow.mapSize.set(Q.shadowMap, Q.shadowMap);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 140 });
  sun.follow = (p) => { sun.position.copy(p).addScaledVector(sun.userData.dir, 60); sun.target.position.copy(p); sun.target.updateMatrixWorld(); };
  return sun;
}
