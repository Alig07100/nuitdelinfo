import { trees as simpleTrees } from '../worlds/kit.js';
import * as THREE from 'three';
import { texture } from './assets.js';

// Ambiance de chaque salle, de la plus ancienne à la plus futuriste.
// sky : [haut, horizon] du ciel en dégradé ; null = fond uni.
export const eras = [
  { bg: 0x9db7c9, fog: 0xc7c0b0, density: 0.014, particle: 0xfff3c4, ground: 0x4f7a33, bloom: 0.15, sky: [0x5f86b8, 0xf2c48f], kind: 'prairie', exposure: 0.8 },
  { bg: 0x1a2232, fog: 0x2c3446, density: 0.035, particle: 0xcfe6ff, ground: 0x6d6c69, bloom: 0.45, sky: [0x0e1626, 0x5a4a6a], kind: 'place', exposure: 1.05 },
  { bg: 0x0a1418, fog: 0x0f2026, density: 0.04, particle: 0x9ff9ff, ground: 0xdfe6ec, bloom: 0.35, sky: [0x040a0e, 0x103038], kind: 'tech', exposure: 0.85 },
  { bg: 0x07040f, fog: 0x1a0a2a, density: 0.045, particle: 0xff7ae6, ground: 0x0a0612, bloom: 1.0, sky: null, kind: 'neon', exposure: 1.0 },
  { bg: 0x03020a, fog: 0x0d0820, density: 0.03, particle: 0xd9c8ff, ground: 0x0c0a18, bloom: 0.95, sky: null, kind: 'espace', exposure: 1.0 },
];

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function skyDome(top, horizon) {
  return new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: new THREE.Color(top) }, uHorizon: { value: new THREE.Color(horizon) } },
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 uTop; uniform vec3 uHorizon; varying vec3 vP; void main(){ float h = clamp(normalize(vP).y * 2.2, 0.0, 1.0); gl_FragColor = vec4(mix(uHorizon, uTop, pow(h, 0.7)), 1.0); }',
  }));
}

// Herbe : brins fins instanciés, plus sombres à la base, qui ondulent au vent
export function grass(count = 30000, { inner = 2.2, outer = 30, exclude = (x, z) => (Math.abs(x) < 12 && z < 6.4 && z > -19) || (Math.abs(x) < 1.9 && z > 0) } = {}) {
  const blade = new THREE.PlaneGeometry(0.035, 0.5, 1, 4);
  blade.translate(0, 0.25, 0);
  const pos = blade.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) * (1 - Math.pow(y / 0.5, 1.5)));
    pos.setZ(i, Math.pow(y / 0.5, 2) * 0.08); // brin légèrement courbé
  }
  blade.computeVertexNormals();
  const uniforms = { uTime: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = 'uniform float uTime;\nvarying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vH = uv.y;
      vec4 ip = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float sway = sin(uTime * 1.3 + ip.x * 0.35 + ip.z * 0.25) * 0.10 + sin(uTime * 2.7 + ip.z * 1.3) * 0.03;
      transformed.x += sway * uv.y * uv.y * 0.9;`);
    sh.fragmentShader = 'varying float vH;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(0.35, 1.15, vH);`);
  };
  const mesh = new THREE.InstancedMesh(blade, mat, count);
  mesh.receiveShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0), tilt = new THREE.Quaternion();
  for (let i = 0; i < count; i++) {
    do {
      const r = inner + Math.pow(Math.random(), 0.8) * (outer - inner);
      const a = Math.random() * Math.PI * 2;
      p.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    } while (exclude(p.x, p.z)); // ni sous le musée ni sur le chemin
    q.setFromAxisAngle(up, Math.random() * Math.PI * 2);
    tilt.setFromAxisAngle(new THREE.Vector3(1, 0, 0), (Math.random() - 0.5) * 0.5);
    q.multiply(tilt);
    const h = 0.5 + Math.random() * 0.9;
    s.set(0.8 + Math.random() * 0.6, h, 1);
    m.compose(p, q, s); mesh.setMatrixAt(i, m);
    const dry = Math.random() < 0.12;
    mesh.setColorAt(i, dry ? col.setHSL(0.13, 0.35, 0.45 + Math.random() * 0.1) : col.setHSL(0.22 + Math.random() * 0.06, 0.4 + Math.random() * 0.2, 0.3 + Math.random() * 0.12));
  }
  return { mesh, uniforms };
}

// Arbres réalistes générés avec EZ-Tree (chargé à la demande)
export const TREE_SPOTS = [[-15, -3, 9], [-18, 5, 11], [15.5, -4, 10], [18, 4, 12], [-21, -12, 13], [21, -13, 12], [-10, 12, 7], [11, 13, 8], [-25, 10, 12], [26, 9, 13], [-28, -20, 13], [29, -22, 12]];
export function addRealTrees(group, updaters, spots = TREE_SPOTS) {
  import('@dgreenheck/ez-tree').then(({ Tree }) => {
    const variants = ['Oak Medium', 'Ash Medium', 'Oak Large'].map((preset, k) => {
      const t = new Tree();
      t.loadPreset(preset);
      t.options.seed = 1000 + k * 77;
      t.generate();
      t.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const box = new THREE.Box3().setFromObject(t);
      t.userData.h = box.max.y - box.min.y;
      return t;
    });
    spots.forEach(([x, z, h], k) => {
      const base = variants[k % variants.length];
      const t = k < variants.length ? base : base.clone();
      t.scale.setScalar(h / base.userData.h);
      t.position.set(x, 0, z);
      t.rotation.y = k * 1.7;
      group.add(t);
    });
    updaters.push((time) => variants.forEach((v) => v.update?.(time)));
  }).catch((e) => console.warn('Arbres indisponibles', e));
}

function tree(x, z, scale = 1) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 1.6, 7), new THREE.MeshStandardMaterial({ color: 0x5a3d26, roughness: 1 }));
  trunk.position.y = 0.8; g.add(trunk);
  const leaf = new THREE.MeshStandardMaterial({ color: 0x3f6e2a, roughness: 0.9, flatShading: true });
  [[0, 2.1, 0, 1.0], [0.5, 1.8, 0.2, 0.7], [-0.45, 1.9, -0.2, 0.75], [0, 2.7, 0, 0.7]].forEach(([a, b, c, r]) => {
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf); f.position.set(a, b, c); g.add(f);
  });
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.position.set(x, 0, z); g.scale.setScalar(scale);
  return g;
}

export function createEnvironment(i, { floor = true, grassCount = 30000, realTrees = true, shadowMap = 2048, shadows = true } = {}) {
  const e = eras[i];
  const group = new THREE.Group();
  const updaters = [];

  if (floor) {
    if (e.sky && e.kind !== 'prairie') group.add(skyDome(e.sky[0], e.sky[1]));
    const groundMat = e.kind === 'prairie' ? new THREE.MeshStandardMaterial({ map: texture('grass.webp', { repeat: [28, 28] }), color: 0x9aa878, roughness: 1 })
      : e.kind === 'place' ? new THREE.MeshStandardMaterial({ color: e.ground, roughness: 0.7, map: tileTexture() })
      : new THREE.MeshStandardMaterial({ color: e.ground, roughness: e.kind === 'tech' ? 0.2 : 0.55, metalness: e.kind === 'tech' ? 0.1 : 0.4 });
    if (groundMat.map && e.kind !== 'prairie') { groundMat.map.wrapS = groundMat.map.wrapT = THREE.RepeatWrapping; groundMat.map.repeat.set(40, 40); }
    const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    if (e.kind === 'prairie') {
      const sun = new THREE.DirectionalLight(0xffe2b0, 1.7); sun.position.set(-12, 16, 10);
      sun.castShadow = shadows; sun.shadow.mapSize.set(shadowMap, shadowMap); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
      Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 });
      group.add(sun); group.add(sun.target);
      group.add(new THREE.HemisphereLight(0xbfd8ff, 0x4f6a2a, 0.25));
      const gr = grass(grassCount || 1); gr.mesh.visible = grassCount > 0; group.add(gr.mesh);
      updaters.push((t) => { gr.uniforms.uTime.value = t; });
      // chemin de terre
      const path = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 14), new THREE.MeshStandardMaterial({ color: 0xb3a58a, roughness: 1 }));
      path.receiveShadow = true; path.rotation.x = -Math.PI / 2; path.position.set(0, 0.01, 12); group.add(path);
      if (realTrees) addRealTrees(group, updaters);
      else group.add(simpleTrees(TREE_SPOTS.map(([x, z, h]) => [x, z, h / 4.2])));
      // fleurs
      const flowerCols = [0xffffff, 0xffd84a, 0xff7aa8, 0xb68cff];
      for (let k = 0; k < 140; k++) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: flowerCols[k % 4] }));
        const a = Math.random() * Math.PI * 2, r = 2.5 + Math.random() * 14;
        f.position.set(Math.cos(a) * r, 0.3 + Math.random() * 0.2, Math.sin(a) * r);
        if (Math.abs(f.position.x) > 1.4) group.add(f);
      }
    }
    if (e.kind === 'place') {
      group.add(new THREE.HemisphereLight(0x9fb3d8, 0x2a2a2a, 0.6));
      for (const side of [-1, 1]) for (let k = 0; k < 3; k++) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.4, 8), new THREE.MeshStandardMaterial({ color: 0x30343a, metalness: 0.8, roughness: 0.4 }));
        pole.position.set(side * 3.4, 1.7, 3 + k * 4); group.add(pole);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.2), new THREE.MeshBasicMaterial({ color: 0xfff1d0 }));
        lamp.position.set(side * 3.2, 3.4, 3 + k * 4); group.add(lamp);
        const l = new THREE.PointLight(0xffe2b0, 6, 6, 1.5); l.position.set(side * 3.2, 3.2, 3 + k * 4); group.add(l);
      }
      // immeubles en fond
      for (let k = 0; k < 16; k++) {
        const h = 6 + Math.random() * 14;
        const b = new THREE.Mesh(new THREE.BoxGeometry(3 + Math.random() * 3, h, 3), new THREE.MeshStandardMaterial({ color: 0x1b2230, roughness: 0.8, emissive: 0x0a1018 }));
        b.position.set(-30 + k * 4 + Math.random() * 2, h / 2, -22 - Math.random() * 8); group.add(b);
      }
    }
    if (e.kind === 'tech') {
      group.add(new THREE.HemisphereLight(0xcff8ff, 0x203040, 0.7));
      const grid = new THREE.GridHelper(80, 40, 0x5ff2ff, 0x9fb8c2); grid.position.y = 0.01;
      grid.material.transparent = true; grid.material.opacity = 0.25; group.add(grid);
    }
    if (e.kind === 'neon' || e.kind === 'espace') {
      const grid = new THREE.GridHelper(80, 80, e.kind === 'neon' ? 0xff4fd8 : 0xb48cff, e.kind === 'neon' ? 0x4a1a5a : 0x2a1a5a);
      grid.position.y = 0.01; grid.material.transparent = true; grid.material.opacity = 0.6; group.add(grid);
    }
    if (e.kind === 'espace') {
      const starPos = new Float32Array(3000 * 3);
      for (let k = 0; k < 3000; k++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(70 + Math.random() * 20); v.y = Math.abs(v.y); starPos.set([v.x, v.y, v.z], k * 3); }
      const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
      group.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, fog: false })));
      const planet = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), new THREE.MeshStandardMaterial({ color: 0x5a3cff, emissive: 0x1a0a40, roughness: 0.6 }));
      planet.position.set(28, 16, -60); group.add(planet);
      const pl = new THREE.DirectionalLight(0xd9c8ff, 1.5); pl.position.set(-10, 10, 10); group.add(pl);
    }
  }

  // particules en suspension (pollen, poussière, pixels…)
  const count = e.kind === 'prairie' ? 600 : 1500;
  const pos = new Float32Array(count * 3);
  for (let k = 0; k < count; k++) {
    pos[k * 3] = (Math.random() - 0.5) * 34;
    pos[k * 3 + 1] = Math.random() * 9 - (floor ? 0 : 4);
    pos[k * 3 + 2] = (Math.random() - 0.5) * 34;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: e.particle, size: 0.05, map: dotTexture(), transparent: true, opacity: 0.8,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  group.add(points);

  // nappes de brume basse
  const mistTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const mists = [];
  if (floor) for (let k = 0; k < 12; k++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: mistTex, color: e.fog, transparent: true, opacity: 0.4, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((Math.random() - 0.5) * 22, 0.35 + Math.random() * 0.5, (Math.random() - 0.5) * 22);
    m.userData.s = Math.random() * 6;
    group.add(m); mists.push(m);
  }

  return {
    group,
    update(t) {
      points.rotation.y = t * 0.01;
      points.position.y = Math.sin(t * 0.3) * 0.12;
      mists.forEach((m) => { m.rotation.z = t * 0.02 + m.userData.s; m.material.opacity = 0.3 + Math.sin(t * 0.3 + m.userData.s) * 0.1; });
      updaters.forEach((u) => u(t));
    },
  };
}

function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#8a8884'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#9a9894'; x.fillRect(2, 2, 60, 60); x.fillRect(66, 66, 60, 60);
  x.fillStyle = '#7f7d79'; x.fillRect(66, 2, 60, 60); x.fillRect(2, 66, 60, 60);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
