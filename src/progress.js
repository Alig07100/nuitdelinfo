// Progression du visiteur : index du dernier chapitre débloqué (0 à 4) et fin du parcours.
const KEY = 'portails-progress-v1';

export function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY));
    if (p && Number.isInteger(p.reached)) return { reached: Math.min(4, Math.max(0, p.reached)), finished: !!p.finished };
  } catch { /* stockage indisponible */ }
  return { reached: 0, finished: false };
}

export function saveProgress(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* ignore */ }
}
