// Registre des mini-jeux. Chaque jeu vit dans son propre dossier et exporte :
//   start(root: HTMLElement, { onSuccess: () => void, chapter }) => cleanup()
// `root` est un conteneur vide plein écran ; le jeu y dessine ce qu'il veut,
// appelle onSuccess() une seule fois quand le joueur gagne, et renvoie une
// fonction qui retire ses écouteurs et ses boucles.
export const games = {
  telephone: () => import('./telephone/index.js'),
  casino: () => import('./casino/index.js'),
  'casse-briques': () => import('./casse-briques/index.js'),
  pingu: () => import('./pingu/index.js'),
  traducteur: () => import('./traducteur/index.js'),
  'cyber-escape': () => import('./cyber-escape/index.js'),
  mcp: () => import('./mcp/index.js'),
  bombe: () => import('./bombe/index.js'),
};
