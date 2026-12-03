// Salle IV · Le traducteur universel (défi KPS « Le pingouin prend la page »).
// Reprend le prototype « Animals Rescue » : Pingu se déplace sur de vrais éléments HTML
// (<h1>, <hr>, <p>, <ul>, <form>, <fieldset>) pour sauver un bébé phoque.
// Nouveauté : le traducteur propose deux sens pour chaque cri d'animal. On observe
// l'animal, on choisit, on voit sa réaction ; comprendre l'animal agit sur la page
// (l'ours libère le <button> du pont, la mouette coche la case de la cage, le phoque sort).
const W = 900, H = 520;
const PINGU = `<svg viewBox="0 0 28 34" width="30" height="36" aria-hidden="true">
  <ellipse cx="14" cy="19" rx="12" ry="14" fill="#1b2230"/><ellipse cx="14" cy="22" rx="8" ry="10" fill="#f4f1ea"/>
  <circle cx="10" cy="11" r="3" fill="#fff"/><circle cx="18" cy="11" r="3" fill="#fff"/>
  <circle cx="10.6" cy="11.4" r="1.4" fill="#111"/><circle cx="18.6" cy="11.4" r="1.4" fill="#111"/>
  <path d="M10 15 Q14 19 18 15 Q14 17 10 15Z" fill="#ff9b2e"/>
  <ellipse cx="9" cy="33" rx="4" ry="1.6" fill="#ff9b2e"/><ellipse cx="19" cy="33" rx="4" ry="1.6" fill="#ff9b2e"/></svg>`;

const ENCOUNTERS = {
  ours: {
    animal: '🐻‍❄️', name: 'Ours polaire', cry: '« Grrrôôôuh… »', anim: 'belly',
    observe: "Il est assis sur le <button> du pont, se frotte le ventre et ne quitte pas des yeux le poisson que vous portez.",
    options: [
      { meaning: '« Va-t’en, c’est mon territoire ! »', answer: 'Reculer doucement', ok: false,
        reaction: "Vous reculez… L'ours ne bouge pas et son ventre gargouille bruyamment.", hint: "Indice : il ne vous menace pas, il regarde le poisson." },
      { meaning: '« J’ai faim… »', answer: 'Lui lancer votre poisson 🐟', ok: true,
        reaction: "L'ours attrape le poisson au vol, se lève, et en descendant il appuie sur le <button> : le pont <hr> se déploie !" },
    ],
  },
  mouette: {
    animal: '🐦', name: 'Mouette', cry: '« Kya ! Kya-kya ! »', anim: 'hop',
    observe: "Elle sautille sur le <form>, bat des ailes et pointe son bec, encore et encore, vers la cage <fieldset> à gauche.",
    options: [
      { meaning: '« Ne touche pas à mon nid ! »', answer: 'La contourner sans bruit', ok: false,
        reaction: "Vous la contournez… elle se replace devant vous et pointe de nouveau son bec vers la cage.", hint: "Indice : elle ne défend rien, elle vous montre quelque chose." },
      { meaning: '« Le petit est coincé là-bas, aide-le ! »', answer: 'La suivre vers la cage', ok: true,
        reaction: "La mouette s'envole et donne un coup de bec dans la case à cocher : la cage est ouverte ! Sautez vers le phoque." },
    ],
  },
  phoque: {
    animal: '🦭', name: 'Bébé phoque', cry: '« Mééé… mééé… »', anim: 'shiver',
    observe: "Il tremble, se recroqueville au fond de la cage et regarde la glace qui se fend sous lui.",
    options: [
      { meaning: '« J’ai faim ! »', answer: 'Lui proposer à manger', ok: false,
        reaction: "Il détourne la tête et se recroqueville encore plus. La glace craque.", hint: "Indice : il tremble et fixe la glace fissurée. Ce n'est pas la faim." },
      { meaning: '« J’ai peur, la glace va casser… »', answer: 'Lui parler doucement et tendre la nageoire', ok: true,
        reaction: "Le bébé phoque se calme, attrape votre nageoire et sort de la cage. Sauvé !" },
    ],
  },
};

const CSS = `
.trad { height: 100%; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 10px; font-family: var(--body); }
.trad .top { display: flex; gap: 14px; align-items: center; justify-content: space-between; width: min(100%, 900px); color: var(--muted); font-size: .88rem; flex-wrap: wrap; }
.trad .top b { color: var(--ink); }
.trad .top button { padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line); background: transparent; color: var(--ink); }
.trad .fit { width: min(100%, 900px); flex: 1; min-height: 0; position: relative; }
.trad .area { position: absolute; left: 50%; top: 0; width: ${W}px; height: ${H}px; transform-origin: top center; overflow: hidden; border-radius: 14px;
  background: linear-gradient(180deg, #a9d7f7 0%, #e3f3ff 70%, #f6fbff 100%); border: 2px solid #26354d; color: #172033; }
.trad .blk { position: absolute; margin: 0; font: 600 13px/1.2 ui-monospace, monospace; padding: 8px 10px; border-radius: 7px; border: 2px solid #26354d; background: #fff; box-shadow: 0 4px 0 #26354d; }
.trad h1.blk { background: #d8f3dc; font-size: 15px; }
.trad p.blk { background: #fff3b0; }
.trad form.blk { background: #e0fbfc; display: flex; align-items: center; gap: 8px; }
.trad .ground { background: repeating-linear-gradient(90deg, #f1f6fb 0 40px, #e5eef7 40px 80px); border-radius: 0; box-shadow: none; color: #4a5a72; font-weight: 500; }
.trad .water { background: linear-gradient(#5aa9e6, #1f6fb2); color: #e8f6ff; border-color: #1f4f7a; box-shadow: none; overflow: hidden; }
.trad .water::after { content: ''; position: absolute; inset: 0; background: repeating-linear-gradient(110deg, transparent 0 14px, rgba(255,255,255,.25) 14px 16px); animation: wave 2s linear infinite; }
@keyframes wave { to { background-position: 60px 0; } }
.trad .bridge { background: #ffe8c2; transition: transform .6s, opacity .6s; transform-origin: left center; }
.trad .bridge.hidden { transform: scaleX(0); opacity: 0; }
.trad .pbtn { background: #ffd6a5; }
.trad .pbtn.active { background: #95d5b2; box-shadow: 0 1px 0 #26354d; transform: translateY(3px); }
.trad ul.blk { list-style: none; padding: 6px; display: flex; flex-direction: column; justify-content: space-between; background: repeating-linear-gradient(#fff 0 26px, #c9d6e6 26px 30px); }
.trad ul.blk li { text-align: center; font-size: 11px; }
.trad fieldset.blk { background: rgba(255,255,255,.75); border-style: dashed; padding: 4px 8px; }
.trad fieldset.blk.open { border-color: #2f9e44; border-style: solid; background: #e6fcf5; }
.trad fieldset legend { font-size: 11px; padding: 0 4px; }
.trad .ice { position: absolute; left: 6px; right: 6px; bottom: 4px; height: 3px; background: repeating-linear-gradient(90deg, #26354d 0 6px, transparent 6px 11px); opacity: .5; }
.trad .animal { position: absolute; font-size: 38px; line-height: 1; transition: left 1.2s ease, top 1.2s ease, transform .3s; cursor: help; filter: drop-shadow(0 3px 2px rgba(0,0,0,.2)); }
.trad .animal .ex { position: absolute; top: -18px; left: 50%; transform: translateX(-50%); font-size: 16px; animation: bob 1s infinite; }
@keyframes bob { 50% { transform: translate(-50%, -4px); } }
.trad .belly { animation: belly 1.2s infinite; } @keyframes belly { 50% { transform: rotate(-6deg) scale(1.05); } }
.trad .hop { animation: hop .6s infinite; } @keyframes hop { 50% { transform: translateY(-10px); } }
.trad .shiver { animation: shiver .15s infinite; } @keyframes shiver { 50% { transform: translateX(2px); } }
.trad .pingu { position: absolute; width: 30px; height: 36px; }
.trad .pingu.left svg { transform: scaleX(-1); }
.trad .pingu .fish { position: absolute; top: 10px; left: 22px; font-size: 14px; }
.trad .dlg { position: absolute; inset: 0; background: rgba(10, 14, 24, .55); display: grid; place-items: center; z-index: 20; }
.trad .card { width: 620px; max-width: 94%; background: #0f1420; color: #eef2f8; border: 1px solid #3a4a66; border-radius: 16px; padding: 18px 20px; box-shadow: 0 20px 60px rgba(0,0,0,.5); font-family: Inter, system-ui, sans-serif; }
.trad .card .tk { font: 600 11px ui-monospace, monospace; letter-spacing: .18em; color: #b48cff; text-transform: uppercase; }
.trad .card .head { display: flex; gap: 14px; align-items: center; margin: 8px 0; }
.trad .card .head .big { font-size: 54px; }
.trad .card .cry { font-size: 20px; font-weight: 700; }
.trad .card .obs { background: #18202f; border-left: 3px solid #b48cff; padding: 8px 10px; border-radius: 6px; font-size: 13px; color: #c9d3e3; margin: 6px 0 10px; }
.trad .card .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.trad .card .opt { text-align: left; padding: 10px 12px; border-radius: 12px; border: 1px solid #3a4a66; background: #172033; color: #eef2f8; font-size: 13px; }
.trad .card .opt b { display: block; font-size: 14px; margin-bottom: 4px; color: #fff; }
.trad .card .opt span { color: #9fb0c8; }
.trad .card .opt:hover:not(:disabled) { border-color: #b48cff; }
.trad .card .opt.bad { border-color: #ff6b6b; opacity: .55; }
.trad .card .opt.good { border-color: #51cf66; background: #14301f; }
.trad .card .res { min-height: 1.4em; margin-top: 10px; font-size: 13.5px; }
.trad .card .res.ko { color: #ffb3b3; } .trad .card .res.ok { color: #8ce99a; }
.trad .card .res i { display: block; color: #ffd27a; font-style: normal; margin-top: 4px; }
.trad .card .go { margin-top: 10px; padding: 8px 16px; border-radius: 999px; border: none; background: #b48cff; color: #0b0d12; font-weight: 700; }
.trad .pad { display: none; gap: 10px; }
.trad .pad button { width: 58px; height: 48px; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,.08); color: var(--ink); font-size: 1.2rem; touch-action: none; }
@media (pointer: coarse), (max-width: 760px) { .trad .pad { display: flex; } }
@media (max-width: 640px) { .trad .card .opts { grid-template-columns: 1fr; } }
`;

export function start(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style><div class="trad">
    <div class="top"><span><b>Traducteur universel · 2039</b> — Sauvez le bébé phoque coincé dans la balise &lt;fieldset&gt;. Approchez-vous des animaux pour traduire leurs cris.</span>
      <span class="st" aria-live="polite">← → pour bouger · Espace / ↑ pour sauter ou grimper</span><button type="button" class="rs">Recommencer</button></div>
    <div class="fit"><div class="area" role="application" aria-label="Terrain de jeu : la page HTML">
      <footer class="blk ground" style="left:0;top:470px;width:${W}px;height:50px" data-plat>&lt;footer&gt; Banquise · départ</footer>
      <h1 class="blk" style="left:30px;top:385px;width:200px" data-plat>&lt;h1&gt; Banquise</h1>
      <code class="blk water" style="left:372px;top:420px;width:168px;height:50px" data-hazard>&lt;error&gt; eau glacée</code>
      <button type="button" class="blk pbtn" style="left:290px;top:436px;width:80px;height:34px" tabindex="-1">&lt;button&gt;</button>
      <hr class="blk bridge hidden" style="left:372px;top:385px;width:168px;height:22px;padding:0" />
      <p class="blk" style="left:540px;top:385px;width:190px" data-plat>&lt;p&gt; Traversez vers l'échelle</p>
      <ul class="blk" style="left:728px;top:185px;width:80px;height:200px" data-ladder><li>&lt;li&gt;</li><li>&lt;li&gt;</li><li>&lt;li&gt;</li><li>&lt;li&gt;</li><li>&lt;li&gt;</li></ul>
      <form class="blk" style="left:350px;top:185px;width:390px" data-plat onsubmit="return false"><label><input type="checkbox" class="cb" disabled /> &lt;input type="checkbox"&gt; Ouvrir la cage</label></form>
      <fieldset class="blk cage" style="left:120px;top:110px;width:190px;height:100px"><legend>&lt;fieldset&gt; Cage</legend><div class="ice"></div></fieldset>
      <div class="animal" data-a="ours" style="left:308px;top:396px">🐻‍❄️<span class="ex">💬</span></div>
      <div class="animal" data-a="mouette" style="left:560px;top:144px">🐦<span class="ex">💬</span></div>
      <div class="animal" data-a="phoque" style="left:196px;top:150px">🦭<span class="ex">💬</span></div>
      <div class="pingu">${PINGU}<span class="fish">🐟</span></div>
    </div></div>
    <div class="pad"><button data-k="arrowleft" aria-label="Gauche">◀</button><button data-k=" " aria-label="Sauter">⤒</button><button data-k="arrowright" aria-label="Droite">▶</button></div>
  </div>`;

  const $ = (q) => root.querySelector(q);
  const area = $('.area'), fit = $('.fit'), pingu = $('.pingu'), st = $('.st');
  const bridge = $('.bridge'), pbtn = $('.pbtn'), cb = $('.cb'), cage = $('.cage');
  const animals = Object.fromEntries([...root.querySelectorAll('.animal')].map((e) => [e.dataset.a, e]));
  Object.values(animals).forEach((e) => e.classList.add(ENCOUNTERS[e.dataset.a].anim));

  // mise à l'échelle du terrain dans la fenêtre
  const scale = () => { const s = Math.min(fit.clientWidth / W, fit.clientHeight / H, 1.2); area.style.transform = `translateX(-50%) scale(${s})`; };
  scale(); const ro = new ResizeObserver(scale); ro.observe(fit);

  const keys = new Set();
  const kd = (e) => { const k = e.key.toLowerCase(); if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'q', 'd', 'z', 's', ' '].includes(k) && !dlg) { e.preventDefault(); keys.add(k); } };
  const ku = (e) => keys.delete(e.key.toLowerCase());
  window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
  root.querySelectorAll('.pad button').forEach((b) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); keys.add(b.dataset.k); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => keys.delete(b.dataset.k)));
  });

  const P = { x: 60, y: 420, vx: 0, vy: 0, ground: false, checkpoint: { x: 60, y: 420 } };
  const solved = { ours: false, mouette: false, phoque: false };
  let dlg = null, done = false, raf = 0, last = 0, fallLock = false;
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };

  const rect = (el) => ({ l: el.offsetLeft, t: el.offsetTop, r: el.offsetLeft + el.offsetWidth, b: el.offsetTop + el.offsetHeight });
  const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
  const center = (el) => ({ x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2 });

  function reset() {
    Object.assign(P, { x: 60, y: 420, vx: 0, vy: 0, checkpoint: { x: 60, y: 420 } });
    Object.keys(solved).forEach((k) => (solved[k] = false));
    bridge.classList.add('hidden'); bridge.removeAttribute('data-plat');
    pbtn.classList.remove('active'); cb.checked = false; cage.classList.remove('open');
    animals.ours.style.left = '308px'; animals.ours.style.top = '396px';
    animals.mouette.style.left = '560px'; animals.mouette.style.top = '144px';
    animals.phoque.style.left = '196px'; animals.phoque.style.top = '150px';
    Object.values(animals).forEach((e) => { e.querySelector('.ex').hidden = false; e.classList.add(ENCOUNTERS[e.dataset.a].anim); });
    pingu.querySelector('.fish').hidden = false;
    st.textContent = 'Approchez-vous de l’ours pour traduire son cri.';
  }

  // --- le traducteur ---
  function openDialog(id) {
    const E = ENCOUNTERS[id];
    keys.clear();
    dlg = document.createElement('div'); dlg.className = 'dlg';
    dlg.innerHTML = `<div class="card" role="dialog" aria-label="Traducteur universel">
      <p class="tk">Traducteur universel · analyse du cri</p>
      <div class="head"><span class="big ${E.anim}">${E.animal}</span><div><div>${E.name}</div><div class="cry">${E.cry}</div></div></div>
      <p class="obs">👁 Observation : ${E.observe.replace(/</g, '&lt;')}</p>
      <p style="font-size:13px;margin-bottom:8px;color:#c9d3e3">Deux traductions possibles. Laquelle choisissez-vous ?</p>
      <div class="opts">${E.options.map((o, i) => `<button type="button" class="opt" data-i="${i}"><b>${o.meaning}</b><span>→ ${o.answer}</span></button>`).join('')}</div>
      <p class="res" aria-live="polite"></p>
    </div>`;
    area.append(dlg);
    dlg.querySelector('.opt').focus();
    dlg.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => choose(id, b)));
  }
  function choose(id, b) {
    const o = ENCOUNTERS[id].options[Number(b.dataset.i)];
    const res = dlg.querySelector('.res');
    if (!o.ok) {
      b.classList.add('bad'); b.disabled = true;
      res.className = 'res ko'; res.innerHTML = `${o.reaction.replace(/</g, '&lt;')}<i>${o.hint}</i>`;
      const big = dlg.querySelector('.big'); big.style.transform = 'translateX(-6px)'; later(() => (big.style.transform = ''), 250);
      return;
    }
    b.classList.add('good'); dlg.querySelectorAll('.opt').forEach((x) => (x.disabled = true));
    res.className = 'res ok'; res.textContent = o.reaction;
    const go = document.createElement('button'); go.type = 'button'; go.className = 'go'; go.textContent = 'Continuer';
    dlg.querySelector('.card').append(go); go.focus();
    go.addEventListener('click', () => { dlg.remove(); dlg = null; react(id); });
  }
  function react(id) {
    solved[id] = true;
    const a = animals[id];
    a.querySelector('.ex').hidden = true; a.classList.remove(ENCOUNTERS[id].anim);
    if (id === 'ours') {
      pingu.querySelector('.fish').hidden = true;
      a.style.left = '305px'; a.style.top = '402px';
      later(() => { pbtn.classList.add('active'); bridge.classList.remove('hidden'); bridge.setAttribute('data-plat', ''); }, 500);
      later(() => { a.style.left = '235px'; a.style.top = '432px'; }, 1100);
      st.textContent = 'Le pont <hr> est déployé : traversez, puis grimpez la liste <ul>.';
    } else if (id === 'mouette') {
      a.style.left = '370px'; a.style.top = '150px';
      later(() => { cb.checked = true; cage.classList.add('open'); a.style.left = '40px'; a.style.top = '40px'; }, 1200);
      st.textContent = 'La cage est ouverte : sautez vers le phoque !';
    } else {
      done = true;
      a.style.left = '330px'; a.style.top = '145px';
      st.textContent = '🎉 Le bébé phoque est sauvé grâce au traducteur !';
      later(onSuccess, 1400);
    }
  }

  function near(id, d) { const a = center(animals[id]); return Math.hypot(P.x + 15 - a.x, P.y + 18 - a.y) < d; }

  function step(now) {
    raf = requestAnimationFrame(step);
    const dt = last ? Math.min(0.033, (now - last) / 1000) : 0; last = now;
    if (dlg || done) return;
    const L = keys.has('arrowleft') || keys.has('q'), R = keys.has('arrowright') || keys.has('d');
    const U = keys.has('arrowup') || keys.has('z') || keys.has(' '), D = keys.has('arrowdown') || keys.has('s');
    const dir = Number(R) - Number(L);
    if (dir) pingu.classList.toggle('left', dir < 0);
    let nx = P.x + dir * 230 * dt;
    // l'ours bloque le passage tant qu'on ne l'a pas compris
    if (!solved.ours && nx > 262 && P.y > 380) nx = 262;
    P.x = Math.max(0, Math.min(W - 30, nx));
    const box = () => ({ l: P.x, t: P.y, r: P.x + 30, b: P.y + 36 });
    const onLadder = [...area.querySelectorAll('[data-ladder]')].some((l) => hit(box(), rect(l)));
    if (onLadder && (U || D)) { P.vy = 0; P.y += (D ? 170 : -170) * dt; }
    else {
      if (U && P.ground) { P.vy = -490; P.ground = false; }
      P.vy += 1100 * dt; P.y += P.vy * dt;
    }
    P.ground = false;
    for (const pl of area.querySelectorAll('[data-plat]')) {
      const r = rect(pl);
      if (hit(box(), r) && P.vy >= 0 && P.y + 36 - P.vy * dt <= r.t + 12) { P.y = r.t - 36; P.vy = 0; P.ground = true; }
    }
    if (onLadder && !(U || D)) { P.vy = 0; P.ground = true; }
    if (P.ground && !onLadder) P.checkpoint = { x: P.x, y: P.y };
    // eau glacée : retour au dernier appui, sans tout recommencer
    if (!fallLock && [...area.querySelectorAll('[data-hazard]')].some((h) => hit(box(), rect(h)))) {
      fallLock = true; st.textContent = 'Plouf ! Pingu est tombé dans l’<error>. Retour sur la banquise.';
      later(() => { P.x = Math.min(P.checkpoint.x, 250); P.y = 420; P.vy = 0; fallLock = false; }, 350);
    }
    if (P.y > H) { P.x = 60; P.y = 420; P.vy = 0; }
    pingu.style.left = `${P.x}px`; pingu.style.top = `${P.y}px`;
    // rencontres
    if (!solved.ours && near('ours', 75)) openDialog('ours');
    else if (solved.ours && !solved.mouette && near('mouette', 80)) openDialog('mouette');
    else if (solved.mouette && !solved.phoque && near('phoque', 90)) openDialog('phoque');
    else if (!solved.mouette && hit(box(), rect(cage))) st.textContent = 'La cage est fermée : il faut la case à cocher du <form>.';
  }

  $('.rs').addEventListener('click', reset);
  Object.entries(animals).forEach(([id, e]) => e.addEventListener('click', () => { st.textContent = `${ENCOUNTERS[id].name} : approchez-vous pour traduire son cri.`; }));
  reset();
  raf = requestAnimationFrame(step);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); timers.forEach(clearTimeout); };
}
