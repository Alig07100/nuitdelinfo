import { defineConfig } from 'vite';

// base './' : le build fonctionne à la racine d'un domaine comme dans un sous-dossier.
// En développement, /mcp et /api sont relayés vers le serveur MCP (npm run mcp), s'il tourne.
const target = 'http://127.0.0.1:3333';
export default defineConfig({
  base: process.env.BASE_PATH || './',
  build: { chunkSizeWarningLimit: 900 },
  server: { proxy: { '/mcp': target, '/api': target } },
  preview: { proxy: { '/mcp': target, '/api': target } },
});
