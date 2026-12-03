import * as THREE from 'three';

// Ambiance de chaque époque : couleurs, brume, particules et sol.
export const eras = [
  { bg: 0x0b0d12, fog: 0x1a1d24, density: 0.075, particle: 0xcfd8e3, ground: 0x15171c, bloom: 0.45 },
  { bg: 0x0c0a14, fog: 0x1d1828, density: 0.07, particle: 0xd9c8ff, ground: 0x17141e, bloom: 0.55 },
  { bg: 0x110c09, fog: 0x2a1d14, density: 0.06, particle: 0xffa860, ground: 0x1b1612, bloom: 0.65 },
  { bg: 0x07040f, fog: 0x1a0a2a, density: 0.045, particle: 0xff7ae6, ground: 0x0a0612, bloom: 1.05 },
  { bg: 0x050a10, fog: 0x0c1a24, density: 0.04, particle: 0x9ff9ff, ground: 0x0d141c, bloom: 0.9 },
];

function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createEnvironment(i, { floor = true } = {}) {
  const e = eras[i];
  const group = new THREE.Group();

  if (floor) {
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(60, 64),
      new THREE.MeshStandardMaterial({ color: e.ground, roughness: i >= 3 ? 0.55 : 1, metalness: i >= 3 ? 0.4 : 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);
    if (i >= 3) {
      const grid = new THREE.GridHelper(80, 80, i === 3 ? 0xff4fd8 : 0x5ff2ff, i === 3 ? 0x4a1a5a : 0x12404a);
      grid.position.y = 0.01;
      grid.material.transparent = true; grid.material.opacity = 0.6;
      group.add(grid);
    }
  }

  // particules en suspension (poussière, étincelles, pixels…)
  const count = 1600;
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    pos[k * 3] = (Math.random() - 0.5) * 34;
    pos[k * 3 + 1] = Math.random() * 9 - (floor ? 0 : 4);
    pos[k * 3 + 2] = (Math.random() - 0.5) * 34;
    seed[k] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: e.particle, size: i === 2 ? 0.07 : 0.05, map: dotTexture(), transparent: true, opacity: 0.8,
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
  if (floor) for (let k = 0; k < 14; k++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: mistTex, color: e.fog, transparent: true, opacity: 0.55, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((Math.random() - 0.5) * 22, 0.3 + Math.random() * 0.5, (Math.random() - 0.5) * 22);
    m.userData.s = Math.random() * 6;
    group.add(m); mists.push(m);
  }

  const rising = i === 2; // étincelles qui montent dans l'ère industrielle
  return {
    group,
    update(t) {
      const a = geo.attributes.position;
      if (rising) {
        for (let k = 0; k < count; k++) {
          let y = a.getY(k) + 0.01 + seed[k] * 0.015;
          if (y > 9) y = 0;
          a.setY(k, y);
        }
        a.needsUpdate = true;
      } else {
        points.rotation.y = t * 0.01;
        points.position.y = Math.sin(t * 0.3) * 0.12;
      }
      mists.forEach((m) => { m.rotation.z = t * 0.02 + m.userData.s; m.material.opacity = 0.4 + Math.sin(t * 0.3 + m.userData.s) * 0.15; });
    },
  };
}
