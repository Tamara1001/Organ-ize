// Genera el arte promocional en arte/promo. Con el servidor de pruebas andando (npx vite --config herramientas/vite-quieto.mjs):
//   node herramientas/promo/sacar.mjs [hero embed portada banner hero-ancho social hoja rojo color logo mascota icono]
import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { abrir, dormir } from './chrome.mjs';
const SALE = process.env.SALE ?? join(import.meta.dirname, '../../arte/promo'); mkdirSync(SALE, { recursive: true });
const PASOS = { hero: ["arte('hero',2)", 2], embed: ["arte('embed',2)", 2], portada: ["arte('portada',2)", 2], banner: ["arte('banner',2)", 1], 'hero-ancho': ["arte('hero-ancho',2)", 2], social: ["arte('social',2)", 1], hoja: ["mosaico('hoja')"], rojo: ["mosaico('rojo')"], color: ["mosaico('color')"], logo: ['logo()'], mascota: ['mascota()'], icono: ['icono()', 2] };
const NOMBRE = { hoja: 'fondo-hoja', rojo: 'fondo-rojo', color: 'fondo-color' };
const c = await abrir(1920, 1080), pide = process.argv.slice(2), lista = pide.length ? pide : Object.keys(PASOS);
// si algo se traba, el Chrome no queda dando vueltas
setTimeout(async () => { console.log('se pasó de tiempo', c.errores); await c.cerrar(); process.exit(1); }, 1000 * (process.env.LIMITE ?? 120));
try {
  await c.ir((process.env.SERVIDOR ?? 'http://localhost:5179') + '/herramientas/promo/index.html');
  for (let i = 0; !(await c.js('return !!window.listo').catch(() => false)); i++) { if (i > 300) throw new Error('la página no cargó: ' + c.errores.join()); await dormir(0.2); }
  for (const k of lista) {
    const [codigo, dpr = 1] = PASOS[k], [w, h] = await c.js(`return await ${codigo}`); await c.tam(w, h, dpr); await c.js(`cuadro(0); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`);
    await c.foto(join(SALE, (NOMBRE[k] ?? k) + '.png')); console.log(k, w * dpr + 'x' + h * dpr);
  }
  if (lista.includes('logo')) { const v = await c.js('return svgs()'); for (const [n, t] of Object.entries(v)) writeFileSync(join(SALE, n + '.svg'), t.includes('xmlns=') ? t : t.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); }
  if (c.errores.length) console.log('errores', c.errores);
} finally { await c.cerrar(); process.exit(); }
