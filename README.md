# Le Musée des réussites · Nuit de l'Info 2026

Réponse au sujet 2026 « le musée des réussites de l'Humanité (2006-2046) ». Site web immersif en 3D : le visiteur arrive dans une prairie devant deux grandes portes. En faisant défiler la page, il s'approche, les portes s'ouvrent et il entre dans la première salle.

On entre dans le bâtiment du musée par ses grandes portes et l'on arrive dans un grand hall circulaire. Cinq portes de salles, de plus en plus futuristes (portes en bois → portes coulissantes → arche de lumière → anneau → iris de 2046), y sont alignées : on passe de l'une à l'autre avec les flèches (clavier ou boutons) ou en cliquant dessus. Au départ, seule la salle I (le téléphone tactile) est ouverte.

Dans chaque salle (parquet, tableaux, cordons, spots), l'invention est posée au centre, sur un piédestal : au scroll, l'objet 3D tourne et son histoire se dévoile. Un mini-jeu clôt la salle ; le réussir donne la **clé** de la salle suivante (affichée en haut de l'écran), qu'on utilise sur sa porte dans le hall. Un bouton « Passer le mini-jeu » (temporaire) permet de tester tout le parcours.

## Lancer

```bash
npm install
npm run mcp     # serveur MCP (défi Cyberg), dans un premier terminal
npm run dev     # site, dans un second terminal → http://localhost:5173
```

Le site fonctionne aussi sans le serveur MCP : le dernier défi passe alors en simulation locale.
Un bouton jaune « Passer le mini-jeu (temporaire) » permet de sauter chaque défi pendant le développement (à retirer dans `index.html` et `src/main.js`).

## Héberger le site

Le site est **statique** : `npm run build` produit un dossier `dist/` à copier sur n'importe quel hébergeur.
Les chemins sont relatifs, il fonctionne donc à la racine d'un domaine comme dans un sous-dossier (`https://exemple.fr/portails/`).
Sans serveur MCP, tout le parcours fonctionne et le défi 5 passe en simulation locale.

```bash
npm install
npm run build      # → dist/
npm run preview    # pour vérifier le build en local
```

**Option rapide (quelques minutes, gratuit)**
- **Netlify** : glissez le dossier `dist/` sur https://app.netlify.com/drop, ou reliez le repo (commande `npm run build`, dossier `dist`).
- **Vercel** : importez le repo, framework « Vite », rien d'autre à régler.
- **GitHub Pages** : `npm run build`, puis publiez le contenu de `dist/` sur une branche `gh-pages` (par exemple `npx gh-pages -d dist`) et activez Pages sur cette branche.

**Votre propre serveur (VPS, nginx)**
1. `npm run build` puis copiez `dist/` dans `/var/www/portails` (`scp -r dist/* user@serveur:/var/www/portails/`).
2. Reprenez `deploy/nginx.conf` (domaine à adapter), activez-le et rechargez nginx : `sudo nginx -t && sudo systemctl reload nginx`.
3. HTTPS : `sudo certbot --nginx -d votre-domaine`.
4. Facultatif, serveur MCP sur la même machine : `ALLOWED_ORIGINS=https://votre-domaine npm run mcp` (à garder actif avec `pm2` ou un service systemd), puis décommentez les deux blocs `location` de `deploy/nginx.conf`.

## Commandes

- `Z` `Q` `S` `D` (ou `W` `A` `S` `D`, ou les flèches) : se déplacer, `Maj` pour courir
- Souris : regarder (clic dans la scène pour capturer la souris, `Échap` pour la libérer)
- `E` ou clic : interagir avec une porte, un piédestal ou la borne des défis
- Écran tactile : glisser à gauche pour marcher, à droite pour regarder

Le musée est animé : des visiteurs se promènent, s'arrêtent devant les vitrines et discutent. Approchez-vous d'un personnage nommé et appuyez sur `E` pour lui parler (choix de questions au clavier `1` à `4` ou à la souris). La guide Inès indique toujours la prochaine étape. Les personnages et leurs dialogues sont dans `src/world/dialogues.js`.

On marche depuis le parvis jusqu'au grand hall. Chaque porte ouvre un monde de son époque, de plus en plus futuriste ; l'invention est sur un piédestal au centre et le mini-jeu se lance depuis ce piédestal. Une borne des défis (dehors et dans le hall) permet de rejouer les mini-jeux déjà débloqués.

| Monde | Décor |
|---|---|
| I · 2007 | Parc avec arbres, étangs, bancs, fleurs et oiseaux |
| II · 2022 | Ville avec immeubles, rues, feux, voitures classiques et panneau ChatGPT |
| III · 2024 | Mégapole à la chinoise au crépuscule : tours torsadées et néons, autoroute circulaire, voitures électriques de luxe |
| IV · 2039 | Tours vitrées végétalisées, passerelles, voitures volantes, train maglev |
| V · 2046 | Anneau géant, tours de cristal, îles flottantes, essaim de drones, ascenseur spatial |

### Qualité graphique

Le site détecte la carte graphique et choisit une qualité (`Basse`, `Moyenne`, `Haute`). Si les images par seconde descendent sous 30, la résolution puis la qualité baissent toutes seules. Le bouton « Qualité » en haut permet de forcer un niveau, et `?q=basse` dans l'adresse aussi. Un seul monde est chargé à la fois et les décors sont instanciés, pour tenir sur un PC modeste. `?monde=3` ouvre directement un monde (pour tester).

## Parcours

| Salle | Année | Invention | Objet 3D | Portail | Défi | Mini-jeu |
|---|---|---|---|---|---|---|
| 1 | 2007 | Le téléphone tactile | Smartphone sur piédestal | Deux grandes portes, prairie | — | Jeu dans l'écran du téléphone : glisser pour déverrouiller, toucher les applis allumées, éviter les virus |
| 2 | 2022 | L'IA pour tous | Puce d'IA et réseau de neurones | Portes coulissantes | CGI | Casino des hallucinations : repérer les réponses fausses de l'IA pour remplir le pot, puis encaisser ou jouer quitte ou double ; jackpot à 120 jetons |
| 3 | 2024 | L'implant cérébral Neuralink | Implant N1 et ses 64 fils dans le cortex | Arche de lumière | — | Fausse mise à jour, code chiffré, permissions de l'application |
| 4 | 2039 | Le traducteur universel des animaux | Traducteur de poche et hologrammes d'animaux | Anneau orbital | KPS | Pingu sur les éléments HTML ; le traducteur propose deux sens pour chaque cri, on observe l'animal et sa réaction change la page |
| 5 | 2046 | Salle en préparation | Vitrine « ? » | Vortex de 2046 | Capgemini | Casse-briques : les briques sont des morceaux de page web (en attendant l'invention n°5) |

Le mini-jeu MCP (défi Cyberg) reste disponible dans `src/games/mcp/` mais n'est plus branché sur une salle.

Les inventions, textes et associations se modifient dans `src/chapters/chapters.js`. Les objets 3D disponibles sont dans `src/world/objects.js` (`iphone`, `aichip`, `mystere`, plus `imp`, `ibmpc`, `nextcube` d'une version précédente).

## Serveur MCP (défi Cyberg)

`server/mcp-server.js` expose un serveur MCP en **Streamable HTTP** sur `http://localhost:3333/mcp`.

| Outil | Rôle |
|---|---|
| `lister_chapitres` | Liste les 5 chapitres et leur état |
| `consulter_chapitre` | Raconte un chapitre débloqué ; le chapitre 5 révèle la clé du portail final |
| `progression` | Où en est le visiteur sur le site |
| `aller_au_chapitre` | **Agit sur le site** : fait voyager le navigateur vers un chapitre débloqué |
| `ouvrir_portail_final` | **Agit sur le site** : ouvre le dernier portail avec la clé et termine le défi |

### Brancher un client

Claude Code :

```bash
claude mcp add --transport http portails http://localhost:3333/mcp
```

Claude Desktop, Cursor ou tout client acceptant un serveur HTTP : ajoutez l'URL `http://localhost:3333/mcp`.
Pour un client qui ne parle que stdio, passez par un pont :

```json
{
  "mcpServers": {
    "portails": { "command": "npx", "args": ["-y", "mcp-remote", "http://localhost:3333/mcp"] }
  }
}
```

MCP Inspector : `npx @modelcontextprotocol/inspector`, transport « Streamable HTTP », URL ci-dessus.

Le mini-jeu 5 contient aussi un client MCP intégré qui envoie de vraies requêtes JSON-RPC au serveur.

### Sécurité

- Entrées validées par des schémas zod (numéros 1 à 5, clé au format `MCP-XXXX`), réponses d'erreur sans détails internes.
- Clé du portail tirée au hasard au démarrage (`crypto.randomInt`), 5 essais par minute au maximum.
- Corps de requête limité à 16 Ko, JSON invalide refusé.
- Écoute sur `127.0.0.1` uniquement ; CORS limité aux origines du site (`ALLOWED_ORIGINS` pour en ajouter).
- Les outils ne peuvent pas débloquer un chapitre que le visiteur n'a pas gagné.

Variables : `PORT` (3333), `HOST` (127.0.0.1), `ALLOWED_ORIGINS`. Côté site, `VITE_MCP_URL` pointe vers le serveur s'il n'est pas derrière le proxy de Vite.

## Ajouter ou remplacer un mini-jeu

Chaque jeu vit dans `src/games/<nom>/index.js` et exporte :

```js
export function start(root, { onSuccess, chapter, index }) {
  // dessiner dans root, appeler onSuccess() une fois gagné
  return () => { /* nettoyer écouteurs et boucles */ };
}
```

Puis l'enregistrer dans `src/games/index.js` et le référencer par `game` dans `chapters.js`.

## Structure

- `src/main.js` : rendu, étapes (extérieur, grand hall, salle), clés, transitions, mini-jeux
- `src/player.js` : déplacement à la première personne (clavier, souris, tactile, collisions)
- `src/quality.js` : niveaux de qualité et baisse automatique
- `src/worlds/` : les 5 mondes derrière les portes (`kit.js` : ciel, façades, arbres et trafic instanciés)
- `src/world/hall.js` : le grand hall et ses 5 portes de salles
- `src/world/npcs.js` : visiteurs animés (promenade, bulles, conversation)
- `src/world/dialogues.js` : personnages et dialogues
- `src/world/portals.js` : les 5 portails procéduraux
- `src/world/objects.js` : les 5 objets 3D des chapitres
- `src/world/environment.js` : brume, particules, sol de chaque époque
- `src/chapters/chapters.js` : contenu des chapitres
- `src/games/` : mini-jeux
- `src/bridge.js` : liaison site ↔ serveur MCP
- `server/mcp-server.js` : serveur MCP

Stack : Vite, three.js, SDK MCP officiel, zod.
