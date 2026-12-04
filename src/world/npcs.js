import * as THREE from 'three';

/* Visiteurs non joueurs : silhouettes low-poly animées, qui se promènent,
   s'arrêtent devant les œuvres, lancent des bulles et se tournent vers le joueur
   quand on leur parle. Pensé pour les PC modestes : géométries partagées,
   matériaux mis en cache, aucune ombre en qualité basse. */

const G = {
  leg: new THREE.CapsuleGeometry(0.075, 0.62, 3, 8).translate(0, -0.38, 0),
  arm: new THREE.CapsuleGeometry(0.06, 0.5, 3, 8).translate(0, -0.3, 0),
  torso: new THREE.CapsuleGeometry(0.19, 0.42, 4, 12),
  head: new THREE.SphereGeometry(0.13, 16, 12),
  hair: new THREE.SphereGeometry(0.138, 16, 8, 0, Math.PI * 2, 0, Math.PI / 1.9),
  hairLong: new THREE.CylinderGeometry(0.14, 0.15, 0.3, 14, 1, true, Math.PI / 2 + 0.35, Math.PI - 0.7).translate(0, -0.1, -0.01),
  eye: new THREE.SphereGeometry(0.018, 8, 6),
  shoe: new THREE.BoxGeometry(0.11, 0.07, 0.22).translate(0, -0.78, 0.04),
  visor: new THREE.BoxGeometry(0.2, 0.06, 0.05),
  bag: new THREE.BoxGeometry(0.22, 0.28, 0.1),
};
const mats = new Map();
const mat = (c, o = {}) => {
  const k = c + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o }));
  return mats.get(k);
};

const SKINS = [0xf1c7a5, 0xd9a47e, 0xa8714b, 0x7a4a2e, 0xe8b996, 0x5a3622];
const HAIRS = [0x2a1d14, 0x5a3a20, 0x111111, 0xc9a165, 0x8a8a8a, 0x6b2f1a];
const SHIRTS = [0x3e5c8a, 0xb4473a, 0x2f6b4f, 0xd8b24a, 0x6a4c8c, 0xe8e2d6, 0x1f2a3a, 0xc76a2a, 0x3a8a8a];
const PANTS = [0x2a2f3a, 0x3b3028, 0x1c2330, 0x6b6250, 0x24242a];

export function makePerson(look = {}, rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const L = {
    skin: pick(SKINS), hair: pick(HAIRS), shirt: pick(SHIRTS), pants: pick(PANTS),
    height: 0.95 + rnd() * 0.12, long: rnd() < 0.45, bag: rnd() < 0.3, robot: false, ...look,
  };
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  body.scale.setScalar(L.height);
  const skin = L.robot ? mat(0xd8dde4, { metalness: 0.7, roughness: 0.3 }) : mat(L.skin, { roughness: 0.6 });
  const shirt = L.robot ? mat(L.tint ?? 0xeef1f4, { metalness: 0.5, roughness: 0.25 }) : mat(L.shirt);
  const pants = L.robot ? mat(0x3a4250, { metalness: 0.6, roughness: 0.4 }) : mat(L.pants);
  const hip = 0.92;
  const legs = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(s * 0.1, hip, 0);
    p.add(new THREE.Mesh(G.leg, pants), new THREE.Mesh(G.shoe, mat(0x1a1a1a)));
    body.add(p); return p;
  });
  const torso = new THREE.Mesh(G.torso, shirt); torso.position.y = hip + 0.36; torso.scale.set(1, 1, 0.72); body.add(torso);
  const arms = [-1, 1].map((s) => {
    const p = new THREE.Group(); p.position.set(s * 0.25, hip + 0.6, 0);
    const a = new THREE.Mesh(G.arm, shirt); p.add(a);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), skin); hand.position.y = -0.62; p.add(hand);
    body.add(p); return p;
  });
  const head = new THREE.Group(); head.position.y = hip + 0.82; body.add(head);
  head.add(new THREE.Mesh(G.head, skin));
  if (L.robot) {
    const v = new THREE.Mesh(G.visor, new THREE.MeshBasicMaterial({ color: L.visor ?? 0x5ff2ff })); v.position.set(0, 0.02, 0.115); head.add(v);
  } else {
    for (const sx of [-0.045, 0.045]) { const e = new THREE.Mesh(G.eye, mat(0x1a1410, { roughness: 0.3 })); e.position.set(sx, 0.015, 0.122); head.add(e); }
    const h = new THREE.Mesh(G.hair, mat(L.hair, { roughness: 0.9 })); h.position.y = 0.012; h.rotation.x = -0.25; head.add(h);
    if (L.long) head.add(new THREE.Mesh(G.hairLong, mat(L.hair, { roughness: 0.9, side: THREE.DoubleSide })));
  }
  if (L.bag) { const b = new THREE.Mesh(G.bag, mat(0x5a3a22)); b.position.set(0, hip + 0.38, -0.2); body.add(b); }
  if (L.wheelchair) {
    const wc = new THREE.Group(); root.add(wc);
    const frame = mat(0x2a2f38, { metalness: 0.7, roughness: 0.35 });
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 28), frame); w.position.set(sx * 0.28, 0.3, -0.05); w.rotation.y = Math.PI / 2; wc.add(w);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), frame); f.rotation.z = Math.PI / 2; f.position.set(sx * 0.2, 0.06, 0.32); wc.add(f);
    }
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), mat(0x1c1c22)); seat.position.y = 0.48; wc.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.45, 0.05), mat(0x1c1c22)); back.position.set(0, 0.72, -0.22); wc.add(back);
  }
  if (L.prop) { const pr = L.prop(); arms[1].add(pr); pr.position.y = -0.62; }
  return { root, body, legs, arms, head, height: 1.75 * L.height, look: L };
}

function bubbleSprite() {
  const c = document.createElement('canvas'); c.width = 640; c.height = 180;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(2.6, 0.73, 1); s.visible = false; s.renderOrder = 10;
  s.setText = (txt) => {
    const x = c.getContext('2d'); x.clearRect(0, 0, 640, 180);
    x.font = '600 30px Inter, system-ui, sans-serif';
    // découpe en deux lignes au plus
    const words = String(txt).split(' '); const lines = [''];
    for (const w of words) { const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w; if (x.measureText(t).width > 560 && lines[lines.length - 1] && lines.length < 2) lines.push(w); else lines[lines.length - 1] = t; }
    const w = Math.min(620, Math.max(...lines.map((l) => x.measureText(l).width)) + 48);
    const h = 30 + lines.length * 38;
    const top = 140 - h;
    x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.roundRect((640 - w) / 2, top, w, h, 26); x.fill();
    x.beginPath(); x.moveTo(304, 139); x.lineTo(320, 168); x.lineTo(336, 139); x.fill();
    x.fillStyle = '#1b1d22'; x.textAlign = 'center'; x.textBaseline = 'middle';
    lines.forEach((l, k) => x.fillText(l, 320, top + 34 + k * 38, 590));
    tex.needsUpdate = true;
  };
  return s;
}

function nameTag(name, role) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(12,14,20,.72)'; x.beginPath(); x.roundRect(56, 6, 400, 84, 20); x.fill();
  x.textAlign = 'center'; x.fillStyle = '#ffd27a'; x.font = '700 30px Inter, system-ui, sans-serif'; x.fillText(name, 256, 42, 380);
  x.fillStyle = '#d9dde4'; x.font = '500 22px Inter, system-ui, sans-serif'; x.fillText(role, 256, 74, 380);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
  s.scale.set(1.6, 0.3, 1); s.renderOrder = 9;
  return s;
}

/**
 * Crée une foule.
 * defs : [{ name, role, look, at:[x,z], seat?:{x,z,ry}, still?, talk, chat:[...], wander? }]
 * opts : { spots:[[x,z],...] points de promenade, lookAt:[Vector3] œuvres à regarder, shadows, seed, extra, extraChat }
 */
export function createCrowd(defs, { spots = [], lookAt = [], shadows = false, seed = 1, extra = 0, extraChat = [], y = 0, obstacles = [] } = {}) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const group = new THREE.Group();
  const list = [];
  const all = [...defs, ...Array.from({ length: extra }, () => ({ chat: extraChat }))];
  all.forEach((d, k) => {
    const p = makePerson(d.look, rnd);
    p.root.traverse((o) => { if (o.isMesh) o.castShadow = shadows; });
    const start = d.seat ? [d.seat.x, d.seat.z] : d.at || spots[Math.floor(rnd() * spots.length)] || [0, 0];
    p.root.position.set(start[0], y, start[1]);
    p.root.rotation.y = d.seat ? d.seat.ry : rnd() * Math.PI * 2;
    if (d.seat) { p.legs.forEach((l) => { l.rotation.x = -1.45; }); p.body.position.y = -0.42; p.arms.forEach((a) => { a.rotation.x = -0.5; }); }
    const bubble = bubbleSprite(); bubble.position.y = p.height + 0.6; p.root.add(bubble);
    let tag = null;
    if (d.name) { tag = nameTag(d.name, d.role || ''); tag.position.y = p.height + (d.seat ? -0.1 : 0.22); p.root.add(tag); }
    group.add(p.root);
    const n = {
      def: d, p, pos: p.root.position, collider: { x: start[0], z: start[1], r: 0.32 },
      state: 'idle', timer: 1 + rnd() * 4, target: null, gaze: null, phase: rnd() * 10,
      speed: 0.75 + rnd() * 0.45, talking: false, bubble, tag, bubbleT: 3 + rnd() * 10,
      still: !!(d.still || d.seat),
    };
    list.push(n);
  });

  const v = new THREE.Vector3();
  const turnTo = (n, x, z, dt, k = 4) => {
    const want = Math.atan2(x - n.pos.x, z - n.pos.z);
    let dy = want - n.p.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    n.p.root.rotation.y += dy * Math.min(1, dt * k);
    return Math.abs(dy);
  };

  function update(t, dt, player) {
    for (const n of list) {
      const { p } = n;
      const dPlayer = Math.hypot(player.x - n.pos.x, player.z - n.pos.z);
      // étiquette du nom : visible de près
      if (n.tag) n.tag.material.opacity += ((dPlayer < 5 && dPlayer > 2.2 ? 1 : 0) - n.tag.material.opacity) * Math.min(1, dt * 4);
      if (n.talking) {
        turnTo(n, player.x, player.z, dt, 6);
        p.head.rotation.x = Math.sin(t * 7) * 0.06;
        p.arms[1].rotation.x = n.def.seat ? -0.5 : -0.35 + Math.sin(t * 3) * 0.25;
        settleLegs(n, dt);
        n.bubble.visible = false;
        continue;
      }
      // bulles de conversation spontanées
      n.bubbleT -= dt;
      if (n.bubbleT < 0) {
        if (n.bubble.visible) { n.bubble.visible = false; n.bubbleT = 8 + rnd() * 14; }
        else if (n.def.chat?.length && dPlayer < 14) { n.bubble.setText(n.def.chat[Math.floor(rnd() * n.def.chat.length)]); n.bubble.visible = true; n.bubbleT = 3.5; }
        else n.bubbleT = 4 + rnd() * 6;
      }
      if (n.still) {
        // assis ou posté : respire, regarde le joueur s'il est proche
        if (dPlayer < 4) turnTo(n, player.x, player.z, dt, 1.5);
        p.head.rotation.x = Math.sin(t * 1.3 + n.phase) * 0.03;
        continue;
      }
      if (n.state === 'walk') {
        v.set(n.target[0] - n.pos.x, 0, n.target[1] - n.pos.z);
        const d = v.length();
        // on cède le passage au joueur
        const blocked = dPlayer < 1.1;
        if (d < 0.3) { n.state = 'idle'; n.timer = 2 + rnd() * 5; n.gaze = lookAt.length && rnd() < 0.7 ? lookAt[Math.floor(rnd() * lookAt.length)] : null; }
        else if (!blocked) {
          const err = turnTo(n, n.target[0], n.target[1], dt);
          const sp = n.speed * (err > 0.8 ? 0.2 : 1);
          n.pos.x += (v.x / d) * sp * dt; n.pos.z += (v.z / d) * sp * dt;
          // contourne les obstacles (vitrines, bancs, autres visiteurs)
          for (const c of obstacles) {
            if (c === n.collider || c.r === undefined) continue;
            const ox = n.pos.x - c.x, oz = n.pos.z - c.z, od = Math.hypot(ox, oz), m = c.r + 0.3;
            if (od < m && od > 1e-4) { n.pos.x = c.x + (ox / od) * m; n.pos.z = c.z + (oz / od) * m; }
          }
          n.walkT += dt;
          if (n.walkT > 14) { n.walkT = 0; n.target = spots[Math.floor(rnd() * spots.length)]; }
          n.phase += dt * sp * 5.5;
          const sw = Math.sin(n.phase);
          p.legs[0].rotation.x = sw * 0.55; p.legs[1].rotation.x = -sw * 0.55;
          p.arms[0].rotation.x = -sw * 0.4; p.arms[1].rotation.x = sw * 0.4;
          p.body.position.y = Math.abs(Math.cos(n.phase)) * 0.03;
        } else { settleLegs(n, dt); turnTo(n, player.x, player.z, dt, 2); }
      } else {
        n.timer -= dt;
        settleLegs(n, dt);
        if (n.gaze) turnTo(n, n.gaze.x, n.gaze.z, dt, 1.5);
        p.head.rotation.x = -0.08 + Math.sin(t * 0.8 + n.phase) * 0.04;
        if (n.timer < 0 && spots.length) { n.target = spots[Math.floor(rnd() * spots.length)]; n.state = 'walk'; n.walkT = 0; }
      }
      n.collider.x = n.pos.x; n.collider.z = n.pos.z;
    }
  }
  function settleLegs(n, dt) {
    const k = Math.min(1, dt * 8);
    if (n.def.seat) return;
    for (const l of n.p.legs) l.rotation.x *= 1 - k;
    for (const a of n.p.arms) a.rotation.x *= 1 - k;
    n.p.body.position.y *= 1 - k;
  }
  // fait dire une phrase à un personnage (commande envoyée par une IA via le serveur MCP)
  function say(name, text, seconds = 7) {
    const n = list.find((x) => x.def.name === name);
    if (!n) return null;
    n.bubble.setText(text); n.bubble.visible = true; n.bubbleT = seconds;
    return n;
  }
  return { group, list, update, say, colliders: list.map((n) => n.collider) };
}

/* ---------- Petits accessoires tenus en main ---------- */
export const PROPS = {
  phone: () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.13, 0.012), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x335577, emissiveIntensity: 0.6 })); m.rotation.x = -1.2; m.position.z = 0.05; return m; },
  tablet: () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.015), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: 0x2b6a8a, emissiveIntensity: 0.7 })); m.rotation.x = -1.0; m.position.z = 0.1; return m; },
  translator: () => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0xbdb8b0, emissive: 0x7dff9a, emissiveIntensity: 0.5 })); m.position.z = 0.05; return m; },
};
