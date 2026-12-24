import { describe, expect, it } from 'vitest';
import { celdaCarro, entraEn, Huecos, queHace, queMueve, type Situacion } from '../src/caminar/manos';

describe('casilleros', () => {
  it('nunca hay dos cosas en el mismo, aunque se saque del medio', () => {
    const h = new Huecos<string>(4); for (const x of ['a', 'b', 'c']) h.poner(x);
    h.sacar('a'); expect(h.poner('d')).toBe(0); expect(h.de('b')).toBe(1); expect(h.de('c')).toBe(2); expect(h.poner('e')).toBe(3); expect(h.poner('f')).toBe(-1);
    expect(new Set(h.todas).size).toBe(4);
  });
  it('mil idas y vueltas al azar sin encimar', () => {
    const h = new Huecos<number>(18); let k = 7; const azar = () => (k = (k * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1000; i++) { if (azar() < 0.55) h.poner(i); else { const t = h.todas; if (t.length) h.sacar(t[Math.floor(azar() * t.length)]); } expect(new Set(h.todas).size).toBe(h.cuantas); }
  });
  it('respeta el casillero elegido si está libre', () => { const h = new Huecos<string>(3); expect(h.poner('a', 2)).toBe(2); expect(h.poner('b', 2)).toBe(0); });
  it('la rueda pasa una vez por la mano vacía', () => {
    const h = new Huecos<string>(5); h.poner('a', 1); h.poner('b', 3);
    const v: number[] = []; let i = 1; for (let n = 0; n < 4; n++) v.push((i = h.rodar(i, 1))); expect(v).toEqual([3, -1, 1, 3]); expect(h.rodar(1, -1)).toBe(-1); expect(h.rodar(0, 1)).toBe(1);
  });
  it('la rueda no rompe con las manos vacías', () => { expect(new Huecos<string>(3).rodar(0, 1)).toBe(-1); });
});

describe('qué hace cada tecla', () => {
  const s = (o: Partial<Situacion>): Situacion => ({ mira: 'lugar', abierto: true, mano: false, cabe: true, empuja: false, hay: true, entra: true, venia: null, ...o });
  it('E: mano vacía saca, mano llena guarda', () => { expect(queHace(s({}))).toBe('sacar'); expect(queHace(s({ mano: true }))).toBe('guardar'); expect(queHace(s({ mira: 'carrito', mano: true }))).toBe('cargar'); });
  it('E: se pueden sacar varias seguidas de un cajón o del carrito sin volver a meterlas', () => {
    for (const mira of ['lugar', 'carrito'] as const) {
      let dentro = 5, mano = 0, venia: Situacion['venia'] = null;
      for (let i = 0; i < 5; i++) { expect(queHace(s({ mira, mano: mano > 0, hay: dentro > 0, venia }))).toBe('sacar'); dentro--; mano++; venia = 'sacar'; }
      expect(queHace(s({ mira, mano: true, hay: false, venia }))).toBeNull();
    }
  });
  it('E: se pueden guardar varias seguidas, y la de más no saca la última', () => {
    let mano = 4, venia: Situacion['venia'] = null;
    while (mano) { expect(queHace(s({ mano: true, venia }))).toBe('guardar'); mano--; venia = 'guardar'; }
    expect(queHace(s({ venia }))).toBeNull(); expect(queHace(s({ mira: 'carrito', venia }))).toBeNull();
  });
  it('E: sin lugar avisa', () => { expect(queHace(s({ mano: true, entra: false }))).toBe('lleno'); expect(queHace(s({ mira: 'carrito', mano: true, entra: false }))).toBe('lleno'); expect(queHace(s({ cabe: false }))).toBe('lleno'); });
  it('E: lo que está suelto siempre se agarra', () => { expect(queHace(s({ mira: 'suelta', mano: true }))).toBe('agarrar'); expect(queHace(s({ mira: 'suelta', cabe: false }))).toBe('lleno'); });
  it('E nunca suelta, abre ni empuja', () => {
    for (const mano of [true, false]) for (const empuja of [true, false]) { expect(queHace(s({ mira: 'nada', mano, empuja }))).toBeNull(); expect(queHace(s({ abierto: false, mano, empuja }))).toBeNull(); }
    expect(queHace(s({ mira: 'carrito', hay: false }))).toBeNull();
  });
  it('clic y F: siempre lo mismo, haya lo que haya en la mano', () => {
    for (const empuja of [true, false]) { expect(queMueve({ mira: 'lugar', abierto: false, empuja })).toBe('abrir'); expect(queMueve({ mira: 'lugar', abierto: true, empuja })).toBe('cerrar'); }
    expect(queMueve({ mira: 'carrito', empuja: false })).toBe('empujar'); expect(queMueve({ mira: 'carrito', empuja: true })).toBe('estacionar');
    expect(queMueve({ mira: 'nada', empuja: true })).toBe('estacionar'); expect(queMueve({ mira: 'suelta', empuja: false })).toBeNull(); expect(queMueve({ mira: 'nada', empuja: false })).toBeNull();
  });
});

describe('carrito', () => {
  it('ningún casillero se encima, con cualquier mejora', () => {
    for (const cupo of [18, 24, 30]) {
      const c = Array.from({ length: cupo }, (_, i) => celdaCarro(i, cupo));
      for (let i = 0; i < cupo; i++) { expect(Math.abs(c[i].x) + c[i].w / 2).toBeLessThan(0.29); expect(Math.abs(c[i].z) + c[i].d / 2).toBeLessThan(0.44); for (let j = 0; j < i; j++) expect(c[i].y !== c[j].y || Math.abs(c[i].x - c[j].x) > c[i].w - 1e-6 || Math.abs(c[i].z - c[j].z) > c[i].d - 1e-6).toBe(true); }
    }
  });
  it('todo entra en su casillero', () => {
    for (const cupo of [18, 24, 30]) for (const t of [{ x: 0.52, y: 0.1, z: 0.1 }, { x: 0.1, y: 0.09, z: 0.52 }, { x: 0.3, y: 0.4, z: 0.3 }, { x: 0.02, y: 0.02, z: 0.02 }]) {
      const c = celdaCarro(0, cupo), e = entraEn(t, c), [a, b] = e.giro ? [t.z, t.x] : [t.x, t.z]; expect(a * e.s).toBeLessThan(c.w); expect(b * e.s).toBeLessThan(c.d); expect(e.s).toBeLessThanOrEqual(1);
    }
  });
});
