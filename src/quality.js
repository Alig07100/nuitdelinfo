// Qualité graphique : détectée automatiquement, réglable par le visiteur, et abaissée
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
  let gpu = '';
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
  } catch { /* ignore */ }
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  if (/swiftshader|llvmpipe|software|mali-4|adreno \(tm\) [34]/i.test(gpu) || (navigator.hardwareConcurrency || 4) <= 2) return 'basse';
  if (mobile || /intel|uhd|iris|hd graphics|mali|adreno|powervr|apple gpu/i.test(gpu) || (navigator.hardwareConcurrency || 4) <= 4) return 'moyenne';
  return 'haute';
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
