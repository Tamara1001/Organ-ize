// Servidor para las pruebas automáticas: no recarga la página solo, pero al recargarla a mano trae lo último.
export default { server: { port: 5179, strictPort: true, hmr: false, watch: { ignored: ['**/Trailer/**', '**/dist/**', '**/.git/**'] } }, cacheDir: 'node_modules/.vite-quieto' };
