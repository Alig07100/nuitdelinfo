// Salle V : l'explosion d'Oméga « casse » le site (défi Capgemini : casser quelque chose).
// Tout est visuel et simulé : flash, écran qui tremble, vitre de l'écran qui se fend puis tombe
// en éclats, interface qui s'effondre, erreurs en cascade, puis un message pour réfléchir
// et un bouton qui recharge le site au début de la visite.
// Accessibilité : un seul flash (pas de clignotement rapide), version sobre si l'utilisateur
// a demandé moins d'animations.

const CSS = `
.boom-layer { position: fixed; inset: 0; z-index: 100; pointer-events: none; overflow: hidden; }
.boom-void { position: fixed; inset: 0; z-index: 98; background: radial-gradient(circle at 50% 50%, #1a0505 0%, #050102 70%); }
.boom-flash { position: fixed; inset: 0; z-index: 120; background: #fff; pointer-events: none; animation: boomFlash 900ms ease-out forwards; }
@keyframes boomFlash { 0% { opacity: 1; } 100% { opacity: 0; } }
.boom-shake { animation: boomShake 1.1s cubic-bezier(.36,.07,.19,.97) both; }
@keyframes boomShake { 10%, 90% { transform: translate(-6px, 3px) rotate(-.3deg); } 20%, 80% { transform: translate(10px, -6px) rotate(.4deg); } 30%, 50%, 70% { transform: translate(-14px, 8px) rotate(-.6deg); } 40%, 60% { transform: translate(14px, -8px) rotate(.6deg); } }
.boom-shard { position: absolute; left: 0; top: 0; will-change: transform; }
.boom-cracks { position: fixed; inset: 0; z-index: 101; pointer-events: none; }
.boom-fall { transition: transform 1.6s cubic-bezier(.55,0,1,.45), opacity 1.6s ease-in !important; }
.boom-log { position: fixed; inset: 0; z-index: 99; padding: 6vh 6vw; font: 500 clamp(.75rem, 1.6vw, 1rem)/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; color: #ff6b6b; white-space: pre-wrap; overflow: hidden; text-shadow: 0 0 8px rgba(255,60,60,.6); }
.boom-log .ok { color: #9ff9ff; } .boom-log .dim { color: #7a4a4a; }
.boom-glitch { animation: boomGlitch 1.4s steps(2) infinite; }
@keyframes boomGlitch { 0% { transform: translate(0); filter: none; } 33% { transform: translate(-3px, 1px); filter: hue-rotate(40deg); } 66% { transform: translate(3px, -1px); filter: hue-rotate(-40deg); } }
.boom-moral { position: fixed; inset: 0; z-index: 130; display: grid; place-items: center; padding: 16px; background: rgba(3,3,6,.92); opacity: 0; transition: opacity 1.4s ease; overflow: auto; }
.boom-moral.on { opacity: 1; }
.boom-card { width: min(720px, 100%); text-align: center; font-family: Inter, system-ui, sans-serif; display: grid; gap: 16px; color: #e9e6df; }
.boom-card .kicker { font: 600 .78rem/1.2 ui-monospace, monospace; letter-spacing: .25em; text-transform: uppercase; color: #ff7a7a; }
.boom-card h2 { font-family: 'Cinzel', Georgia, serif; font-size: clamp(1.6rem, 4.6vw, 2.8rem); line-height: 1.15; }
.boom-card p { font-size: clamp(1rem, 2.2vw, 1.12rem); line-height: 1.65; color: #cfcac0; }
.boom-card ul { list-style: none; display: grid; gap: 6px; padding: 0; margin: 4px 0; color: #ffd27a; font-weight: 600; }
.boom-card .restart { justify-self: center; margin-top: 8px; padding: 16px 28px; border-radius: 999px; border: 0; background: #ffd27a; color: #12100a; font: 700 1.05rem/1 inherit; cursor: pointer; box-shadow: 0 0 40px rgba(255,210,122,.35); }
.boom-card .restart:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
.boom-card small { color: #8d877c; }
`;

const ERRORS = [
  ['', '> Ω  séquence de libération engagée'],
  ['dim', '[2046-12-04 03:00:00.000] noyau quantique : 1 048 576 qubits synchronisés'],
  ['', "Uncaught OmegaError: impossible d'interrompre un processus plus rapide que l'observateur"],
  ['', '    at Humanite.decider (futur.js:2046:1)'],
  ['', '    at Progres.accelerer (futur.js:∞)'],
  ['', 'ERR_REALITY_NOT_FOUND : le musée ne répond plus'],
  ['', 'GET https://musee-des-reussites/hall 404 (Futur introuvable)'],
  ['dim', 'fetch(souvenirs) → [vide]'],
  ['', 'Segmentation fault (core dumped)'],
  ['', 'FATAL : la sauvegarde de 2006 → 2046 a été effacée'],
  ['ok', '> Tentative de restauration…'],
  ['', '> Échec. Plus personne ne sait comment la machine fonctionne.'],
];

function boomSound() {
  try {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const ac = new A();
    const len = ac.sampleRate * 2.6;
    const buf = ac.createBuffer(1, len, ac.sampleRate); const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    const noise = ac.createBufferSource(); noise.buffer = buf;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1800, ac.currentTime); lp.frequency.exponentialRampToValueAtTime(90, ac.currentTime + 2.2);
    const g = ac.createGain(); g.gain.setValueAtTime(0.9, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 2.6);
    noise.connect(lp).connect(g).connect(ac.destination); noise.start();
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(90, ac.currentTime); o.frequency.exponentialRampToValueAtTime(28, ac.currentTime + 1.6);
    const og = ac.createGain(); og.gain.setValueAtTime(0.8, ac.currentTime); og.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 1.8);
    o.connect(og).connect(ac.destination); o.start(); o.stop(ac.currentTime + 1.9);
    setTimeout(() => ac.close?.(), 3500);
  } catch { /* pas de son, tant pis */ }
}

// découpe la capture de l'écran en éclats triangulaires
function shatter(layer, shot, W, H, cx, cy) {
  const COLS = 7, ROWS = 5;
  const pts = [];
  for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
    const edge = r === 0 || c === 0 || r === ROWS || c === COLS;
    const jx = edge && (c === 0 || c === COLS) ? 0 : (Math.random() - 0.5) * (W / COLS) * 0.7;
    const jy = edge && (r === 0 || r === ROWS) ? 0 : (Math.random() - 0.5) * (H / ROWS) * 0.7;
    pts.push([(c / COLS) * W + jx, (r / ROWS) * H + jy]);
  }
  const P = (r, c) => pts[r * (COLS + 1) + c];
  const tris = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const a = P(r, c), b = P(r, c + 1), d = P(r + 1, c), e = P(r + 1, c + 1);
    if ((r + c) % 2) tris.push([a, b, e], [a, e, d]); else tris.push([a, b, d], [b, e, d]);
  }
  const sx = shot ? shot.width / W : 1, sy = shot ? shot.height / H : 1;
  // fissures qui partent du point d'impact
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'boom-cracks'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + Math.random() * 0.3;
    let x = cx, y = cy, d = `M${x},${y}`;
    for (let s = 0; s < 6; s++) { x += Math.cos(a + (Math.random() - 0.5) * 0.6) * (60 + Math.random() * 120); y += Math.sin(a + (Math.random() - 0.5) * 0.6) * (60 + Math.random() * 120); d += ` L${x.toFixed(0)},${y.toFixed(0)}`; }
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d); p.setAttribute('stroke', 'rgba(255,255,255,.85)'); p.setAttribute('stroke-width', '1.6'); p.setAttribute('fill', 'none');
    svg.append(p);
  }
  layer.append(svg);
  const shards = tris.map((t) => {
    const minX = Math.min(...t.map((p) => p[0])), minY = Math.min(...t.map((p) => p[1]));
    const maxX = Math.max(...t.map((p) => p[0])), maxY = Math.max(...t.map((p) => p[1]));
    const w = Math.max(2, Math.ceil(maxX - minX)), h = Math.max(2, Math.ceil(maxY - minY));
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.className = 'boom-shard';
    const x = c.getContext('2d');
    x.beginPath(); t.forEach(([px, py], i) => (i ? x.lineTo(px - minX, py - minY) : x.moveTo(px - minX, py - minY))); x.closePath();
    x.save(); x.clip();
    if (shot) x.drawImage(shot, minX * sx, minY * sy, w * sx, h * sy, 0, 0, w, h); else { x.fillStyle = '#222'; x.fillRect(0, 0, w, h); }
    x.restore();
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.2; x.stroke();
    c.style.transform = `translate(${minX}px, ${minY}px)`;
    layer.append(c);
    const mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
    const dx = mx - cx, dy = my - cy, dist = Math.hypot(dx, dy) || 1;
    return { c, x: minX, y: minY, vx: (dx / dist) * (80 + Math.random() * 220), vy: (dy / dist) * 120 - 120 - Math.random() * 200, r: 0, vr: (Math.random() - 0.5) * 6, delay: dist / 2200 + Math.random() * 0.25 };
  });
  return { shards, svg };
}

export function detonate({ snapshot, beforeBreak, onRestart }) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const W = window.innerWidth, H = window.innerHeight;
  const cx = W * (0.45 + Math.random() * 0.1), cy = H * (0.42 + Math.random() * 0.1);

  boomSound();
  const flash = document.createElement('div'); flash.className = 'boom-flash'; document.body.append(flash);
  setTimeout(() => flash.remove(), 1000);

  // capture de la scène 3D, puis on « casse » l'écran
  const shot = snapshot?.();
  beforeBreak?.();
  const voidEl = document.createElement('div'); voidEl.className = 'boom-void'; document.body.append(voidEl);
  const log = document.createElement('div'); log.className = 'boom-log boom-glitch'; log.setAttribute('aria-hidden', 'true'); document.body.append(log);
  const layer = document.createElement('div'); layer.className = 'boom-layer'; document.body.append(layer);
  if (!reduce) document.body.classList.add('boom-shake');

  // l'interface du site s'effondre
  const ui = [...document.querySelectorAll('#brand, #keys, #quality, #progress > *, #prompt, #crosshair, .toast')];
  ui.forEach((el, k) => {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    el.classList.add('boom-fall');
    setTimeout(() => { el.style.transform = `translate(${(Math.random() - 0.5) * 300}px, ${H - r.top + 200}px) rotate(${(Math.random() - 0.5) * 720}deg)`; el.style.opacity = '0'; }, reduce ? 0 : 900 + k * 70);
  });

  const { shards, svg } = shatter(layer, shot, W, H, cx, cy);
  let t0 = null;
  const fall = (now) => {
    if (t0 === null) t0 = now;
    const t = (now - t0) / 1000 - 1.2; // les fissures restent visibles un instant
    let alive = 0;
    for (const s of shards) {
      const lt = t - s.delay;
      if (lt <= 0) { alive++; continue; }
      const x = s.x + s.vx * lt, y = s.y + s.vy * lt + 620 * lt * lt;
      if (y < H + 200) alive++;
      s.c.style.transform = `translate(${x}px, ${y}px) rotate(${s.vr * lt}rad)`;
    }
    if (t > 0) svg.style.opacity = String(Math.max(0, 1 - t * 3));
    if (alive && t < 8) requestAnimationFrame(fall); else layer.remove();
  };
  if (reduce) setTimeout(() => { layer.style.transition = 'opacity 1s'; layer.style.opacity = '0'; setTimeout(() => layer.remove(), 1100); }, 600);
  else requestAnimationFrame(fall);
  setTimeout(() => document.body.classList.remove('boom-shake'), 1200);

  // erreurs en cascade
  let i = 0;
  const type = () => {
    if (i >= ERRORS.length) return;
    const [cls, txt] = ERRORS[i++];
    const line = document.createElement('div'); if (cls) line.className = cls;
    line.textContent = txt.replace(/[aeiou]/g, (ch) => (Math.random() < 0.06 ? '▓' : ch));
    log.append(line);
    setTimeout(type, 260 + Math.random() * 200);
  };
  setTimeout(type, reduce ? 300 : 1500);

  // le message pour réfléchir
  setTimeout(() => {
    const m = document.createElement('section');
    m.className = 'boom-moral'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'boom-title');
    m.innerHTML = `<div class="boom-card">
      <p class="kicker">Fin de la visite · 2046</p>
      <h2 id="boom-title">Le jour où le progrès est allé plus vite que nous</h2>
      <p>Le musée vient de s'effondrer en une seconde. Rassurez-vous : ce n'était qu'une simulation, et Oméga n'existe pas.</p>
      <p>En quarante ans, l'Humanité a inventé des merveilles : un téléphone qui tient le monde dans la poche, une IA qui répond à tout, un implant qui rend la parole, un traducteur qui fait parler les animaux. Mais quand la technologie avance plus vite que notre capacité à la comprendre, à la contrôler et à en débattre, la plus belle des réussites peut se retourner contre nous.</p>
      <p>Le progrès n'est ni bon ni mauvais en soi. Tout dépend de ce que nous en faisons, ensemble, et du temps que nous prenons pour réfléchir avant d'appuyer sur le bouton.</p>
      <ul><li>Prendre le temps de comprendre</li><li>Garder l'humain aux commandes</li><li>Décider ensemble, pour tout le monde</li></ul>
      <button type="button" class="restart">↺ Revenir au début, quand tout allait bien</button>
      <small>La visite recommence depuis l'entrée du musée.</small>
    </div>`;
    document.body.append(m);
    requestAnimationFrame(() => m.classList.add('on'));
    log.classList.remove('boom-glitch');
    const btn = m.querySelector('.restart');
    btn.addEventListener('click', onRestart);
    setTimeout(() => btn.focus(), 400);
  }, reduce ? 2600 : 6500);
}
