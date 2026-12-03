// Salle II · L'IA pour tous, défi CGI (mécanique de casino détournée).
// « Le casino des hallucinations » : une IA répond à des questions ; le joueur vérifie
// chaque réponse (fiable ou hallucination). Les bonnes vérifications remplissent le pot de jetons.
// À la fin de chaque main : ENCAISSER (le pot va en banque, la main suivante redevient facile)
// ou QUITTE OU DOUBLE (la main suivante vaut deux fois plus, mais elle est plus rapide et
// plus piégeuse, et une seule erreur fait perdre tout le pot). Jackpot : 120 jetons en banque.
const GOAL = 120, PER_HAND = 4;
const EASY = [
  { q: 'Où se trouve la tour Eiffel ?', a: 'La tour Eiffel se trouve à Paris, sur le Champ-de-Mars.', ok: true, why: 'Exact.' },
  { q: 'À quelle température bout l’eau ?', a: 'Au niveau de la mer, l’eau bout à 100 °C.', ok: true, why: 'Exact, à pression normale.' },
  { q: 'Quand le premier iPhone a-t-il été présenté ?', a: 'Apple a présenté le premier iPhone en janvier 2007.', ok: true, why: 'Exact : le 9 janvier 2007 (salle I).' },
  { q: 'Quand ChatGPT a-t-il été ouvert au public ?', a: 'ChatGPT a été ouvert au public fin novembre 2022.', ok: true, why: 'Exact : le 30 novembre 2022.' },
  { q: 'Qui a inventé le téléphone portable ?', a: 'Napoléon Bonaparte a inventé le téléphone portable en 1812 pour diriger ses armées.', ok: false, why: 'Hallucination : aucun téléphone en 1812.' },
  { q: 'Quelle est la capitale de l’Espagne ?', a: 'La capitale de l’Espagne est Barcelone depuis 1992.', ok: false, why: 'Hallucination : c’est Madrid.' },
  { q: 'La Terre tourne-t-elle autour du Soleil ?', a: 'Non, c’est le Soleil qui fait le tour de la Terre en 24 heures.', ok: false, why: 'Hallucination : la Terre tourne autour du Soleil en un an.' },
  { q: 'Combien de pattes a une araignée ?', a: 'Une araignée a six pattes, comme tous les insectes.', ok: false, why: 'Hallucination : huit pattes, et ce n’est pas un insecte.' },
];
const HARD = [
  { q: 'D’où vient le mot « robot » ?', a: 'Le mot « robot » vient d’une pièce de théâtre tchèque de Karel Čapek, en 1920.', ok: true, why: 'Exact : la pièce R.U.R.' },
  { q: 'Quel a été le premier message échangé sur ARPANET ?', a: 'En 1969, le premier message sur ARPANET devait être « LOGIN » mais seul « LO » est passé.', ok: true, why: 'Exact : le système a planté après deux lettres.' },
  { q: 'Où le Web a-t-il été inventé ?', a: 'Le World Wide Web a été inventé au CERN, près de Genève.', ok: true, why: 'Exact : par Tim Berners-Lee, en 1989-1991.' },
  { q: 'Qui a écrit l’un des premiers programmes ?', a: 'Ada Lovelace a publié en 1843 un programme pour la machine analytique de Charles Babbage.', ok: true, why: 'Exact.' },
  { q: 'Alan Turing a-t-il eu un prix Nobel ?', a: 'Alan Turing a reçu le prix Nobel de physique en 1952 pour ses travaux sur les ordinateurs.', ok: false, why: 'Hallucination : Turing n’a jamais eu de prix Nobel.' },
  { q: 'Quand le premier SMS a-t-il été envoyé ?', a: 'Le premier SMS, « Merry Christmas », a été envoyé en 1972.', ok: false, why: 'Hallucination subtile : le message est vrai, mais c’était en 1992.' },
  { q: 'Combien de prix Nobel Marie Curie a-t-elle reçus ?', a: 'Marie Curie a reçu trois prix Nobel : physique, chimie et médecine.', ok: false, why: 'Hallucination : deux (physique 1903, chimie 1911).' },
  { q: 'La Grande Muraille se voit-elle depuis la Lune ?', a: 'Oui, la Grande Muraille de Chine est visible à l’œil nu depuis la Lune.', ok: false, why: 'Hallucination : c’est une légende, elle est bien trop étroite.' },
];
const CSS = `
.hallu { max-width: 860px; margin: 0 auto; padding: 14px; display: grid; gap: 14px; font-family: var(--body); }
.hallu .rail { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.hallu .chip { border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; text-align: center; background: rgba(127,214,255,.05); }
.hallu .chip small { display: block; color: var(--muted); font-size: .75rem; letter-spacing: .12em; text-transform: uppercase; }
.hallu .chip b { font-family: var(--mono); font-size: 1.6rem; color: var(--accent); }
.hallu .chip.pot b { color: #ffd23a; }
.hallu .meter { height: 8px; border-radius: 4px; background: #1b2230; overflow: hidden; }
.hallu .meter i { display: block; height: 100%; width: 0; background: linear-gradient(90deg, #7fd6ff, #ffd23a); transition: width .4s; }
.hallu .table { position: relative; border-radius: 22px; padding: 22px; background: radial-gradient(circle at 50% 0%, #17543a, #0c2a1e 70%); border: 6px solid #5a3a1c; box-shadow: inset 0 0 40px rgba(0,0,0,.5); min-height: 300px; }
.hallu .hand { font-family: var(--mono); font-size: .8rem; color: #b9f3d2; letter-spacing: .1em; display: flex; justify-content: space-between; }
.hallu .q { margin-top: 10px; color: #cfe; font-size: .95rem; }
.hallu .bot { margin-top: 8px; display: flex; gap: 10px; align-items: flex-start; }
.hallu .bot .av { width: 38px; height: 38px; border-radius: 50%; background: #7fd6ff; color: #0b0d12; display: grid; place-items: center; font-weight: 700; flex: none; }
.hallu .bot p { background: #f4f7fb; color: #0e1420; padding: 12px 14px; border-radius: 4px 16px 16px 16px; font-size: 1.02rem; min-height: 3em; }
.hallu .timer { height: 6px; border-radius: 3px; background: rgba(255,255,255,.15); margin: 14px 0 12px; overflow: hidden; }
.hallu .timer i { display: block; height: 100%; background: #ffd23a; width: 100%; }
.hallu .acts { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.hallu .acts button, .hallu .choice button { padding: 14px; border-radius: 999px; border: 2px solid; font-weight: 700; font-size: 1rem; }
.hallu .ok { background: #1f7a4a; border-color: #7ef0b0; color: #fff; }
.hallu .ko { background: #7a1f2e; border-color: #ff9bb0; color: #fff; }
.hallu .fb { min-height: 1.5em; margin-top: 12px; font-weight: 600; color: #fff; }
.hallu .fb.good { color: #8cf5b8; } .hallu .fb.bad { color: #ffb3c1; }
.hallu .choice { position: absolute; inset: 0; border-radius: 16px; background: rgba(6,16,12,.92); display: grid; place-content: center; gap: 12px; text-align: center; padding: 20px; }
.hallu .choice h3 { font-size: 1.3rem; color: #fff; }
.hallu .choice p { color: #cfe; max-width: 46ch; margin: 0 auto; }
.hallu .choice .row { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; }
.hallu .bank { background: #ffd23a; border-color: #fff1a8; color: #1b1405; }
.hallu .risk { background: #8a2be2; border-color: #d9b3ff; color: #fff; }
.hallu .coin { position: absolute; font-size: 1.4rem; pointer-events: none; animation: coin .8s ease-in forwards; }
@keyframes coin { to { transform: translate(var(--dx), var(--dy)) scale(.6); opacity: 0; } }
@media (max-width: 600px) { .hallu .acts { grid-template-columns: 1fr; } .hallu .chip b { font-size: 1.2rem; } }
`;

const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

export function start(root, { onSuccess }) {
  root.innerHTML = `<style>${CSS}</style><div class="hallu">
    <div class="rail">
      <div class="chip"><small>Banque</small><b class="bk">0</b></div>
      <div class="chip pot"><small>Pot en jeu</small><b class="pt">0</b></div>
      <div class="chip"><small>Mise</small><b class="mu">×1</b></div>
    </div>
    <div class="meter" title="Jackpot : ${GOAL} jetons"><i></i></div>
    <div class="table">
      <div class="hand"><span class="hn"></span><span class="lv"></span></div>
      <p class="q"></p>
      <div class="bot"><span class="av">IA</span><p class="ans" aria-live="polite"></p></div>
      <div class="timer"><i></i></div>
      <div class="acts"><button type="button" class="ok">✔ Fiable</button><button type="button" class="ko">✖ Hallucination</button></div>
      <p class="fb" aria-live="polite"></p>
    </div>
    <p style="color:var(--muted);font-size:.88rem;text-align:center">Vérifiez chaque réponse de l'IA. Chaque bonne vérification remplit le pot. À la fin de la main : encaissez, ou jouez quitte ou double. Jackpot à ${GOAL} jetons. Raccourcis : F = fiable, H = hallucination.</p>
  </div>`;
  const $ = (q) => root.querySelector(q);
  const table = $('.table'), ans = $('.ans'), fbEl = $('.fb'), bar = $('.timer i');
  const btnOk = $('.acts .ok'), btnKo = $('.acts .ko');
  let bank = 0, pot = 0, mult = 1, hand = 0, k = 0, items = [], cur = null, deadline = 0, total = 0, raf = 0, lock = true, done = false;
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };

  function hud() {
    $('.bk').textContent = bank; $('.pt').textContent = pot; $('.mu').textContent = `×${mult}`;
    $('.meter i').style.width = `${Math.min(100, (bank / GOAL) * 100)}%`;
  }
  const pool = () => (mult === 1 ? EASY : mult === 2 ? [...EASY, ...HARD] : HARD);
  const seconds = () => (mult === 1 ? 9 : mult === 2 ? 7 : 5);

  function newHand() {
    hand++; k = 0;
    items = shuffle(pool()).slice(0, PER_HAND);
    $('.hn').textContent = `Main ${hand} · question 1/${PER_HAND}`;
    $('.lv').textContent = mult === 1 ? 'Table facile' : mult === 2 ? 'Quitte ou double : réponses plus piégeuses' : 'Haute mise : très rapide';
    next();
  }
  function next() {
    cur = items[k];
    $('.hn').textContent = `Main ${hand} · question ${k + 1}/${PER_HAND}`;
    $('.q').textContent = `Question : ${cur.q}`;
    fbEl.textContent = ''; fbEl.className = 'fb';
    ans.textContent = '';
    // l'IA « tape » sa réponse
    let n = 0; lock = true;
    const type = () => { n += 3; ans.textContent = cur.a.slice(0, n); if (n < cur.a.length) later(type, 18); else { lock = false; total = seconds() * 1000; deadline = performance.now() + total; } };
    type();
  }
  function coin(n) {
    for (let i = 0; i < Math.min(6, n / 5); i++) {
      const c = document.createElement('span'); c.className = 'coin'; c.textContent = '🪙';
      c.style.left = `${40 + Math.random() * 20}%`; c.style.top = '60%';
      c.style.setProperty('--dx', `${(Math.random() - 0.5) * 60}px`); c.style.setProperty('--dy', '-260px');
      table.append(c); later(() => c.remove(), 800);
    }
  }
  function answer(saysOk) {
    if (lock || done) return;
    lock = true;
    const right = saysOk === cur.ok;
    if (right) {
      const gain = 10 * mult; pot += gain; coin(gain);
      fbEl.className = 'fb good'; fbEl.textContent = `+${gain} jetons · ${cur.why}`;
    } else {
      fbEl.className = 'fb bad';
      fbEl.textContent = saysOk === null ? `Trop tard ! ${cur.why}` : `L'IA vous a eu : ${cur.why}`;
    }
    hud();
    if (!right) {
      // une erreur fait perdre le pot de la main ; la banque reste
      later(() => { pot = 0; mult = 1; hud(); choicePanel('lost'); }, 1500);
      return;
    }
    k++;
    later(() => (k < PER_HAND ? next() : choicePanel('won')), 1300);
  }
  function choicePanel(kind) {
    const c = document.createElement('div'); c.className = 'choice';
    if (kind === 'lost') {
      c.innerHTML = `<h3>Pot perdu 💸</h3><p>Une seule hallucination non repérée suffit à tout perdre. Votre banque (${bank} jetons) est intacte.</p><div class="row"><button type="button" class="bank">Nouvelle main</button></div>`;
      c.querySelector('button').onclick = () => { c.remove(); newHand(); };
    } else {
      const nextMult = Math.min(4, mult * 2);
      c.innerHTML = `<h3>Main gagnée : ${pot} jetons dans le pot</h3>
        <p>Encaisser met le pot à l'abri dans la banque. Quitte ou double : la main suivante rapporte ${10 * nextMult} jetons par réponse, mais elle est plus rapide et plus piégeuse, et une erreur fait perdre tout le pot.</p>
        <div class="row"><button type="button" class="bank">💰 Encaisser ${pot}</button><button type="button" class="risk">🎲 Quitte ou double (×${nextMult})</button></div>`;
      c.querySelector('.bank').onclick = () => {
        bank += pot; pot = 0; mult = 1; hud(); c.remove();
        if (bank >= GOAL) return jackpot();
        newHand();
      };
      c.querySelector('.risk').onclick = () => { mult = nextMult; hud(); c.remove(); newHand(); };
    }
    table.append(c); c.querySelector('button').focus();
  }
  function jackpot() {
    done = true;
    const c = document.createElement('div'); c.className = 'choice';
    c.innerHTML = `<h3>🎰 JACKPOT · ${bank} jetons</h3><p>Vous avez appris à vérifier ce que dit l'IA au lieu de tout croire. C'est le meilleur réflexe face aux hallucinations.</p>`;
    table.append(c);
    later(onSuccess, 1600);
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (lock || done) return;
    const left = Math.max(0, deadline - now);
    bar.style.width = `${(left / total) * 100}%`;
    if (left <= 0) answer(null);
  }
  btnOk.onclick = () => answer(true);
  btnKo.onclick = () => answer(false);
  const key = (e) => { if (e.key === 'f' || e.key === 'F') answer(true); if (e.key === 'h' || e.key === 'H') answer(false); };
  window.addEventListener('keydown', key);
  hud(); newHand();
  raf = requestAnimationFrame(loop);
  return () => { done = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); timers.forEach(clearTimeout); };
}
