// Servidor para las pruebas automáticas: no se recarga solo cuando cambia un archivo.
export default { server: { port: 5179, strictPort: true, hmr: false, watch: null }, cacheDir: 'node_modules/.vite-quieto' };
