import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const page = (p) => fileURLToPath(new URL(p, import.meta.url));

// Site publié sur GitHub Pages dans le sous-dossier /rymcosmi.github.io/
const BASE = process.env.SITE_BASE || '/rymcosmi.github.io/';
const OLD_BROWSERS = ['chrome80', 'safari13', 'firefox78', 'edge88'];

export default defineConfig({
  base: BASE,
  plugins: [react()],
  build: {
    target: ['es2019', ...OLD_BROWSERS],
    cssTarget: OLD_BROWSERS,
    chunkSizeWarningLimit: 1200,
    // deux pages : la boutique et le panel /admin/
    rolldownOptions: { input: { main: page('./index.html'), admin: page('./admin/index.html') } }
  },
  server: { port: Number(process.env.PORT) || 5173, host: '127.0.0.1' }
});
