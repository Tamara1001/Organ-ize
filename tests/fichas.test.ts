import { describe, expect, it } from 'vitest';
import { FICHAS } from '../src/contenido/fichas';
import { AMPLIADAS } from '../src/contenido/ampliadas';
import { PIEZAS } from '../src/contenido/piezas';
import { ENTRADAS } from '../src/interfaz/cuaderno';

const CAMPOS = ['latin', 'que', 'donde', 'funcion', 'reconocer', 'clinica'] as const;

describe('fichas del cuaderno', () => {
  it('cada pieza tiene ficha y no sobra ninguna', () => {
    expect(new Set(PIEZAS.map((p) => p.id)).size).toBe(PIEZAS.length);
    expect(Object.keys(FICHAS).sort()).toEqual(PIEZAS.map((p) => p.id).sort());
  });
  it.each(PIEZAS.map((p) => p.id))('%s: campos completos, largo máximo y fuentes https', (id) => {
    const f = FICHAS[id];
    for (const c of CAMPOS) {
      expect(f[c].trim(), c).not.toBe('');
      expect(f[c].length, c).toBeLessThanOrEqual(220);
    }
    expect(f.fuentes.length).toBeGreaterThanOrEqual(1);
    expect(f.fuentes.length).toBeLessThanOrEqual(3);
    for (const x of f.fuentes) {
      expect(x.titulo.trim()).not.toBe('');
      expect(x.url).toMatch(/^https:\/\//);
    }
  });
});

describe('piezas', () => {
  it('ninguna pista dice el nombre y todas son cortas', () => {
    for (const p of PIEZAS) for (const t of p.pistas) { expect(t.length, p.id).toBeLessThanOrEqual(130); expect(t.toLowerCase().includes(p.nombre.toLowerCase()), `${p.id}: ${t}`).toBe(false); }
  });
  it('todo lo que tiene lado derecho tiene su izquierdo', () => {
    for (const p of PIEZAS) if (p.lado) expect(PIEZAS.filter((q) => q.nombre === p.nombre).map((q) => q.lado).sort(), p.id).toEqual(['derecho', 'izquierdo']);
  });
});

describe('fichas ampliadas', () => {
  const MAX = { relaciones: 260, musculos: 260, irrigacion: 220, inervacion: 200, medidas: 140, noConfundir: 260 } as const;
  it('no hay ninguna de una pieza que no existe', () => {
    for (const id of Object.keys(AMPLIADAS)) expect(ENTRADAS.some((e) => e.p.id === id), id).toBe(true);
  });
  it.each(Object.keys(AMPLIADAS))('%s: textos con largo razonable y fuentes para lo que afirma', (id) => {
    const a = AMPLIADAS[id]!;
    for (const [k, n] of Object.entries(MAX)) { const t = a[k as keyof typeof MAX]; if (t !== undefined) { expect(t.trim(), k).not.toBe(''); expect(t.length, k).toBeLessThanOrEqual(n); } }
    for (const p of a.partes ?? []) { expect(p.n.trim()).not.toBe(''); expect(p.t.length).toBeLessThanOrEqual(130); }
    for (const x of a.extra ?? []) { expect(x.titulo.trim()).not.toBe(''); expect(x.texto.length).toBeLessThanOrEqual(240); }
    expect(a.fuentes.length).toBeGreaterThan(0);
    for (const f of a.fuentes) { expect(f.titulo.trim()).not.toBe(''); expect(f.url).toMatch(/^https:\/\//); expect(f.url).not.toMatch(/wikipedia/i); }
  });
});
