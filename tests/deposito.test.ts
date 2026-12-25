import { describe, expect, it } from 'vitest';
import { PIEZA } from '../src/contenido/piezas';
import { CANTIDADES, INICIAL, PRESETS, faltaPara, nivelDe, presetDe, sanear, type Ajustes } from '../src/caminar/ajustes';
import { MEJORAS, SALAS, TURNOS, muebleDe, salaPara, turnoLibre } from '../src/caminar/contenido';
import { LOGROS, SIN_CUENTAS, premiar } from '../src/caminar/logros';
import { acepta, armar, cuantasPiezas, desdeHoras, desglose, errores, lugarDe, lugaresDe, notaTurno, puntosFinales, puntosPieza, rango, RANGOS } from '../src/caminar/reglas';
import { MEDIDAS, type PartidaDeposito, type Resultado } from '../src/caminar/tipos';

const LADOS = ['no', 'algunos', 'todos'] as const;
const semilla = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const huella = (m: { tipo: keyof typeof MEDIDAS; columnas: number; giro: number; x: number; z: number }) => {
  const a = m.columnas * MEDIDAS[m.tipo].col, f = MEDIDAS[m.tipo].fondo, [w, d] = m.giro % 2 ? [f, a] : [a, f];
  return { x0: m.x - w / 2, x1: m.x + w / 2, z0: m.z - d / 2, z1: m.z + d / 2 };
};
describe('depósito: contenido', () => {
  it('cada pieza de cada turno tiene un solo lugar, se juegue como se juegue', () => {
    for (const lados of LADOS) for (const t of TURNOS) { const L = lugaresDe(salaPara(t.sala, { lados, rotulos: 'es' })); for (const id in t.piezas) expect(lugarDe(PIEZA.get(id)!, L), `${t.id} ${id} ${lados}`).toBeGreaterThanOrEqual(0); }
  });
  it('en cada sala, todo rótulo aparece en algún turno', () => {
    for (const s of SALAS) for (const l of lugaresDe(salaPara(s.id, { lados: 'no', rotulos: 'es' }))) expect(TURNOS.some((t) => t.sala === s.id && Object.keys(t.piezas).some((id) => acepta(PIEZA.get(id)!, l))), `${s.id} ${l.rotulo}`).toBe(true);
  });
  it('las salas van en orden, con dos turnos cada una y sin rastros repetidos', () => {
    expect(TURNOS.map((t) => t.sala)).toEqual(SALAS.flatMap((s) => [s.id, s.id]));
    expect(new Set(TURNOS.flatMap((t) => t.rastros.map((r) => r.id))).size).toBe(TURNOS.flatMap((t) => t.rastros).length);
  });
  it('cada hallazgo enseña un truco sobre piezas de su turno', () => {
    const todos = TURNOS.flatMap((t) => t.rastros);
    expect(new Set(todos.map((r) => r.tipo)).size).toBe(todos.length);
    for (const t of TURNOS) {
      expect(t.rastros.length, t.id).toBeGreaterThan(0); expect(t.rastros.length, t.id).toBeLessThanOrEqual(2);
      for (const r of t.rastros) {
        expect(r.piezas.length, r.id).toBeGreaterThan(0); expect(new Set(r.piezas).size, r.id).toBe(r.piezas.length);
        for (const id of r.piezas) { expect(PIEZA.has(id), `${r.id} ${id}`).toBe(true); expect(t.piezas[id], `${r.id} ${id} en ${t.id}`).toBeGreaterThan(0); }
        expect(r.texto.length, r.id).toBeGreaterThan(60); expect(r.truco.length, r.id).toBeGreaterThan(20); expect(r.truco.length, r.id).toBeLessThanOrEqual(130); expect(r.truco, r.id).not.toContain('\n');
      }
    }
  });
  it('los rótulos no se repiten dentro de una sala, en ningún idioma', () => {
    for (const s of SALAS) for (const lados of LADOS) for (const rotulos of ['es', 'latin'] as const) { const L = lugaresDe(salaPara(s.id, { lados, rotulos })).map((l) => l.rotulo); expect(new Set(L).size, `${s.id} ${lados} ${rotulos}: ${L}`).toBe(L.length); }
  });
  it('los muebles entran en la sala y sin chocarse, también con todos los pares separados', () => {
    for (const base of SALAS) for (const lados of LADOS) {
      const s = salaPara(base.id, { lados, rotulos: 'es' });
      const h = [...s.muebles.map((m) => ({ n: m.id, ...huella(m) })), ...[...s.apoyos, ...s.estanterias].map((a, i) => ({ n: 'apoyo' + i, x0: a.x - a.w / 2, x1: a.x + a.w / 2, z0: a.z - a.d / 2, z1: a.z + a.d / 2 })),
        { n: 'maniquí', x0: s.maniqui.x - 0.4, x1: s.maniqui.x + 0.4, z0: s.maniqui.z - 0.35, z1: s.maniqui.z + 0.35 }, { n: 'pizarrón', x0: s.pizarron.x - 0.65, x1: s.pizarron.x + 0.65, z0: s.pizarron.z - 0.35, z1: s.pizarron.z + 0.35 }];
      for (const m of s.muebles) expect(m.lugares.length).toBeLessThanOrEqual(m.columnas * m.filas);
      for (const a of h) {
        expect(a.x0 >= -s.ancho / 2 - 1e-6 && a.x1 <= s.ancho / 2 + 1e-6 && a.z0 >= -s.fondo / 2 - 1e-6 && a.z1 <= s.fondo / 2 + 1e-6, s.id + ' ' + a.n).toBe(true);
        for (const b of h) if (a !== b) expect(a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1, `${s.id} ${lados} ${a.n} ${b.n}`).toBe(false);
      }
      // delante de cada mueble tiene que quedar un pasillo
      for (const m of s.muebles) { const q = huella(m), [dx, dz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][m.giro].map((v) => v * 0.95); for (const a of h) if (a.n !== m.id) expect(a.x0 < q.x1 + Math.max(0, dx) && q.x0 + Math.min(0, dx) < a.x1 && a.z0 < q.z1 + Math.max(0, dz) && q.z0 + Math.min(0, dz) < a.z1, `${s.id} ${lados} pasillo ${m.id} ${a.n}`).toBe(false); }
    }
  });
  it('hay un solo escritorio del jugador por sala', () => { for (const s of SALAS) expect(s.apoyos.filter((a) => a.hub)).toHaveLength(1); });
  it('sabe en qué mueble va cada cosa', () => { expect(muebleDe('huesos', 'tibia_i')?.id).toBe('inferior'); expect(muebleDe('frio', 'tibia')).toBeUndefined(); });
});

describe('depósito: precarga', () => {
  it('en cada lugar falta exactamente lo que quedó suelto', () => {
    let k = 1;
    for (const lados of LADOS) for (const cantidad of CANTIDADES) for (const t of [...TURNOS, ...SALAS.map((s) => turnoLibre(s))]) {
      const s = salaPara(t.sala, { lados, rotulos: 'es' }), L = lugaresDe(s), a = armar(t, s, { lados, cantidad }, semilla(k++));
      expect(a.sueltas).toHaveLength(cuantasPiezas(t, cantidad));
      L.forEach((l, i) => {
        const sueltas = a.sueltas.filter((p) => acepta(p, l)).length;
        expect(a.cupos[i] - a.puestas[i].length, l.rotulo).toBe(sueltas);
        expect(a.puestas[i].length, l.rotulo).toBeGreaterThan(0);
        for (const p of a.puestas[i]) expect(acepta(p, l)).toBe(true);
      });
      expect(a.cupos.reduce((x, y) => x + y, 0)).toBe(a.sueltas.length + a.puestas.flat().length);
    }
  });
  it('con todos los pares separados aparecen los dos lados', () => {
    const a = armar(TURNOS[0], salaPara('huesos', { lados: 'todos', rotulos: 'latin' }), { lados: 'todos', cantidad: 1 }, semilla(3));
    expect(a.sueltas.some((p) => p.id === 'tibia')).toBe(true); expect(a.sueltas.some((p) => p.id === 'tibia_i')).toBe(true);
  });
});

describe('depósito: ajustes', () => {
  const con = (x: Partial<Ajustes>): Ajustes => ({ ...INICIAL, ...x });
  it('cada preset vale lo que dice', () => {
    expect((['aprender', 'facil', 'medio', 'dificil'] as const).map((k) => nivelDe(con(PRESETS[k].ajustes)))).toEqual([0, 1, 2, 3]);
    for (const k of ['aprender', 'facil', 'medio', 'dificil'] as const) expect(presetDe(con(PRESETS[k].ajustes))).toBe(k);
  });
  it('una partida a medida baja de nivel si suma una ayuda', () => {
    const d = con(PRESETS.dificil.ajustes);
    expect(nivelDe({ ...d, guia: true })).toBe(0); expect(nivelDe({ ...d, nombreMirada: true })).toBe(1); expect(nivelDe({ ...d, nombreMano: true })).toBe(2); expect(nivelDe({ ...d, rotulos: 'es' })).toBe(2);
    expect(presetDe({ ...d, rotulos: 'es' })).toBeNull(); expect(faltaPara({ ...d, rotulos: 'es' }, 3)).toEqual(['rótulos en latín']); expect(faltaPara(d, 3)).toEqual([]);
  });
  it('completa lo guardado de antes', () => { expect(sanear(undefined)).toEqual(INICIAL); expect(sanear({ cantidad: 9 }).cantidad).toBe(1); });
});

describe('depósito: resultado', () => {
  it('errores', () => {
    const L = lugaresDe(salaPara('huesos', { lados: 'algunos', rotulos: 'es' })), f = PIEZA.get('femur_d')!, i = L.findIndex((l) => l.rotulo === 'Fémur derecho');
    expect(errores([{ pieza: f, en: L[i] }, { pieza: f, en: L[i + 1] }, { pieza: f, en: null }], L).map((x) => [x.nombre, x.estaba, x.iba])).toEqual([['Fémur derecho', 'Fémur izquierdo', 'Fémur derecho'], ['Fémur derecho', 'Sin guardar', 'Fémur derecho']]);
  });
  it('la nota y los puntos son razonables', () => {
    expect(notaTurno(40, 0, 0)).toBe(10); expect(notaTurno(40, 40, 9)).toBe(4);
    // jugando toda la campaña en fácil, sin errores, alcanza para casi todas las mejoras, y con el primer turno, para una
    const turno = (t: typeof TURNOS[number]) => { let n = 0; for (let i = 1; i <= cuantasPiezas(t, 1); i++) n += puntosPieza(i); return puntosFinales(n, 0, 1); };
    const gana = TURNOS.reduce((a, t) => a + turno(t), 0), cuesta = MEJORAS.flatMap((m) => m.precios).reduce((a, b) => a + b, 0);
    expect(gana).toBeGreaterThan(cuesta * 0.7); expect(gana).toBeLessThan(cuesta * 2); expect(turno(TURNOS[0])).toBeGreaterThan(Math.min(...MEJORAS.map((m) => m.precios[0])));
  });
  it('el rango sube con el puntaje y dice cuánto falta', () => {
    expect(rango(0)).toEqual({ nombre: 'Ingresante', desde: 0, sigue: 'Cursante', hasta: 2500 }); expect(rango(2499).nombre).toBe('Ingresante'); expect(rango(2500).nombre).toBe('Cursante');
    expect(rango(9e9).sigue).toBeNull(); for (let i = 1; i < RANGOS.length; i++) expect(RANGOS[i][0]).toBeGreaterThan(RANGOS[i - 1][0]);
    expect(desdeHoras(3, 1000)).toEqual({ puntos: 1800, total: 2800 });
  });
  const partida = (): PartidaDeposito => ({ turnos: {}, mejoras: {}, puntos: 0, total: 0, rastros: [], ajustes: INICIAL, libre: false, logros: {}, cuentas: SIN_CUENTAS(), presentado: true, tutorial: true, sala: true, sabe: {}, carteles: 'principio', mapita: true });
  const res = (x: Partial<Resultado>): Resultado => ({ turno: TURNOS[0], ajustes: { ...INICIAL, ...PRESETS.medio.ajustes }, nivel: 2, meta: 'tranquilo', nota: 10, segundos: 300, guardadas: 80, total: 80, pistas: 0, rechazos: 0, rachaMax: 80, puntos: 0, antes: null, record: false, seAcabo: false, errores: [], ganados: 1, detalle: [], subio: null, rastros: [], abreSala: null, haySiguiente: true, logros: [], ...x });
  const jugar = (p: PartidaDeposito, x: Partial<Resultado>) => premiar({ r: res(x), p, bien: new Set(), usoCarro: true, sobra: 0 }, 1);
  it('el desglose suma exactamente el total, renglón por renglón', () => {
    let k = 11; const azar = (n: number) => (k = (k * 16807) % 2147483647) % n;
    for (let i = 0; i < 400; i++) {
      const piezas = azar(90); let de = 0; for (let j = 1, r = 0; j <= piezas; j++) { r = azar(9) ? r + 1 : 0; de += puntosPieza(r); }
      const lugares = azar(20), err = azar(12), puntos = Math.max(0, de + lugares * 50 - err * 20), hallazgos = azar(3), nivel = azar(4) as 0 | 1 | 2 | 3;
      const d = desglose({ piezas, dePiezas: de, rachaMax: 5, lugares, errores: err, puntos, pistas: azar(9), sobra: azar(200) / 3, nivel, hallazgos }), suma = d.renglones.filter((x) => !x.suma).reduce((a, x) => a + x.puntos, 0);
      expect(suma).toBe(d.total); expect(d.total).toBeGreaterThanOrEqual(0); expect(d.renglones.every((x) => x.puntos !== 0 || x.suma)).toBe(true);
    }
    expect(desglose({ piezas: 0, dePiezas: 0, rachaMax: 0, lugares: 0, errores: 0, puntos: 0, pistas: 0, sobra: 0, nivel: 1, hallazgos: 0 })).toEqual({ renglones: [], turno: 0, total: 0 });
  });
  it('las partidas viejas toman dónde aparece el desorden según su dificultad', () => {
    for (const k of ['aprender', 'facil', 'medio', 'dificil'] as const) { const { donde, ...viejo } = PRESETS[k].ajustes; expect(sanear(viejo)).toMatchObject({ donde }); expect(presetDe(sanear(viejo))).toBe(k); }
  });
  it('los logros no cuentan en aprender ni en fácil, ni con poquitas piezas', () => {
    const p = partida(); for (const nivel of [0, 1] as const) expect(jugar(p, { nivel })).toEqual([]);
    expect(jugar(p, { ajustes: { ...INICIAL, cantidad: 0.25 } })).toEqual([]); expect(p.cuentas.piezas).toBe(0);
  });
  it('en medio se ganan los comunes, una sola vez, y nunca los del difícil', () => {
    const p = partida(), g = jugar(p, {}); expect(g).toEqual(expect.arrayContaining(['primero', 'impecable', 'memoria', 'racha'])); expect(g.some((i) => LOGROS.find((l) => l.id === i)!.dificil)).toBe(false); expect(jugar(p, {})).toEqual([]);
  });
  it('los del difícil salen en difícil, y todos los turnos los completan', () => {
    const p = partida(); expect(jugar(p, { nivel: 3 })).toEqual(expect.arrayContaining(['ambo', 'diez']));
    for (const turno of TURNOS) jugar(p, { nivel: 3, turno }); for (const id of ['todo', 'llavero', 'nomina', 'recibida', 'catedra']) expect(p.logros[id], id).toBe(1);
  });
  it('si se acabó el tiempo no cuenta como terminado', () => { expect(jugar(partida(), { nivel: 3, seAcabo: true, guardadas: 40 })).not.toContain('ambo'); });
  it('los ids de logros son únicos', () => expect(new Set(LOGROS.map((l) => l.id)).size).toBe(LOGROS.length));
  it('resumen', () => console.log(TURNOS.map((t) => t.id + ':' + cuantasPiezas(t, 1)).join(' ')));
});
