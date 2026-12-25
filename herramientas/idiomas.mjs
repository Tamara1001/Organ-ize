// Vite: envuelve en `t()` los textos del código que tienen traducción. Así el juego se escribe en español, sin claves ni llamadas a mano.
import { readFileSync } from 'node:fs';
import { textos } from './textos.mjs';
const DIC = 'src/idioma/en.json';
/** El código con cada texto traducible envuelto. No agrega renglones: los errores siguen marcando la línea justa. */
export function envolver(codigo, archivo, dic) {
  const cambios = [];
  for (const x of textos(codigo, archivo)) {
    if (!Object.hasOwn(dic, x.texto)) continue;
    const s = JSON.stringify(x.texto);
    if (!x.huecos?.length) { cambios.push([x.a, x.z, `__t(${s})`]); continue; }
    let a = x.a, antes = `__tt(${s},[(`;
    for (const [i, z] of x.huecos) { cambios.push([a, i, antes]); a = z; antes = '),('; }
    cambios.push([a, x.z, ')])']);
  }
  if (!cambios.length) return null;
  cambios.sort((p, q) => p[0] - q[0]);
  let r = 'import{t as __t,tt as __tt}from"/src/idioma/index.ts";', i = 0;
  // los renglones que tenía un texto largo se conservan, para no correr los de abajo
  for (const [a, z, nuevo] of cambios) { r += codigo.slice(i, a) + nuevo + '\n'.repeat(codigo.slice(a, z).split('\n').length - 1); i = z; }
  return r + codigo.slice(i);
}
export default function idiomas() {
  let dic = {};
  return {
    name: 'idiomas', enforce: 'pre',
    buildStart() { dic = JSON.parse(readFileSync(DIC, 'utf8')); },
    transform(codigo, id) {
      const f = id.replaceAll('\\', '/').split('?')[0];
      if (!/\/src\/.*\.ts$/.test(f) || f.includes('/src/idioma/')) return;
      const r = envolver(codigo, f, dic); return r ? { code: r, map: null } : undefined;
    },
  };
}
