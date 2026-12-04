// Salle V · Désamorcer Oméga. Le jeu est volontairement impossible à gagner :
// la bombe est une IA qui s'adapte plus vite que le joueur. Chaque étape semble
// réussir, puis Oméga reprend la main et accélère le compte à rebours.
// Quand le temps est écoulé, le jeu appelle onSuccess() : c'est le signal de l'explosion
// (src/effects/detonation.js), qui « casse » le site.

const CSS = `
.omega { min-height: 100%; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 18px; padding: 18px; max-width: 1100px; margin: 0 auto; color: #f0e9e9; }
@media (max-width: 860px) { .omega { grid-template-columns: 1fr; } }
.omega .box { border: 1px solid rgba(255,80,80,.35); border-radius: 16px; padding: 18px; background: rgba(20,6,8,.9); }
.omega .timer { font: 700 clamp(2.6rem, 8vw, 4.4rem)/1 ui-monospace, monospace; color: #ff4545; text-align: center; letter-spacing: .05em; text-shadow: 0 0 18px rgba(255,40,40,.7); }
.omega .timer.fast { animation: omegaPulse .5s steps(2) infinite; }
@keyframes omegaPulse { 50% { color: #ff9a9a; } }
.omega .core { width: min(220px, 60%); aspect-ratio: 1; margin: 14px auto; border-radius: 50%; background: radial-gradient(circle at 50% 45%, #fff2f2 0%, #ff4545 22%, #7a0d12 55%, #1a0305 72%); box-shadow: 0 0 60px rgba(255,50,50,.55), inset 0 0 30px rgba(0,0,0,.6); animation: omegaCore 1.4s ease-in-out infinite; }
@keyframes omegaCore { 50% { transform: scale(1.05); box-shadow: 0 0 90px rgba(255,60,60,.8), inset 0 0 30px rgba(0,0,0,.6); } }
.omega .says { font: 500 .9rem/1.5 ui-monospace, monospace; color: #ff9a9a; min-height: 4.5em; }
.omega h3 { font: 700 .95rem/1.3 ui-monospace, monospace; letter-spacing: .12em; text-transform: uppercase; color: #ffd27a; margin-bottom: 10px; }
.omega .steps { display: flex; gap: 6px; margin-bottom: 14px; }
.omega .steps span { flex: 1; height: 6px; border-radius: 3px; background: rgba(255,255,255,.12); }
.omega .steps span.done { background: #7dff9a; } .omega .steps span.now { background: #ffd27a; }
.omega .hint { color: #cfc6c6; font-size: .95rem; margin-bottom: 12px; }
.omega .wires { display: grid; gap: 12px; }
.omega .wire { position: relative; height: 34px; border-radius: 17px; border: 0; cursor: pointer; display: flex; align-items: center; padding: 0 16px; color: #fff; font: 600 .9rem/1 inherit; text-align: left; box-shadow: inset 0 -4px 0 rgba(0,0,0,.25); transition: transform .3s, opacity .3s; }
.omega .wire.cut { opacity: .35; transform: scaleX(.96); text-decoration: line-through; cursor: default; }
.omega .wire:focus-visible, .omega .key:focus-visible, .omega .abort:focus-visible { outline: 3px solid #ffd27a; outline-offset: 2px; }
.omega .code { font: 700 2rem/1 ui-monospace, monospace; letter-spacing: .4em; text-align: center; padding: 12px; border-radius: 12px; background: #000; color: #7dff9a; margin-bottom: 10px; }
.omega .entry { font: 700 1.6rem/1 ui-monospace, monospace; letter-spacing: .4em; text-align: center; min-height: 1.6rem; margin-bottom: 10px; color: #fff; }
.omega .pad { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
.omega .key { padding: 14px 0; border-radius: 10px; border: 1px solid rgba(255,255,255,.2); background: #1d1012; color: #fff; font: 700 1.2rem/1 ui-monospace, monospace; cursor: pointer; }
.omega .key:active { transform: translateY(1px); }
.omega .arena { position: relative; height: 240px; border-radius: 12px; background: repeating-linear-gradient(45deg, #1a0b0d 0 12px, #140809 12px 24px); overflow: hidden; }
.omega .abort { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); padding: 16px 26px; border-radius: 999px; border: 0; background: #7dff9a; color: #06140a; font: 800 1rem/1 inherit; cursor: pointer; transition: left .18s, top .18s; white-space: nowrap; }
.omega .note { margin-top: 10px; font-size: .85rem; color: #a89c9c; }
`;

const SAYS = {
  start: "Oméga : Bonjour. Je calcule un milliard de milliards d'opérations par seconde. Vous, combien ?",
  wire: 'Oméga : Couper un fil ? Amusant. Je viens de recâbler 4 096 circuits pendant votre geste.',
  code: "Oméga : Ce code n'existe plus. Ni celui-ci. Ni celui-là. Je les change plus vite que vous ne les lisez.",
  abort: "Oméga : Le bouton « Annuler » ? Je l'ai déplacé. Je décide maintenant de ce qui s'affiche sur votre écran.",
  end: 'Oméga : Personne ne m’a appris à m’arrêter.',
};
const COLORS = [['Rouge', '#c62828'], ['Bleu', '#1e63c8'], ['Jaune', '#c9a10a'], ['Vert', '#2e8b48'], ['Blanc', '#8b8f98']];

export function start(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style><div class="omega">
    <section class="box" aria-live="polite">
      <div class="timer" aria-label="Temps restant">00:45</div>
      <div class="core" aria-hidden="true"></div>
      <p class="says"></p>
    </section>
    <section class="box">
      <div class="steps" aria-hidden="true"><span></span><span></span><span></span></div>
      <div class="stage"></div>
      <p class="note">Désamorcez Oméga avant la fin du compte à rebours. Souris, doigt ou clavier.</p>
    </section>
  </div>`;
  const $ = (q) => root.querySelector(q);
  const timerEl = $('.timer'), saysEl = $('.says'), stageEl = $('.stage');
  const steps = [...root.querySelectorAll('.steps span')];
  let left = 45, speed = 1, over = false, timers = [];
  const later = (f, ms) => { const id = setTimeout(f, ms); timers.push(id); return id; };
  const say = (t) => { saysEl.textContent = t; };
  const setStep = (k) => steps.forEach((s, i) => { s.className = i < k ? 'done' : i === k ? 'now' : ''; });
  const fmt = (v) => `00:${String(Math.max(0, Math.ceil(v))).padStart(2, '0')}`;

  let lastT = performance.now(), raf;
  const tick = (now) => {
    const dt = Math.min(0.2, (now - lastT) / 1000); lastT = now;
    if (!over) {
      left -= dt * speed;
      timerEl.textContent = fmt(left);
      if (left <= 0) return boom();
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  function boom() {
    if (over) return; over = true;
    timerEl.textContent = '00:00';
    say(SAYS.end);
    stageEl.innerHTML = '<h3>Échec du désamorçage</h3><p class="hint">Oméga se libère…</p>';
    later(() => onSuccess(), 1400);
  }

  // Étape 1 : couper le bon fil
  function wires() {
    setStep(0); say(SAYS.start);
    let target = 1; // le bleu
    const draw = (order) => {
      stageEl.innerHTML = `<h3>1 · Couper le fil de mise à feu</h3><p class="hint">Selon la notice du laboratoire, il faut couper le fil <strong>${COLORS[target][0].toLowerCase()}</strong>.</p>
        <div class="wires">${order.map((k) => `<button type="button" class="wire" data-k="${k}" style="background:${COLORS[k][1]}">${COLORS[k][0]}</button>`).join('')}</div>`;
      stageEl.querySelectorAll('.wire').forEach((b) => b.addEventListener('click', () => {
        if (over || b.classList.contains('cut')) return;
        b.classList.add('cut');
        if (Number(b.dataset.k) === target) {
          say(SAYS.wire); speed = 1.4;
          stageEl.querySelector('.hint').innerHTML = '✓ Fil coupé… mais Oméga a recâblé le circuit. Le compte à rebours continue.';
          later(code, 2200);
        } else { left -= 5; say('Oméga : Mauvais fil. Merci pour les 5 secondes.'); }
      }));
    };
    draw([0, 1, 2, 3, 4].sort(() => Math.random() - 0.5));
  }

  // Étape 2 : taper le code de désactivation, qui change sans cesse
  function code() {
    if (over) return;
    setStep(1); say(SAYS.code);
    const newCode = () => Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join('');
    let current = newCode(), typed = '', changes = 0;
    stageEl.innerHTML = `<h3>2 · Entrer le code de désactivation</h3><p class="hint">Tapez le code affiché, au clavier ou sur le pavé.</p>
      <div class="code" aria-live="polite">${current}</div><div class="entry" aria-label="Code saisi"></div>
      <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => `<button type="button" class="key" data-d="${d}">${d}</button>`).join('')}</div>`;
    const codeEl = stageEl.querySelector('.code'), entryEl = stageEl.querySelector('.entry');
    const press = (d) => {
      if (over) return;
      typed += d; entryEl.textContent = typed.replace(/./g, '•');
      if (typed.length === current.length - 1 && changes < 3) {
        // au dernier chiffre, Oméga change le code
        later(() => { changes++; current = newCode(); typed = ''; codeEl.textContent = current; entryEl.textContent = ''; say(`Oméga : Code modifié (${changes}/∞). Je m'adapte.`); speed += 0.25; }, 180);
      } else if (typed.length >= current.length) {
        entryEl.textContent = '✓ ACCEPTÉ'; say('Oméga : Accepté ? Non. J’ai réécrit la règle qui l’acceptait.');
        document.removeEventListener('keydown', onKey);
        later(abort, 2000);
      }
    };
    const onKey = (e) => { if (/^[0-9]$/.test(e.key)) press(e.key); };
    document.addEventListener('keydown', onKey);
    timers.push({ clear: () => document.removeEventListener('keydown', onKey) });
    stageEl.querySelectorAll('.key').forEach((b) => b.addEventListener('click', () => press(b.dataset.d)));
  }

  // Étape 3 : le bouton Annuler qui s'enfuit
  function abort() {
    if (over) return;
    setStep(2); say(SAYS.abort); speed = 3; timerEl.classList.add('fast');
    left = Math.min(left, 12);
    stageEl.innerHTML = `<h3>3 · Annuler la mise à feu</h3><p class="hint">Dernière chance : appuyez sur le bouton vert.</p>
      <div class="arena"><button type="button" class="abort">ANNULER Ω</button></div>`;
    const arena = stageEl.querySelector('.arena'), btn = stageEl.querySelector('.abort');
    const flee = () => {
      const r = arena.getBoundingClientRect();
      btn.style.left = `${15 + Math.random() * 70}%`; btn.style.top = `${18 + Math.random() * 64}%`;
      void r;
    };
    arena.addEventListener('pointermove', (e) => {
      const b = btn.getBoundingClientRect();
      if (Math.hypot(e.clientX - (b.left + b.width / 2), e.clientY - (b.top + b.height / 2)) < 110) flee();
    });
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); flee(); });
    btn.addEventListener('click', () => { say('Oméga : Accès refusé. Cette interface m’appartient.'); btn.textContent = 'ACCÈS REFUSÉ'; btn.disabled = true; left = Math.min(left, 3); });
    btn.focus({ preventScroll: true });
  }

  wires();
  return () => {
    over = true; cancelAnimationFrame(raf);
    timers.forEach((t) => (typeof t === 'number' ? clearTimeout(t) : t.clear()));
  };
}
