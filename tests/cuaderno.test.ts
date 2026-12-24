import { describe, expect, it } from 'vitest';
import { ENTRADAS, filtrar, SIN_FILTRO } from '../src/interfaz/cuaderno';
import { AL_AZAR, CRITERIOS, guardia } from '../src/reglas/clasificar';
import { clave, contar, sanear } from '../src/reglas/quiz';

const semilla = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };

describe('buscar en el cuaderno', () => {
  const nombres = (f: Partial<typeof SIN_FILTRO>, guardadas: string[] = [], sala?: Set<string>) => filtrar({ ...SIN_FILTRO, ...f }, guardadas, sala).map((e) => e.nombre);
  it('sin filtros están todas', () => expect(nombres({})).toHaveLength(ENTRADAS.length));
  it('no le importan las tildes ni las mayúsculas', () => { expect(nombres({ texto: 'FEMUR' })).toContain('Fémur'); expect(nombres({ texto: 'hepar' })).toContain('Hígado'); });
  it('huesos y órganos se reparten todo', () => expect(nombres({ tipo: 'hueso' }).length + nombres({ tipo: 'organo' }).length).toBe(ENTRADAS.length));
  it('cada pieza cae en una categoría con nombre', () => expect(ENTRADAS.filter((e) => e.grupo === 'otros')).toEqual([]));
});
describe('al azar en la mesa', () => {
  it('respeta el criterio, la cantidad y los nombres', () => {
    for (const criterio of CRITERIOS) for (let s = 1; s < 60; s++) {
      const n = guardia(semilla(s), { criterio, cantidad: 8, sinNombres: true });
      expect(n.piezas.length).toBeLessThanOrEqual(8); expect(n.sinNombres).toBe(true);
      for (const c of n.cajones) expect(Object.keys(c.pide)).toEqual([criterio]);
    }
    expect(guardia(semilla(3), { ...AL_AZAR, cantidad: 16 }).piezas.length).toBeGreaterThan(12);
  });
});
describe('modos del quiz', () => {
  it('cada combinación tiene su récord y los viejos siguen valiendo', () => {
    const claves = [0, 10, 20, 30, 45].flatMap((seg) => [true, false].map((fotos) => clave({ tema: 'todo', seg, fotos })));
    expect(new Set(claves).size).toBe(10);
    expect(clave({ tema: 'hueso', seg: 45, fotos: true })).toBe('hueso-reloj'); expect(clave({ tema: 'hueso', seg: 0, fotos: true })).toBe('hueso-libre');
  });
  it('entiende lo que se guardaba antes', () => {
    expect(sanear({ record: { 'todo-reloj': 900 }, reloj: true })).toMatchObject({ seg: 45, fotos: true, record: { 'todo-reloj': 900 } });
    expect(sanear({ reloj: false }).seg).toBe(0); expect(sanear().seg).toBe(45); expect(sanear({ seg: 7 }).seg).toBe(45);
  });
  it('sin fotos el cuaderno vale más, pero menos que saberla', () => {
    const p = (o: object) => contar({ via: 'cuaderno', queda: 0, racha: 0, lado: false, repaso: false, pistas: 0, errores: 0, ...o } as Parameters<typeof contar>[0]).total;
    expect(p({ sinFotos: true })).toBeGreaterThan(p({})); expect(p({ via: 'escrita' })).toBeGreaterThan(p({ sinFotos: true }));
  });
});
