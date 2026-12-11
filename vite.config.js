import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Site publié sur GitHub Pages dans le sous-dossier /rymcosmi.github.io/
const BASE = process.env.SITE_BASE || '/rymcosmi.github.io/';
const OLD_BROWSERS = ['chrome80', 'safari13', 'firefox78', 'edge88'];

export default defineConfig({
  base: BASE,
  plugins: [react()],
  build: { target: ['es2019', ...OLD_BROWSERS], cssTarget: OLD_BROWSERS },
  server: { port: Number(process.env.PORT) || 5173, host: '127.0.0.1' }
});
