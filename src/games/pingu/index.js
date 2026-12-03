// Défi KPS · « Le pingouin prend la page ».
// Les plateformes sont de vrais éléments HTML (<footer>, <p>, <button>, <h1>…).
// Pingu doit grimper la page jusqu'au lien <a> où l'attend son poisson.
// <button> fait rebondir, les balises <script> sont des pièges.
const LEVEL_W = 960, LEVEL_H = 540;
const ELEMENTS = [
  { tag: 'footer', x: 0, y: 500, w: 300, h: 40, text: '&lt;footer&gt; départ' },
  { tag: 'p', x: 340, y: 450, w: 180, h: 28, text: '&lt;p&gt;Lorem ipsum&lt;/p&gt;' },
  { tag: 'button', x: 560, y: 470, w: 110, h: 34, text: '&lt;button&gt;', bounce: true },
  { tag: 'figure', x: 710, y: 340, w: 130, h: 80, text: '&lt;img&gt; 🏔️' },
  { tag: 'h1', x: 470, y: 280, w: 180, h: 40, text: '&lt;h1&gt;Titre' },
  { tag: 'div', x: 220, y: 225, w: 130, h: 24, text: '&lt;div&gt; ⇄', move: { axis: 'x', from: 150, to: 330, speed: 0.7 } },
  { tag: 'ul', x: 40, y: 160, w: 150, h: 30, text: '&lt;ul&gt;&lt;li&gt;' },
  { tag: 'nav', x: 250, y: 92, w: 200, h: 30, text: '&lt;nav&gt; Accueil · Blog' },
  { tag: 'input', x: 520, y: 150, w: 150, h: 30, text: '&lt;input&gt;' },
  { tag: 'a', x: 760, y: 82, w: 170, h: 34, text: '&lt;a href="/suite"&gt;', goal: true },
  { tag: 'script', x: 560, y: 210, w: 110, h: 24, text: '&lt;script&gt;☠', hazard: true, move: { axis: 'y', from: 190, to: 250, speed: 1.3 } },
  { tag: 'marquee', x: 40, y: 330, w: 170, h: 24, text: '&lt;marquee&gt;☠', hazard: true, move: { axis: 'x', from: 20, to: 160, speed: 0.9 } },
];
const PINGU = `<svg viewBox="0 0 28 34" width="28" height="34" aria-hidden="true">
  <ellipse cx="14" cy="19" rx="12" ry="14" fill="#1b2230"/>
  <ellipse cx="14" cy="22" rx="8" ry="10" fill="#f4f1ea"/>
  <circle cx="10" cy="11" r="3" fill="#fff"/><circle cx="18" cy="11" r="3" fill="#fff"/>
  <circle cx="10.6" cy="11.4" r="1.4" fill="#111"/><circle cx="18.6" cy="11.4" r="1.4" fill="#111"/>
  <path d="M10 15 Q14 19 18 15 Q14 17 10 15Z" fill="#ff9b2e"/>
  <ellipse cx="9" cy="33" rx="4" ry="1.6" fill="#ff9b2e"/><ellipse cx="19" cy="33" rx="4" ry="1.6" fill="#ff9b2e"/>
</svg>`;
const CSS = `
.pingu-wrap { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: 12px; }
.pingu-wrap .bar { color: var(--muted); font-size: .88rem; text-align: center; }
.pingu-wrap .bar kbd { font-family: var(--mono); border: 1px solid var(--line); border-radius: 4px; padding: 0 5px; color: var(--ink); }
.pingu-stage { position: relative; width: 100%; flex: 1; min-height: 260px; }
.pingu-level { position: absolute; left: 0; top: 0; width: ${LEVEL_W}px; height: ${LEVEL_H}px; transform-origin: 0 0; background: #fbfaf6; border-radius: 10px; overflow: hidden; color: #222; font-family: 'Times New Roman', serif;
  background-image: linear-gradient(#e9e6dc 1px, transparent 1px); background-size: 100% 24px; box-shadow: 0 0 0 1px #ccc, 0 20px 60px rgba(0,0,0,.5); }
.pingu-level .url { position: absolute; left: 0; right: 0; top: 0; height: 28px; background: #d9d6cc; border-bottom: 1px solid #b9b5aa; font: 13px var(--mono); padding: 6px 12px; color: #444; }
.pingu-level .el { position: absolute; display: flex; align-items: center; padding: 0 8px; font-family: var(--mono); font-size: 13px; border: 1px solid #999; background: #fff; white-space: nowrap; overflow: hidden; }
.pingu-level .el.footer { background: #3d3d3d; color: #eee; }
.pingu-level .el.button { background: linear-gradient(#f4f4f4, #d4d4d4); border-radius: 6px; justify-content: center; border-color: #888; box-shadow: 0 2px 0 #888; }
.pingu-level .el.h1 { font-family: 'Times New Roman', serif; font-size: 26px; font-weight: 700; border-style: dashed; }
.pingu-level .el.figure { background: linear-gradient(#bfe3ff, #e9f6ff); justify-content: center; font-size: 15px; }
.pingu-level .el.input { box-shadow: inset 1px 1px 3px rgba(0,0,0,.25); }
.pingu-level .el.a { color: #0000ee; text-decoration: underline; border-color: #0000ee; background: #eef; }
.pingu-level .el.hazard { background: #ffe2e2; border-color: #d33; color: #b00; animation: pblink .6s steps(2) infinite; }
.pingu-level .el.nav { background: #eee; }
@keyframes pblink { 50% { opacity: .55; } }
.pingu-level .fish { position: absolute; font-size: 22px; animation: pfloat 1.2s ease-in-out infinite; }
@keyframes pfloat { 50% { transform: translateY(-5px); } }
.pingu-level .pingu { position: absolute; width: 28px; height: 34px; will-change: transform; }
.pingu-level .pingu.left svg { transform: scaleX(-1); }
.pingu-level .toast { position: absolute; left: 50%; top: 40px; transform: translateX(-50%); background: #222; color: #fff; font: 14px var(--body); padding: 6px 12px; border-radius: 6px; opacity: 0; transition: opacity .3s; }
.pingu-level .toast.on { opacity: 1; }
.pingu-pad { display: none; gap: 10px; }
.pingu-pad button { width: 64px; height: 54px; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,.06); color: var(--ink); font-size: 1.4rem; touch-action: none; user-select: none; }
@media (pointer: coarse) { .pingu-pad { display: flex; } }
`;

export function start(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style><div class="pingu-wrap">
    <p class="bar">Aidez Pingu à gravir la page jusqu'au lien <b>&lt;a&gt;</b> et son poisson. <kbd>←</kbd><kbd>→</kbd> ou <kbd>Q</kbd><kbd>D</kbd> pour marcher, <kbd>Espace</kbd>/<kbd>↑</kbd>/<kbd>Z</kbd> pour sauter. Les &lt;button&gt; font rebondir, évitez les balises ☠.</p>
    <div class="pingu-stage"><div class="pingu-level">
      <div class="url">http://info.cern.ch/pingu.html</div>
      ${ELEMENTS.map((e, i) => `<div class="el ${e.tag}${e.hazard ? ' hazard' : ''}" data-i="${i}" style="left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px">${e.text}</div>`).join('')}
      <div class="fish">🐟</div>
      <div class="pingu">${PINGU}</div>
      <div class="toast"></div>
    </div></div>
    <div class="pingu-pad"><button data-k="left">◀</button><button data-k="jump">⤒</button><button data-k="right">▶</button></div>
  </div>`;

  const stageEl = root.querySelector('.pingu-stage');
  const level = root.querySelector('.pingu-level');
  const pinguEl = root.querySelector('.pingu');
  const fish = root.querySelector('.fish');
  const toast = root.querySelector('.toast');
  const els = ELEMENTS.map((e, i) => ({ ...e, node: level.querySelector(`[data-i="${i}"]`), dx: 0 }));
  const goal = els.find((e) => e.goal);
  const START = { x: 40, y: 466 };
  const p = { x: START.x, y: START.y, vx: 0, vy: 0, w: 22, h: 34, ground: null, face: 1 };
  const input = { left: false, right: false, jump: false };
  let raf = 0, last = performance.now(), t = 0, done = false, deaths = 0, coyote = 0, jumpBuffer = 0;

  function fit() {
    const s = Math.min(stageEl.clientWidth / LEVEL_W, stageEl.clientHeight / LEVEL_H);
    level.style.transform = `scale(${s})`;
    level.style.left = `${(stageEl.clientWidth - LEVEL_W * s) / 2}px`;
  }
  const ro = new ResizeObserver(fit); ro.observe(stageEl); fit();

  function say(msg) { toast.textContent = msg; toast.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => toast.classList.remove('on'), 1600); }
  function respawn(msg) { deaths++; Object.assign(p, { x: START.x, y: START.y, vx: 0, vy: 0, ground: null }); say(msg); }

  function loop(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now; t += dt;
    // éléments mobiles
    for (const e of els) {
      if (!e.move) continue;
      const k = (Math.sin(t * e.move.speed * 2) + 1) / 2;
      const v = e.move.from + (e.move.to - e.move.from) * k;
      const prev = e[e.move.axis];
      e[e.move.axis] = v; e.dx = e.move.axis === 'x' ? v - prev : 0;
      e.node.style[e.move.axis === 'x' ? 'left' : 'top'] = `${v}px`;
    }
    if (!done) {
      const accel = 2200, max = 250;
      if (input.left) { p.vx = Math.max(-max, p.vx - accel * dt); p.face = -1; }
      else if (input.right) { p.vx = Math.min(max, p.vx + accel * dt); p.face = 1; }
      else p.vx *= Math.pow(0.0005, dt);
      if (p.ground) { coyote = 0.1; if (p.ground.dx) p.x += p.ground.dx; } else coyote -= dt;
      if (input.jump) { jumpBuffer = 0.12; input.jump = false; } else jumpBuffer -= dt;
      if (jumpBuffer > 0 && coyote > 0) { p.vy = -650; p.ground = null; coyote = 0; jumpBuffer = 0; }
      p.vy += 1800 * dt;
      const prevBottom = p.y + p.h;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.x = Math.max(0, Math.min(LEVEL_W - p.w, p.x));
      p.ground = null;
      for (const e of els) {
        const overlapX = p.x + p.w > e.x + 2 && p.x < e.x + e.w - 2;
        if (e.hazard) {
          if (overlapX && p.y + p.h > e.y + 4 && p.y < e.y + e.h - 4) respawn('Aïe ! Une balise ' + e.tag + ' piégée.');
          continue;
        }
        if (overlapX && p.vy >= 0 && prevBottom <= e.y + 6 && p.y + p.h >= e.y) {
          p.y = e.y - p.h;
          if (e.bounce) { p.vy = -930; e.node.animate([{ transform: 'scaleY(.8)' }, { transform: 'scaleY(1)' }], 200); }
          else { p.vy = 0; p.ground = e; }
        }
      }
      if (p.y > LEVEL_H + 40) respawn('Pingu est tombé hors de la page !');
      if (p.ground === goal) {
        done = true;
        say('Poisson attrapé ! La page est à Pingu.');
        fish.style.transition = 'transform .5s'; fish.style.transform = 'scale(0)';
        setTimeout(onSuccess, 900);
      }
    }
    fish.style.left = `${goal.x + goal.w - 40}px`; fish.style.top = `${goal.y - 30}px`;
    pinguEl.style.transform = `translate(${p.x - 3}px, ${p.y}px)`;
    pinguEl.classList.toggle('left', p.face < 0);
    raf = requestAnimationFrame(loop);
  }

  const map = { ArrowLeft: 'left', q: 'left', Q: 'left', a: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'jump', ' ': 'jump', z: 'jump', Z: 'jump', w: 'jump' };
  const onKey = (e) => {
    const k = map[e.key]; if (!k) return;
    e.preventDefault();
    if (k === 'jump') { if (e.type === 'keydown' && !e.repeat) input.jump = true; }
    else input[k] = e.type === 'keydown';
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  root.querySelectorAll('.pingu-pad button').forEach((b) => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (k === 'jump') input.jump = true; else input[k] = true; });
    const up = () => { if (k !== 'jump') input[k] = false; };
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
  });
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); };
}
