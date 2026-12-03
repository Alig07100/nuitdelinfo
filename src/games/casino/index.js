// Défi CGI · casino détourné.
// Une machine à sous où les jetons sont des paquets réseau. Il ne s'agit pas
// de hasard : chaque rouleau s'arrête quand on le décide. Le jackpot consiste à
// reproduire le premier message d'Internet : L, O, puis le crash.
const SYMBOLS = ['L', 'O', 'G', 'I', 'N', '💥'];
const TARGET = ['L', 'O', '💥'];
const CSS = `
.casino { min-height: 100%; display: grid; place-items: center; padding: 24px 16px 40px; font-family: var(--body); }
.casino .machine { width: min(560px, 100%); background: linear-gradient(#3a1d12, #1c0e09); border: 2px solid #b8873b; border-radius: 22px; padding: 22px; box-shadow: 0 0 60px rgba(255,170,60,.15), inset 0 0 30px rgba(0,0,0,.6); }
.casino .marquee { text-align: center; font-family: 'Cinzel', serif; color: #ffd27a; letter-spacing: .12em; font-size: 1.15rem; margin-bottom: 4px; }
.casino .bulbs { display: flex; justify-content: space-between; margin: 6px 4px 14px; }
.casino .bulbs i { width: 9px; height: 9px; border-radius: 50%; background: #5a3a12; }
.casino .bulbs i.on { background: #ffd27a; box-shadow: 0 0 10px #ffd27a; }
.casino .reels { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.casino .reel { position: relative; height: 210px; overflow: hidden; background: linear-gradient(#cfc6b0, #fffaf0 40%, #fffaf0 60%, #cfc6b0); border-radius: 10px; border: 2px solid #6b4a1f; }
.casino .reel.hit { box-shadow: 0 0 0 3px #4cd964, 0 0 20px #4cd964; }
.casino .cell { position: absolute; left: 0; right: 0; height: 70px; display: grid; place-items: center; font-family: 'JetBrains Mono', monospace; font-size: 2.4rem; font-weight: 600; color: #1d140c; }
.casino .payline { position: absolute; left: 0; right: 0; top: 70px; height: 70px; border-top: 2px dashed rgba(179,38,30,.6); border-bottom: 2px dashed rgba(179,38,30,.6); pointer-events: none; }
.casino .stops { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 10px; }
.casino button { border-radius: 10px; border: 1px solid #b8873b; background: #2a160d; color: #ffd27a; padding: 12px 8px; font-weight: 600; }
.casino button:disabled { opacity: .35; cursor: default; }
.casino .spin { width: 100%; margin-top: 12px; padding: 16px; font-size: 1.05rem; background: #b3261e; color: #fff; border-color: #ff6a5a; letter-spacing: .1em; }
.casino .row { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; color: #e9d6b0; font-size: .92rem; gap: 10px; flex-wrap: wrap; }
.casino .tokens b { font-family: 'JetBrains Mono', monospace; color: #ffd27a; }
.casino .goal { font-family: 'JetBrains Mono', monospace; background: #120905; padding: 6px 10px; border-radius: 8px; }
.casino .msg { min-height: 1.6em; text-align: center; margin-top: 10px; color: #ffd27a; }
.casino .note { margin-top: 14px; font-size: .82rem; color: #b9a47e; text-align: center; }
`;

export function start(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style>
  <div class="casino">
    <div class="machine">
      <div class="marquee">LE BANDIT D'ARPANET</div>
      <div class="bulbs">${'<i></i>'.repeat(18)}</div>
      <div class="reels">${[0, 1, 2].map(() => `<div class="reel"><div class="cell"></div><div class="cell"></div><div class="cell"></div><div class="cell"></div><div class="payline"></div></div>`).join('')}</div>
      <div class="stops">${[1, 2, 3].map((n) => `<button type="button" data-stop="${n - 1}" disabled>STOP ${n}</button>`).join('')}</div>
      <button type="button" class="spin">ENVOYER UN PAQUET</button>
      <div class="row"><span class="tokens">Paquets restants : <b>10</b></span><span class="goal">Jackpot : L · O · 💥</span></div>
      <p class="msg" aria-live="polite">Lancez les rouleaux, puis arrêtez-les vous-même (touches 1, 2, 3 ou Espace).</p>
      <p class="note">Ici pas de hasard ni de pièges : la machine ralentit avant de s'arrêter, à vous d'anticiper.<br/>Reproduisez le premier message d'Internet : « L », « O »… et le crash.</p>
    </div>
  </div>`;

  const reels = [...root.querySelectorAll('.reel')].map((el, i) => ({
    el, cells: [...el.querySelectorAll('.cell')],
    offset: Math.random() * SYMBOLS.length, speed: 0, base: 5.5 + i * 1.2, state: 'idle', target: 0,
  }));
  const stops = [...root.querySelectorAll('[data-stop]')];
  const spinBtn = root.querySelector('.spin');
  const msg = root.querySelector('.msg');
  const tokensEl = root.querySelector('.tokens b');
  const bulbs = [...root.querySelectorAll('.bulbs i')];
  let tokens = 10;
  let raf = 0;
  let last = performance.now();
  let won = false;

  const sym = (k) => SYMBOLS[((k % SYMBOLS.length) + SYMBOLS.length) % SYMBOLS.length];

  function draw(r) {
    const base = Math.floor(r.offset);
    const frac = r.offset - base;
    r.cells.forEach((c, k) => {
      c.textContent = sym(base + 2 - k);
      c.style.transform = `translateY(${(k - 1 + frac) * 70}px)`;
    });
  }

  function spin() {
    if (reels.some((r) => r.state !== 'idle') || won) return;
    if (tokens <= 0) {
      tokens = 5; tokensEl.textContent = tokens;
      msg.textContent = 'Plus de paquets… Le réseau vous en renvoie 5. Ici, la maison ne gagne pas toujours.';
      return;
    }
    tokens--; tokensEl.textContent = tokens;
    reels.forEach((r) => { r.state = 'spin'; r.speed = r.base; r.el.classList.remove('hit'); });
    stops.forEach((b) => (b.disabled = false));
    spinBtn.disabled = true;
    msg.textContent = 'Les paquets circulent… Arrêtez chaque rouleau.';
  }

  function stop(i) {
    const r = reels[i];
    if (r.state !== 'spin') return;
    r.state = 'stopping';
    r.from = r.offset;
    r.target = Math.floor(r.offset) + 2; // s'arrête toujours 2 symboles plus loin
    r.t = 0;
    stops[i].disabled = true;
  }

  function finish() {
    const result = reels.map((r) => sym(Math.round(r.offset)));
    reels.forEach((r, i) => r.el.classList.toggle('hit', result[i] === TARGET[i]));
    const good = result.filter((s, i) => s === TARGET[i]).length;
    if (good === 3) {
      won = true;
      msg.textContent = 'JACKPOT ! « LO » puis crash : exactement comme le 29 octobre 1969.';
      let n = 0;
      const blink = setInterval(() => { bulbs.forEach((b, k) => b.classList.toggle('on', (k + n) % 2 === 0)); if (++n > 12) { clearInterval(blink); onSuccess(); } }, 120);
      return;
    }
    spinBtn.disabled = false;
    msg.textContent = good === 2 ? 'Presque ! Deux symboles sur trois.' : good === 1 ? 'Un symbole en place. Visez L, O, 💥.' : 'Paquet perdu. Réessayez !';
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let moving = false;
    for (const r of reels) {
      if (r.state === 'spin') { r.offset += r.speed * dt; moving = true; }
      else if (r.state === 'stopping') {
        r.t += dt / 0.45;
        const e = 1 - Math.pow(1 - Math.min(1, r.t), 3);
        r.offset = r.from + (r.target - r.from) * e;
        moving = true;
        if (r.t >= 1) { r.offset = r.target; r.state = 'done'; }
      }
      draw(r);
    }
    bulbs.forEach((b, k) => { if (!won) b.classList.toggle('on', moving && Math.floor(now / 120 + k) % 3 === 0); });
    if (reels.every((r) => r.state === 'done')) { reels.forEach((r) => (r.state = 'idle')); finish(); }
    raf = requestAnimationFrame(loop);
  }

  spinBtn.addEventListener('click', spin);
  stops.forEach((b, i) => b.addEventListener('click', () => stop(i)));
  const onKey = (e) => {
    if (['1', '2', '3'].includes(e.key)) stop(Number(e.key) - 1);
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      const next = reels.findIndex((r) => r.state === 'spin');
      if (next >= 0) stop(next); else spin();
    }
  };
  window.addEventListener('keydown', onKey);
  reels.forEach(draw);
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); };
}
