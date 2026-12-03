// Salle 1 · le téléphone tactile.
// Le jeu se joue dans l'écran d'un téléphone : on le déverrouille en glissant
// (le geste de 2007), puis on touche les applications qui s'allument avant
// qu'elles ne s'éteignent, en évitant les virus. 12 touches justes pour gagner.
const APPS = ['📞', '✉️', '📷', '🎵', '🗺️', '☀️', '📅', '🧮', '🌐', '📝', '⏰', '🎮', '📈', '🎬', '⚙️', '💬'];
const GOAL = 12, TIME = 40;
const CSS = `
.tel { min-height: 100%; display: grid; place-items: center; padding: 16px; gap: 12px; }
.tel .help { color: var(--muted); font-size: .9rem; text-align: center; max-width: 46ch; }
.tel .phone { height: min(640px, calc(100vh - 250px)); min-height: 440px; aspect-ratio: 9 / 18.4; max-width: 90vw; background: linear-gradient(145deg, #c9ccd1, #8d9196); border-radius: 46px; padding: 12px; box-shadow: 0 30px 80px rgba(0,0,0,.6), inset 0 0 0 2px #e9ebee; position: relative; }
.tel .bezel { width: 100%; height: 100%; background: #050505; border-radius: 36px; padding: 13% 4% 19%; position: relative; }
.tel .bezel::before { content: ''; position: absolute; top: 24px; left: 50%; width: 60px; height: 6px; margin-left: -30px; border-radius: 3px; background: #222; }
.tel .home { position: absolute; bottom: 16px; left: 50%; width: 48px; height: 48px; margin-left: -24px; border-radius: 50%; border: 2px solid #333; background: #0c0c0c; cursor: pointer; }
.tel .home::after { content: ''; position: absolute; inset: 15px; border: 2px solid #444; border-radius: 4px; }
.tel .tel-screen { width: 100%; height: 100%; border-radius: 4px; overflow: hidden; position: relative; background: linear-gradient(#0b2a5b, #3a0f4a); color: #fff; font-family: Inter, system-ui, sans-serif; user-select: none; touch-action: none; }
.tel .bar { display: flex; justify-content: space-between; padding: 4px 8px; font-size: 11px; font-weight: 600; background: rgba(0,0,0,.25); }
.tel .lock { position: absolute; inset: 20px 0 0; display: flex; flex-direction: column; align-items: center; }
.tel .clock { font-size: 56px; font-weight: 200; margin-top: 18%; }
.tel .date { font-size: 13px; opacity: .8; }
.tel .slider { position: absolute; bottom: 8%; left: 8%; right: 8%; height: 52px; border-radius: 12px; background: rgba(0,0,0,.45); border: 1px solid rgba(255,255,255,.2); }
.tel .slider span { position: absolute; inset: 0; display: grid; place-items: center; font-size: clamp(11px, 3.4vw, 15px); white-space: nowrap; background: linear-gradient(90deg, #666 0%, #fff 50%, #666 100%); background-size: 200% 100%; -webkit-background-clip: text; background-clip: text; color: transparent; animation: shine 2.2s linear infinite; padding-left: 40px; }
@keyframes shine { to { background-position: -200% 0; } }
.tel .knob { position: absolute; top: 4px; left: 4px; width: 60px; height: 42px; border-radius: 9px; background: linear-gradient(#f5f5f5, #bdbdbd); display: grid; place-items: center; color: #555; font-size: 22px; cursor: grab; }
.tel .apps { position: absolute; inset: 20px 0 0; display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px 8px; padding: 14px 12px; align-content: start; }
.tel .app { aspect-ratio: 1; border-radius: 22%; display: grid; place-items: center; font-size: clamp(20px, 6vw, 28px); background: rgba(255,255,255,.14); border: none; position: relative; transition: transform .1s, background .2s; }
.tel .app:active { transform: scale(.9); }
.tel .app.lit { background: #ffd23a; box-shadow: 0 0 0 3px #fff, 0 0 18px #ffd23a; }
.tel .app.virus { background: #ff3b30; box-shadow: 0 0 0 3px #fff, 0 0 18px #ff3b30; }
.tel .hud { position: absolute; left: 0; right: 0; bottom: 0; padding: 10px 14px; display: flex; justify-content: space-between; font-size: 13px; background: rgba(0,0,0,.35); }
.tel .bubble { position: absolute; left: 8px; right: 8px; top: 28px; padding: 10px 12px; border-radius: 12px; background: rgba(245,245,245,.95); color: #111; font-size: 13px; transform: translateY(-20px); opacity: 0; transition: transform .35s, opacity .35s; z-index: 3; pointer-events: none; }
.tel .bubble.on { transform: none; opacity: 1; }
.tel .float { position: absolute; font-weight: 700; pointer-events: none; animation: up .7s forwards; }
@keyframes up { to { transform: translateY(-30px); opacity: 0; } }
`;

export function start(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style><div class="tel">
    <p class="help">Déverrouillez le téléphone en faisant glisser le curseur, puis touchez les applications qui s'allument en jaune. Évitez les rouges : ce sont des virus !</p>
    <div class="phone"><div class="bezel">
      <div class="tel-screen">
        <div class="bar"><span>Musée</span><span class="time">9:41</span><span>100 % ▮</span></div>
        <div class="bubble"></div>
        <div class="lock">
          <div class="clock">9:41</div><div class="date">mardi 9 janvier 2007</div>
          <div class="slider"><span>glisser pour déverrouiller</span><div class="knob">➜</div></div>
        </div>
      </div>
      <button type="button" class="home" aria-label="Bouton principal"></button>
    </div></div>
  </div>`;

  const screen = root.querySelector('.tel-screen');
  const lock = root.querySelector('.lock');
  const knob = root.querySelector('.knob');
  const slider = root.querySelector('.slider');
  const bubble = root.querySelector('.bubble');
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };
  let score = 0, left = TIME, playing = false, done = false, tick = 0, spawnId = 0;

  function notify(text, ms = 1800) { bubble.textContent = text; bubble.classList.add('on'); later(() => bubble.classList.remove('on'), ms); }

  // --- 1. glisser pour déverrouiller ---
  let drag = null;
  const maxX = () => slider.clientWidth - knob.offsetWidth - 8;
  knob.addEventListener('pointerdown', (e) => { drag = { x: e.clientX }; knob.setPointerCapture(e.pointerId); });
  knob.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = Math.max(0, Math.min(maxX(), e.clientX - drag.x));
    knob.style.transform = `translateX(${dx}px)`;
    if (dx >= maxX() - 2) { drag = null; unlock(); }
  });
  const release = () => { if (!drag) return; drag = null; knob.style.transition = 'transform .25s'; knob.style.transform = ''; later(() => (knob.style.transition = ''), 260); };
  knob.addEventListener('pointerup', release); knob.addEventListener('pointercancel', release);
  // clavier : flèche droite ou Entrée sur le curseur
  knob.tabIndex = 0;
  knob.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'Enter') unlock(); });

  // --- 2. toucher les applications ---
  let apps = [];
  function unlock() {
    if (playing || done) return;
    lock.style.transition = 'opacity .35s, transform .35s'; lock.style.opacity = '0'; lock.style.transform = 'translateX(40%)';
    later(() => {
      lock.remove();
      const grid = document.createElement('div'); grid.className = 'apps';
      grid.innerHTML = APPS.map((a, k) => `<button type="button" class="app" data-k="${k}" aria-label="Application ${k + 1}">${a}</button>`).join('');
      screen.append(grid);
      const hud = document.createElement('div'); hud.className = 'hud';
      hud.innerHTML = `<span>Score <b class="sc">0</b> / ${GOAL}</span><span>⏱ <b class="tl">${TIME}</b> s</span>`;
      screen.append(hud);
      apps = [...grid.querySelectorAll('.app')];
      apps.forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(b, e); }));
      notify('Déverrouillé ! Touchez les applis qui s’allument.');
      playing = true; score = 0; left = TIME;
      tick = setInterval(() => {
        if (!playing) return;
        left--; root.querySelector('.tl').textContent = left;
        if (left <= 0) { playing = false; apps.forEach((a) => a.classList.remove('lit', 'virus')); notify('Temps écoulé ! On recommence…'); later(restart, 1600); }
      }, 1000);
      spawn();
    }, 360);
  }

  function restart() { score = 0; left = TIME; root.querySelector('.sc').textContent = 0; root.querySelector('.tl').textContent = TIME; playing = true; spawn(); }

  function spawn() {
    if (!playing) return;
    const free = apps.filter((a) => !a.classList.contains('lit') && !a.classList.contains('virus'));
    const b = free[Math.floor(Math.random() * free.length)];
    if (b) {
      const virus = Math.random() < 0.22;
      b.classList.add(virus ? 'virus' : 'lit');
      if (virus) b.dataset.orig = b.textContent, b.textContent = '🦠';
      const life = Math.max(650, 1300 - score * 45);
      later(() => clear(b), life);
    }
    spawnId = later(spawn, Math.max(380, 800 - score * 30));
  }
  function clear(b) { if (b.dataset.orig) { b.textContent = b.dataset.orig; delete b.dataset.orig; } b.classList.remove('lit', 'virus'); }

  function pop(b, text, color) {
    const f = document.createElement('div'); f.className = 'float'; f.textContent = text; f.style.color = color;
    const r = b.getBoundingClientRect(), s = screen.getBoundingClientRect();
    f.style.left = `${r.left - s.left + r.width / 2 - 8}px`; f.style.top = `${r.top - s.top}px`;
    screen.append(f); later(() => f.remove(), 700);
  }

  function hit(b) {
    if (!playing) return;
    if (b.classList.contains('lit')) { score++; pop(b, '+1', '#4cd964'); clear(b); if (navigator.vibrate) navigator.vibrate(15); }
    else if (b.classList.contains('virus')) { score = Math.max(0, score - 2); pop(b, '−2', '#ff3b30'); clear(b); notify('Virus touché ! −2'); }
    else return;
    root.querySelector('.sc').textContent = score;
    if (score >= GOAL && !done) {
      done = true; playing = false;
      apps.forEach((a) => clear(a));
      notify('Bravo ! Vous maîtrisez le tactile, comme un milliard de personnes après 2007.', 3000);
      later(onSuccess, 1500);
    }
  }

  root.querySelector('.home').addEventListener('click', () => notify('Bouton principal : il n’y en avait qu’un seul en 2007 !'));

  return () => { playing = false; clearInterval(tick); timers.forEach(clearTimeout); timers.clear(); };
}
