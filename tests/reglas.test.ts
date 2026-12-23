import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { NIVELES } from '../src/contenido/niveles';
import { PIEZA, PIEZAS } from '../src/contenido/piezas';
import { acepta, guardia, nota, revisar } from '../src/reglas/clasificar';
import { acomodar } from '../src/reglas/acomodar';

const glb = readFileSync(new URL('../public/modelos/piezas.glb', import.meta.url));
const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
const nodos = new Set(json.nodes.map((n: { name: string }) => n.name));
const p = (id: string) => PIEZA.get(id)!;

describe('contenido', () => {
  it('cada pieza tiene modelo e id único', () => {
    expect(PIEZA.size).toBe(PIEZAS.length);
    for (const x of PIEZAS) expect(nodos.has(x.espejo ?? x.id), x.id).toBe(true);
  });
  const semilla = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  const todos = [...NIVELES, ...Array.from({ length: 300 }, (_, i) => guardia(semilla(i + 1)))];
  it('todo nivel se puede resolver y ningún cajón queda vacío', () => {
    for (const n of todos) {
      expect(new Set(n.piezas).size).toBe(n.piezas.length);
      for (const id of n.piezas) expect(n.cajones.some((c) => acepta(p(id), c)), `${n.id}: ${id}`).toBe(true);
      for (const c of n.cajones) expect(n.piezas.some((id) => acepta(p(id), c)), `${n.id}: ${c.rotulo}`).toBe(true);
    }
  });
});
describe('reglas', () => {
  const n5 = NIVELES[4], dig = 2, endo = 4;
  it('el páncreas vale en digestivo y en endocrino', () => {
    expect(revisar(dig, [p('pancreas')], [], n5.cajones).mal).toEqual([]);
    expect(revisar(endo, [p('pancreas')], [], n5.cajones).mal).toEqual([]);
  });
  it('no pide una pieza que podría ir en otro cajón', () => {
    expect(revisar(endo, [p('suprarrenal')], [p('pancreas')], n5.cajones).falta).toBe(false);
    expect(revisar(endo, [p('pancreas')], [p('suprarrenal')], n5.cajones).falta).toBe(true);
  });
  it('separa bien y mal', () => {
    expect(revisar(0, [p('femur_d'), p('corazon')], [], NIVELES[0].cajones)).toEqual({ bien: ['femur_d'], mal: ['corazon'], falta: false });
  });
  it('la nota va de 4 a 10', () => { expect(nota(0, 0)).toBe(10); expect(nota(50, 9)).toBe(4); expect(nota(1, 0)).toBe(9.5); });
});
describe('acomodar', () => {
  it('nada se sale ni se encima', () => {
    const cajas = [{ w: 1.5, d: 1.1 }, { w: 0.6, d: 2.35 }, { w: 1.2, d: 1 }, { w: 0.2, d: 1.8 }, { w: 1.2, d: 1.7 }, { w: 0.5, d: 0.5 }];
    const l = acomodar(cajas, 2, 2.4);
    l.forEach((a, i) => {
      const wa = cajas[i].w * a.s, da = cajas[i].d * a.s;
      expect(Math.abs(a.x) + wa / 2).toBeLessThanOrEqual(1.001);
      expect(Math.abs(a.z) + da / 2).toBeLessThanOrEqual(1.201);
      l.forEach((b, j) => { if (j > i) expect(Math.abs(a.x - b.x) >= (wa + cajas[j].w * b.s) / 2 - 1e-6 || Math.abs(a.z - b.z) >= (da + cajas[j].d * b.s) / 2 - 1e-6).toBe(true); });
    });
  });
});
