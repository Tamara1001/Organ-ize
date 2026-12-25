// Idioma del juego. El código se escribe en español; al armarlo, `herramientas/idiomas.mjs` pasa por acá los textos que tienen traducción en `en.json`.
export type Idioma = 'es' | 'en';
const CLAVE = 'organ-ize-idioma';
let dic: Record<string, string> | null = null, actual: Idioma = 'es';

/** Lo elegido a mano; si no, el del navegador. Quien ya venía jugando en español sigue igual. */
function elegido(): Idioma {
  const pedido = new URLSearchParams(location.search).get('lang'); if (pedido === 'es' || pedido === 'en') return pedido;
  try { const g = localStorage.getItem(CLAVE); if (g === 'es' || g === 'en') return g; if (localStorage.getItem('organ-ize-1')) return 'es'; } catch { /* modo privado */ }
  return navigator.language.toLowerCase().startsWith('es') ? 'es' : 'en';
}
/** Tiene que terminar antes de importar cualquier otra parte del juego: los textos se leen al cargar cada archivo. */
export async function cargarIdioma(cual: Idioma = elegido()) {
  actual = cual; dic = null;
  if (cual === 'en') { const [a, b] = await Promise.all([import('./en.json'), import('./en-fichas.json')]); dic = { ...b.default, ...a.default }; }
}
export const idioma = () => actual;
export const ingles = () => actual === 'en';
/** Los textos ya dibujados no se rehacen: se guarda y se vuelve a abrir. */
export function cambiarIdioma(a: Idioma) {
  if (a === actual) return;
  try { localStorage.setItem(CLAVE, a); } catch { /* modo privado */ }
  const u = new URL(location.href); u.searchParams.delete('lang'); if (u.href === location.href) location.reload(); else location.href = u.href;
}
export const t = (s: string): string => dic?.[s] ?? s;
/** Con datos en el medio: «Quedan {0} piezas». */
export const tt = (s: string, v: unknown[]): string => t(s).replace(/\{(\d+)\}/g, (_, i) => String(v[+i]));
/** Palabras que además son un dato (región, forma, lado…): en el código quedan en español y se traducen recién al mostrarlas. */
export const valor = (s: string): string => dic?.['@' + s] ?? t(s);
/** `1,5` en español, `1.5` en inglés. */
export const num = (n: number) => (actual === 'en' ? String(n) : String(n).replace('.', ','));
const DATOS = new Set(['tipo', 'forma', 'region', 'cavidad', 'sistema', 'url', 'para', 'latin']);
/** Las fichas en JSON, con todo lo que se lee traducido. */
export function traducir<T>(x: T, clave = ''): T {
  if (!dic || DATOS.has(clave)) return x;
  if (typeof x === 'string') return t(x) as T;
  if (Array.isArray(x)) return x.map((y) => traducir(y, clave)) as T;
  return x && typeof x === 'object' ? (Object.fromEntries(Object.entries(x).map(([k, v]) => [k, traducir(v, k)])) as T) : x;
}
