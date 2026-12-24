import type { PartidaDeposito } from './caminar/tipos';
import type { AlAzar } from './reglas/clasificar';
import type { GuardadoQuiz } from './reglas/quiz';

export interface Partida { notas: Record<string, number>; fichas: string[]; efectos: number; musica: number; alta: boolean; guardias: number; sensibilidad: number; texto: number; deposito?: PartidaDeposito; quiz?: GuardadoQuiz; azar?: AlAzar }
const CLAVE = 'organ-ize-1';
const VACIA: Partida = { notas: {}, fichas: [], efectos: 0.8, musica: 0.45, alta: true, guardias: 0, sensibilidad: 1, texto: 1 };
export function leer(): Partida {
  try { return { ...VACIA, notas: {}, fichas: [], ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') }; } catch { return { ...VACIA, notas: {}, fichas: [] }; }
}
export function guardar(p: Partida) { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch { /* modo privado: se juega sin guardar */ } }
