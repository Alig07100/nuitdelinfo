// Salle 1 · le téléphone tactile.
// Le jeu se joue dans l'écran d'un téléphone : on le déverrouille en glissant
// (le geste de 2007), puis on rétablit les communications coupées : chaque appel
// entrant porte un indice (couleur, symbole) et se fait glisser vers le bon destinataire.
// Manche 1 : un appel à la fois, sans chrono, pour apprendre le geste.
// Manche 2 : les appels sonnent et finissent par raccrocher.
// Manche 3 : deux appels à la fois, l'indice n'est plus que le symbole.
const CONTACTS = [
  { id: 'mamie', name: 'Mamie', icon: '👵', color: '#ff7eb6', clues: ['🎂', '🧶', '🍰', '🌷'] },
  { id: 'pompiers', name: 'Pompiers', icon: '🚒', color: '#ff453a', clues: ['🔥', '🚨', '🧯', '💨'] },
  { id: 'ecole', name: 'École', icon: '🏫', color: '#34c759', clues: ['📚', '✏️', '🎒', '📐'] },
  { id: 'bureau', name: 'Bureau', icon: '💼', color: '#0a84ff', clues: ['📊', '📎', '🖨️', '📅'] },
];
const ROUNDS = [
  { calls: 3, slots: 1, ring: 0, color: true, label: 'Manche 1 · Apprendre le geste' },
  { calls: 5, slots: 1, ring: 7, color: true, label: 'Manche 2 · Les appels sonnent' },
  { calls: 6, slots: 2, ring: 8, color: false, label: 'Manche 3 · Deux appels à la fois' },
];
const MAX_MISS = 3;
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
.tel .board { position: absolute; inset: 20px 0 0; display: flex; flex-direction: column; }
.tel .round { text-align: center; font-size: 12px; font-weight: 700; padding: 8px 6px 2px; letter-spacing: .02em; }
.tel .stats { display: flex; justify-content: center; gap: 14px; font-size: 12px; opacity: .9; }
.tel .slots { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 10px; padding: 8px 10px; }
.tel .slot { height: 74px; border-radius: 14px; border: 1px dashed rgba(255,255,255,.18); position: relative; }
.tel .call { position: absolute; inset: 0; border-radius: 14px; background: rgba(28,28,30,.96); border: 3px solid #888; display: flex; align-items: center; gap: 10px; padding: 0 12px; cursor: grab; touch-action: none; z-index: 4; transition: transform .2s, box-shadow .2s; animation: ringin .35s ease; }
@keyframes ringin { from { transform: scale(.7); opacity: 0; } }
.tel .call.dragging { transition: none; cursor: grabbing; box-shadow: 0 14px 30px rgba(0,0,0,.6); z-index: 9; }
.tel .call .clue { font-size: 30px; }
.tel .call .who { font-size: 11px; line-height: 1.3; flex: 1; }
.tel .call .who b { display: block; font-size: 13px; }
.tel .call svg { width: 30px; height: 30px; transform: rotate(-90deg); }
.tel .call circle { fill: none; stroke: #ffd23a; stroke-width: 4; }
.tel .call.shake { animation: shake .35s; border-color: #ff3b30 !important; }
@keyframes shake { 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
.tel .call.ring .clue { animation: buzz .5s infinite; }
@keyframes buzz { 50% { transform: rotate(12deg) scale(1.08); } }
.tel .contacts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; padding: 8px 10px 14px; }
.tel .contact { border-radius: 14px; padding: 8px 6px; text-align: center; background: rgba(255,255,255,.1); border: 2px solid transparent; font-size: 12px; font-weight: 600; transition: transform .15s, background .2s; }
.tel .contact .ci { font-size: 24px; display: block; }
.tel .contact .cl { font-size: 13px; letter-spacing: 2px; opacity: .75; display: block; margin-top: 2px; }
.tel .contact.over { transform: scale(1.06); background: rgba(255,255,255,.22); }
.tel .contact.ok { animation: okp .45s; }
@keyframes okp { 50% { transform: scale(1.12); background: #34c759; } }
.tel .hand { position: absolute; font-size: 30px; pointer-events: none; z-index: 10; transition: transform 1.2s ease-in-out, opacity .3s; }
.tel .banner { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; gap: 6px; background: rgba(0,0,0,.6); z-index: 12; font-size: 16px; font-weight: 700; padding: 20px; animation: ringin .3s; }
.tel .banner small { font-weight: 400; font-size: 12px; opacity: .85; }
`;

export function start(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style><div class="tel">
    <p class="help">Déverrouillez le téléphone en faisant glisser le curseur. Puis rétablissez les communications : faites glisser chaque appel entrant vers le bon destinataire grâce à son indice.</p>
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
  let done = false, started = false, raf = 0;

  function notify(text, ms = 1800) { bubble.textContent = text; bubble.classList.add('on'); later(() => bubble.classList.remove('on'), ms); }
  const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* ignore */ } };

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
  knob.tabIndex = 0;
  knob.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'Enter') unlock(); });

  // --- 2. le standard : rediriger les appels ---
  let board, slotsEl, contactsEl, roundEl, statsEl;
  let r = 0, routed = 0, miss = 0, queue = [], active = [];

  function unlock() {
    if (started || done) return;
    started = true;
    lock.style.transition = 'opacity .35s, transform .35s'; lock.style.opacity = '0'; lock.style.transform = 'translateX(40%)';
    later(() => {
      lock.remove();
      board = document.createElement('div'); board.className = 'board';
      board.innerHTML = `<div class="round"></div><div class="stats"></div><div class="slots"></div>
        <div class="contacts">${CONTACTS.map((c) => `<div class="contact" data-id="${c.id}" style="border-color:${c.color}"><span class="ci">${c.icon}</span>${c.name}<span class="cl">${c.clues.join('')}</span></div>`).join('')}</div>`;
      screen.append(board);
      [roundEl, statsEl, slotsEl, contactsEl] = ['.round', '.stats', '.slots', '.contacts'].map((q) => board.querySelector(q));
      startRound(0);
      raf = requestAnimationFrame(loop);
    }, 360);
  }

  function banner(title, sub, ms, then) {
    const b = document.createElement('div'); b.className = 'banner';
    b.innerHTML = `${title}<small>${sub}</small>`;
    screen.append(b); later(() => { b.remove(); then?.(); }, ms);
  }
  const R = () => ROUNDS[r];
  function updateStats() { statsEl.innerHTML = `<span>✔ ${routed}/${R().calls}</span><span>${'❌'.repeat(miss)}${'▫️'.repeat(MAX_MISS - miss)}</span>`; }

  function startRound(i) {
    r = i; routed = 0; miss = 0; active.forEach((a) => a.el.remove()); active = [];
    queue = Array.from({ length: R().calls }, () => { const c = CONTACTS[Math.floor(Math.random() * CONTACTS.length)]; return { c, clue: c.clues[Math.floor(Math.random() * c.clues.length)] }; });
    roundEl.textContent = R().label;
    slotsEl.innerHTML = Array.from({ length: R().slots }, () => '<div class="slot"></div>').join('');
    updateStats();
    const sub = i === 0 ? 'Glissez l’appel vers le contact de la même couleur.'
      : i === 1 ? 'Vite : un appel qui sonne trop longtemps raccroche !'
      : 'Deux appels à la fois. Plus de couleur : fiez-vous au symbole.';
    banner(R().label, sub, 1500, () => { for (let k = 0; k < R().slots; k++) later(() => spawn(), k * 900); });
  }

  function spawn() {
    if (done || !queue.length) return;
    const slot = [...slotsEl.children].find((s) => !s.firstChild);
    if (!slot) return;
    const call = queue.shift();
    const el = document.createElement('div'); el.className = 'call ring';
    el.style.borderColor = R().color ? call.c.color : '#8e8e93';
    el.innerHTML = `<span class="clue">${call.clue}</span><span class="who"><b>Appel entrant</b>Ligne coupée : à qui ?</span>${R().ring ? '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" stroke-dasharray="94.2" stroke-dashoffset="0"/></svg>' : ''}`;
    slot.append(el);
    const a = { ...call, el, slot, born: performance.now() };
    active.push(a);
    bindDrag(a);
    buzz(40);
    if (r === 0 && routed === 0 && queue.length === R().calls - 1) showHand(a);
  }

  // démonstration du geste à la première manche
  function showHand(a) {
    const target = contactsEl.querySelector(`[data-id="${a.c.id}"]`);
    const s = screen.getBoundingClientRect(), f = a.el.getBoundingClientRect(), t = target.getBoundingClientRect();
    const h = document.createElement('div'); h.className = 'hand'; h.textContent = '👆';
    h.style.left = `${f.left - s.left + f.width / 2}px`; h.style.top = `${f.top - s.top + f.height / 2}px`;
    screen.append(h);
    const go = () => { h.style.transform = `translate(${t.left - f.left + t.width / 2 - f.width / 2}px, ${t.top - f.top}px)`; };
    const back = () => { h.style.transition = 'none'; h.style.transform = ''; void h.offsetWidth; h.style.transition = ''; };
    let n = 0;
    const cycle = () => { if (!h.isConnected || n++ > 3) { h.remove(); return; } back(); later(go, 60); later(cycle, 1500); };
    cycle();
    a.hand = h;
  }

  function contactAt(x, y) {
    return [...contactsEl.children].find((c) => { const b = c.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom; });
  }
  function bindDrag(a) {
    let st = null, over = null;
    a.el.addEventListener('pointerdown', (e) => {
      if (done) return;
      st = { x: e.clientX, y: e.clientY }; a.el.setPointerCapture(e.pointerId); a.el.classList.add('dragging'); a.hand?.remove();
    });
    a.el.addEventListener('pointermove', (e) => {
      if (!st) return;
      a.el.style.transform = `translate(${e.clientX - st.x}px, ${e.clientY - st.y}px) scale(.9)`;
      const c = contactAt(e.clientX, e.clientY);
      if (c !== over) { over?.classList.remove('over'); c?.classList.add('over'); over = c; }
    });
    const end = (e) => {
      if (!st) return;
      st = null; a.el.classList.remove('dragging'); over?.classList.remove('over'); over = null;
      const c = contactAt(e.clientX, e.clientY);
      a.el.style.transform = '';
      if (c) drop(a, c);
    };
    a.el.addEventListener('pointerup', end); a.el.addEventListener('pointercancel', end);
    // clavier : chiffre 1 à 4 = contact
    a.el.tabIndex = 0;
    a.el.addEventListener('keydown', (e) => { const k = Number(e.key); if (k >= 1 && k <= 4) drop(a, contactsEl.children[k - 1]); });
  }

  function pop(el, text, color) {
    const f = document.createElement('div'); f.className = 'float'; f.textContent = text; f.style.color = color;
    const b = el.getBoundingClientRect(), s = screen.getBoundingClientRect();
    f.style.left = `${b.left - s.left + b.width / 2 - 10}px`; f.style.top = `${b.top - s.top}px`;
    screen.append(f); later(() => f.remove(), 700);
  }
  function remove(a) { a.el.remove(); active = active.filter((x) => x !== a); }

  function drop(a, contactEl) {
    if (done || !active.includes(a)) return;
    if (contactEl.dataset.id === a.c.id) {
      remove(a); routed++; buzz(20);
      contactEl.classList.remove('ok'); void contactEl.offsetWidth; contactEl.classList.add('ok');
      pop(contactEl, '✔', '#34c759');
      updateStats();
      if (routed >= R().calls) return roundWon();
      later(spawn, r === 0 ? 500 : 350);
    } else {
      // erreur : l'appel revient à sa place, on peut réessayer tout de suite
      a.el.classList.remove('shake'); void a.el.offsetWidth; a.el.classList.add('shake');
      pop(contactEl, '✖', '#ff3b30'); buzz(120);
      notify(`Pas ${contactEl.textContent.replace(/[^\p{L} ]/gu, '').trim()} ! Regardez le symbole ${a.clue}.`, 1400);
      if (r > 0) fail();
    }
  }
  function fail() {
    miss++; updateStats();
    if (miss >= MAX_MISS) {
      // relance rapide de la manche
      active.forEach((x) => x.el.remove()); active = []; queue = [];
      banner('Ligne saturée !', 'On reprend la manche…', 1100, () => startRound(r));
    }
  }
  function roundWon() {
    if (r < ROUNDS.length - 1) { banner('Manche réussie ✔', 'Les appels s’accélèrent…', 1100, () => startRound(r + 1)); return; }
    done = true;
    banner('Toutes les lignes sont rétablies 📶', 'Un écran tactile, un geste : glisser. Depuis 2007, c’est devenu un réflexe.', 2200);
    later(onSuccess, 1600);
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (done || !R().ring) return;
    for (const a of [...active]) {
      if (a.el.classList.contains('dragging')) continue;
      const k = (now - a.born) / (R().ring * 1000);
      a.el.querySelector('circle')?.setAttribute('stroke-dashoffset', String(94.2 * Math.min(1, k)));
      if (k >= 1) {
        // l'appel raccroche : il revient en fin de file
        remove(a); queue.push({ c: a.c, clue: a.clue });
        notify('Appel manqué ! Il rappellera…', 1200); buzz(80);
        fail();
        if (miss < MAX_MISS) later(spawn, 400);
      }
    }
  }

  root.querySelector('.home').addEventListener('click', () => notify('Bouton principal : il n’y en avait qu’un seul en 2007 !'));

  return () => { done = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); timers.clear(); };
}
