// Saca las capturas de arte/promo/capturas con el mismo motor que filma el trailer. Las situaciones están en capturas.js.
//   node Trailer/capturas.mjs [01-camara-fria 07-quiz ...]      SALE=carpeta las deja en otro lado, IDIOMA=en las saca en inglés
import { execFileSync } from 'node:child_process'; import { mkdirSync, unlinkSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { pagina, servidor } from './grabar.mjs';
const SALE = process.env.SALE ?? join(import.meta.dirname, '../arte/promo/capturas'), pide = process.argv.slice(2); mkdirSync(SALE, { recursive: true });
const s = await servidor(), abre = async (pag) => { const c = await pagina(s.url, pag); await c.js("window.TOM = (await import('/Trailer/capturas.js')).TOMAS; document.body.classList.add('con-nota')"); return c; };
const guia = await abre('menu'), T = await guia.js('return Object.entries(TOM).map(([k, t]) => [k, t.pag, t.t])'); await guia.cerrar(); let c, va, mal = 0;
for (const [id, pag, t] of T.filter(([k]) => !pide.length || pide.includes(k)).sort((a, b) => a[1].localeCompare(b[1]))) {
  try {
    // el menú y la mesa dejan todo cambiado: cada una arranca de cero
    if (va !== pag || pag === 'menu') { await c?.cerrar(); c = await abre((va = pag)); }
    await c.js(`E.semilla(${[...id].reduce((a, x) => a * 31 + x.charCodeAt(0), 7) | 0}); const t = TOM[${JSON.stringify(id)}]; await t.antes(); E.falla = null; E.grabar(true); for (let i = 0; i < Math.round((t.previa ?? 0.4) * 30); i++) await E.paso(1 / 30); Promise.resolve(t.hace?.()).catch((x) => { E.falla = x.stack; }); for (let i = 0; i < ${Math.round(t * 30)}; i++) await E.paso(1 / 30); if (E.falla) throw new Error(E.falla)`);
    const f = join(SALE, id + '.png'); await c.foto(f); execFileSync('magick', [f, '-quality', '90', join(SALE, id + '.jpg')]); unlinkSync(f); console.log(id);
    await c.js(`E.grabar(false); TOM[${JSON.stringify(id)}].despues?.()`);
  } catch (e) { mal++; console.log('FALLA', id, e.message.slice(0, 500)); await c?.cerrar(); c = va = null; }
}
if (c?.errores.length) console.log('errores', c.errores.slice(0, 3)); await c?.cerrar(); await s.cerrar(); process.exit(mal ? 1 : 0);
