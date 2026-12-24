// Graba la portada animada en arte/promo/portada.gif. Con el servidor de pruebas andando (npx vite --config herramientas/vite-quieto.mjs) y con ffmpeg e ImageMagick instalados:
//   node herramientas/promo/gif.mjs            el GIF entero
//   CUADROS=0,12,40 node herramientas/promo/gif.mjs   solo esos cuadros, para mirar
//   DIR_CUADROS=carpeta guarda los cuadros; con SOLO_GIF=1 arma el GIF con los que ya están, sin grabar
import { spawnSync } from 'node:child_process'; import { mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { abrir, dormir } from './chrome.mjs';
const FPS = +(process.env.FPS ?? 20), SALE = process.env.SALE ?? join(import.meta.dirname, '../../arte/promo'), DIR = process.env.DIR_CUADROS ?? mkdtempSync(join(tmpdir(), 'organ-ize-gif-')); mkdirSync(DIR, { recursive: true }); mkdirSync(SALE, { recursive: true });
if (process.env.SOLO_GIF) { armar(); process.exit(); }
const c = await abrir(1260, 1000);
setTimeout(async () => { console.log('se pasó de tiempo', c.errores); await c.cerrar(); process.exit(1); }, 1000 * (process.env.LIMITE ?? 100));
let bien = false;
try {
  await c.ir((process.env.SERVIDOR ?? 'http://localhost:5179') + '/herramientas/promo/index.html');
  for (let i = 0; !(await c.js('return !!window.listo').catch(() => false)); i++) { if (i > 300) throw new Error('la página no cargó: ' + c.errores.join()); await dormir(0.2); }
  const [w, h, dura] = await c.js("return await animada(2)"); await c.tam(w, h, 2);
  const n = Math.round(dura * FPS), lista = process.env.CUADROS?.split(',').map(Number) ?? [...Array(n).keys()];
  for (const i of lista) { await c.js(`momento(${i / FPS}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`); await c.foto(join(DIR, String(i).padStart(3, '0') + '.png')); }
  bien = !c.errores.length; console.log(lista.length, 'cuadros en', DIR, c.errores);
} catch (e) { console.log('FALLA', e.message); } finally { await c.cerrar(); }
if (bien && !process.env.CUADROS) armar();
process.exit();

function armar() {
  // la paleta sale de todos los cuadros más unos recortes del tilde verde: si no, es tan chico que se queda sin color
  const gif = join(SALE, 'portada.gif'), filtro = '[0]scale=630:500:flags=lanczos,format=rgb24,split=3[a][b][c];[c]select=between(n\\,58\\,70),crop=40:40:455:335,scale=630:500[z];[a][z]interleave=n=2[m];' +
    `[m]palettegen=max_colors=${process.env.COLORES ?? 256}:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle`;
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', FPS, '-i', join(DIR, '%03d.png'), '-filter_complex', filtro, '-loop', '0', gif], { encoding: 'utf8' });
  // lo que casi no cambia entre cuadros queda transparente, y pesa bastante menos
  const m = spawnSync('magick', [gif, '-coalesce', '-fuzz', process.env.TOLERA ?? '2%', '-layers', 'OptimizeTransparency', gif], { encoding: 'utf8' });
  console.log(r.stderr || m.stderr || gif + ' ' + (statSync(gif).size / 1048576).toFixed(2) + ' MB');
  if (!process.env.DIR_CUADROS) rmSync(DIR, { recursive: true });
}
