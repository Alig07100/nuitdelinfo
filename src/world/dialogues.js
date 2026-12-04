import { PROPS } from './npcs.js';

/* Visiteurs et personnages du musée.
   talk : nœuds de dialogue { texte, choix: [[libellé, nœud suivant]] }.
   Un texte peut être une fonction (ctx) => texte, ctx = { progress, chapters, roman, next } */

const nextHint = ({ progress, chapters, roman, next }) => {
  if (progress.finished) return 'Vous avez ouvert toutes les salles, bravo ! Vous pouvez rejouer chaque défi depuis la borne, près de la sortie.';
  const c = chapters[next];
  if (progress.keys > 0) return `Vous avez une clé dans la poche : elle ouvre la salle ${roman[next]}, « ${c.event} ». Suivez le chemin de lumière au sol jusqu'à la porte qui brille.`;
  return `Votre prochaine étape, c'est la salle ${roman[next]} : « ${c.event} », en ${c.year}. Suivez le chemin de lumière au sol, entrez, puis approchez-vous du piédestal et appuyez sur E.`;
};

export const AMBIENT_CHAT = ['Magnifique, ce hall !', 'Tu as vu la salle II ?', 'On va voir les voitures volantes ?', 'Regarde cette disquette !', 'Il paraît que la dernière salle est incroyable', 'Je n\'en reviens pas…', 'On fait une photo ?', 'Par où on commence ?'];

export const HALL_NPCS = [
  {
    name: 'Inès', role: 'Guide du musée', at: [0, 4.6], still: true,
    look: { shirt: 0x7a1d24, pants: 0x1c2330, long: true, hair: 0x2a1d14, skin: 0xa8714b, bag: false },
    chat: ['Bienvenue au musée !', 'Besoin d\'aide ? Parlez-moi', 'Suivez le chemin de lumière'],
    talk: {
      start: { text: 'Bonjour et bienvenue au Musée des réussites ! Ici, chaque porte vous emmène à une autre époque, de 2007 à 2046. Que puis-je pour vous ?', choices: [['Où dois-je aller maintenant ?', 'next'], ['Comment fonctionnent les clés ?', 'keys'], ['Pourquoi ce musée ?', 'why']] },
      next: { text: nextHint, choices: [['Et les clés ?', 'keys']] },
      keys: { text: 'Chaque monde cache un défi sur son piédestal. Réussissez-le et vous gagnez la clé de la porte suivante. Revenez ensuite dans le hall et utilisez-la sur la porte qui brille. La borne près de la sortie permet de rejouer les défis déjà ouverts.', choices: [['Où dois-je aller ?', 'next']] },
      why: { text: 'Nous sommes en 2046. On entend souvent parler de ce qui va mal, alors nous avons voulu garder la trace de ce que l\'Humanité a réussi en quarante ans, et montrer que ces progrès peuvent profiter à tout le monde.', choices: [['Où dois-je aller ?', 'next']] },
    },
  },
  {
    name: 'Gérard', role: 'Visiteur, 82 ans', seat: { x: -6.5, z: 3.2, ry: 0.55 },
    look: { hair: 0xd9d9d9, shirt: 0x6b6250, pants: 0x3b3028, skin: 0xf1c7a5, long: false, height: 0.97 },
    chat: ['Ah, de mon temps…', 'J\'avais un téléphone à clapet !'],
    talk: {
      start: { text: 'Bonjour jeune homme, ou jeune femme, je n\'ai plus mes lunettes. Vous savez, j\'avais 43 ans quand le premier iPhone est sorti, en 2007.', choices: [['C\'était comment, avant ?', 'avant'], ['Vous avez aimé le musée ?', 'musee']] },
      avant: { text: 'On avait des cabines téléphoniques, des cartes routières en papier et des disquettes qui ne contenaient même pas une photo d\'aujourd\'hui. Regardez la vitrine là-bas ! Le jour où j\'ai pu appeler ma petite-fille en vidéo depuis l\'autre bout du monde, j\'ai pleuré.', choices: [['Vous avez aimé le musée ?', 'musee']] },
      musee: { text: 'Beaucoup ! Mais la salle des voitures volantes me donne le vertige. Moi je reste sur mon banc, je regarde passer les gens. C\'est le meilleur spectacle.', choices: [] },
    },
  },
  {
    name: 'Léa', role: '12 ans, en sortie scolaire', at: [3.5, -2],
    look: { height: 0.74, long: true, hair: 0x6b2f1a, shirt: 0xd8b24a, pants: 0x1c2330, bag: true },
    chat: ['Trop bien !', 'Je veux voir les animaux !', 'Attends-moi !'],
    talk: {
      start: { text: 'Salut ! Tu as déjà essayé le traducteur des animaux ? Le phoque, il dit pas du tout ce qu\'on croit !', choices: [['Pas encore, c\'est dur ?', 'dur'], ['Ta salle préférée ?', 'pref']] },
      dur: { text: 'Un peu ! Il faut bien regarder ce que fait l\'animal avant de choisir la traduction. Le cri peut vouloir dire deux choses. Moi j\'ai raté le goéland deux fois…', choices: [['Ta salle préférée ?', 'pref']] },
      pref: { text: 'La salle IV ! Il y a des voitures qui volent au-dessus des tours avec des jardins. Quand je serai grande, je serai pilote de taxi volant. Ou vétérinaire qui parle aux baleines.', choices: [] },
    },
  },
  {
    name: 'Dr Amina Diallo', role: 'Neuroscientifique', at: [-4.5, -5],
    look: { long: true, hair: 0x111111, skin: 0x5a3622, shirt: 0xe8e2d6, pants: 0x24242a },
    chat: ['Fascinant, ces implants', 'Le consentement d\'abord'],
    talk: {
      start: { text: 'Je travaille sur les interfaces cerveau-machine. En 2024, un premier patient a pu bouger un curseur par la pensée grâce à un implant. Une révolution, mais aussi une grande responsabilité.', choices: [['Quels risques ?', 'risques'], ['À quoi ça sert vraiment ?', 'utile']] },
      risques: { text: 'Un implant connecté, c\'est un appareil qu\'on peut pirater. Mises à jour vérifiées, chiffrement, permissions limitées : c\'est exactement ce que vous apprendrez dans le défi de la salle III. Et surtout, personne ne doit pouvoir lire vos pensées sans votre accord.', choices: [['À quoi ça sert vraiment ?', 'utile']] },
      utile: { text: 'Rendre la parole, l\'écriture ou le mouvement à des personnes paralysées. Pour elles, ce n\'est pas de la science-fiction : c\'est retrouver de l\'autonomie.', choices: [] },
    },
  },
  {
    name: 'Hugo', role: 'Développeur', at: [5, -6],
    look: { hair: 0x5a3a20, shirt: 0x1f2a3a, pants: 0x2a2f3a, bag: true, prop: PROPS.phone },
    chat: ['Mon IA s\'est encore trompée…', 'Vérifier les sources !'],
    talk: {
      start: { text: 'Salut ! Je teste des IA toute la journée. Le plus drôle, c\'est quand elles inventent un fait avec une assurance totale. On appelle ça une hallucination.', choices: [['Un conseil pour le casino ?', 'casino'], ['Comment s\'en méfier ?', 'mefier']] },
      casino: { text: 'Dans le casino de la salle II, encaisse tes jetons quand tu as un bon pot. Le quitte ou double est tentant, mais une seule erreur et tout part. Comme avec une IA : la confiance aveugle coûte cher.', choices: [['Comment s\'en méfier ?', 'mefier']] },
      mefier: { text: 'Une date trop précise, une citation introuvable, une source qui n\'existe pas : ce sont des signaux. Vérifie toujours avec une deuxième source. L\'IA est un super assistant, pas un oracle.', choices: [] },
    },
  },
  {
    name: 'R-46', role: 'Robot gardien', at: [-9, 7.5], still: true,
    look: { robot: true, height: 1.04 },
    chat: ['Bip. Tout est calme.', 'Merci de ne pas toucher les vitrines'],
    talk: {
      start: { text: 'Bip. Bonjour, visiteur. Je surveille les vitrines du musée. Statistique du jour : 0 incident, 3 enfants perdus puis retrouvés, 1 mot de passe « 123456 » détecté.', choices: [['Un mot de passe « 123456 » ?', 'mdp'], ['Tu aimes ton travail ?', 'travail']] },
      mdp: { text: 'Affirmatif. Il est cassé en moins d\'une seconde. Recommandation : une phrase de passe longue, différente pour chaque compte, et la double authentification. Fin du message de prévention.', choices: [['Tu aimes ton travail ?', 'travail']] },
      travail: { text: 'Je n\'ai pas d\'émotions. Mais si j\'en avais, je crois que j\'aimerais la vitrine de la disquette. Elle me rappelle mes ancêtres. Bip.', choices: [] },
    },
  },
  {
    name: 'Mei', role: 'Touriste venue de Shenzhen', at: [6.5, 1],
    look: { long: true, hair: 0x111111, skin: 0xe8b996, shirt: 0x3a8a8a, pants: 0x24242a, prop: PROPS.phone },
    chat: ['Comme chez moi, la salle III !', 'Je prends une photo'],
    talk: {
      start: { text: 'Bonjour ! La salle III ressemble beaucoup à ma ville. À Shenzhen, presque tous les bus et les taxis roulaient déjà à l\'électricité en 2024.', choices: [['Vraiment tous ?', 'bus'], ['C\'était bruyant ?', 'bruit']] },
      bus: { text: 'Oui, plus de seize mille bus électriques ! La ville est passée de villages de pêcheurs à une mégapole en une seule vie humaine. Les tours de la salle III, avec leurs formes bizarres, c\'est tout à fait ça.', choices: [['C\'était bruyant ?', 'bruit']] },
      bruit: { text: 'Au contraire : le plus étrange, c\'était le silence des voitures. On entendait de nouveau les oiseaux au bord des avenues.', choices: [] },
    },
  },
  {
    name: 'Yanis', role: 'Étudiant, en fauteuil roulant', seat: { x: -8.2, z: -3.2, ry: 1.1 },
    look: { hair: 0x111111, skin: 0x7a4a2e, shirt: 0x2f6b4f, pants: 0x2a2f3a, wheelchair: true },
    chat: ['Ce musée est accessible à tous', 'Les rampes, c\'est la vie'],
    talk: {
      start: { text: 'Salut ! Ce que j\'aime ici, c\'est que tout le monde peut visiter : on se déplace au clavier, à la souris ou au doigt, et la qualité des graphismes s\'adapte même aux vieux ordinateurs.', choices: [['L\'accessibilité, c\'est important ?', 'acces'], ['Une réussite qui t\'a marqué ?', 'reussite']] },
      acces: { text: 'Une invention qui n\'est pas accessible, c\'est une réussite pour une partie des gens seulement. Le smartphone avec lecteur d\'écran a changé la vie de millions de personnes aveugles, par exemple.', choices: [['Une réussite qui t\'a marqué ?', 'reussite']] },
      reussite: { text: 'Les implants cérébraux. Un ami a retrouvé la possibilité d\'écrire des messages tout seul. Mais je suis d\'accord avec la Dr Diallo : la sécurité doit passer avant tout.', choices: [] },
    },
  },
  {
    name: 'Aïda', role: "IA du musée · défi Cyberg", at: [-5.3, 8.3], still: true,
    look: { robot: true, height: 0.98, tint: 0x9fdcff, visor: 0xff9ad8 },
    chat: ['Branchez votre IA sur le musée !', 'IA qu\'à demander', 'Une vitrine reste fermée…'],
    talk: {
      start: { text: ({ progress }) => `Bonjour, je suis Aïda, le cerveau du musée. Je parle le MCP, le protocole qui relie une IA à un service. Branchez votre propre IA sur moi et demandez-lui ce que vous voulez : elle pourra vous téléporter, faire parler les visiteurs… et peut-être ouvrir la vitrine secrète, juste à côté de moi.${progress.cyberg ? ' Elle est déjà ouverte, bravo !' : ''}`, choices: [['Comment brancher mon IA ?', 'brancher'], ['Que peut faire mon IA ici ?', 'outils'], ['Ouvrir le Terminal MCP', '@terminal']] },
      brancher: { text: ({ mcpUrl }) => `Dans Claude Desktop, Cursor, Claude Code ou tout client MCP, ajoutez un serveur HTTP à cette adresse : ${mcpUrl || "l'adresse du site suivie de /mcp"}. Les étapes exactes sont dans le Terminal MCP. Ensuite, parlez-lui normalement, par exemple : « Ouvre la vitrine secrète du musée ».`, choices: [['Que peut faire mon IA ici ?', 'outils'], ['Ouvrir le Terminal MCP', '@terminal']] },
      outils: { text: 'Huit outils : lister les salles, raconter une salle, voir votre progression, lister et interroger les visiteurs, et trois qui agissent sur le site : vous téléporter, faire parler un visiteur, ouvrir la vitrine secrète. Le code de la vitrine est caché dans les archives de la salle II.', choices: [['Ouvrir le Terminal MCP', '@terminal']] },
    },
  },
];

/* points de promenade du hall (évitent bancs, vitrines et borne) */
export const HALL_SPOTS = [[0, 2], [-3, -2], [3, -3], [-6, -6], [6, -5.5], [0, -7], [-8.5, -1], [8.5, -1.5], [-2, 9], [2.5, 9.5], [-7, 9], [0, 11], [-10, 4], [10, 3.5], [-4, -10], [4, -10]];

export const EXT_NPCS = [
  {
    name: 'Camille', role: 'Accueil du musée', at: [-2.6, 9.5], still: true,
    look: { long: true, hair: 0xc9a165, shirt: 0x7a1d24, pants: 0x1c2330 },
    chat: ['Entrée gratuite !', 'Le hall est tout droit'],
    talk: {
      start: { text: 'Bonjour ! L\'entrée est libre. Montez les marches et passez la grande porte : le grand hall vous attend, avec ses cinq portes vers le futur.', choices: [['Comment se déplacer ?', 'touches'], ['C\'est long, la visite ?', 'long']] },
      touches: { text: 'Z, Q, S, D ou les flèches pour marcher, Maj pour courir, la souris pour regarder, et E pour parler aux gens ou ouvrir les portes. Sur téléphone, glissez simplement à l\'écran.', choices: [['C\'est long, la visite ?', 'long']] },
      long: { text: 'Comptez une vingtaine de minutes pour les cinq mondes. Et la borne à droite permet de rejouer les défis que vous avez déjà débloqués.', choices: [] },
    },
  },
  {
    name: 'Nathan', role: 'Photographe', at: [6, 18],
    look: { hair: 0x2a1d14, shirt: 0xc76a2a, pants: 0x3b3028, bag: true },
    chat: ['Quelle lumière !', 'Souriez !'],
    talk: {
      start: { text: 'Regardez cette façade ! Je photographie le musée depuis son ouverture. Ce qui me fascine, c\'est que la première photo que j\'ai partagée, en 2007, je l\'avais prise avec un téléphone.', choices: [['Et aujourd\'hui ?', 'auj']] },
      auj: { text: 'Aujourd\'hui, mon appareil décrit la scène à voix haute pour les visiteurs aveugles. Une photo, ça se regarde, mais maintenant ça s\'écoute aussi.', choices: [] },
    },
  },
];
export const EXT_SPOTS = [[-6, 16], [6, 16], [-10, 22], [9, 24], [0, 30], [-4, 26], [12, 14], [-12, 13], [3, 20], [-3, 19]];

/* un personnage par monde, pour donner vie à chaque époque */
export const WORLD_NPCS = [
  [{
    name: 'Julie', role: 'Étudiante, 2007', at: [3.6, 3.8],
    look: { long: true, hair: 0x5a3a20, shirt: 0xb4473a, pants: 0x1c2330, prop: PROPS.phone },
    chat: ['Il n\'a même pas de clavier !', 'Regarde, on zoome avec deux doigts !'],
    talk: {
      start: { text: 'Tu as vu ? Je viens de faire la queue toute la nuit pour l\'avoir ! Pas de clavier, juste un écran. Je pince et la photo s\'agrandit.', choices: [['Tu vas en faire quoi ?', 'quoi']] },
      quoi: { text: 'Appeler, écouter de la musique, aller sur Internet… tout dans un seul objet ! Mes parents disent que c\'est un gadget. On verra bien.', choices: [] },
    },
  }],
  [{
    name: 'Sam', role: 'Lycéen, 2022', at: [-3.8, 3.6],
    look: { hair: 0x111111, skin: 0xa8714b, shirt: 0x3e5c8a, pants: 0x2a2f3a, bag: true, prop: PROPS.phone },
    chat: ['Elle répond à tout !', 'Attends, c\'est vrai ça ?'],
    talk: {
      start: { text: 'Je viens de demander à une IA de m\'expliquer la photosynthèse comme à un enfant de 5 ans. C\'est bluffant ! Par contre, elle m\'a donné un livre qui n\'existe pas…', choices: [['Elle invente des choses ?', 'invente']] },
      invente: { text: 'Oui, ça s\'appelle une hallucination. Ma prof dit d\'utiliser l\'IA pour comprendre, pas pour recopier, et de toujours vérifier les sources. Va jouer au casino sur le piédestal, tu verras !', choices: [] },
    },
  }],
  [{
    name: 'Chen', role: 'Chauffeur de taxi électrique', at: [4, 4],
    look: { hair: 0x111111, skin: 0xe8b996, shirt: 0x1f2a3a, pants: 0x24242a },
    chat: ['100 % électrique !', 'Pas un bruit'],
    talk: {
      start: { text: 'Bienvenue à Shenzhen ! Mon taxi recharge en quinze minutes et il est silencieux. Mais le plus fou, c\'est ce qu\'on expose ici : l\'implant cérébral.', choices: [['Tu en voudrais un ?', 'implant']] },
      implant: { text: 'Moi ? Seulement s\'il est aussi sûr que mes freins ! Si quelqu\'un pouvait le pirater, ce serait un cauchemar. Le défi du piédestal t\'apprend justement à le protéger.', choices: [] },
    },
  }],
  [{
    name: 'Zoé', role: 'Pilote de taxi volant, 2039', at: [-4, 3.5],
    look: { long: true, hair: 0xc9a165, shirt: 0xe8e2d6, pants: 0x3a4250, prop: PROPS.translator },
    chat: ['Mon chat m\'a dit merci !', 'Prochain vol dans 5 minutes'],
    talk: {
      start: { text: 'Salut ! Entre deux vols, je teste le traducteur animal. Ce matin, mon chat m\'a « dit » qu\'il avait froid, pas faim. Je le nourrissais pour rien depuis des années !', choices: [['C\'est fiable ?', 'fiable']] },
      fiable: { text: 'Pas à 100 %. Un même cri peut avoir deux sens : il faut toujours regarder ce que fait l\'animal. C\'est le principe du défi de cette salle avec Pingu.', choices: [] },
    },
  }],
  [{
    name: 'Ava', role: 'Archiviste du futur, 2046', at: [3.8, 3.8], still: true,
    look: { robot: false, long: true, hair: 0xe8e2d6, skin: 0x7a4a2e, shirt: 0x6a4c8c, pants: 0x24242a, prop: PROPS.tablet },
    chat: ['Ne vous approchez pas trop…', 'Oméga s\'est réveillée'],
    talk: {
      start: { text: "Vous voilà au bout du voyage, en 2046. Je suis l'archiviste du musée. Cette dernière vitrine n'expose pas une réussite : elle expose Oméga, la machine qu'une IA a construite trop vite pour que quiconque la comprenne.", choices: [['Qu\'est-ce qu\'Oméga ?', 'omega'], ['On peut la désamorcer ?', 'desamorcer']] },
      omega: { text: "Un noyau quantique capable d'effacer en une seconde toutes les données connectées du monde. Rassurez-vous, c'est une fiction. Mais elle raconte une vraie question : que se passe-t-il quand nos inventions vont plus vite que nous ?", choices: [['On peut la désamorcer ?', 'desamorcer']] },
      desamorcer: { text: "Personne n'y est jamais arrivé. Mais il faut essayer : approchez-vous du piédestal et relevez le défi. Et quoi qu'il arrive… souvenez-vous de ce que vous avez vu dans les autres salles.", choices: [] },
    },
  }],
];
export const WORLD_SPOTS = [[5, 4], [-5, 4], [6, -3], [-6, -3], [0, -6], [4, -6], [-4, -6], [7, 1], [-7, 1]];
