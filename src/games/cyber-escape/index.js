// Salle III · Sécuriser l'implant (inspiré du défi Cyber Escape).
// Un pirate tente de prendre la main sur un implant cérébral. Trois verrous à ouvrir
// avant la fin du compte à rebours : repérer la fausse mise à jour, déchiffrer
// le code d'appairage, refuser les permissions abusives d'une application.
// Les réponses sont normalisées puis vérifiées (empreinte SHA-256 pour le code).
const DURATION = 300;
const CODE_HASH = '7a4bf97e14acb0ca34e213a5bd3c9f2615981b53b523db0310797d5dcdd2f5aa';

const SMS = [
  { from: 'Implant · Batterie', text: 'Batterie à 18 %. Posez le chargeur sur votre tête ce soir.', phishing: false },
  { from: 'Support N1', text: 'URGENT : votre implant sera désactivé dans 2 h. Installez le correctif depuis n1-firmware-update.xyz', phishing: true },
  { from: 'Hôpital', text: 'Rappel : séance de calibration du curseur jeudi à 14 h avec votre équipe médicale.', phishing: false },
  { from: 'Implant · Sécurité', text: 'Mise à jour 2.4 installée via l’application officielle. Aucune action requise.', phishing: false },
];
const PERMS = [
  { id: 'motor', label: 'Signaux du cortex moteur (pour bouger le curseur)', needed: true },
  { id: 'bt', label: 'Liaison Bluetooth avec votre ordinateur', needed: true },
  { id: 'emotions', label: 'Enregistrer vos émotions', needed: false },
  { id: 'gps', label: 'Localisation précise', needed: false },
  { id: 'ads', label: 'Partager vos données cérébrales avec des annonceurs', needed: false },
];

const CSS = `
.cyber { min-height: 100%; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; padding: 18px; max-width: 1080px; margin: 0 auto; font-family: var(--body); }
@media (max-width: 820px) { .cyber { grid-template-columns: 1fr; } }
.cyber .status { grid-column: 1 / -1; display: flex; flex-wrap: wrap; gap: 12px; align-items: center; justify-content: space-between; padding: 12px 16px; border: 1px solid var(--line); border-radius: 12px; background: rgba(255,79,216,.06); }
.cyber .timer { font-family: var(--mono); font-size: 1.6rem; color: var(--accent); }
.cyber .timer.low { color: #ff5a5a; animation: cpulse 1s infinite; }
@keyframes cpulse { 50% { opacity: .5; } }
.cyber .locks { display: flex; gap: 10px; font-size: 1.5rem; }
.cyber .locks span { filter: grayscale(1); opacity: .6; transition: all .3s; }
.cyber .locks span.open { filter: none; opacity: 1; transform: scale(1.15); }
.cyber .puzzle { border: 1px solid var(--line); border-radius: 14px; padding: 18px; background: rgba(14,16,22,.8); }
.cyber .puzzle.solved { border-color: #4cd964; }
.cyber .puzzle.locked { opacity: .45; pointer-events: none; }
.cyber h4 { font-family: var(--mono); color: var(--accent); font-size: .78rem; letter-spacing: .15em; text-transform: uppercase; margin-bottom: 6px; }
.cyber h3 { font-size: 1.1rem; margin-bottom: 10px; }
.cyber .sms { display: grid; gap: 8px; }
.cyber .sms button { text-align: left; padding: 10px 12px; border-radius: 12px; border: 1px solid var(--line); background: #1b1d26; color: var(--ink); }
.cyber .sms button b { display: block; font-size: .8rem; color: var(--muted); }
.cyber .sms button.bad { border-color: #ff5a5a; }
.cyber .sms button.good { border-color: #4cd964; background: #14261a; }
.cyber .cipher { font-family: var(--mono); font-size: 1.4rem; letter-spacing: .25em; padding: 10px; text-align: center; background: #000; border-radius: 8px; color: #4cd964; margin: 8px 0; }
.cyber form { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
.cyber input[type=text] { flex: 1; min-width: 140px; padding: 10px 12px; border-radius: 10px; border: 1px solid var(--line); background: #0b0d12; color: var(--ink); font-family: var(--mono); text-transform: uppercase; }
.cyber .btn { padding: 10px 16px; border-radius: 10px; border: 1px solid var(--accent); background: var(--accent); color: #0b0d12; font-weight: 600; }
.cyber .btn.ghost { background: transparent; color: var(--muted); border-color: var(--line); }
.cyber .perm { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid var(--line); }
.cyber .perm label { display: flex; gap: 6px; align-items: center; color: var(--muted); font-size: .88rem; }
.cyber .fb { min-height: 1.4em; margin-top: 8px; font-size: .9rem; }
.cyber .fb.ok { color: #4cd964; } .cyber .fb.ko { color: #ff7a7a; }
.cyber .hint { color: var(--muted); font-size: .85rem; margin-top: 6px; }
`;

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/gi, '').toUpperCase().slice(0, 32);
async function sha256(s) {
  if (!crypto?.subtle) return null;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const NEURO_CSS = `
.neuro { max-width: 760px; margin: 0 auto; padding: 16px; display: grid; gap: 12px; text-align: center; font-family: var(--body); }
.neuro h3 { font-size: 1.15rem; } .neuro p { color: var(--muted); font-size: .92rem; }
.neuro .grid { position: relative; aspect-ratio: 16 / 9; border-radius: 16px; border: 1px solid var(--line); background: radial-gradient(circle at 50% 50%, #0e2a33, #070b12); overflow: hidden; touch-action: none; cursor: crosshair; display: grid; grid-template-columns: repeat(6, 1fr); grid-template-rows: repeat(4, 1fr); gap: 6px; padding: 10px; }
.neuro .cell { border-radius: 10px; background: rgba(95,242,255,.05); border: 1px solid rgba(95,242,255,.1); transition: background .2s; }
.neuro .cell.lit { background: rgba(95,242,255,.35); box-shadow: 0 0 20px rgba(95,242,255,.6) inset; border-color: #5ff2ff; }
.neuro .cell.hit { background: rgba(76,217,100,.5); }
.neuro .dot { position: absolute; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%; border: 3px solid #fff; background: rgba(95,242,255,.5); box-shadow: 0 0 18px #5ff2ff; pointer-events: none; }
.neuro .dot svg { position: absolute; inset: -9px; width: 38px; height: 38px; transform: rotate(-90deg); }
.neuro .dot circle { fill: none; stroke: #4cd964; stroke-width: 4; }
.neuro .meta { display: flex; justify-content: space-between; font-family: var(--mono); font-size: .85rem; color: var(--accent); }
.neuro .wave { height: 34px; width: 100%; }
`;

// Phase 1 : contrôler un curseur par la pensée (comme les premiers patients en 2024).
// L'intention vient du pointeur ou des flèches ; le décodeur ajoute du bruit qui diminue
// à mesure qu'il « apprend ». On « clique » en restant sur la cible allumée.
function calibration(root, onDone) {
  root.innerHTML = `<style>${NEURO_CSS}</style><div class="neuro">
    <h3>Phase 1 · Bougez le curseur par la pensée</h3>
    <p>Léa vient de recevoir son implant. Imaginez le mouvement : pointez (souris, doigt ou flèches) vers la case allumée. Le décodeur traduit l'intention, avec du bruit au début. Restez sur la case pour la « cliquer ».</p>
    <div class="meta"><span class="sc">Cibles 0/5</span><span class="nz">Bruit du signal 100 %</span></div>
    <div class="grid">${'<div class="cell"></div>'.repeat(24)}<div class="dot"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" stroke-dasharray="94.2" stroke-dashoffset="94.2"/></svg></div></div>
    <canvas class="wave" width="700" height="34"></canvas>
  </div>`;
  const grid = root.querySelector('.grid'), dot = root.querySelector('.dot'), ring = dot.querySelector('circle');
  const cells = [...root.querySelectorAll('.cell')];
  const wave = root.querySelector('.wave').getContext('2d');
  const C = { x: 0.5, y: 0.5, vx: 0, vy: 0 }, aim = { x: 0.5, y: 0.5, active: false };
  const keys = new Set();
  let target = -1, hits = 0, dwell = 0, last = 0, raf = 0, t = 0, over = false;
  const pick = () => { cells[target]?.classList.remove('lit'); let n; do { n = Math.floor(Math.random() * 24); } while (n === target); target = n; cells[n].classList.add('lit'); };
  grid.addEventListener('pointermove', (e) => { const r = grid.getBoundingClientRect(); aim.x = (e.clientX - r.left) / r.width; aim.y = (e.clientY - r.top) / r.height; aim.active = true; });
  grid.addEventListener('pointerleave', () => (aim.active = false));
  const kd = (e) => { if (e.key.startsWith('Arrow')) { keys.add(e.key); e.preventDefault(); } };
  const ku = (e) => keys.delete(e.key);
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now; t += dt;
    const noise = Math.max(0.15, 1 - hits * 0.18);
    // intention : vers le pointeur, ou flèches
    let ix = 0, iy = 0;
    if (keys.size) { ix = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0); iy = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0); }
    else if (aim.active) { ix = (aim.x - C.x) * 4; iy = (aim.y - C.y) * 4; }
    const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
    const nx = Math.sin(t * 2.3) * 0.6 + Math.sin(t * 5.1 + 1) * 0.4, ny = Math.cos(t * 1.9) * 0.6 + Math.sin(t * 4.3) * 0.4;
    C.vx += ((ix * 0.55 + nx * 0.35 * noise) - C.vx) * Math.min(1, dt * 6);
    C.vy += ((iy * 0.55 + ny * 0.35 * noise) - C.vy) * Math.min(1, dt * 6);
    C.x = Math.min(0.98, Math.max(0.02, C.x + C.vx * dt)); C.y = Math.min(0.96, Math.max(0.04, C.y + C.vy * dt));
    dot.style.left = `${C.x * 100}%`; dot.style.top = `${C.y * 100}%`;
    // case sous le curseur
    const col = Math.min(5, Math.floor(C.x * 6)), row = Math.min(3, Math.floor(C.y * 4));
    if (!over && row * 6 + col === target) { dwell += dt; } else dwell = Math.max(0, dwell - dt * 2);
    ring.setAttribute('stroke-dashoffset', String(94.2 * (1 - Math.min(1, dwell / 0.7))));
    if (!over && dwell >= 0.7) {
      hits++; dwell = 0; cells[target].classList.remove('lit'); cells[target].classList.add('hit');
      const done = cells[target]; setTimeout(() => done.classList.remove('hit'), 400);
      root.querySelector('.sc').textContent = `Cibles ${hits}/5`;
      if (hits >= 5) { over = true; root.querySelector('h3').textContent = 'Calibration réussie ! Mais un signal inconnu apparaît…'; setTimeout(onDone, 1400); }
      else pick();
    }
    root.querySelector('.nz').textContent = `Bruit du signal ${Math.round(noise * 100)} %`;
    // tracé de l'activité neuronale
    wave.clearRect(0, 0, 700, 34); wave.strokeStyle = '#5ff2ff'; wave.beginPath();
    for (let x = 0; x < 700; x += 4) { const y = 17 + Math.sin(x * 0.08 + t * 12) * 6 * (0.4 + Math.abs(C.vx) + Math.abs(C.vy)) + Math.sin(x * 0.31 + t * 30) * 4 * noise; x ? wave.lineTo(x, y) : wave.moveTo(x, y); }
    wave.stroke();
  }
  pick(); raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
}

export function start(root, opts) {
  let cleanup = calibration(root, () => { cleanup(); cleanup = escapeGame(root, opts); });
  return () => cleanup();
}

function escapeGame(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style><div class="cyber">
    <div class="status">
      <div><strong>Phase 2 · Un pirate attaque l'implant de Léa.</strong> <span style="color:var(--muted)">Ouvrez les trois verrous de sécurité avant qu'il ne prenne le contrôle de son curseur.</span></div>
      <div class="locks" aria-label="Verrous"><span data-l="0">🔒</span><span data-l="1">🔒</span><span data-l="2">🔒</span></div>
      <div class="timer" aria-live="off">05:00</div>
    </div>
    <section class="puzzle" data-p="0">
      <h4>Verrou 1 · Fausse mise à jour</h4>
      <h3>Une de ces notifications de l'implant est une arnaque. Laquelle ?</h3>
      <div class="sms">${SMS.map((m, i) => `<button type="button" data-sms="${i}"><b>${m.from}</b>${m.text}</button>`).join('')}</div>
      <p class="fb" aria-live="polite"></p>
    </section>
    <section class="puzzle locked" data-p="1">
      <h4>Verrou 2 · Chiffrement</h4>
      <h3>Le pirate a chiffré le code d'appairage de l'implant avec un décalage de César de 3.</h3>
      <div class="cipher">VHFXULWH</div>
      <p class="hint">Chaque lettre a été décalée de 3 vers l'avant dans l'alphabet (A devient D). Faites le chemin inverse.</p>
      <form><input type="text" maxlength="32" autocomplete="off" aria-label="Code déchiffré" placeholder="CODE" /><button class="btn">Valider</button></form>
      <p class="fb" aria-live="polite"></p>
    </section>
    <section class="puzzle locked" data-p="2" style="grid-column: 1 / -1">
      <h4>Verrou 3 · Permissions</h4>
      <h3>L'application « Curseur Pensée » réclame ces accès à l'implant. N'autorisez que le strict nécessaire.</h3>
      ${PERMS.map((p) => `<div class="perm"><span>${p.label}</span><label><input type="checkbox" data-perm="${p.id}" checked /> autoriser</label></div>`).join('')}
      <form class="perm-form" style="justify-content:flex-end"><button class="btn">Appliquer</button></form>
      <p class="fb" aria-live="polite"></p>
    </section>
  </div>`;

  const puzzles = [...root.querySelectorAll('.puzzle')];
  const locks = [...root.querySelectorAll('[data-l]')];
  const timerEl = root.querySelector('.timer');
  const solved = [false, false, false];
  let left = DURATION;
  let done = false;

  const fb = (i, text, ok) => { const el = puzzles[i].querySelector('.fb'); el.textContent = text; el.className = `fb ${ok ? 'ok' : 'ko'}`; };
  function solve(i, text) {
    solved[i] = true;
    fb(i, text, true);
    puzzles[i].classList.add('solved');
    locks[i].textContent = '🔓'; locks[i].classList.add('open');
    if (puzzles[i + 1]) { puzzles[i + 1].classList.remove('locked'); puzzles[i + 1].querySelector('input, button')?.focus(); }
    if (solved.every(Boolean) && !done) { done = true; setTimeout(onSuccess, 900); }
  }

  // Verrou 1
  root.querySelectorAll('[data-sms]').forEach((b) => b.addEventListener('click', () => {
    if (solved[0]) return;
    const m = SMS[Number(b.dataset.sms)];
    if (m.phishing) { b.classList.add('good'); solve(0, "Bien vu : un faux site, une menace et une urgence. Un implant médical ne se met à jour que par l'application officielle."); }
    else { b.classList.add('bad'); fb(0, 'Cette notification est légitime. Cherchez une adresse douteuse et un ton urgent.', false); left = Math.max(0, left - 15); }
  }));

  // Verrou 2
  puzzles[1].querySelector('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (solved[1]) return;
    const v = norm(e.target.querySelector('input').value);
    const h = await sha256(v);
    const ok = h ? h === CODE_HASH : v === 'SECURITE';
    if (ok) solve(1, 'Code accepté : SÉCURITÉ. Le chiffrement de César se casse en 25 essais : un implant doit utiliser un vrai chiffrement.');
    else { fb(1, 'Code refusé. V devient S, H devient E…', false); left = Math.max(0, left - 10); }
  });

  // Verrou 3
  puzzles[2].querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (solved[2]) return;
    const wrong = PERMS.filter((p) => root.querySelector(`[data-perm="${p.id}"]`).checked !== p.needed);
    if (wrong.length === 0) solve(2, 'Parfait : pour bouger un curseur, il suffit des signaux moteurs et de la liaison avec l’ordinateur. Le pirate perd l’accès à l’implant !');
    else fb(2, `${wrong.length} réglage(s) à revoir. Pour bouger un curseur, faut-il vos émotions ou votre position ?`, false);
  });

  const tick = setInterval(() => {
    if (done) return;
    left = Math.max(0, left - 1);
    timerEl.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    timerEl.classList.toggle('low', left <= 30);
    if (left === 0) {
      // le pirate reprend la main : on recommence, sans punition supplémentaire
      left = DURATION;
      solved.fill(false);
      puzzles.forEach((p, i) => { p.classList.remove('solved'); p.classList.toggle('locked', i > 0); p.querySelector('.fb').textContent = ''; });
      locks.forEach((l) => { l.textContent = '🔒'; l.classList.remove('open'); });
      root.querySelectorAll('.sms button').forEach((b) => b.classList.remove('good', 'bad'));
      fb(0, 'Temps écoulé : le pirate a tout reverrouillé. Nouvel essai !', false);
    }
  }, 1000);
  return () => clearInterval(tick);
}
