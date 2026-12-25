import { describe, expect, it } from 'vitest';
import { celdaCarro, entraEn, Huecos, queHace, type Situacion } from '../src/caminar/manos';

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

describe('qué hacen la E y el clic', () => {
  const s = (o: Partial<Situacion>): Situacion => ({ mira: 'adentro', abierto: true, mano: false, cabe: true, empuja: false, pieza: null, entra: true, venia: null, ...o });
  it('el frente abre y cierra, haya lo que haya en la mano', () => {
    for (const mano of [true, false]) for (const empuja of [true, false]) { expect(queHace(s({ mira: 'frente', abierto: false, mano, empuja }))).toBe('abrir'); expect(queHace(s({ mira: 'frente', mano, empuja }))).toBe('cerrar'); }
  });
  it('mirando adentro nunca se cierra', () => {
    for (const mano of [true, false]) for (const pieza of [null, 'igual', 'otra'] as const) for (const entra of [true, false]) for (const venia of [null, 'sacar', 'guardar'] as const) expect(queHace(s({ mano, pieza, entra, venia }))).not.toBe('cerrar');
  });
  it('una pieza se saca y un hueco se llena', () => {
    for (const mira of ['adentro', 'bandeja'] as const) {
      expect(queHace(s({ mira, pieza: 'otra' }))).toBe('sacar'); expect(queHace(s({ mira, pieza: 'otra', mano: true }))).toBe('sacar');
      expect(queHace(s({ mira, mano: true }))).toBe(mira === 'adentro' ? 'guardar' : 'cargar'); expect(queHace(s({ mira }))).toBeNull();
    }
  });
  it('con una igual en la mano, en el cajón se guarda al lado y del carrito se saca otra', () => { expect(queHace(s({ mano: true, pieza: 'igual' }))).toBe('guardar'); expect(queHace(s({ mira: 'bandeja', mano: true, pieza: 'igual' }))).toBe('sacar'); });
  it('se pueden sacar varias seguidas sin volver a meterlas', () => {
    for (const mira of ['adentro', 'bandeja'] as const) {
      let dentro = 5, mano = 0, venia: Situacion['venia'] = null;
      for (let i = 0; i < 5; i++) { expect(queHace(s({ mira, mano: mano > 0, pieza: dentro ? 'igual' : null, venia }))).toBe('sacar'); dentro--; mano++; venia = 'sacar'; }
      expect(queHace(s({ mira, mano: true, venia }))).toBeNull();
    }
  });
  it('se pueden guardar varias seguidas mirando siempre lo mismo, y la de más no saca la última', () => {
    let mano = 4, venia: Situacion['venia'] = null;
    while (mano) { expect(queHace(s({ mano: true, pieza: venia ? 'otra' : null, venia }))).toBe('guardar'); mano--; venia = 'guardar'; }
    expect(queHace(s({ pieza: 'otra', venia }))).toBeNull(); expect(queHace(s({ mira: 'bandeja', pieza: 'otra', venia }))).toBeNull();
  });
  it('sin lugar avisa', () => { expect(queHace(s({ mano: true, entra: false }))).toBe('lleno'); expect(queHace(s({ mira: 'bandeja', mano: true, entra: false }))).toBe('lleno'); expect(queHace(s({ cabe: false, pieza: 'otra' }))).toBe('lleno'); });
  it('con las manos llenas, mirar una pieza guardada guarda si hay lugar', () => { expect(queHace(s({ mano: true, cabe: false, pieza: 'otra' }))).toBe('guardar'); });
  it('lo que está suelto siempre se agarra', () => { expect(queHace(s({ mira: 'suelta', mano: true }))).toBe('agarrar'); expect(queHace(s({ mira: 'suelta', cabe: false }))).toBe('lleno'); });
  it('el carrito se toma y se deja solo por la manija', () => { expect(queHace(s({ mira: 'manija', mano: true }))).toBe('empujar'); expect(queHace(s({ mira: 'manija', empuja: true }))).toBe('estacionar'); for (const mira of ['nada', 'bandeja'] as const) expect(queHace(s({ mira, empuja: true }))).toBeNull(); });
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
