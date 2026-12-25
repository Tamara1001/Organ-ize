import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { SALAS, salaPara, TURNOS, turnoLibre } from '../src/caminar/contenido';
import { Desorden } from '../src/caminar/desorden';
import { cuantasPiezas } from '../src/caminar/reglas';
import { Jugador, despejar } from '../src/caminar/jugador';
import { MEDIDAS, type Caja } from '../src/caminar/tipos';

const caja = (x0: number, x1: number, z0: number, z1: number): Caja => ({ x0, x1, z0, z1, alto: 1 });
const andar = (j: Jugador, seg: number, cajas: Caja[] = []) => { for (let i = 0; i < seg * 60; i++) j.avanzar(1 / 60, cajas, true); };
describe('caminar', () => {
  it('W va hacia donde se mira y D a la derecha', () => {
    const j = new Jugador(); j.colocar(0, 0, 0); j.teclas.add('w'); andar(j, 1);
    expect(j.p.z).toBeLessThan(-2); expect(Math.abs(j.p.x)).toBeLessThan(0.01);
    j.colocar(0, 0, 0); j.teclas.add('d'); andar(j, 1); expect(j.p.x).toBeGreaterThan(2);
    j.colocar(0, 0, Math.PI / 2); j.teclas.add('w'); andar(j, 1); expect(j.p.x).toBeLessThan(-2);
    expect(j.frente.x).toBeCloseTo(-1);
  });
  it('no atraviesa cajas, ni solo ni con el carrito', () => {
    const muro = [caja(-3, 3, -4, -3)], j = new Jugador();
    j.colocar(0, 0, 0); j.teclas.add('w').add('shift'); andar(j, 4, muro); expect(j.p.z).toBeGreaterThan(-2.75);
    j.colocar(0, 0, 0); j.teclas.add('w'); const g = new THREE.Group(); g.position.set(0, 0, -0.92); j.carro = { grupo: g, yaw: 0, v: 0 };
    andar(j, 5, muro); expect(g.position.z).toBeGreaterThan(-2.6); expect(Math.hypot(j.p.x - g.position.x, j.p.z - g.position.z)).toBeGreaterThan(0.6);
  });
  it('despeja aunque el centro quede adentro', () => { const p = { x: 0.1, z: 0 }; despejar(p, 0.3, [caja(-1, 0.2, -1, 1)]); expect(p.x).toBeCloseTo(0.5); });
  it('el desorden no se mete en los muebles y respeta el reparto de cada turno', () => {
    for (const t of TURNOS) {
      const s = salaPara(t.sala, { lados: 'todos', rotulos: 'es' }), c = [...s.apoyos, ...s.estanterias].map((a) => caja(a.x - a.w / 2, a.x + a.w / 2, a.z - a.d / 2, a.z + a.d / 2)), l = new Desorden(s, c, [], t.reparto);
      const n = cuantasPiezas(t, 1), q = Array.from({ length: n }, (_, i) => l.poner({ w: 0.12 + (i % 5) * 0.09, d: 0.1 + (i % 3) * 0.05, h: 0.07 }));
      const muebles = s.muebles.map((m) => { const w = m.columnas * MEDIDAS[m.tipo].col, f = MEDIDAS[m.tipo].fondo; return m.giro % 2 ? caja(m.x - f / 2, m.x + f / 2, m.z - w / 2, m.z + w / 2) : caja(m.x - w / 2, m.x + w / 2, m.z - f / 2, m.z + f / 2); });
      const en = (p: { x: number; z: number }, m: Caja) => p.x > m.x0 && p.x < m.x1 && p.z > m.z0 && p.z < m.z1, bajas = q.filter((p) => p.y < 0.4);
      for (const p of q) for (const m of muebles) expect(en(p, m)).toBe(false);
      for (const p of bajas) for (const m of c) expect(en(p, m)).toBe(false);
      if (t.reparto === 'mesas') expect(bajas.length).toBeLessThan(n * 0.12); else if (t.reparto === 'suelto') expect(bajas.length).toBeGreaterThan(n * 0.5);
    }
  });
  it('con todo sobre las mesas no queda nada en el piso, ni con el doble de piezas', () => {
    for (const t of TURNOS) for (const cantidad of [1, 2]) {
      const s = salaPara(t.sala, { lados: 'todos', rotulos: 'es' }), l = new Desorden(s, [], [], 'mesas'), n = cuantasPiezas(t, cantidad), bajo = Math.min(...s.apoyos.map((a) => a.alto));
      const q = Array.from({ length: n }, (_, i) => l.poner({ w: 0.12 + (i % 5) * 0.09, d: 0.1 + (i % 3) * 0.05, h: 0.07 })); expect(q.filter((p) => p.y < bajo - 0.01).length).toBe(0);
    }
  });
  it('un turno extra solo trae piezas de su sala', () => { for (const s of SALAS) { const t = turnoLibre(s, 90); expect(cuantasPiezas(t, 1)).toBe(90); } });
});
