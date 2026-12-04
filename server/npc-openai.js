// Fournisseurs d'IA gratuits pour les visiteurs du musée, par l'API « compatible OpenAI »
// (Chat Completions) que proposent Google Gemini, Groq et Ollama. Requêtes HTTP simples (fetch).
//
// Choix automatique selon .env (ou NPC_PROVIDER=gemini|groq|ollama|claude) :
//   GEMINI_API_KEY  → Google Gemini (clé gratuite sur https://aistudio.google.com/apikey)
//   GROQ_API_KEY    → Groq (clé gratuite sur https://console.groq.com/keys)
//   NPC_PROVIDER=ollama → Ollama sur l'ordinateur (https://ollama.com), sans clé ni Internet
//   ANTHROPIC_API_KEY → API Claude (payante, voir npc-chat.js)
// NPC_MODEL force un modèle ; sinon le premier modèle disponible de la liste ci-dessous est choisi
// au démarrage (les noms des modèles gratuits changent souvent), puis un court essai vérifie la clé.
//
// Points importants (doc Gemini, https://ai.google.dev/gemini-api/docs/openai et /thinking) :
//  - les modèles Gemini « réfléchissent » avant de répondre et ces jetons comptent dans max_tokens :
//    avec une limite trop basse, la réponse arrive vide. On demande donc reasoning_effort « low »
//    et on laisse une marge de jetons ;
//  - une clé invalide renvoie 400 (pas 401) et le corps d'erreur peut être un tableau ;
//  - les clés AI Studio peuvent commencer par « AIza » ou par « AQ. » (nouveau format) : aucun préfixe n'est exigé.
//    Si l'API compatible OpenAI refuse la clé, on bascule sur l'API Gemini native (x-goog-api-key).

const PRESETS = {
  gemini: {
    label: 'Google Gemini',
    base: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyVar: 'GEMINI_API_KEY',
    keyUrl: 'https://aistudio.google.com/apikey',
    prefer: ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3-flash-preview', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'],
    match: /^gemini-.*flash/,
    effort: () => 'low',
  },
  groq: {
    label: 'Groq',
    base: 'https://api.groq.com/openai/v1',
    keyVar: 'GROQ_API_KEY',
    keyUrl: 'https://console.groq.com/keys',
    prefer: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'llama-3.3-70b-versatile'],
    match: /gpt-oss|qwen|llama/,
    effort: (m) => (/gpt-oss/.test(m) ? 'low' : /qwen/.test(m) ? 'none' : null),
  },
  ollama: {
    label: 'Ollama',
    base: null, // calculé au démarrage (OLLAMA_URL)
    keyVar: null,
    prefer: ['qwen3', 'llama3.2', 'mistral', 'gemma3'],
    match: /./,
    effort: () => null,
  },
};

export function pickProvider() {
  const env = process.env;
  let kind = (env.NPC_PROVIDER || '').trim().toLowerCase();
  if (!kind) kind = env.GEMINI_API_KEY ? 'gemini' : env.GROQ_API_KEY ? 'groq' : env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN ? 'claude' : '';
  if (!kind) return null;
  if (kind === 'claude') return { kind };
  const pre = PRESETS[kind];
  if (!pre) { console.warn(`[PNJ IA] ✗ NPC_PROVIDER inconnu : « ${kind} » (valeurs possibles : gemini, groq, ollama, claude).`); return null; }
  const key = pre.keyVar ? String(env[pre.keyVar] || '').trim() : 'ollama';
  if (!key) { console.warn(`[PNJ IA] ✗ ${pre.keyVar} est vide dans .env. Créez une clé sur ${pre.keyUrl}`); return null; }
  if (pre.keyVar && (/[…*\s]|\.\.\./.test(key) || key.length < 30)) console.warn(`[PNJ IA] ⚠ ${pre.keyVar} semble incomplète (${key.length} caractères). Dans AI Studio, la liste n'affiche qu'un extrait : ouvrez la clé et utilisez « Copier » pour avoir la clé entière.`);
  const base = env.NPC_BASE_URL || pre.base || `${(env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, '')}/v1`;
  const p = { kind, pre, base: base.replace(/\/$/, ''), key, model: (env.NPC_MODEL || pre.prefer[0]).trim(), ok: null, problem: '' };
  p.ready = check(p, !env.NPC_MODEL);
  return p;
}

// ---- erreurs lisibles ----
async function readError(r) {
  const raw = await r.text();
  let msg = raw;
  try {
    const j = JSON.parse(raw);
    const e = (Array.isArray(j) ? j[0] : j)?.error;
    msg = typeof e === 'string' ? e : e?.message || raw;
  } catch { /* corps non JSON */ }
  return String(msg).replace(/\s+/g, ' ').slice(0, 300);
}

function explain(p, status, msg) {
  const k = p.pre.keyVar;
  if (/api key|api_key|invalid.*key|unauthenticated|permission_denied/i.test(msg) || status === 401 || status === 403) {
    return `clé refusée par ${p.pre.label}. Vérifiez ${k} dans .env (copiée en entier, sans espace ni guillemet), ou créez-en une nouvelle sur ${p.pre.keyUrl}`;
  }
  if (status === 429) {
    return /limit:\s*0|limit 0/i.test(msg)
      ? `le modèle ${p.model} n'a pas de quota gratuit pour ce projet. Laissez NPC_MODEL vide dans .env pour un choix automatique`
      : `limite gratuite atteinte chez ${p.pre.label} (trop de messages par minute ou par jour). Attendez une minute`;
  }
  if (status === 404 || /not found|does not exist|unknown model/i.test(msg)) return `modèle ${p.model} introuvable. Laissez NPC_MODEL vide dans .env pour un choix automatique`;
  if (status >= 500) return `${p.pre.label} est indisponible pour le moment (${status})`;
  return `${p.pre.label} a refusé la requête (${status})`;
}

class ProviderError extends Error {
  constructor(p, status, detail) {
    super(`${explain(p, status, detail)}. Détail : ${detail}`);
    this.status = status; this.detail = detail; this.hint = explain(p, status, detail);
    this.auth = /^clé refusée/.test(this.hint);
  }
}

// au démarrage : liste des modèles, puis un message d'essai très court
async function check(p, auto) {
  const tag = `[PNJ IA] ${p.pre.label}`;
  try {
    const ids = await listModels(p);
    if (auto) {
      const found = p.pre.prefer.find((m) => ids.includes(m))
        || (p.kind === 'ollama' ? ids.find((id) => p.pre.prefer.some((m) => id.startsWith(m))) || ids[0]
          : ids.find((id) => p.pre.match.test(id) && !/image|tts|audio|embed|live|native/.test(id)));
      if (found) p.model = found;
      else if (p.kind === 'ollama') throw new Error("aucun modèle installé dans Ollama. Lancez d'abord : ollama pull qwen3");
    } else if (ids.length && !ids.includes(p.model)) {
      console.warn(`${tag} : ⚠ le modèle ${p.model} (NPC_MODEL) n'est pas dans la liste des modèles disponibles.`);
    }
    const res = await complete(p, { messages: [{ role: 'user', content: 'Réponds seulement : OK' }], max_tokens: 400 });
    const text = res.choices?.[0]?.message?.content;
    p.ok = true; p.problem = '';
    console.log(`${tag} : ✓ prêt avec le modèle ${p.model}${p.native ? ' (API Gemini native)' : ''}${text ? '' : ' (réponse d’essai vide, à surveiller)'}`);
  } catch (e) {
    p.ok = false; p.auth = e instanceof ProviderError && e.auth;
    p.problem = e instanceof ProviderError ? e.hint : e.name === 'TimeoutError' ? 'pas de réponse (connexion Internet ou pare-feu ?)' : e.cause?.code === 'ECONNREFUSED' && p.kind === 'ollama' ? "Ollama n'est pas lancé sur cet ordinateur (ouvrez l'application Ollama)" : e.message;
    console.warn(`${tag} : ✗ ${e instanceof ProviderError ? e.message : p.problem}`);
    if (e instanceof ProviderError && e.auth) console.warn(`${tag} : les visiteurs utiliseront leurs dialogues écrits tant que la clé ne marche pas (redémarrez le serveur après correction).`);
  }
}

// liste des modèles ; pour Gemini, si la clé est refusée par l'API compatible OpenAI
// (cas signalé avec certaines clés « AQ. »), on essaie l'API Gemini native avec la même clé
async function listModels(p) {
  if (p.native) return nativeModels(p);
  const r = await fetch(`${p.base}/models`, { headers: { Authorization: `Bearer ${p.key}` }, signal: AbortSignal.timeout(10_000) });
  if (r.ok) return ((await r.json()).data || []).map((m) => String(m.id).replace(/^models\//, ''));
  const err = new ProviderError(p, r.status, await readError(r));
  if (p.kind === 'gemini' && err.auth) {
    try { const ids = await nativeModels(p); p.native = true; console.log('[PNJ IA] Google Gemini : clé refusée en mode compatible OpenAI mais acceptée par l’API native, on utilise celle-ci.'); return ids; } catch { /* même refus : on garde la première erreur */ }
  }
  throw err;
}

const NATIVE = (process.env.GEMINI_NATIVE_URL || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/$/, '');
async function nativeModels(p) {
  const r = await fetch(`${NATIVE}/models?pageSize=1000`, { headers: { 'x-goog-api-key': p.key }, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new ProviderError(p, r.status, await readError(r));
  return ((await r.json()).models || []).filter((m) => !m.supportedGenerationMethods || m.supportedGenerationMethods.includes('generateContent')).map((m) => String(m.name).replace(/^models\//, ''));
}

// traduit une requête Chat Completions en requête Gemini native (generateContent), et la réponse en retour
async function nativeComplete(p, body, effort) {
  const names = {}; const contents = []; let system = '';
  const push = (role, part) => { const last = contents.at(-1); if (last?.role === role) last.parts.push(part); else contents.push({ role, parts: [part] }); };
  for (const m of body.messages) {
    if (m.role === 'system') system += (system ? '\n\n' : '') + m.content;
    else if (m.role === 'user') push('user', { text: m.content });
    else if (m.role === 'assistant') {
      if (m.content) push('model', { text: m.content });
      for (const c of m.tool_calls || []) { names[c.id] = c.function.name; push('model', c._part || { functionCall: { name: c.function.name, args: JSON.parse(c.function.arguments || '{}') } }); }
    } else if (m.role === 'tool') push('user', { functionResponse: { name: names[m.tool_call_id] || 'outil', response: { result: m.content } } });
  }
  const req = {
    contents,
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    ...(body.tools?.length ? { tools: [{ functionDeclarations: body.tools.map((t) => ({ name: t.function.name, description: t.function.description, parametersJsonSchema: t.function.parameters })) }], toolConfig: { functionCallingConfig: { mode: body.tool_choice === 'none' ? 'NONE' : 'AUTO' } } } : {}),
    generationConfig: { maxOutputTokens: body.max_tokens, ...(body.temperature != null ? { temperature: body.temperature } : {}), ...(effort ? { thinkingConfig: { thinkingLevel: effort } } : {}) },
  };
  const r = await fetch(`${NATIVE}/models/${encodeURIComponent(p.model)}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': p.key }, body: JSON.stringify(req), signal: AbortSignal.timeout(40_000),
  });
  if (!r.ok) return { error: { status: r.status, detail: await readError(r) } };
  const cand = (await r.json()).candidates?.[0] || {};
  const parts = cand.content?.parts || [];
  const text = parts.filter((x) => x.text && !x.thought).map((x) => x.text).join('').trim();
  const calls = parts.filter((x) => x.functionCall).map((x, i) => ({ id: `appel_${Date.now()}_${i}`, type: 'function', function: { name: x.functionCall.name, arguments: JSON.stringify(x.functionCall.args || {}) }, _part: x }));
  return { choices: [{ message: { role: 'assistant', content: text || null, ...(calls.length ? { tool_calls: calls } : {}) }, finish_reason: cand.finishReason === 'MAX_TOKENS' ? 'length' : calls.length ? 'tool_calls' : 'stop' }] };
}

async function complete(p, body) {
  if (p.native) {
    const effort = p.noEffort ? null : p.pre.effort(p.model);
    const res = await nativeComplete(p, body, effort);
    if (!res.error) return res;
    if (res.error.status === 400 && effort && /thinking|reasoning/i.test(res.error.detail)) { p.noEffort = true; return complete(p, body); }
    throw new ProviderError(p, res.error.status, res.error.detail);
  }
  const effort = p.noEffort ? null : p.pre.effort(p.model);
  const payload = { model: p.model, ...body, ...(effort ? { reasoning_effort: effort } : {}) };
  const r = await fetch(`${p.base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(40_000),
  });
  if (!r.ok) {
    const detail = await readError(r);
    // certains modèles n'acceptent pas reasoning_effort : on retire le réglage et on réessaie une fois
    if (r.status === 400 && effort && /reasoning|thinking/i.test(detail)) { p.noEffort = true; return complete(p, body); }
    throw new ProviderError(p, r.status, detail);
  }
  return r.json();
}

const clean = (t) => (typeof t === 'string' ? t.replace(/<think>[\s\S]*?<\/think>/g, '').replace(/[*_#`]+/g, '').trim() : '');

// un tour de conversation : le modèle peut appeler les outils du musée, puis répond
export async function openaiTurn(p, { system, defs, messages, runTool }) {
  await p.ready;
  const base = [{ role: 'system', content: system.join('\n\n') }, ...messages];
  const tools = p.noTools ? [] : defs.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.inputSchema } }));
  let msgs = base, reply = '';
  for (let step = 0; step < 4; step++) {
    const last = step === 3; // dernier tour : on exige une réponse, sans outil
    let res;
    try {
      res = await complete(p, { messages: msgs, max_tokens: 1500, temperature: 0.8, ...(tools.length ? { tools, tool_choice: last ? 'none' : 'auto' } : {}) });
    } catch (e) {
      // petit modèle qui refuse les outils : on repart de zéro, sans outils, pour la suite
      if (e.status === 400 && tools.length && /tool|function/i.test(e.detail || '')) {
        console.warn(`[PNJ IA] ${p.model} refuse les outils, on continue sans : ${e.detail}`);
        p.noTools = true; tools.length = 0; msgs = base; continue;
      }
      throw e;
    }
    const choice = res.choices?.[0] || {};
    const m = choice.message || {};
    const text = clean(m.content);
    if (text) reply = text;
    const calls = m.tool_calls || [];
    if (!calls.length || last) {
      if (!reply && choice.finish_reason === 'length') console.warn(`[PNJ IA] réponse coupée (finish_reason=length) avec ${p.model}`);
      break;
    }
    // on renvoie les appels tels quels (Gemini 3 y joint une « signature de pensée » à conserver)
    msgs = [...msgs, { role: 'assistant', content: m.content || null, tool_calls: calls }];
    for (const call of calls) {
      let args = {};
      try { args = JSON.parse(call.function?.arguments || '{}') || {}; } catch { /* arguments invalides */ }
      const r = runTool(call.function?.name, args);
      msgs.push({ role: 'tool', tool_call_id: call.id, content: r.text });
    }
  }
  return reply;
}
