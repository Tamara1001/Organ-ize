// Fotos sueltas de rincones de una sala, para revisar carteles y muebles sin grabar una toma.
//   node Trailer/mirar.mjs huesos salida.jpg "n,-3.6,2.5,1.4" "libre,1,1.6,2,0,1,0,50"
// pared,x,y,distancia[,campo]   (n fondo, s puerta, o izquierda, e derecha)   o   libre,px,py,pz,mx,my,mz,campo
import { mkdirSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { join } from 'node:path'; import { pagina, servidor } from './grabar.mjs';
const TURNO = { huesos: 'd1', extremos: 'e1', frio: 'd3', craneo: 'c1', aula: 'd5' };
const [sala, sale, ...puntos] = process.argv.slice(2), s = await servidor(), c = await pagina(s.url, sala), dir = join(import.meta.dirname, 'salida/mirar-' + sala); mkdirSync(dir, { recursive: true });
await c.js(`await EST.turno(${JSON.stringify(process.env.TURNO ?? TURNO[sala])}); if (${!!process.env.ORDEN}) EST.ordenada()`); const fotos = [];
for (const [i, t] of puntos.entries()) {
  const [l, ...r] = t.split(','), n = r.map(Number);
  await c.js(`const { ancho: A, fondo: F } = EST.S.dep.def, n = ${JSON.stringify(n)}, l = ${JSON.stringify(l)}; const W = { n: (x, y, z) => [x, y, -F / 2 + z], s: (x, y, z) => [-x, y, F / 2 - z], o: (x, y, z) => [-A / 2 + z, y, -x], e: (x, y, z) => [A / 2 - z, y, x] }[l]; const p = W ? { p: W(n[0], n[1], n[2]), m: W(n[0], n[1], 0), f: n[3] ?? 40 } : { p: n.slice(0, 3), m: n.slice(3, 6), f: n[6] ?? 45 }; EST.cine([p, p], 1, { pulso: 0 }); for (let i = 0; i < 4; i++) await E.paso(1 / 30)`);
  const f = join(dir, `${String(i).padStart(2, '0')}.jpg`); writeFileSync(f, Buffer.from((await c.q('Page.captureScreenshot', { format: 'jpeg', quality: 90 })).data, 'base64')); fotos.push(f);
}
const av = await c.js('return (window.avisosAtlas ?? []).join()').catch(() => ''); if (av || c.errores.length) console.log(av, c.errores.slice(0, 5).join('\n'));
await c.cerrar(); await s.cerrar(); execFileSync('magick', ['montage', ...fotos, '-tile', process.env.C ?? '3x', '-geometry', `${process.env.A ?? 620}x+4+4`, sale]); process.exit(0);
