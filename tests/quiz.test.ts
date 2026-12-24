import { describe, expect, it } from 'vitest';
import { PIEZA, PIEZAS } from '../src/contenido/piezas';
import { contar, distancia, elegir, entradaDe, INTENTOS, leer, NOMBRES, Ronda, clave, sanear, tolera, type GuardadoQuiz } from '../src/reglas/quiz';

const P = (id: string) => PIEZA.get(id)!;
const semilla = (s = 7) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const nuevo = (): GuardadoQuiz => ({ record: {}, sabe: {}, tema: 'todo', seg: 45, fotos: true });

describe('quiz: leer respuestas', () => {
  it.each(PIEZAS.map((p) => p.id))('%s: vale su nombre, sin tildes, en mayúsculas y en latín', (id) => {
    const p = P(id), n = entradaDe(id).nombre;
    for (const t of [n, n.toUpperCase(), n.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), 'el ' + n]) expect(leer(t, p).que, t).toBe('bien');
    if (!id.startsWith('pulmon')) expect(leer(entradaDe(id).f.latin, p).que).toBe('bien');
  });
  it('ninguna forma vale para dos piezas, y las parecidas no se pisan', () => {
    for (const a of NOMBRES) for (const b of NOMBRES) if (a.e !== b.e) expect(a.t === b.t, `${a.t}: ${a.e.nombre} / ${b.e.nombre}`).toBe(false);
    // «primer metacarpiano» y «primer metatarsiano» están a dos letras: gana siempre la más cercana
    for (const a of NOMBRES) for (const b of NOMBRES) if (a.e !== b.e && !a.t.startsWith('pulmon') && distancia(a.t, b.t) <= tolera(b.t.length)) expect(leer(a.t, b.e.p).que, `${a.t} / ${b.t}`).toBe('mal');
    for (const a of NOMBRES) expect(leer(a.t, a.e.p).que, a.t).toBe('bien');
  });
  it('perdona errores de tipeo y avisa', () => {
    expect(leer('calcanio', P('calcaneo'))).toMatchObject({ que: 'bien', corregida: true });
    expect(leer('escafoide', P('escafoides'))).toMatchObject({ que: 'bien', corregida: true });
    expect(leer('fémur', P('femur_d'))).toMatchObject({ que: 'bien', corregida: false });
  });
  it('acepta sinónimos', () => {
    for (const [t, id] of [['fíbula', 'perone'], ['ulna', 'cubito'], ['omóplato', 'escapula_i'], ['hueso ilíaco', 'coxal_i'], ['maxilar inferior', 'mandibula'], ['suprarrenal', 'suprarrenal'], ['vesícula', 'vesicula'], ['vértebra lumbar', 'vertebra']]) expect(leer(t, P(id)).que, t).toBe('bien');
  });
  it('lo que va bien encaminado no cuenta como error', () => {
    for (const [t, id] of [['cerebro', 'encefalo'], ['vértebra', 'vertebra'], ['vertebra', 'atlas'], ['intestino', 'intestino_grueso'], ['colon', 'intestino_grueso'], ['pulmón', 'pulmon_i']]) expect(leer(t, P(id)).que, t).toBe('casi');
    expect(leer('cerebro', P('femur_d')).que).toBe('mal');
  });
  it('lee el lado', () => {
    expect(leer('fémur derecho', P('femur_d'))).toMatchObject({ que: 'bien', lado: 'bien' });
    expect(leer('escápula derecha', P('escapula_i'))).toMatchObject({ que: 'bien', lado: 'mal' });
    expect(leer('pulmón derecho', P('pulmon_d')).que).toBe('bien');
    expect(leer('pulmon izquierdo', P('pulmon_d')).que).toBe('mal');
  });
  it('una palabra desconocida o vacía no gasta un intento', () => {
    for (const t of ['', '  ', 'derecho', 'xilofón', 'no sé']) expect(leer(t, P('radio')).que, t).toBe('nada');
    const m = leer('cúbito', P('radio')); expect(m.que === 'mal' && m.otra.ids[0]).toBe('cubito');
  });
});

describe('quiz: puntaje y ronda', () => {
  const c = { via: 'escrita' as const, queda: 1, racha: 0, errores: 0, pistas: 0, lado: false, repaso: false };
  it('escribir vale más que buscar, y nunca da menos que el mínimo', () => {
    expect(contar(c).total).toBe(150); expect(contar({ ...c, via: 'cuaderno' }).total).toBe(110);
    expect(contar({ ...c, queda: 0 }).total).toBeGreaterThan(contar({ ...c, via: 'cuaderno', queda: 0.7 }).total);
    expect(contar({ ...c, via: 'cuaderno', queda: 0, errores: 2, pistas: 3 }).total).toBe(10);
    expect(contar({ ...c, repaso: true }).total).toBe(75);
  });
  it('elige diez distintas y del tema pedido', () => {
    for (const t of ['todo', 'hueso', 'organo'] as const) {
      const ids = elegir(t, {}, semilla(3)); expect(new Set(ids.map((i) => entradaDe(i))).size).toBe(10);
      if (t !== 'todo') expect(ids.every((i) => P(i).tipo === t)).toBe(true);
    }
  });
  it('las falladas salen más que las sabidas', () => {
    let f = 0, s = 0; const a = semilla(11);
    for (let i = 0; i < 400; i++) { const ids = elegir('todo', { radio: -1, tibia: 3 }, a); if (ids.includes('radio')) f++; if (ids.includes('tibia')) s++; }
    expect(f).toBeGreaterThan(s * 2);
  });
  it('se juega entera: lo que no salió vuelve una sola vez', () => {
    const g = nuevo(), r = new Ronda({ tema: 'todo', seg: 20, fotos: true }, g, semilla(5)), primera = r.actual.id;
    expect(r.paso(21)).toBe(true); expect(r.fase).toBe('ficha'); expect(r.ultimo.porQue).toBe('tiempo'); r.siguiente();
    const segunda = r.actual.id; for (let i = 0; i < INTENTOS; i++) r.senalar(primera); expect(r.ultimo.porQue).toBe('intentos'); r.siguiente();
    let vueltas = 0;
    while (r.fase !== 'fin' && vueltas++ < 40) { expect(r.escribir(entradaDe(r.actual.id).nombre).que).toBe('bien'); r.siguiente(); }
    expect(r.resultados).toHaveLength(12); expect(r.resultados.slice(-2).map((x) => [x.id, x.repaso])).toEqual([[primera, true], [segunda, true]]);
    expect(r.aciertos).toBe(8); expect(r.puntos).toBe(r.resultados.reduce((s, x) => s + (x.cuenta?.total ?? 0), 0));
    expect(g.sabe[entradaDe(primera).ids[0]]).toBe(-1);
  });
  it('sin reloj no corre el tiempo ni suma rapidez, y tres pistas son el máximo', () => {
    const r = new Ronda({ tema: 'hueso', seg: 0, fotos: true }, nuevo(), semilla());
    expect(r.paso(999)).toBe(false); expect(r.pista()).toBeTruthy(); r.pista(); expect(r.pista()).toMatch(/Empieza con/); expect(r.pista()).toBeNull();
    r.senalar(r.actual.id); expect(r.ultimo.cuenta!.rapidez).toBe(0); expect(r.ultimo.via).toBe('cuaderno');
  });
});
