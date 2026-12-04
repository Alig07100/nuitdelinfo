import { defineConfig } from 'vite';
import { spawn } from 'node:child_process';

// base './' : le build fonctionne à la racine d'un domaine comme dans un sous-dossier.
// En développement, /mcp et /api sont relayés vers le serveur du musée (server/mcp-server.js),
// que `npm run dev` lance tout seul s'il ne tourne pas déjà : rien d'autre à démarrer.
const PORT = Number(process.env.PORT) || 3333;
const target = `http://127.0.0.1:${PORT}`;

function museumServer() {
  let child = null;
  return {
    name: 'serveur-du-musee',
    apply: 'serve',
    async configureServer(server) {
      if (process.env.NO_MUSEUM_SERVER) return;
      const up = await fetch(`${target}/api/state`, { signal: AbortSignal.timeout(800) }).then((r) => r.ok).catch(() => false);
      if (up) { console.log(`[musée] serveur déjà lancé sur ${target}`); return; }
      child = spawn(process.execPath, ['server/mcp-server.js'], { stdio: 'inherit', env: { ...process.env, PORT: String(PORT), MUSEE_PARENT_PID: String(process.pid) } });
      child.on('exit', (code) => { if (code) console.warn(`[musée] le serveur s'est arrêté (code ${code}) : les visiteurs IA et le MCP ne marcheront pas.`); child = null; });
      const stop = () => { child?.kill(); child = null; };
      server.httpServer?.on('close', stop);
      process.on('exit', stop);
    },
  };
}

export default defineConfig({
  base: process.env.BASE_PATH || './',
  build: { chunkSizeWarningLimit: 900 },
  plugins: [museumServer()],
  server: { proxy: { '/mcp': target, '/api': target } },
  preview: { proxy: { '/mcp': target, '/api': target } },
});
