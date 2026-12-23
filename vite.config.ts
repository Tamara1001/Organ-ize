import { defineConfig } from 'vite';
// base relativa: el mismo build sirve en itch.io, GitHub Pages o cualquier carpeta
export default defineConfig({ base: './', server: { port: 5178, strictPort: true }, build: { chunkSizeWarningLimit: 1200 } });
