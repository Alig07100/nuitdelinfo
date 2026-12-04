// Cœur du serveur MCP « IA qu'à demander » (défi Cyberg) : le cerveau du musée.
// Ce module est partagé :
//  - par le vrai serveur (server/mcp-server.js, Node, transport Streamable HTTP) ;
//  - par la simulation locale du Terminal MCP dans le navigateur (si le serveur n'est pas lancé).
// Chaque outil : { name, title, description, input (forme zod), acts, run(args) }.
import { z } from 'zod';
import { chapters } from '../chapters/chapters.js';
import { HALL_NPCS, EXT_NPCS, WORLD_NPCS } from '../world/dialogues.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = (rand) => 'IA-' + Array.from({ length: 4 }, () => ALPHABET[rand(ALPHABET.length)]).join('');

// tous les personnages, avec l'endroit où on les croise
export const CHARACTERS = [
  ...HALL_NPCS.map((d) => ({ ...d, lieu: 'Grand hall', stage: 'hall', room: -1 })),
  ...EXT_NPCS.map((d) => ({ ...d, lieu: 'Devant le musée', stage: 'exterior', room: -1 })),
  ...WORLD_NPCS.flatMap((l, i) => l.map((d) => ({ ...d, lieu: `Salle ${ROMAN[i]} (${chapters[i].year})`, stage: 'world', room: i }))),
].filter((d) => d.talk);

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const findCharacter = (name) => {
  const n = norm(name);
  return CHARACTERS.find((c) => norm(c.name) === n) || CHARACTERS.find((c) => n.length >= 3 && norm(c.name).includes(n));
};

const text = (t, isError) => ({ content: [{ type: 'text', text: t }], ...(isError ? { isError: true } : {}) });
const json = (o) => ({ content: [{ type: 'text', text: JSON.stringify(o, null, 2) }], structuredContent: o });
const fail = (t) => text(t, true);

// message affiché dans une bulle : texte brut court, sans caractères de contrôle
const Message = z.string().trim().min(1).max(80).transform((s) => s.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' '));
const RoomNumber = z.number().int().min(1).max(5).describe('Numéro de la salle, de 1 à 5');

/**
 * state : { progress: { reached, finished, keys, mode, room, cyberg }, secret, attempts: [], says: [], commands: [] }
 * now() : horloge en ms (injectable pour les tests)
 */
export function createTools(state, { now = () => Date.now() } = {}) {
  const P = () => state.progress;
  const isOpen = (n) => P().finished || n - 1 <= P().reached;
  const roomState = (n) => (isOpen(n) ? 'ouverte' : n - 1 === P().reached + 1 && P().keys > 0 ? 'clé en poche' : 'verrouillée');
  const push = (c) => { state.commands.push(c); state.commands = state.commands.slice(-8); };
  const limited = (list, max) => { const t = now(); const l = list.filter((x) => t - x < 60_000); list.length = 0; list.push(...l); if (l.length >= max) return true; list.push(t); return false; };
  const where = () => {
    const p = P();
    if (p.mode === 'world') return `dans la salle ${ROMAN[p.room] || '?'} (${chapters[p.room]?.event || '?'})`;
    if (p.mode === 'hall') return 'dans le grand hall';
    if (p.mode === 'exterior') return 'devant le musée';
    return 'quelque part dans le musée';
  };
  const ctx = () => ({ progress: P(), chapters, roman: ROMAN, next: Math.min(4, P().keys > 0 ? P().reached + 1 : P().reached) });

  return [
    {
      name: 'lister_salles', title: 'Lister les salles',
      description: "Liste les cinq salles du Musée des réussites de l'Humanité (2006-2046) : année, invention, défi et état (ouverte, clé en poche ou verrouillée).",
      input: {},
      run: () => json({ salles: chapters.map((c, i) => ({ numero: i + 1, annee: c.year, invention: c.event, defi: c.challenge, etat: roomState(i + 1) })) }),
    },
    {
      name: 'consulter_salle', title: 'Consulter une salle',
      description: "Raconte l'histoire de l'invention d'une salle ouverte (1 à 5). Une salle verrouillée ne révèle que son titre. Les archives de la salle II (l'IA) contiennent le code de la vitrine secrète du grand hall.",
      input: { numero: RoomNumber },
      run: ({ numero }) => {
        const c = chapters[numero - 1];
        if (!isOpen(numero)) return json({ numero, annee: c.year, invention: c.event, verrouillee: true, conseil: `Réussissez le défi de la salle ${ROMAN[numero - 2]} pour gagner la clé.` });
        const out = { numero, annee: c.year, invention: c.event, defi: c.challenge, histoire: c.steps.map((s) => `${s.year} · ${s.title} : ${s.text}`) };
        if (numero === 2) out.archives = `Note de la conservatrice : « La vitrine secrète du grand hall s'ouvre avec le code ${state.secret}. Seule une IA branchée au musée peut l'ouvrir. »`;
        return json(out);
      },
    },
    {
      name: 'progression', title: 'Progression du visiteur',
      description: 'Indique où se trouve le visiteur sur le site, les salles ouvertes, la clé en poche et si la vitrine secrète est ouverte.',
      input: {},
      run: () => json({
        position: where(),
        salles_ouvertes: chapters.map((_, i) => i + 1).filter(isOpen),
        cle_en_poche: P().keys > 0 ? `salle ${ROMAN[P().reached + 1]}` : null,
        vitrine_secrete_ouverte: !!P().cyberg,
        visite_terminee: !!P().finished,
      }),
    },
    {
      name: 'lister_visiteurs', title: 'Lister les visiteurs',
      description: 'Liste les personnages du musée avec qui on peut parler : nom, rôle et endroit où les trouver.',
      input: {},
      run: () => json({ visiteurs: CHARACTERS.map((c) => ({ nom: c.name, role: c.role, lieu: c.lieu })) }),
    },
    {
      name: 'interroger_visiteur', title: 'Interroger un visiteur',
      description: "Pose toutes les questions possibles à un personnage du musée (ex. « Inès », « Gérard », « R-46 ») et renvoie ce qu'il raconte.",
      input: { nom: z.string().trim().min(2).max(40).describe('Nom du personnage') },
      run: ({ nom }) => {
        const c = findCharacter(nom);
        if (!c) return fail(`Aucun visiteur ne s'appelle « ${nom.slice(0, 40)} ». Utilisez lister_visiteurs.`);
        const k = ctx();
        const conversation = Object.values(c.talk).map((n) => (typeof n.text === 'function' ? n.text(k) : n.text));
        return json({ nom: c.name, role: c.role, lieu: c.lieu, dit: conversation });
      },
    },
    {
      name: 'teleporter', title: 'Téléporter le visiteur', acts: true,
      description: 'Agit sur le site : emmène le visiteur directement dans une salle déjà ouverte (1 à 5), ou dans le grand hall avec 0.',
      input: { numero: z.number().int().min(0).max(5).describe('Numéro de la salle (1 à 5), ou 0 pour le grand hall') },
      run: ({ numero }) => {
        if (numero === 0) { push({ type: 'goto', room: 0 }); return text('Le visiteur est ramené dans le grand hall.'); }
        if (!isOpen(numero)) return fail(`La salle ${ROMAN[numero - 1]} est encore verrouillée : impossible d'y emmener le visiteur.`);
        push({ type: 'goto', room: numero });
        return text(`Téléportation vers la salle ${ROMAN[numero - 1]} : ${chapters[numero - 1].event} (${chapters[numero - 1].year}).`);
      },
    },
    {
      name: 'faire_parler', title: 'Faire parler un visiteur', acts: true,
      description: "Agit sur le site : fait dire une courte phrase (80 caractères maximum) à un personnage, dans une bulle au-dessus de sa tête. Le visiteur doit être au même endroit que lui pour la voir. 10 phrases par minute au maximum.",
      input: { nom: z.string().trim().min(2).max(40).describe('Nom du personnage'), message: Message.describe('Phrase à dire, 80 caractères maximum') },
      run: ({ nom, message }) => {
        const c = findCharacter(nom);
        if (!c) return fail(`Aucun visiteur ne s'appelle « ${nom.slice(0, 40)} ». Utilisez lister_visiteurs.`);
        if (!message) return fail('Le message est vide.');
        if (limited(state.says, 10)) return fail('Trop de messages. Patientez une minute.');
        push({ type: 'say', name: c.name, text: message });
        const here = (c.stage === P().mode) && (c.stage !== 'world' || c.room === P().room);
        return text(`${c.name} dit : « ${message} »${here ? '' : ` (pour le voir, le visiteur doit aller ici : ${c.lieu})`}.`);
      },
    },
    {
      name: 'ouvrir_vitrine_secrete', title: 'Ouvrir la vitrine secrète', acts: true,
      description: "Agit sur le site : ouvre la vitrine secrète du grand hall avec le code trouvé dans les archives de la salle II (format IA-XXXX). 5 essais par minute au maximum.",
      input: { code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{4,12}$/, 'Format attendu : IA-XXXX').describe('Code de la vitrine, au format IA-XXXX') },
      run: ({ code }) => {
        if (limited(state.attempts, 5)) return fail('Trop de tentatives. Patientez une minute.');
        if (!isOpen(2)) return fail("Les archives de la salle II sont encore fermées : ouvrez d'abord la salle II.");
        if (code !== state.secret) return fail('Code refusé. Cherchez-le dans les archives de la salle II (consulter_salle).');
        state.progress.cyberg = true;
        push({ type: 'vitrine' });
        return text('Code accepté. La vitrine secrète du grand hall s’ouvre : défi Cyberg réussi !');
      },
    },
  ];
}

// Exécute un outil avec validation zod (utilisé par la simulation locale)
export function callTool(tools, name, args) {
  const t = tools.find((x) => x.name === name);
  if (!t) return { error: { code: -32602, message: `Outil inconnu : ${name}` } };
  const parsed = z.object(t.input).strict().safeParse(args ?? {});
  if (!parsed.success) return { result: fail('Arguments invalides : ' + parsed.error.issues.map((i) => `${i.path.join('.') || 'arguments'} : ${i.message}`).join(' ; ')) };
  return { result: t.run(parsed.data) };
}
export const toolList = (tools) => tools.map((t) => ({ name: t.name, title: t.title, description: t.description, inputSchema: z.toJSONSchema(z.object(t.input), { io: 'input' }) }));
