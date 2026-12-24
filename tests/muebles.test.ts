import { describe, expect, it } from 'vitest';
import { enCelda, repartir, type Espacio } from '../src/caminar/muebles';

const CAJON: Espacio = { w: 0.854, d: 0.685, alto: 0.24, estantes: [1, 1], grosor: 0 }, HELADERA: Espacio = { w: 0.855, d: 0.62, alto: 0.786, estantes: [2, 3], grosor: 0.012 }, VITRINA: Espacio = { w: 0.966, d: 0.43, alto: 0.44, estantes: [1, 2], grosor: 0.016 };
const TAMS: Record<string, [Espacio, [number, number, number][]]> = {
  cajon: [CAJON, [[0.13, 0.07, 0.52], [0.26, 0.18, 0.35], [0.14, 0.07, 0.13], [0.04, 0.04, 0.47], [0.33, 0.07, 0.31], [0.22, 0.12, 0.27], [0.18, 0.12, 0.41]]],
  heladera: [HELADERA, [[0.35, 0.25, 0.41], [0.22, 0.24, 0.27], [0.05, 0.08, 0.39], [0.31, 0.24, 0.28], [0.17, 0.1, 0.23]]],
  vitrina: [VITRINA, [[0.25, 0.18, 0.22], [0.25, 0.14, 0.22]]],
};
describe('reparto de huecos', () => {
  for (const [nombre, [e, tams]] of Object.entries(TAMS)) it(nombre + ': da todos los huecos y ninguno se sale', () => {
    for (const [w, h, d] of tams) for (let cupo = 0; cupo <= 40; cupo++) {
      const { huecos } = repartir({ cupo, tam: { w, h, d } }, e), que = `${w}x${h}x${d} cupo ${cupo}`;
      expect(huecos.length, que).toBe(Math.max(1, cupo));
      for (const q of huecos) {
        const cruz = Math.abs(Math.sin(q.giro)) > 0.5, pw = cruz ? d : w, pd = cruz ? w : d;
        expect(Math.abs(q.x) + pw / 2, que).toBeLessThanOrEqual(e.w / 2 + 1e-6);
        expect(Math.abs(q.z) + pd / 2, que).toBeLessThanOrEqual(e.d / 2 + 1e-6);
        expect(q.y, que).toBeGreaterThanOrEqual(0);
        expect(q.y + h, que).toBeLessThanOrEqual(e.alto + 1e-6);
      }
    }
  });
  it('con el cupo del juego no hay dos huecos en el mismo lugar', () => {
    for (const [e, tams] of Object.values(TAMS)) for (const [w, h, d] of tams) for (const cupo of [4, 6, 10, 14]) {
      const { huecos } = repartir({ cupo, tam: { w, h, d } }, e);
      huecos.forEach((a, i) => huecos.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), `${w}x${h}x${d} cupo ${cupo}`).toBeGreaterThan(0.03)));
    }
  });
  it('los casilleros de los lugares mezclados no se tocan ni se salen', () => {
    for (const [e, tams] of Object.values(TAMS)) for (const [w, h, d] of tams) for (let cupo = 1; cupo <= 40; cupo++) {
      const r = repartir({ cupo, tam: { w, h, d } }, e), que = `${w}x${h}x${d} cupo ${cupo}`, base = r.centros.slice(0, r.base).map((c, i) => ({ ...c, y: r.huecos[i].y }));
      expect(r.centros.length, que).toBe(cupo);
      base.forEach((a, i) => {
        expect(Math.abs(a.x) + r.celda.w / 2, que).toBeLessThanOrEqual(e.w / 2 + 1e-6); expect(Math.abs(a.z) + r.celda.d / 2, que).toBeLessThanOrEqual(e.d / 2 + 1e-6);
        for (const b of base.slice(i + 1)) expect(a.y !== b.y || Math.abs(a.x - b.x) > r.celda.w - 1e-6 || Math.abs(a.z - b.z) > r.celda.d - 1e-6, que).toBe(true);
      });
      // una pieza de cualquier tamaño permitido queda adentro
      for (const t of [{ x: w, z: d }, { x: 0.03, z: 0.03 }]) for (let i = 0; i < cupo; i++) { const q = enCelda(r, i, t), cruz = Math.abs(Math.sin(q.giro)) > 0.5; expect(Math.abs(q.x) + ((cruz ? t.z : t.x) * q.k) / 2, que).toBeLessThanOrEqual(e.w / 2 + 1e-6); expect(Math.abs(q.z) + ((cruz ? t.x : t.z) * q.k) / 2, que).toBeLessThanOrEqual(e.d / 2 + 1e-6); expect(q.k, que).toBeGreaterThanOrEqual(0.6); expect(q.k, que).toBeLessThanOrEqual(1); }
    }
  });
  it('aguanta medidas imposibles', () => {
    for (const tam of [{ w: 3, h: 2, d: 3 }, { w: 0, h: 0, d: 0 }]) for (const q of repartir({ cupo: 9, tam }, CAJON).huecos) for (const v of [q.x, q.y, q.z, q.giro]) expect(Number.isFinite(v)).toBe(true);
  });
});
