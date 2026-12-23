// Logros del Depósito. Solo se ganan de dificultad media para arriba, y algunos únicamente en difícil.
import { PIEZA } from '../contenido/piezas';
import { SALAS, TURNOS } from './contenido';
import type { Cuentas, PartidaDeposito, Resultado } from './tipos';

export interface Contexto {
  r: Resultado; c: Cuentas; p: PartidaDeposito;
  /** Ids que quedaron bien guardadas en este turno. */
  bien: Set<string>;
  usoCarro: boolean;
  /** Segundos que sobraron, si era por tiempo. */
  sobra: number;
}
export interface Logro { id: string; nombre: string; texto: string; dificil?: boolean; gana(x: Contexto): boolean; /** Cuánto falta, para los que se juntan de a poco. */ va?(p: PartidaDeposito): [number, number] }

export const CANTIDAD_MINIMA = 0.5;
export const CARPO = ['escafoides', 'semilunar', 'piramidal', 'pisiforme', 'trapecio', 'trapezoide', 'hueso_grande', 'ganchoso'];
export const TARSO = ['calcaneo', 'astragalo', 'navicular', 'cuboides', 'cuna_medial', 'cuna_intermedia', 'cuna_lateral'];
export const CRANEO = ['frontal', 'parietal', 'temporal', 'occipital', 'esfenoides', 'etmoides', 'maxilar', 'mandibula', 'cigomatico', 'nasal', 'lagrimal', 'palatino', 'cornete', 'vomer'];
export const COLUMNA = ['atlas', 'axis', 'cervical', 'prominente', 'toracica', 'vertebra', 'sacro'];
const todas = (x: Contexto, ids: string[]) => ids.every((i) => x.bien.has(i) || x.bien.has(i + '_i') || x.bien.has(i.replace(/_d$/, '') + '_i'));
const completo = (x: Contexto) => x.r.guardadas === x.r.total && !x.r.seAcabo;
const impecable = (x: Contexto) => completo(x) && !x.r.rechazos;
const fijos = () => TURNOS.length;

export const LOGROS: Logro[] = [
  { id: 'primero', nombre: 'Ya sos de la casa', texto: 'Terminá un turno.', gana: completo },
  { id: 'impecable', nombre: 'Impecable', texto: 'Terminá un turno sin guardar nada mal.', gana: impecable },
  { id: 'memoria', nombre: 'De memoria', texto: 'Terminá un turno sin errores ni pistas.', gana: (x) => impecable(x) && !x.r.pistas },
  { id: 'racha', nombre: 'Treinta al hilo', texto: 'Guardá treinta piezas seguidas sin equivocarte.', gana: (x) => x.r.rachaMax >= 30 },
  { id: 'carpo', nombre: 'Los ocho del carpo', texto: 'Guardá bien los ocho huesos del carpo en un mismo turno.', gana: (x) => todas(x, CARPO) },
  { id: 'tarso', nombre: 'Con los pies en la tierra', texto: 'Guardá bien los siete huesos del tarso en un mismo turno.', gana: (x) => todas(x, TARSO) },
  { id: 'columna', nombre: 'De punta a punta', texto: 'Guardá la columna, del atlas al sacro, en un mismo turno.', gana: (x) => todas(x, COLUMNA) },
  { id: 'craneo', nombre: 'Rompecabezas armado', texto: 'Guardá los catorce huesos distintos del cráneo en un mismo turno.', gana: (x) => todas(x, CRANEO) },
  { id: 'sistemas', nombre: 'Todos los sistemas', texto: 'Guardá órganos de siete sistemas distintos en un mismo turno.', gana: (x) => new Set([...x.bien].flatMap((i) => PIEZA.get(i)?.sistema ?? [])).size >= 7 },
  { id: 'apulso', nombre: 'A pulso', texto: 'Terminá un turno sin usar el carrito.', gana: (x) => completo(x) && !x.usoCarro },
  { id: 'reloj', nombre: 'Le ganaste al reloj', texto: 'Por tiempo, terminá con treinta segundos de sobra.', gana: (x) => completo(x) && x.r.meta === 'tiempo' && x.sobra >= 30 },
  { id: 'puntos', nombre: 'Cinco mil', texto: 'Por puntaje, llegá a cinco mil puntos.', gana: (x) => x.r.meta === 'puntaje' && x.r.puntos >= 5000 },
  { id: 'doble', nombre: 'Doble turno', texto: 'Terminá un turno con el doble de piezas.', gana: (x) => completo(x) && x.r.ajustes.cantidad >= 2 },
  { id: 'quinientas', nombre: 'Quinientas piezas', texto: 'Guardá bien quinientas piezas en total.', gana: (x) => x.c.piezas >= 500, va: (p) => [p.cuentas.piezas, 500] },
  { id: 'dosmil', nombre: 'Dos mil piezas', texto: 'Guardá bien dos mil piezas en total.', gana: (x) => x.c.piezas >= 2000, va: (p) => [p.cuentas.piezas, 2000] },
  { id: 'perdidos', nombre: 'Objetos perdidos', texto: 'Encontrá quince cosas olvidadas.', gana: (x) => x.p.rastros.length >= 15, va: (p) => [p.rastros.length, 15] },
  { id: 'llavero', nombre: 'Llavero completo', texto: 'Terminá un turno en cada sala.', gana: (x) => x.c.salas.length >= SALAS.length, va: (p) => [p.cuentas.salas.length, SALAS.length] },
  { id: 'todo', nombre: 'El depósito es tuyo', texto: 'Terminá todos los turnos.', gana: (x) => x.c.tipos.length >= fijos(), va: (p) => [p.cuentas.tipos.length, fijos()] },

  { id: 'ambo', nombre: 'Te ganaste el ambo', texto: 'Terminá un turno.', dificil: true, gana: completo },
  { id: 'diez', nombre: 'Diez con felicitaciones', texto: 'Terminá un turno sin errores ni pistas.', dificil: true, gana: (x) => impecable(x) && !x.r.pistas && !x.r.errores.length },
  { id: 'nomina', nombre: 'Nomina anatomica', texto: 'Terminá un turno en cada sala, siempre en latín.', dificil: true, gana: (x) => new Set(x.c.dificiles.map((i) => TURNOS.find((t) => t.id === i)?.sala)).size >= SALAS.length, va: (p) => [new Set(p.cuentas.dificiles.map((i) => TURNOS.find((t) => t.id === i)?.sala)).size, SALAS.length] },
  { id: 'lados', nombre: 'Derecha del cuerpo, no tuya', texto: 'Guardá treinta piezas pares en un turno sin confundir ni un lado.', dificil: true, gana: (x) => completo(x) && !x.r.errores.length && x.r.total - x.r.errores.length >= 30 && [...x.bien].filter((i) => PIEZA.get(i)?.lado).length >= 12 },
  { id: 'guardia', nombre: 'Guardia de 24', texto: 'Terminá un turno por tiempo antes de que se acabe.', dificil: true, gana: (x) => completo(x) && x.r.meta === 'tiempo' },
  { id: 'final', nombre: 'Mesa de final', texto: 'Aprobá «La noche antes del final» con nueve o más.', dificil: true, gana: (x) => completo(x) && x.r.turno.id === 'd6' && x.r.nota >= 9 },
  { id: 'residencia', nombre: 'Residencia', texto: 'Con el doble de piezas, sacá nueve o más.', dificil: true, gana: (x) => completo(x) && x.r.ajustes.cantidad >= 2 && x.r.nota >= 9 },
  { id: 'recibida', nombre: 'Título en mano', texto: 'Terminá todos los turnos.', dificil: true, gana: (x) => x.c.dificiles.length >= fijos(), va: (p) => [p.cuentas.dificiles.length, fijos()] },
  { id: 'catedra', nombre: 'La cátedra es tuya', texto: 'Terminá todos los turnos sin un solo error.', dificil: true, gana: (x) => x.c.impecables.length >= fijos(), va: (p) => [p.cuentas.impecables.length, fijos()] },
];
export const LOGRO = new Map(LOGROS.map((l) => [l.id, l]));
export const SIN_CUENTAS = (): Cuentas => ({ piezas: 0, turnos: 0, perfectos: 0, salas: [], tipos: [], dificiles: [], impecables: [] });

/** ¿Esta partida cuenta para logros? */
export const cuenta = (r: Pick<Resultado, 'nivel' | 'ajustes'>) => r.nivel >= 2 && r.ajustes.cantidad >= CANTIDAD_MINIMA;
/** Suma el turno a las cuentas y devuelve los logros que se destraban. Cambia `x.p`. */
export function premiar(x: Omit<Contexto, 'c'>, ahora = Date.now()): string[] {
  const { r, p } = x, c = p.cuentas; if (!cuenta(r)) return [];
  const junta = (l: string[], v: string) => { if (!l.includes(v)) l.push(v); }, y: Contexto = { ...x, c };
  c.piezas += r.guardadas;
  if (completo(y)) {
    c.turnos++; junta(c.salas, r.turno.sala); if (impecable(y)) c.perfectos++;
    if (!r.turno.libre) { junta(c.tipos, r.turno.id); if (r.nivel === 3) { junta(c.dificiles, r.turno.id); if (impecable(y) && !r.errores.length) junta(c.impecables, r.turno.id); } }
  }
  const nuevos = LOGROS.filter((l) => !p.logros[l.id] && (!l.dificil || r.nivel === 3) && l.gana(y)).map((l) => l.id);
  for (const id of nuevos) p.logros[id] = ahora;
  return nuevos;
}
