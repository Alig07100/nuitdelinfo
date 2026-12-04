// Pont entre le site et le serveur MCP (server/mcp-server.js).
// Si le serveur tourne (npm run mcp ou npm start), le site lui envoie sa progression et
// exécute les commandes envoyées par les outils MCP : téléporter, faire parler un visiteur, ouvrir la vitrine.
// Sans serveur, le site fonctionne normalement : les appels échouent en silence.
// Adresse du serveur : VITE_MCP_URL si défini, sinon le même site (chemin relatif).
export const API = import.meta.env.VITE_MCP_URL ? import.meta.env.VITE_MCP_URL.replace(/\/?$/, '/') : '';
let online = false;
let synced = false;

export function isOnline() { return online; }

export async function pushProgress(p) {
  try {
    const r = await fetch(`${API}api/progress`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p),
    });
    online = r.ok; if (r.ok) synced = true;
  } catch { online = false; }
}

export function startBridge(handlers) {
  const poll = async () => {
    try {
      const r = await fetch(`${API}api/commands`, { cache: 'no-store' });
      if (!r.ok) throw new Error();
      online = true;
      const { commands = [] } = await r.json();
      for (const c of commands) {
        if (c.type === 'goto' && Number.isInteger(c.room)) handlers.goto(c.room);
        else if (c.type === 'say' && typeof c.name === 'string' && typeof c.text === 'string') handlers.say(c.name.slice(0, 40), c.text.slice(0, 80));
        else if (c.type === 'vitrine') handlers.vitrine();
      }
      if (!synced) handlers.sync();
    } catch { online = false; synced = false; }
    setTimeout(poll, online ? 1000 : 8000);
  };
  poll();
}
