// Fournisseurs d'IA gratuits pour les visiteurs du musée, par l'API « compatible OpenAI »
// (Chat Completions) que proposent Google Gemini, Groq et Ollama. Requêtes HTTP simples (fetch).
//
// Choix automatique selon .env (ou NPC_PROVIDER=gemini|groq|ollama|claude) :
//   GEMINI_API_KEY  → Google Gemini (clé gratuite sur https://aistudio.google.com/apikey)
//   GROQ_API_KEY    → Groq (clé gratuite sur https://console.groq.com/keys)
//   NPC_PROVIDER=ollama → Ollama sur l'ordinateur (https://ollama.com), sans clé ni Internet
//   ANTHROPIC_API_KEY → API Claude (payante, voir npc-chat.js)
// NPC_MODEL force un modèle ; sinon le premier modèle disponible de la liste ci-dessous est choisi
// au démarrage (les noms des modèles gratuits changent souvent).

const PRESETS = {
  gemini: {
    base: 'https://generativelanguage.googleapis.com/v1beta/openai',
    keyVar: 'GEMINI_API_KEY',
    prefer: ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3-flash', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'],
    match: /^gemini-.*flash/,
  },
  groq: {
    base: 'https://api.groq.com/openai/v1',
    keyVar: 'GROQ_API_KEY',
    prefer: ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile'],
    match: /gpt-oss|qwen|llama/,
  },
  ollama: {
    base: (process.env.OLLAMA_URL || 'http://127.0.0.1:11434') + '/v1',
    keyVar: null,
    prefer: ['qwen3', 'llama3.2', 'mistral', 'gemma3'],
    match: /./,
  },
};

export function pickProvider() {
  const env = process.env;
  let kind = (env.NPC_PROVIDER || '').toLowerCase();
  if (!kind) kind = env.GEMINI_API_KEY ? 'gemini' : env.GROQ_API_KEY ? 'groq' : env.ANTHROPIC_API_KEY || env.ANTHROPIC_AUTH_TOKEN ? 'claude' : '';
  if (!kind) return null;
  if (kind === 'claude') return { kind };
  const pre = PRESETS[kind];
  if (!pre) { console.warn(`NPC_PROVIDER inconnu : ${kind}`); return null; }
  const key = pre.keyVar ? env[pre.keyVar] : 'ollama';
  if (!key) { console.warn(`${pre.keyVar} manquant dans .env`); return null; }
  const p = { kind, base: (env.NPC_BASE_URL || pre.base).replace(/\/$/, ''), key, model: env.NPC_MODEL || pre.prefer[0] };
  // on vérifie au démarrage quels modèles sont vraiment disponibles avec cette clé
  p.ready = resolveModel(p, pre, !env.NPC_MODEL);
  return p;
}

async function resolveModel(p, pre, auto) {
  try {
    const r = await fetch(`${p.base}/models`, { headers: { Authorization: `Bearer ${p.key}` }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) { console.warn(`[PNJ IA] ${p.kind} : liste des modèles refusée (${r.status}). Vérifiez la clé.`); return; }
    const ids = ((await r.json()).data || []).map((m) => String(m.id).replace(/^models\//, ''));
    if (!auto) { if (!ids.includes(p.model)) console.warn(`[PNJ IA] modèle ${p.model} introuvable chez ${p.kind}`); return; }
    const found = pre.prefer.find((m) => ids.includes(m)) || (p.kind === 'ollama' ? ids.find((id) => pre.prefer.some((m) => id.startsWith(m))) || ids[0] : ids.find((id) => pre.match.test(id) && !/image|tts|audio|embed|live/.test(id)));
    if (found) p.model = found;
    console.log(`[PNJ IA] ${p.kind} : modèle ${p.model}`);
  } catch (e) {
    console.warn(`[PNJ IA] ${p.kind} injoignable (${e.message}).`);
  }
}

async function complete(p, body) {
  const r = await fetch(`${p.base}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${p.key}` },
    body: JSON.stringify({ model: p.model, ...body }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!r.ok) {
    const err = new Error(`${p.kind} ${r.status}: ${(await r.text()).slice(0, 200)}`);
    err.status = r.status; throw err;
  }
  return r.json();
}

// un tour de conversation : le modèle peut appeler les outils du musée, puis répond
export async function openaiTurn(p, { system, defs, messages, runTool }) {
  await p.ready;
  const msgs = [{ role: 'system', content: system.join('\n\n') }, ...messages];
  const tools = defs.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.inputSchema } }));
  let useTools = tools.length > 0;
  let reply = '';
  for (let step = 0; step < 5; step++) {
    let res;
    try {
      res = await complete(p, { messages: msgs, max_tokens: 600, temperature: 0.8, ...(useTools ? { tools, tool_choice: 'auto' } : {}) });
    } catch (e) {
      // certains petits modèles gratuits refusent les outils : on réessaie sans
      if (useTools && e.status === 400) { useTools = false; continue; }
      throw e;
    }
    const m = res.choices?.[0]?.message || {};
    const text = typeof m.content === 'string' ? m.content.replace(/<think>[\s\S]*?<\/think>/g, '').trim() : '';
    if (text) reply = text;
    const calls = m.tool_calls || [];
    if (!calls.length) break;
    msgs.push({ role: 'assistant', content: m.content || '', tool_calls: calls });
    for (const call of calls) {
      let args = {};
      try { args = JSON.parse(call.function?.arguments || '{}'); } catch { /* arguments invalides */ }
      const r = runTool(call.function?.name, args);
      msgs.push({ role: 'tool', tool_call_id: call.id, content: r.text });
    }
  }
  return reply;
}
