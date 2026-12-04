# Le Musée des réussites · Nuit de l'Info 2026

Réponse au sujet 2026 « le musée des réussites de l'Humanité (2006-2046) ». Site web immersif en 3D : le visiteur arrive dans une prairie devant deux grandes portes. En faisant défiler la page, il s'approche, les portes s'ouvrent et il entre dans la première salle.

On entre dans le bâtiment du musée par ses grandes portes et l'on arrive dans un grand hall circulaire. Cinq portes de salles, de plus en plus futuristes (portes en bois → portes coulissantes → arche de lumière → anneau → iris de 2046), y sont alignées : on passe de l'une à l'autre avec les flèches (clavier ou boutons) ou en cliquant dessus. Au départ, seule la salle I (le téléphone tactile) est ouverte.

Dans chaque salle (parquet, tableaux, cordons, spots), l'invention est posée au centre, sur un piédestal : au scroll, l'objet 3D tourne et son histoire se dévoile. Un mini-jeu clôt la salle ; le réussir donne la **clé** de la salle suivante (affichée en haut de l'écran), qu'on utilise sur sa porte dans le hall. Un bouton « Mode jury · Passer l'épreuve » permet de valider les salles I à IV sans jouer ; la salle V (la bombe Oméga) doit être jouée jusqu'au bout.

## Lancer

```bash
npm install
npm run mcp     # serveur MCP (défi Cyberg), dans un premier terminal
npm run dev     # site, dans un second terminal → http://localhost:5173
```

Ou tout en une commande : `npm start` (construit le site et le sert avec le serveur sur http://localhost:3333).

Le site fonctionne aussi sans le serveur : les visiteurs gardent leurs dialogues écrits et le Terminal MCP passe en simulation locale.
Le bouton « Mode jury · Passer l'épreuve » permet au jury de sauter les défis des salles I à IV ; il est masqué en salle V, où le désamorçage doit être joué jusqu'à l'explosion (`openGame` dans `src/main.js`).

## Héberger le site

Le site est **statique** : `npm run build` produit un dossier `dist/` à copier sur n'importe quel hébergeur.
Les chemins sont relatifs, il fonctionne donc à la racine d'un domaine comme dans un sous-dossier (`https://exemple.fr/portails/`).
Sans serveur, tout le parcours fonctionne (dialogues écrits, Terminal MCP en simulation). Pour les visiteurs IA et le vrai serveur MCP, hébergez plutôt avec Node : `npm start` sur la machine, avec `HOST=0.0.0.0` dans `.env`, derrière un reverse proxy HTTPS (nginx, Caddy…).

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

Le site démarre toujours en qualité `Basse` pour se charger vite ; le bouton « Qualité » en haut passe à `Moyenne` ou `Haute` pendant la visite (le choix n'est pas mémorisé : chaque chargement repart en Basse). Si les images par seconde descendent sous 30, la résolution puis la qualité baissent toutes seules. `?q=haute` dans l'adresse force un niveau. Un seul monde est chargé à la fois et les décors sont instanciés, pour tenir sur un PC modeste. `?monde=3` ouvre directement un monde (pour tester).

Chargement rapide :
- un écran de chargement (logo, vraie progression, anecdotes) s'affiche avant même le code, puis disparaît quand les textures, le ciel et les shaders sont prêts ;
- textures en WebP réduites, ciel HDR de 512 px (le ciel 1k et les arbres détaillés ne sont chargés qu'en qualité Haute), peu de figurants en Basse ;
- mini-jeux, terminal MCP et explosion de la salle V chargés seulement quand on les ouvre ;
- `npm run build` crée des versions Brotli et Gzip des fichiers, que le serveur envoie automatiquement, avec un cache long pour les fichiers à empreinte.

Mesure (cache vide, réseau 4G simulé à 20 Mbit/s, qualité Basse) : 3,44 Mo téléchargés avant, 0,80 Mo après.

## Parcours

| Salle | Année | Invention | Objet 3D | Portail | Défi | Mini-jeu |
|---|---|---|---|---|---|---|
| 1 | 2007 | Le téléphone tactile | Smartphone sur piédestal | Deux grandes portes, prairie | — | Jeu dans l'écran du téléphone : glisser pour déverrouiller, toucher les applis allumées, éviter les virus |
| 2 | 2022 | L'IA pour tous | Puce d'IA et réseau de neurones | Portes coulissantes | CGI | Casino des hallucinations : repérer les réponses fausses de l'IA pour remplir le pot, puis encaisser ou jouer quitte ou double ; jackpot à 120 jetons |
| 3 | 2024 | L'implant cérébral Neuralink | Implant N1 et ses 64 fils dans le cortex | Arche de lumière | — | Fausse mise à jour, code chiffré, permissions de l'application |
| 4 | 2039 | Le traducteur universel des animaux | Traducteur de poche et hologrammes d'animaux | Anneau orbital | KPS | Pingu sur les éléments HTML ; le traducteur propose deux sens pour chaque cri, on observe l'animal et sa réaction change la page |
| 5 | 2046 | La bombe Oméga (fiction) | Noyau quantique dans sa cage, anneaux de confinement, compte à rebours | Vortex de 2046 | Capgemini | Désamorcer Oméga : impossible à gagner (fil recâblé, code qui change, bouton Annuler qui fuit). La bombe explose et « casse » le site (écran qui se fend et tombe en éclats, interface qui s'effondre, erreurs en cascade), puis un message sur le progrès trop rapide et un bouton pour tout recommencer |

Le Terminal MCP (défi Cyberg, `src/games/mcp/`) s'ouvre depuis la vitrine secrète du grand hall ou en parlant à Aïda.

Les inventions, textes et associations se modifient dans `src/chapters/chapters.js`. Les objets 3D disponibles sont dans `src/world/objects.js` (`iphone`, `aichip`, `mystere`, plus `imp`, `ibmpc`, `nextcube` d'une version précédente).

## Le cerveau du musée : serveur MCP (défi Cyberg « IA qu'à demander ») et visiteurs IA

`server/mcp-server.js` est le cerveau du musée. Une seule commande lance tout :

```bash
cp .env.example .env      # puis collez votre clé dans .env (facultatif, voir plus bas)
npm start                 # construit le site et le sert sur http://localhost:3333/
```

Le même serveur expose :
- le site (dossier `dist/`) sur `http://localhost:3333/` ;
- le **serveur MCP** en Streamable HTTP sur `http://localhost:3333/mcp` ;
- l'API des **visiteurs IA** (`/api/npc-chat`) et la synchronisation avec le site (`/api/*`).

En développement, `npm run dev` suffit : il lance aussi ce serveur (port 3333) et relaie `/mcp` et `/api` vers lui.

Diagnostic de l'IA des visiteurs : http://localhost:3333/api/ia-status (ou http://localhost:5173/api/ia-status avec `npm run dev`). La page dit quel `.env` est lu, la clé trouvée (masquée), le fournisseur, le modèle, le résultat d'un appel d'essai et la dernière erreur ; le bouton « Refaire un essai » relance un appel.

### Les outils MCP

| Outil | Rôle |
|---|---|
| `lister_salles` | Les 5 salles : année, invention, défi, état (ouverte, clé en poche, verrouillée) |
| `consulter_salle` | Raconte une salle ouverte ; les archives de la salle II cachent le code de la vitrine secrète |
| `progression` | Où est le visiteur, salles ouvertes, clé en poche, vitrine ouverte ou non |
| `lister_visiteurs` | Les personnages du musée et où les trouver |
| `interroger_visiteur` | Ce que raconte un personnage |
| `teleporter` | **Agit sur le site** : emmène le visiteur dans une salle ouverte (ou le hall) |
| `faire_parler` | **Agit sur le site** : fait apparaître une bulle au-dessus d'un personnage |
| `ouvrir_vitrine_secrete` | **Agit sur le site** : ouvre la vitrine secrète du hall avec le code, et réussit le défi |

Le défi, sans rien configurer : dans le grand hall, on demande à **Aïda** (l'IA du musée) « Ouvre la vitrine secrète ». Aïda est un vrai **client MCP**, branché en mémoire sur ce même serveur MCP (`connectMcp` dans `server/mcp-server.js`, SDK MCP officiel). Elle appelle `consulter_salle` pour lire les archives de la salle II, trouve le code, puis appelle `ouvrir_vitrine_secrete` : la vitrine s'ouvre en direct. Chaque appel d'outil MCP s'affiche sous ses réponses (« ⚙ MCP · consulter_salle(…) ✓ », code masqué). Les autres visiteurs IA utilisent les mêmes outils en lecture. La vitrine ouvre aussi un **Terminal MCP** : à gauche on parle à Aïda, à droite un client intégré envoie de vraies requêtes JSON-RPC au serveur (`/mcp`), et les appels d'Aïda y apparaissent (simulation locale si le site est hébergé sans serveur).

### Bonus : brancher sa propre IA

Pas nécessaire pour le parcours. Pour aller plus loin, n'importe quel client MCP peut se brancher sur le musée. Adresse du serveur : `http://localhost:3333/mcp` (ou `https://votre-domaine/mcp` une fois hébergé).

Claude Code :

```bash
claude mcp add --transport http musee http://localhost:3333/mcp
```

Cursor (`~/.cursor/mcp.json`) :

```json
{ "mcpServers": { "musee": { "url": "http://localhost:3333/mcp" } } }
```

Claude Desktop (Paramètres → Développeur → Modifier la config, puis redémarrer ; Node.js requis) :

```json
{ "mcpServers": { "musee": { "command": "npx", "args": ["-y", "mcp-remote", "http://localhost:3333/mcp"] } } }
```

VS Code (`.vscode/mcp.json`) :

```json
{ "servers": { "musee": { "type": "http", "url": "http://localhost:3333/mcp" } } }
```

MCP Inspector : `npx @modelcontextprotocol/inspector`, transport « Streamable HTTP », URL ci-dessus.

### Visiteurs IA (réponses libres)

Avec une clé d'IA dans `.env`, chaque personnage nommé répond librement à ce qu'on lui écrit, avec sa personnalité et ses souvenirs (`src/world/dialogues.js`). Les personnages utilisent les mêmes outils que le serveur MCP : ils peuvent vérifier la progression du visiteur ou le téléporter. Aïda peut en plus faire parler les autres et ouvrir la vitrine secrète si on le lui demande.

Fournisseurs (une seule clé suffit, voir `.env.example`) :

| Fournisseur | Prix | Ce qu'il faut mettre dans `.env` |
|---|---|---|
| Google Gemini | Gratuit (limites par minute et par jour) | `GEMINI_API_KEY=...` (clé sur https://aistudio.google.com/apikey, au format `AQ.…` ou `AIza…`) |
| Groq | Gratuit (limites plus serrées) | `GROQ_API_KEY=...` (clé sur https://console.groq.com/keys) |
| Ollama | Gratuit, sur l'ordinateur, sans Internet | `NPC_PROVIDER=ollama` (après `ollama pull qwen3`) |
| API Claude | Payant, sans offre gratuite (Claude Haiku 5.5 par défaut : environ 0,10 $ par million de jetons lus et 0,50 $ par million écrits) | `ANTHROPIC_API_KEY=...` (clé sur https://platform.claude.com) |

- Gemini, Groq et Ollama passent par leur API compatible OpenAI (`server/npc-openai.js`). Le modèle est choisi automatiquement au démarrage parmi ceux disponibles avec la clé (`NPC_MODEL` pour le forcer). Avec l'API Claude, le modèle par défaut est `claude-haiku-5-5`, le moins cher (`NPC_MODEL=claude-sonnet-5-5` pour des réponses plus fines). Un message de visiteur coûte de l'ordre d'un millième de dollar.
- Gemini : les modèles « lite » sont essayés en premier ; si un modèle est surchargé (503), limité (429) ou trop lent, le serveur réessaie puis passe tout seul au modèle suivant et l'écrit dans le terminal.
- Sur les offres gratuites, les messages peuvent servir à améliorer les modèles du fournisseur : n'écrivez pas d'informations personnelles aux personnages.
- La clé reste sur le serveur, elle n'est jamais envoyée au navigateur, et `.env` n'est pas commité.
- Sans clé valide, ou si le serveur est arrêté, les visiteurs reprennent automatiquement leurs dialogues écrits. Si la limite gratuite est atteinte, le personnage demande d'attendre une minute ; le bouton « Questions écrites » est toujours disponible.
- Les modèles Gemini réfléchissent avant de répondre, et cette réflexion compte dans la limite de jetons : le serveur demande une réflexion courte (`reasoning_effort: low`) et garde de la marge, sinon la réponse arrive vide.
- Limites du musée : 15 messages par minute et par adresse IP, 600 par heure au total (`NPC_MAX_PER_HOUR`), messages de 300 caractères au maximum.

#### Si les visiteurs IA ne répondent pas

Au démarrage, le serveur vérifie la clé avec un court message d'essai et l'écrit dans le terminal :

| Message dans le terminal | Que faire |
|---|---|
| `✓ prêt avec le modèle …` | Tout va bien. Rechargez la page du site. |
| `[.env] Pas de fichier .env` | Copiez `.env.example` en `.env` à la racine du projet. |
| `[.env] Le fichier s'appelle « .env.txt »` | Le Bloc-notes a ajouté `.txt` : renommez le fichier en `.env`. |
| `✗ clé refusée par Google Gemini` | Recopiez la clé en entier, sans espace ni guillemet, ou créez-en une nouvelle. |
| `GEMINI_API_KEY semble incomplète` | AI Studio n'affiche qu'un extrait de la clé dans la liste : ouvrez-la et cliquez sur « Copier ». |
| `acceptée par l’API native` | Rien à faire : certaines clés `AQ.` sont refusées par l'API compatible OpenAI, le serveur passe alors tout seul par l'API Gemini native. |
| `limite gratuite atteinte` | Attendez une minute (ou le lendemain pour la limite par jour). |
| `n'a pas de quota gratuit` / `modèle … introuvable` | Laissez `NPC_MODEL` vide pour un choix automatique. |
| `Le port 3333 est déjà utilisé` | Un autre serveur du musée tourne déjà : fermez l'autre terminal. |

Le site doit être ouvert par le serveur (`npm start`, puis http://localhost:3333), ou par `npm run dev` **avec** `npm run mcp` lancé dans un second terminal. Avec `npm run dev` seul, les visiteurs gardent leurs dialogues écrits. Chaque erreur d'un personnage est aussi écrite dans le terminal (`[PNJ IA] ✗ …`).

### Sécurité

- Entrées validées par des schémas zod (numéros de salle, code au format `IA-XXXX`, phrases de 80 caractères sans caractères de contrôle), réponses d'erreur sans détails internes.
- Code de la vitrine tiré au hasard au démarrage (`crypto.randomInt`), 5 essais par minute ; bulles limitées à 10 par minute.
- Les outils ne peuvent pas ouvrir une salle que le visiteur n'a pas gagnée, et seul le serveur peut déclarer la vitrine ouverte.
- Seule Aïda reçoit le code de la vitrine ; il est masqué dans les réponses des autres personnages.
- Corps de requête limité à 16 Ko, JSON invalide refusé, fichiers statiques servis uniquement depuis `dist/`.
- Écoute sur `127.0.0.1` par défaut ; CORS limité au site lui-même et à `ALLOWED_ORIGINS`.

Variables (`.env`) : `GEMINI_API_KEY`, `GROQ_API_KEY`, `NPC_PROVIDER`, `ANTHROPIC_API_KEY`, `PORT` (3333), `HOST` (127.0.0.1, mettez `0.0.0.0` sur un serveur), `ALLOWED_ORIGINS`, `NPC_MODEL`, `NPC_EFFORT`, `NPC_MAX_PER_HOUR`. Côté site, `VITE_MCP_URL` pointe vers le serveur s'il n'est pas sur le même domaine.

Note : l'état du musée côté serveur (progression, vitrine) est partagé, ce qui convient à une démonstration ou à un visiteur à la fois.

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
- `src/mcp/core.js` : les outils MCP du musée (partagés entre le serveur et la simulation)
- `server/mcp-server.js` : serveur MCP, API et hébergement du site
- `server/npc-chat.js` : visiteurs IA (règles, personnages, API Claude)
- `server/npc-openai.js` : visiteurs IA avec un fournisseur gratuit (Gemini, Groq, Ollama)

Stack : Vite, three.js, SDK MCP officiel, zod.
