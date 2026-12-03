import { defineConfig } from 'vite';

// En développement, /mcp et /api sont relayés vers le serveur MCP (npm run mcp).
const target = 'http://127.0.0.1:3333';
export default defineConfig({
  server: { proxy: { '/mcp': target, '/api': target } },
  preview: { proxy: { '/mcp': target, '/api': target } },
});
