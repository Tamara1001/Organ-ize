import { defineConfig } from 'vite';
import idiomas from './herramientas/idiomas.mjs';
// base relativa: el mismo build sirve en itch.io, GitHub Pages o cualquier carpeta
export default defineConfig({ base: './', plugins: [idiomas()], server: { port: 5178, strictPort: true }, build: { chunkSizeWarningLimit: 1200 } });
