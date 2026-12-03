// Défi Capgemini · « casser quelque chose ».
// Un casse-briques dont les briques sont les morceaux d'une page web typique
// des années 2000 : bannières, pop-ups, cookies, boutons… Tout doit tomber.
const ROWS = [
  ['<header>', '<nav>', 'Menu', 'Logo.gif', '<nav>'],
  ['Pop-up !', 'Cookies 🍪', 'Newsletter', 'Pub 468×60', 'Compteur'],
  ['<button>', '<input>', '<form>', '<table>', '<marquee>'],
  ['<div>', '<p>', '<img>', '<span>', '<footer>'],
];
const COLORS = ['#c9a2ff', '#ff6a8a', '#ffb347', '#4fd1ff'];
const CSS = `
.bricks { height: 100%; display: flex; flex-direction: column; align-items: center; padding: 14px 12px 24px; gap: 10px; }
.bricks .bar { display: flex; gap: 18px; color: var(--muted); font-family: var(--mono); font-size: .85rem; flex-wrap: wrap; justify-content: center; }
.bricks .bar b { color: var(--accent); }
.bricks canvas { width: min(760px, 100%); aspect-ratio: 4 / 3; max-height: calc(100vh - 230px); border-radius: 12px; border: 1px solid var(--line); background: #0c0a14; touch-action: none; }
.bricks .tip { color: var(--muted); font-size: .85rem; text-align: center; }
`;

export function start(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style><div class="bricks">
    <div class="bar"><span>Éléments restants : <b class="left">20</b></span><span>Vies : <b class="lives">3</b></span></div>
    <canvas width="800" height="600" aria-label="Casse-briques"></canvas>
    <p class="tip">Souris, doigt ou flèches ← → pour déplacer la raquette. Clic ou Espace pour lancer la balle.</p>
  </div>`;
  const cv = root.querySelector('canvas');
  const ctx = cv.getContext('2d');
  const W = 800, H = 600;
  const leftEl = root.querySelector('.left');
  const livesEl = root.querySelector('.lives');
  const paddle = { x: W / 2, w: 130, h: 14, y: H - 40 };
  let ball, bricks, lives = 3, raf = 0, keys = {}, done = false, particles = [];

  function reset() {
    bricks = [];
    const bw = 140, bh = 34, gap = 10, ox = (W - (bw * 5 + gap * 4)) / 2;
    ROWS.forEach((row, r) => row.forEach((label, c) => bricks.push({ x: ox + c * (bw + gap), y: 60 + r * (bh + gap), w: bw, h: bh, label, color: COLORS[r], alive: true })));
    newBall();
  }
  function newBall() { ball = { x: paddle.x, y: paddle.y - 12, r: 9, vx: 0, vy: 0, stuck: true }; }
  function launch() { if (ball.stuck && !done) { ball.stuck = false; const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.8; ball.vx = Math.cos(a) * 430; ball.vy = Math.sin(a) * 430; } }

  function burst(b) {
    for (let i = 0; i < 18; i++) particles.push({ x: b.x + Math.random() * b.w, y: b.y + Math.random() * b.h, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.7) * 300, life: 1, color: b.color });
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.03, (now - last) / 1000); last = now;
    if (keys.ArrowLeft) paddle.x -= 620 * dt;
    if (keys.ArrowRight) paddle.x += 620 * dt;
    paddle.x = Math.max(paddle.w / 2, Math.min(W - paddle.w / 2, paddle.x));
    if (ball.stuck) { ball.x = paddle.x; ball.y = paddle.y - 12; }
    else {
      const steps = 3;
      for (let s = 0; s < steps; s++) {
        ball.x += ball.vx * dt / steps; ball.y += ball.vy * dt / steps;
        if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
        if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); }
        if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); }
        if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y < paddle.y + paddle.h && Math.abs(ball.x - paddle.x) < paddle.w / 2 + ball.r) {
          const hit = (ball.x - paddle.x) / (paddle.w / 2);
          const speed = Math.min(720, Math.hypot(ball.vx, ball.vy) * 1.02);
          const a = -Math.PI / 2 + hit * 1.05;
          ball.vx = Math.cos(a) * speed; ball.vy = Math.sin(a) * speed;
        }
        for (const b of bricks) {
          if (!b.alive) continue;
          const cx = Math.max(b.x, Math.min(ball.x, b.x + b.w));
          const cy = Math.max(b.y, Math.min(ball.y, b.y + b.h));
          if ((ball.x - cx) ** 2 + (ball.y - cy) ** 2 < ball.r * ball.r) {
            b.alive = false; burst(b);
            const overlapX = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r));
            const overlapY = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
            if (overlapX < overlapY) ball.vx = -ball.vx; else ball.vy = -ball.vy;
            break;
          }
        }
      }
      if (ball.y > H + 20) {
        lives--; livesEl.textContent = lives;
        if (lives <= 0) { lives = 3; livesEl.textContent = lives; reset(); }
        else newBall();
      }
    }
    const left = bricks.filter((b) => b.alive).length;
    leftEl.textContent = left;
    if (left === 0 && !done) { done = true; ball.vx = ball.vy = 0; setTimeout(onSuccess, 700); }

    // dessin
    ctx.clearRect(0, 0, W, H);
    ctx.font = '600 17px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const b of bricks) {
      if (!b.alive) continue;
      ctx.fillStyle = b.color + '33'; ctx.strokeStyle = b.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f4efff'; ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    }
    particles = particles.filter((p) => (p.life -= dt * 1.6) > 0);
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, 4, 4); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ece6d8'; ctx.beginPath(); ctx.roundRect(paddle.x - paddle.w / 2, paddle.y, paddle.w, paddle.h, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.shadowColor = '#c9a2ff'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    if (ball.stuck && !done) { ctx.fillStyle = '#a9a294'; ctx.font = '16px Inter, sans-serif'; ctx.fillText('Cliquez ou appuyez sur Espace pour lancer', W / 2, H / 2 + 60); }
    if (done) { ctx.fillStyle = '#c9a2ff'; ctx.font = '600 34px Inter, sans-serif'; ctx.fillText('Page démolie !', W / 2, H / 2); }
    raf = requestAnimationFrame(loop);
  }

  const toLocal = (clientX) => { const r = cv.getBoundingClientRect(); return ((clientX - r.left) / r.width) * W; };
  const onMove = (e) => { paddle.x = toLocal(e.clientX); };
  const onDown = (e) => { paddle.x = toLocal(e.clientX); launch(); };
  const onKey = (e) => { keys[e.key] = e.type === 'keydown'; if (e.type === 'keydown' && e.key === ' ') { e.preventDefault(); launch(); } };
  cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerdown', onDown);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  reset();
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); };
}
