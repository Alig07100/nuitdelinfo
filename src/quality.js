// Qualité graphique : basse au départ, réglable par le visiteur (choix mémorisé), et abaissée
// d'elle-même si les images par seconde chutent (PC peu puissants, cartes intégrées).
const KEY = 'portails-qualite';
export const TIERS = {
  basse: { label: 'Basse', pixelRatio: 1, shadows: false, bloom: false, density: 0.45, grass: 0, realTrees: false, shadowMap: 512 },
  moyenne: { label: 'Moyenne', pixelRatio: 1.25, shadows: true, bloom: false, density: 0.75, grass: 9000, realTrees: false, shadowMap: 1024 },
  haute: { label: 'Haute', pixelRatio: 1.75, shadows: true, bloom: true, density: 1, grass: 26000, realTrees: true, shadowMap: 2048 },
};
const ORDER = ['basse', 'moyenne', 'haute'];

function detect(renderer) {
  const url = new URLSearchParams(location.search).get('q');
  if (url && TIERS[url]) return url;
  try { const saved = localStorage.getItem(KEY); if (saved && TIERS[saved]) return saved; } catch { /* ignore */ }
  void renderer;
  // on démarre toujours en qualité basse (chargement rapide) ; le visiteur peut monter avec le bouton
  return 'basse';
}

export function createQuality(renderer, onChange) {
  let name = detect(renderer);
  let scale = 1; // réduction dynamique de la résolution
  const q = { get name() { return name; }, get s() { return TIERS[name]; } };
  function apply() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, TIERS[name].pixelRatio) * scale);
    renderer.shadowMap.enabled = TIERS[name].shadows;
    onChange?.(TIERS[name], name);
  }
  q.set = (n, save = true) => { name = n; scale = 1; if (save) { try { localStorage.setItem(KEY, n); } catch { /* ignore */ } } apply(); };
  q.cycle = () => q.set(ORDER[(ORDER.indexOf(name) + 1) % ORDER.length]);
  // surveillance des performances : au-dessous de 30 i/s, on baisse la résolution puis le niveau
  let frames = 0, acc = 0, grace = 2.5;
  q.tick = (dt) => {
    if (grace > 0) { grace -= dt; return; }
    frames++; acc += dt;
    if (acc < 2) return;
    const fps = frames / acc; frames = 0; acc = 0;
    if (fps < 30) {
      if (scale > 0.7) { scale -= 0.15; apply(); }
      else if (ORDER.indexOf(name) > 0) { name = ORDER[ORDER.indexOf(name) - 1]; scale = 1; apply(); grace = 2; }
    }
  };
  q.resetGrace = () => { grace = 2.5; frames = 0; acc = 0; };
  apply();
  return q;
}
