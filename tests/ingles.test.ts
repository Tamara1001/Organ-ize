// El juego en inglés: se arma como lo arma Vite y se controla que nada quede a medias.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error herramienta en JavaScript, sin tipos
import { corto, fuentes, seLee, textos } from '../herramientas/textos.mjs';
import en from '../src/idioma/en.json';
import fichas from '../src/idioma/en-fichas.json';
import { cargarIdioma } from '../src/idioma';

const RAIZ = join(import.meta.dirname, '../src'), cuenta = (s: string, r: RegExp) => (s.match(r) ?? []).slice().sort().join();
const TODO: [string, string][] = [...Object.entries(en), ...Object.entries(fichas)];
let P: typeof import('../src/contenido/piezas'), Q: typeof import('../src/reglas/quiz'), C: typeof import('../src/caminar/contenido'), N: typeof import('../src/contenido/niveles'), K: typeof import('../src/interfaz/cuaderno');
beforeAll(async () => { await cargarIdioma('en'); P = await import('../src/contenido/piezas'); Q = await import('../src/reglas/quiz'); C = await import('../src/caminar/contenido'); N = await import('../src/contenido/niveles'); K = await import('../src/interfaz/cuaderno'); });

describe('inglés: diccionario', () => {
  it('cada traducción conserva los huecos, las etiquetas y los renglones', () => {
    const limpio = (s: string) => s.replace(/(aria-label|title|alt|placeholder)="[^"]*"/g, '$1');
    for (const [a, b] of TODO) { expect(cuenta(b, /\{\d+\}/g), a).toBe(cuenta(a, /\{\d+\}/g)); expect(cuenta(limpio(b), /<[^>]+>/g), a).toBe(cuenta(limpio(a), /<[^>]+>/g)); expect(cuenta(b, /[|*]/g), a).toBe(cuenta(a, /[|*]/g)); }
  });
  it('no queda ningún texto con tilde, eñe o signo de apertura sin traducir', () => {
    const faltan: string[] = [];
    for (const f of fuentes(RAIZ)) { const c = corto(RAIZ, f); if (/prueba|idioma\/|taller/.test(c)) continue; for (const x of textos(readFileSync(f, 'utf8'), f)) if (((seLee(x.texto) && /[áéíóúñ¿¡]/i.test(x.texto.replace(/<[^>]*>/g, ''))) || /[}>] (puntos|de|en)\b|(placeholder|aria-label|title)="[^"{]*(ñ|[áéíóú]| de | por | el | la )/.test(x.texto)) && !Object.hasOwn(en, x.texto) && !Object.hasOwn(en, '@' + x.texto) && !['Español', 'cuña'].includes(x.texto)) faltan.push(`${c}: ${x.texto.slice(0, 90)}`); }
    expect(faltan).toEqual([]);
  });
  it('las fichas en JSON están completas', () => {
    const faltan: string[] = [], ver = (x: unknown, k = ''): void => { if (/^(tipo|forma|region|cavidad|sistema|url|para|latin)$/.test(k)) return; if (typeof x === 'string') { if (/[áéíóúñ]/.test(x) && !Object.hasOwn(en, x) && !Object.hasOwn(fichas, x)) faltan.push(x.slice(0, 80)); } else if (Array.isArray(x)) x.forEach((y) => ver(y, k)); else if (x && typeof x === 'object') for (const [i, y] of Object.entries(x)) ver(y, i); };
    for (const n of ['huesos', 'organos', 'nuevas']) ver(JSON.parse(readFileSync(join(RAIZ, `contenido/mas/${n}.json`), 'utf8')));
    expect(faltan).toEqual([]);
  });
});

describe('inglés: juego', () => {
  it('las piezas tienen nombre en inglés y su latín de siempre', () => {
    const n = (id: string) => P.PIEZA.get(id)!;
    expect([n('radio').nombre, n('hueso_grande').nombre, n('peroneo')?.nombre ?? n('perone').nombre, P.conLado(n('femur_d')), P.sinLado(P.conLado(n('femur_d')))]).toEqual(['Radius', 'Capitate', 'Fibula', 'Right femur', 'Femur']);
    expect(n('femur_d').latin).toBe('Os femoris');
  });
  it('cada lugar pide una pieza que existe, en todas las salas y prácticos', () => {
    const nombres = new Set(P.PIEZAS.map((p) => p.nombre));
    for (const s of C.SALAS) for (const m of C.salaPara(s.id, { lados: 'todos', rotulos: 'castellano' } as never).muebles) for (const l of m.lugares) if (l.pide.nombre) expect(nombres.has(l.pide.nombre), l.pide.nombre).toBe(true);
    for (const x of N.NIVELES) for (const c of x.cajones) expect(P.PIEZAS.some((p) => Object.entries(c.pide).every(([k, v]) => { const y = p[k as 'nombre']; return Array.isArray(y) ? (y as string[]).includes(v as string) : y === v; })), c.rotulo).toBe(true);
  });
  it('el Quiz entiende cada nombre en inglés y en latín, y no confunde dos piezas', () => {
    for (const p of P.PIEZAS) { const e = Q.entradaDe(p.id); for (const t of [e.nombre, e.nombre.toUpperCase(), 'the ' + e.nombre]) expect(Q.leer(t, p).que, t).toBe('bien'); if (!p.id.startsWith('pulmon')) expect(Q.leer(e.f.latin, p).que, e.f.latin).toBe('bien'); }
    for (const a of Q.NOMBRES) expect(Q.leer(a.t, a.e.p).que, a.t).toBe('bien');
    for (const a of Q.NOMBRES) for (const b of Q.NOMBRES) if (a.e !== b.e) expect(a.t === b.t, `${a.t}: ${a.e.nombre} / ${b.e.nombre}`).toBe(false);
  });
  it('acepta nombres comunes, lados y respuestas a medias', () => {
    const l = (t: string, id: string) => Q.leer(t, P.PIEZA.get(id)!);
    for (const [t, id] of [['kneecap', 'rotula'], ['shoulder blade', 'escapula_i'], ['collarbone', 'clavicula'], ['hip bone', 'coxal_d'], ['tailbone', 'coccix'], ['hammer', 'martillo']]) expect(l(t, id).que, t).toBe('bien');
    expect(l('right femur', 'femur_d')).toMatchObject({ que: 'bien', lado: 'bien' }); expect(l('left femur', 'femur_d')).toMatchObject({ que: 'bien', lado: 'mal' });
    expect(l('right lung', 'pulmon_d').que).toBe('bien'); expect(l('left lung', 'pulmon_d').que).toBe('mal');
    for (const [t, id] of [['lung', 'pulmon_d'], ['intestine', 'intestino_grueso'], ['phalanx', 'falange_media_mano'], ['tooth', 'molar'], ['metacarpal', 'metacarpiano_2']]) expect(l(t, id).que, t).toBe('casi');
  });
  it('el cuaderno busca en inglés', () => {
    const b = (texto: string) => K.filtrar({ ...K.SIN_FILTRO, texto }, []).map((e) => e.nombre);
    expect(b('kidney')[0]).toMatch(/idney/); expect(b('hepar')).toContain('Liver'); expect(b('upper limb').length).toBeGreaterThan(3); expect(b('riñón')).toEqual([]);
  });
});
