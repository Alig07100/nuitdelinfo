// Les 5 salles du Musée des réussites de l'Humanité (2006 → 2046).
// Pour remplir une salle : changez `year`, `event`, `steps` et `object`
// (`object` = une clé de src/world/objects.js ; 'mystere' = vitrine en attente).
// `portal` choisit le portail qui ouvre la salle (src/world/portals.js), du plus ancien au plus futuriste.
// `game` = un dossier de src/games/.
export const chapters = [
  {
    id: 1,
    year: '2007',
    event: 'Le téléphone tactile',
    object: 'iphone',
    portal: 'portes',
    portalName: 'Les grandes portes',
    game: 'telephone',
    challenge: 'Un jeu dans le téléphone',
    color: 0xffc46b,
    steps: [
      { year: '9 janvier 2007', title: 'Trois appareils en un', text: "À San Francisco, Apple présente l'iPhone : « un iPod, un téléphone et un navigateur Internet » réunis dans un seul objet." },
      { year: 'Le geste', title: 'Le tactile multipoint', text: "Plus de clavier physique : un écran de 3,5 pouces se pilote au doigt. Pincer, glisser, toucher deviennent des réflexes pour des milliards de personnes." },
      { year: '2008', title: "Les magasins d'applications", text: "Le téléphone devient une plateforme : n'importe quel développeur peut y publier une application, des cartes au paiement sans contact." },
      { year: 'Aujourd’hui', title: 'Toute notre vie dans la poche', text: "Messages, banque, santé, photos… Le smartphone est devenu la première cible des pirates. À vous de le prendre en main !" },
    ],
  },
  {
    id: 2,
    year: '2022',
    event: "L'intelligence artificielle pour tous",
    object: 'aichip',
    portal: 'coulissantes',
    portalName: 'Les portes coulissantes',
    game: 'casino',
    challenge: 'CGI · Casino détourné',
    color: 0x7fd6ff,
    steps: [
      { year: '30 novembre 2022', title: 'ChatGPT', text: "Une IA conversationnelle est ouverte au grand public. Un million de personnes l'essaient en cinq jours." },
      { year: 'Sous le capot', title: 'Des milliers de puces', text: "Derrière la conversation : un grand modèle de langage, entraîné sur des milliers de processeurs graphiques à partir d'immenses quantités de textes." },
      { year: '2023-2025', title: 'Des IA qui agissent', text: "Les assistants deviennent des agents : ils lisent des documents, écrivent du code, utilisent des outils et agissent sur des sites." },
      { year: 'Et demain ?', title: 'Un outil à apprivoiser', text: "Traduire, soigner, enseigner… mais aussi tromper ou consommer beaucoup d'énergie. L'IA sera ce que nous en ferons." },
    ],
  },
  {
    id: 3,
    year: '2024',
    event: "L'implant cérébral Neuralink",
    object: 'neuralink',
    portal: 'arche',
    portalName: "L'arche de lumière",
    game: 'cyber-escape',
    challenge: "Sécuriser l'implant",
    color: 0x5ff2ff,
    steps: [
      { year: '2016', title: 'Relier le cerveau à la machine', text: "Neuralink est fondée en Californie avec un objectif : une interface cerveau-machine que l'on implante comme on pose un pacemaker, sans fil ni boîtier qui dépasse." },
      { year: '2019-2020', title: 'Des fils plus fins qu’un cheveu', text: "L'implant tient dans une pièce de monnaie. 64 fils souples, portant 1 024 électrodes, sont cousus dans le cortex par un robot chirurgical capable d'éviter les vaisseaux sanguins." },
      { year: '2021', title: 'Un singe joue à Pong', text: "Le macaque Pager déplace une raquette à l'écran par la seule pensée. Les signaux de ses neurones moteurs sont décodés en temps réel par l'implant." },
      { year: 'Janvier 2024', title: 'Le premier patient', text: "Noland Arbaugh, paralysé des quatre membres, reçoit le premier implant humain. Quelques semaines plus tard, il joue aux échecs et navigue sur Internet en pensant au mouvement du curseur." },
      { year: 'Et demain ?', title: 'Des données très intimes', text: "Redonner la parole, la mobilité, peut-être la vue… mais ces signaux viennent directement du cerveau. Un implant connecté doit être protégé comme un coffre-fort : à vous de le sécuriser !" },
    ],
  },
  {
    id: 4,
    year: '20??',
    event: 'Salle en préparation',
    object: 'mystere',
    portal: 'anneau',
    portalName: "L'anneau orbital",
    game: 'casse-briques',
    challenge: 'Capgemini · Casser quelque chose',
    color: 0xff4fd8,
    steps: [
      { year: 'Invention n°4', title: 'Vitrine en attente', text: "Cette salle accueillera une prochaine réussite de l'Humanité." },
      { year: 'À compléter', title: 'Texte à venir', text: 'Remplacez ce texte dans src/chapters/chapters.js.' },
    ],
  },
  {
    id: 5,
    year: '2046',
    event: 'Salle en préparation',
    object: 'mystere',
    portal: 'vortex',
    portalName: 'Le vortex de 2046',
    game: 'pingu',
    challenge: 'KPS · Le pingouin prend la page',
    color: 0xb48cff,
    steps: [
      { year: 'Invention n°5', title: 'Vitrine en attente', text: "La dernière salle, tout droit venue de 2046." },
      { year: 'À compléter', title: 'Texte à venir', text: 'Remplacez ce texte dans src/chapters/chapters.js.' },
    ],
  },
];
