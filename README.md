# Les Portails · Nuit de l'Info

Site web immersif en 3D. Le visiteur arrive devant un portail en pierre, dans la brume et les particules. En faisant défiler la page, il avance et traverse le portail pour entrer dans le premier chapitre.

Chaque chapitre raconte un événement technologique à travers un objet 3D qui tourne au scroll pendant que l'histoire se dévoile. Un mini-jeu clôt chaque chapitre ; le réussir ouvre le portail suivant, à chaque fois plus moderne (pierre → gothique → industriel → néon → futuriste). Le cinquième mini-jeu termine l'expérience.

## Lancer

```bash
npm install
npm run mcp     # serveur MCP (défi Cyberg), dans un premier terminal
npm run dev     # site, dans un second terminal → http://localhost:5173
```

Le site fonctionne aussi sans le serveur MCP : le dernier défi passe alors en simulation locale.
Ajouter `?debug` à l'adresse affiche un bouton « Passer » dans les mini-jeux, pratique pour une démo.

## Parcours

| # | Année | Événement | Objet 3D | Portail | Défi | Mini-jeu |
|---|---|---|---|---|---|---|
| 1 | 1969 | ARPANET, le premier message « LO » | IMP Honeywell 516 et télétype | Pierre | CGI | Machine à sous détournée : arrêter les rouleaux sur L · O · 💥 |
| 2 | 1981 | L'IBM PC 5150 | PC, écran vert, clavier | Gothique | Capgemini | Casse-briques : les briques sont des morceaux de page web |
| 3 | 1991 | Le World Wide Web | NeXTcube, premier serveur web | Industriel | KPS | Pingu grimpe une page dont les balises HTML sont les plateformes |
| 4 | 2007 | L'iPhone | Smartphone tactile | Néon | AMAN | Cyber Escape : hameçonnage, chiffrement, permissions |
| 5 | 2022 | L'IA générative | Puce d'IA et réseau de neurones | Futuriste | Cyberg | Ouvrir le portail final via le serveur MCP |

Les événements, textes et associations se modifient dans `src/chapters/chapters.js`.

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

- `src/main.js` : rendu, étapes (portail, chapitre, fin), transitions, mini-jeux
- `src/world/portals.js` : les 5 portails procéduraux
- `src/world/objects.js` : les 5 objets 3D des chapitres
- `src/world/environment.js` : brume, particules, sol de chaque époque
- `src/chapters/chapters.js` : contenu des chapitres
- `src/games/` : mini-jeux
- `src/bridge.js` : liaison site ↔ serveur MCP
- `server/mcp-server.js` : serveur MCP

Stack : Vite, three.js, SDK MCP officiel, zod.
