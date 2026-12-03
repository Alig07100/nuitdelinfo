// Pont entre le site et le serveur MCP (server/mcp-server.js).
// Si le serveur tourne (npm run mcp), le site lui envoie sa progression et
// exécute les commandes envoyées par les outils MCP (ex. aller_au_chapitre).
// Sans serveur, le site fonctionne normalement : les appels échouent en silence.
// Adresse du serveur : VITE_MCP_URL si défini, sinon le même site (chemin relatif).
export const API = import.meta.env.VITE_MCP_URL ? import.meta.env.VITE_MCP_URL.replace(/\/?$/, '/') : '';
let online = false;
let last = null;

export function isOnline() { return online; }

export async function pushProgress(p) {
  last = p;
  try {
    const r = await fetch(`${API}api/progress`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p),
    });
    online = r.ok;
  } catch { online = false; }
}

export function startBridge(handlers) {
  const poll = async () => {
    try {
      const r = await fetch(`${API}api/commands`);
      if (!r.ok) throw new Error();
      online = true;
      const { commands = [] } = await r.json();
      for (const c of commands) {
        if (c.type === 'goto' && Number.isInteger(c.chapter)) handlers.goto(c.chapter);
      }
      if (last === null) pushProgress({ ...handlers.getProgress() });
    } catch { online = false; }
    setTimeout(poll, online ? 1500 : 8000);
  };
  poll();
}
