// Reglas puras del modo Depósito: no conocen la escena ni la interfaz.
import { PIEZA, PIEZAS, conLado, type DatosPieza } from '../contenido/piezas';
import { acepta as aceptaDef } from '../reglas/clasificar';
import { FACTOR, NOMBRE_NIVEL, PUNTOS, type Ajustes, type Nivel } from './ajustes';
import { num } from '../idioma';
import type { DefLugar, DefSala, DefTurno, Renglon, Resultado } from './tipos';

export const acepta = (d: DatosPieza, l: DefLugar) => aceptaDef(d, l);
export const lugaresDe = (s: { muebles: { lugares: DefLugar[] }[] }): DefLugar[] => s.muebles.flatMap((m) => m.lugares);
/** El lugar de una pieza, o -1 si no tiene o si podría ir en más de uno. */
export function lugarDe(p: DatosPieza, lugares: DefLugar[]): number {
  let k = -1; for (let i = 0; i < lugares.length; i++) if (acepta(p, lugares[i])) { if (k >= 0) return -1; k = i; } return k;
}

export const TOPE = 14;
/** Cuántas piezas sueltas trae el turno con esa cantidad. */
export const cuantasPiezas = (t: DefTurno, cantidad: number) => Object.values(t.piezas).reduce((a, n) => a + cuanto(n, cantidad), 0);
const cuanto = (n: number, c: number) => Math.min(TOPE, Math.max(1, Math.round(n * c)));

export interface Armado {
  sueltas: DatosPieza[];
  /** Lo que ya está guardado en cada lugar. */
  puestas: DatosPieza[][];
  /** Huecos de cada lugar: exactamente las que ya están más las que faltan. */
  cupos: number[];
}
/** Reparte el turno: qué queda tirado y qué ya está guardado. En cada lugar falta justo lo que está suelto. */
export function armar(t: DefTurno, sala: DefSala, a: Pick<Ajustes, 'lados' | 'cantidad'>, azar: () => number = Math.random): Armado {
  const lugares = lugaresDe(sala), sueltas: DatosPieza[] = [], entre = (n: number, m: number) => n + Math.floor(azar() * (m - n + 1));
  for (const [id, n] of Object.entries(t.piezas)) {
    const p = PIEZA.get(id); if (!p || lugarDe(p, lugares) < 0) continue;
    // con todos los pares separados, las que el turno trae de un solo lado se reparten entre los dos
    const par = a.lados === 'todos' && p.lado ? PIEZAS.find((q) => q.nombre === p.nombre && q !== p && !(q.id in t.piezas)) : undefined, m = cuanto(n, a.cantidad), otro = par ? Math.floor((m + entre(0, 1)) / 2) : 0;
    for (let i = 0; i < m; i++) sueltas.push(par && i < otro ? par : p);
  }
  const puestas = lugares.map((l, i) => {
    const faltan = sueltas.filter((p) => acepta(p, l)), sirven = PIEZAS.filter((p) => acepta(p, l) && lugarDe(p, lugares) === i && (a.lados === 'todos' || !p.espejo));
    if (!sirven.length) return [];
    const n = faltan.length ? entre(1, faltan.length > 9 ? 1 : 3) : entre(2, 4), deAhi = [...new Set(faltan)];
    // si el lugar junta varias piezas distintas, se muestran varias
    return Array.from({ length: n }, (_, k) => (sirven.length === 1 ? sirven[0] : (deAhi.length && k === 0 ? deAhi : sirven)[entre(0, (deAhi.length && k === 0 ? deAhi : sirven).length - 1)]));
  });
  return { sueltas, puestas, cupos: lugares.map((l, i) => puestas[i].length + sueltas.filter((p) => acepta(p, l)).length) };
}

export function notaTurno(total: number, mal: number, pistas: number): number {
  if (!total) return 10;
  return Math.max(4, Math.round((10 - (mal / total) * 14 - pistas * 0.2) * 2) / 2);
}
/** El puntaje general no baja nunca: canjear mejoras gasta los puntos disponibles, no el rango. */
export const RANGOS: [number, string][] = [[0, 'Ingresante'], [2500, 'Cursante'], [8000, 'Ayudante de segunda'], [18000, 'Ayudante de primera'], [32000, 'JTP'], [50000, 'Docente'], [80000, 'Titular de cátedra'], [120000, 'Eminencia']];
export function rango(total: number): { nombre: string; desde: number; sigue: string | null; hasta: number } {
  let i = 0; while (i + 1 < RANGOS.length && total >= RANGOS[i + 1][0]) i++;
  const s = RANGOS[i + 1]; return { nombre: RANGOS[i][1], desde: RANGOS[i][0], sigue: s?.[1] ?? null, hasta: s?.[0] ?? total };
}
/** Partidas de cuando se pagaba con horas de ayudantía: cada una vale esto, y lo ya canjeado cuenta para el rango. */
export const POR_HORA = 600;
export const desdeHoras = (horas: number, canjeado: number) => ({ puntos: horas * POR_HORA, total: horas * POR_HORA + canjeado });
/** Puntos de una pieza bien guardada, según cuántas seguidas van. */
export const puntosPieza = (racha: number) => PUNTOS.pieza + Math.min(PUNTOS.rachaMax, Math.floor(racha / 3) * PUNTOS.racha);
export const puntosFinales = (base: number, sobra: number, nivel: Nivel) => Math.max(0, Math.round((base + Math.max(0, Math.floor(sobra)) * PUNTOS.segundo) * FACTOR[nivel]));

/** Lo que pasó en el turno, para explicar el puntaje renglón por renglón. */
export interface Cuenta { piezas: number; dePiezas: number; rachaMax: number; lugares: number; errores: number; /** Lo juntado hasta el final, ya con los errores restados. */ puntos: number; pistas: number; sobra: number; nivel: Nivel; hallazgos: number }
/** De dónde salió cada punto. Los renglones suman exactamente el total. */
export function desglose(c: Cuenta): { renglones: Renglon[]; turno: number; total: number } {
  const L: Renglon[] = [], solas = c.piezas * PUNTOS.pieza, lugares = c.lugares * PUNTOS.lugar, mal = c.puntos - c.dePiezas - lugares, sobra = Math.max(0, Math.floor(c.sobra));
  const pon = (que: string, como: string, puntos: number) => { if (puntos) L.push({ que, como, puntos }); };
  pon('Piezas en su lugar', `${c.piezas} por ${PUNTOS.pieza} puntos`, solas);
  pon('Rachas', `Por guardar seguidas sin errores, hasta ${c.rachaMax}`, c.dePiezas - solas);
  pon('Lugares completos', `${c.lugares} por ${PUNTOS.lugar} puntos`, lugares);
  pon('Errores', mal === c.errores * PUNTOS.mal ? `${c.errores} por ${-PUNTOS.mal} puntos` : `${c.errores} por ${-PUNTOS.mal} puntos, sin que baje de cero`, mal);
  pon('Pistas', `${c.pistas} por ${-PUNTOS.pista} puntos`, c.pistas * PUNTOS.pista);
  pon('Tiempo de sobra', `${sobra} segundos por ${PUNTOS.segundo} puntos`, sobra * PUNTOS.segundo);
  const antes = L.reduce((a, x) => a + x.puntos, 0), turno = puntosFinales(c.puntos + c.pistas * PUNTOS.pista, c.sobra, c.nivel);
  if (L.length > 1 && turno !== antes) L.push({ que: 'Subtotal', como: '', puntos: antes, suma: 'subtotal' });
  pon(`Dificultad: ${NOMBRE_NIVEL[c.nivel].toLowerCase()}`, antes < 0 ? 'Un turno nunca resta puntos.' : `Lo de arriba vale por ${num(FACTOR[c.nivel])}`, turno - antes);
  pon('Hallazgos', `${c.hallazgos} por ${PUNTOS.rastro} puntos, solo la primera vez`, c.hallazgos * PUNTOS.rastro);
  return { renglones: L, turno, total: turno + c.hallazgos * PUNTOS.rastro };
}
export function errores(estado: { pieza: DatosPieza; en: DefLugar | null }[], lugares: DefLugar[]): Resultado['errores'] {
  return estado.filter((e) => !e.en || !acepta(e.pieza, e.en)).map((e) => ({
    id: e.pieza.id, nombre: lugares.some((l) => l.pide.lado && l.pide.nombre === e.pieza.nombre) ? conLado(e.pieza) : e.pieza.nombre,
    estaba: e.en ? e.en.rotulo : 'Sin guardar', iba: lugares.filter((l) => acepta(e.pieza, l)).map((l) => l.rotulo).join(' o '),
  }));
}
