// Servidor para las pruebas automáticas: no recarga la página solo, pero al recargarla a mano trae lo último.
import idiomas from './idiomas.mjs';
export default { plugins: [idiomas()], server: { port: 5179, strictPort: true, hmr: false, watch: { ignored: ['**/Trailer/**', '**/dist/**', '**/.git/**'] } }, cacheDir: 'node_modules/.vite-quieto' };
