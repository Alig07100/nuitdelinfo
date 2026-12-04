import * as THREE from 'three';

// Déplacement à la première personne : ZQSD (AZERTY) / WASD (QWERTY) / flèches, souris pour
// regarder (clic pour capturer le pointeur, Échap pour le libérer), Maj pour courir.
// Sur écran tactile : joystick à gauche, glisser à droite pour regarder.
// Les touches sont lues par position physique (KeyW = Z sur AZERTY), donc ZQSD et WASD marchent.
const EYE = 1.65, RADIUS = 0.35;

export function createPlayer(camera, dom) {
  const pos = new THREE.Vector3();
  let yaw = 0, pitch = 0, enabled = true, bob = 0;
  let turnTo = null; // rotation douce imposée (guidage)
  const keys = new Set();
  const touch = { move: null, look: null, mx: 0, my: 0 };
  const P = {
    pos, get yaw() { return yaw; }, get pitch() { return pitch; }, onAct: null,
    get enabled() { return enabled; },
    set enabled(v) { enabled = v; if (!v) { keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); } },
    place(x, y, z, yawRad = 0) { pos.set(x, y, z); yaw = yawRad; pitch = 0; turnTo = null; apply(); },
    lookAtSmooth(target, speed = 1.6) { turnTo = { target: target.clone(), speed }; },
  };
  const isMove = (c) => ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(c);
  window.addEventListener('keydown', (e) => {
    if (!enabled || e.target.closest?.('input, textarea')) return;
    if (isMove(e.code)) { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); turnTo = null; }
    if (e.code === 'KeyE' || e.key === 'e' || e.key === 'E') { P.onAct?.(); }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  // souris
  let drag = null, skip = 0;
  document.addEventListener('pointerlockchange', () => { skip = 2; });
  dom.addEventListener('click', () => {
    if (!enabled || matchMedia('(pointer: coarse)').matches) return;
    if (document.pointerLockElement !== dom) dom.requestPointerLock?.()?.catch?.(() => {});
    else P.onAct?.(true);
  });
  dom.addEventListener('mousedown', (e) => { if (document.pointerLockElement !== dom) drag = { x: e.clientX, y: e.clientY }; });
  window.addEventListener('mouseup', () => (drag = null));
  window.addEventListener('mousemove', (e) => {
    if (!enabled) return;
    if (document.pointerLockElement === dom) {
      // le premier mouvement après la capture peut être un saut parasite : on l'ignore
      if (skip > 0 || Math.abs(e.movementX) > 300 || Math.abs(e.movementY) > 300) { skip = Math.max(0, skip - 1); return; }
      look(e.movementX, e.movementY, 0.0022);
    }
    else if (drag) { look(e.clientX - drag.x, e.clientY - drag.y, 0.004); drag = { x: e.clientX, y: e.clientY }; }
  });
  function look(dx, dy, k) { yaw -= dx * k; pitch = Math.max(-1.2, Math.min(1.2, pitch - dy * k)); turnTo = null; }

  // tactile
  dom.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      if (t.clientX < window.innerWidth / 2 && !touch.move) touch.move = { id: t.identifier, x: t.clientX, y: t.clientY };
      else if (!touch.look) touch.look = { id: t.identifier, x: t.clientX, y: t.clientY };
    }
  }, { passive: true });
  dom.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (touch.move?.id === t.identifier) { touch.mx = Math.max(-1, Math.min(1, (t.clientX - touch.move.x) / 50)); touch.my = Math.max(-1, Math.min(1, (t.clientY - touch.move.y) / 50)); }
      if (touch.look?.id === t.identifier) { look(t.clientX - touch.look.x, t.clientY - touch.look.y, 0.005); touch.look.x = t.clientX; touch.look.y = t.clientY; }
    }
  }, { passive: true });
  const tend = (e) => { for (const t of e.changedTouches) { if (touch.move?.id === t.identifier) { touch.move = null; touch.mx = touch.my = 0; } if (touch.look?.id === t.identifier) touch.look = null; } };
  dom.addEventListener('touchend', tend); dom.addEventListener('touchcancel', tend);

  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), mv = new THREE.Vector3();
  function apply() {
    camera.position.set(pos.x, pos.y + EYE + Math.sin(bob) * 0.03, pos.z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
  }
  // world : { colliders: [{minX,maxX,minZ,maxZ} | {x,z,r}], constrain(pos)?, heightAt(x,z)? }
  P.update = (dt, world) => {
    if (turnTo) {
      const d = new THREE.Vector3().subVectors(turnTo.target, camera.position);
      const ty = Math.atan2(-d.x, -d.z), tp = Math.atan2(d.y, Math.hypot(d.x, d.z));
      let dy = ty - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const k = 1 - Math.exp(-dt * turnTo.speed);
      yaw += dy * k; pitch += (tp - pitch) * k;
      if (Math.abs(dy) < 0.01) turnTo = null;
    }
    let f = 0, s = 0;
    if (enabled) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) s += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) s -= 1;
      f -= touch.my; s += touch.mx;
    }
    const run = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1.7 : 1;
    fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw)); right.set(-fwd.z, 0, fwd.x);
    mv.set(0, 0, 0).addScaledVector(fwd, f).addScaledVector(right, s);
    if (mv.lengthSq() > 1) mv.normalize();
    const speed = 4.2 * run;
    if (mv.lengthSq() > 0) bob += dt * 9 * run; 
    // déplacement en deux sous-pas pour ne pas traverser les murs fins
    for (let k = 0; k < 2; k++) {
      pos.x += mv.x * speed * dt / 2; pos.z += mv.z * speed * dt / 2;
      for (const c of world.colliders || []) {
        if (c.r !== undefined) {
          const dx = pos.x - c.x, dz = pos.z - c.z, d = Math.hypot(dx, dz), m = c.r + RADIUS;
          if (d < m && d > 1e-5) { pos.x = c.x + (dx / d) * m; pos.z = c.z + (dz / d) * m; }
        } else if (pos.x > c.minX - RADIUS && pos.x < c.maxX + RADIUS && pos.z > c.minZ - RADIUS && pos.z < c.maxZ + RADIUS) {
          const pl = pos.x - (c.minX - RADIUS), pr = c.maxX + RADIUS - pos.x, pb = pos.z - (c.minZ - RADIUS), pf = c.maxZ + RADIUS - pos.z;
          const m = Math.min(pl, pr, pb, pf);
          if (m === pl) pos.x -= pl; else if (m === pr) pos.x += pr; else if (m === pb) pos.z -= pb; else pos.z += pf;
        }
      }
      world.constrain?.(pos);
    }
    const h = world.heightAt ? world.heightAt(pos.x, pos.z) : 0;
    pos.y += (h - pos.y) * Math.min(1, dt * 12);
    apply();
  };
  P.forward = () => fwd.clone();
  return P;
}
