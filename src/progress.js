// Progression du visiteur : dernière salle ouverte (0 à 4), clé en poche pour la suivante, fin du parcours.
const KEY = 'portails-progress-v1';

export function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY));
    if (p && Number.isInteger(p.reached)) return { reached: Math.min(4, Math.max(0, p.reached)), finished: !!p.finished, keys: p.keys > 0 ? 1 : 0, cyberg: !!p.cyberg };
  } catch { /* stockage indisponible */ }
  return { reached: 0, finished: false, keys: 0, cyberg: false };
}

export function saveProgress(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ }
}
