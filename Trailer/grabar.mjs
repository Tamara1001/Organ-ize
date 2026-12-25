// Graba tomas en Trailer/tomas/<nombre>: los cuadros, y qué sonido del juego suena en cada momento.
//   node Trailer/grabar.mjs            todas          node Trailer/grabar.mjs guarda,mal     solo esas
//   IDIOMA=en ...                      el juego en inglés, en Trailer/tomas-en
//   LIMITE=360 ...                 segundos que puede tardar una toma; si se pasa o falla, se reintenta una vez con otro Chrome
//   FORMA=v ...                    el corto vertical: tomas-v.js, en Trailer/tomas-v
//   MUESTRA=6 ...                      6 cuadros por toma, para mirar        FPS=60, HILOS=3, MEMORIA=6
import { createServer } from 'vite'; import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { freemem } from 'node:os'; import { abrir, dormir } from '../herramientas/promo/chrome.mjs';
const AQUI = import.meta.dirname, FPS = +(process.env.FPS ?? 30), MUESTRA = +(process.env.MUESTRA ?? 0), SALE = join(AQUI, MUESTRA ? 'salida/muestra' : process.env.FORMA === 'v' ? 'tomas-v' : process.env.IDIOMA === 'en' ? 'tomas-en' : 'tomas'), PARADO = process.env.FORMA === 'v', W = PARADO ? 1080 : 1920, H = PARADO ? 1920 : 1080, PR = +(process.env.NITIDEZ ?? 1.5);
// IDIOMA=en graba el juego en inglés, en su propia carpeta. El corto vertical está solo en español
export const LANG = !PARADO && process.env.IDIOMA === 'en' ? 'en' : 'es', DONDE = LANG === 'en' ? 'tomas-en' : 'tomas';
export async function servidor() { const s = await createServer({ root: join(AQUI, '..'), logLevel: 'error', server: { port: 5190, strictPort: false, hmr: false, watch: { ignored: ['**'] } }, cacheDir: 'node_modules/.vite-trailer' }); await s.listen(); return { url: s.resolvedUrls.local[0].replace(/\/$/, ''), cerrar: () => s.close() }; }
const ESTILO = '#lienzo{filter:contrast(1.06) saturate(1.08)} body.sin-hud #hud,body.sin-hud #ui{visibility:hidden} body:not(.con-nota) .hd-consigna{display:none!important} #carga{display:none!important}';
export async function pagina(url, pag) {
  const c = await abrir(W, H); try { return await prepara(c, url, pag); } catch (e) { await c.cerrar(); throw e; }
}
async function prepara(c, url, pag) {
  await c.tam(W, H, 1); await c.q('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync(join(AQUI, 'reloj.js'), 'utf8') });
  const listo = async (x) => { for (let i = 0; !(await c.js(`return !!(${x})`).catch(() => false)); i++) { if (i > 400) throw new Error(pag + ' no cargó: ' + c.errores.join()); await dormir(0.15); } };
  if (pag === 'arte') { await c.ir(url + '/herramientas/promo/index.html?lang=' + LANG); await listo('window.listo'); await c.js(`await animada(${PR}, '${PARADO ? 'vertical' : 'titulo'}')`); return c; }
  await c.ir(url + '/?lang=' + LANG); await listo('window.juego');
  await c.js(`Object.defineProperty(window,'devicePixelRatio',{get:()=>${PR}}); const s=document.createElement('style'); s.textContent=${JSON.stringify(ESTILO)}; document.head.append(s); dispatchEvent(new Event('resize'));
    window.EST = await import('/Trailer/estudio.js'); window.TOM = (await import('/Trailer/${PARADO ? 'tomas-v' : 'tomas'}.js')).TOMAS; await EST.abrirDeposito(); ${pag === 'menu' ? '' : 'await EST.entrar();'}`);
  return c;
}
// el cajón revienta y aparece el logo; en el cierre, ya está todo afuera y flota
const ARTE = { titulo: (t) => `momento(${Math.min(4.69, 3.36 + t)}); const l=document.querySelector('.logo'), k=Math.min(1,Math.max(0,(${t}-.36)/.5)); l.style.scale=k<=0?0:1+Math.pow(2,-9*k)*Math.sin((k*9-.75)*2.1)*-1+${Math.max(0, t - 1) * 0.004}; ${t > 1.33 ? `cuadro(${(t - 1.33) * 0.09});` : ''}`, cierre: (t) => `document.querySelector('.logo').style.scale=1; cuadro(${0.4 + t * 0.09})` };
async function toma(c, id, T) {
  const dir = join(SALE, id); rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  const n = Math.round(T.dur * FPS), ver = MUESTRA && new Set([...Array(MUESTRA).keys()].map((i) => Math.min(n - 1, Math.round(((i + 0.35) / MUESTRA) * n)))), dt = 1 / FPS, arte = T.pag === 'arte'; let k = 0;
  if (!arte) await c.js(`E.semilla(${[...id].reduce((a, x) => a * 31 + x.charCodeAt(0), 7) | 0}); const t = TOM[${JSON.stringify(id)}]; await t.antes(); E.falla = null; E.grabar(true); for (let i = 0; i < ${Math.round((T.previa ?? 0.4) * 30)}; i++) await E.paso(1 / 30); E.t0 = E.t; E.log.length = 0; Promise.resolve(t.hace?.()).catch((x) => { E.falla = x.stack; })`);
  for (let i = 0; i < n; i++) {
    if (arte) { if (ver && !ver.has(i)) continue; await c.js(ARTE[PARADO ? 'titulo' : id](i * dt) + '; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))'); }
    else if (await c.js(`await E.paso(${dt}); return document.getElementById('lienzo').getContext('webgl2').isContextLost()`)) throw new Error('Chrome perdió la imagen 3D en el cuadro ' + i);
    if (ver && !ver.has(i)) continue;
    const r = await c.q('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true }); writeFileSync(join(dir, `c${String(k++).padStart(6, '0')}.jpg`), Buffer.from(r.data, 'base64'));
  }
  let log = [], falla = null; if (!arte) { [log, falla] = await c.js(`const r = [E.log.map(([t, m, a]) => [+(t - E.t0).toFixed(3), m, a]), E.falla]; E.grabar(false); TOM[${JSON.stringify(id)}].despues?.(); return r`); }
  writeFileSync(join(dir, 'toma.json'), JSON.stringify({ fps: FPS, w: W, h: H, total: k, patron: 'c%06d.jpg', indice: [...Array(k).keys()], cursor: [], tipos: [], toques: [], teclas: [], cajas: [], marcas: {}, sonidos: log }));
  if (falla) throw new Error(`${id}: ${falla}`);
}
/** MEMORIA=6: no empieza una toma hasta que haya 6 GB libres, para no trabar la PC. */
const memoria = async () => { const min = +(process.env.MEMORIA ?? 0); for (let i = 0; freemem() / 2 ** 30 < min; i++) { if (!(i % 30)) console.log(`espero memoria: ${(freemem() / 2 ** 30).toFixed(1)} de ${min} GB`); await dormir(10); } };
export async function grabar(cuales) {
  const s = await servidor(), t0 = Date.now(), fallas = []; let TOMAS;
  { const c = await pagina(s.url, 'menu'); TOMAS = await c.js('return Object.fromEntries(Object.entries(TOM).map(([k, t]) => [k, { dur: t.dur, pag: t.pag, previa: t.previa }]))'); await c.cerrar(); }
  const lista = cuales?.length ? cuales : Object.keys(TOMAS), grupos = {}; for (const id of lista) { if (!TOMAS[id]) throw new Error('no existe la toma ' + id); (grupos[TOMAS[id].pag] ??= []).push(id); }
  // las colas largas se parten, para que los hilos terminen parejo
  const cola = Object.entries(grupos).flatMap(([pag, ids]) => { const p = []; for (let i = 0; i < ids.length; i += 5) p.push([pag, ids.slice(i, i + 5)]); return p; }).sort((a, b) => b[1].length - a[1].length);
  const LIMITE = +(process.env.LIMITE ?? 360), conLimite = (p, s, que) => { let r; return Promise.race([p, new Promise((_, no) => { r = setTimeout(() => no(new Error(`${que}: pasó los ${s} s`)), s * 1000); })]).finally(() => clearTimeout(r)); };
  const hilo = async () => {
    for (let x; (x = cola.shift()); ) {
      const [pag, ids] = x; let c = null; const cierra = async () => { const v = c; c = null; if (v) await v.cerrar(); };
      for (const id of ids) {
        for (let vez = 1; vez <= 2; vez++) {
          await memoria(); const t = Date.now();
          try {
            c ??= await pagina(s.url, pag); await conLimite(toma(c, id, TOMAS[id]), LIMITE, id);
            if (c.errores.length) { const e = [...new Set(c.errores)].join(' | ').slice(0, 600); c.errores.length = 0; throw new Error(e); }
            console.log(`${id} ${((Date.now() - t) / 1000).toFixed(1)} s`); break;
          } catch (e) { const m = `${id}: ${e.message.slice(0, 500)}`; console.log(`${vez === 1 ? 'reintento' : 'falla'} ${m}`); if (vez === 2) fallas.push(m); await cierra(); await dormir(5); }
        }
      }
      await cierra();
    }
  };
  await Promise.all([...Array(+(process.env.HILOS ?? 3))].map(hilo)); await s.cerrar();
  console.log(`${lista.length} tomas en ${Math.round((Date.now() - t0) / 1000)} s`); if (fallas.length) console.log('FALLAS\n' + fallas.join('\n')); return !fallas.length;
}
if (process.argv[1]?.endsWith('grabar.mjs')) process.exit((await grabar(process.argv[2]?.split(',').filter(Boolean))) ? 0 : 1);
