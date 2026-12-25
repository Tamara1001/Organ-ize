import type { PartidaDeposito } from './caminar/tipos';
import { conEfectos, conPreajuste, sanear, type OpcionesImagen } from './escena/imagen';
import type { AlAzar } from './reglas/clasificar';
import type { GuardadoQuiz } from './reglas/quiz';

export interface Partida { notas: Record<string, number>; fichas: string[]; efectos: number; musica: number; /** Sale de `imagen`: falso cuando se dibuja sin efectos. */ alta: boolean; imagen: OpcionesImagen; guardias: number; sensibilidad: number; texto: number; deposito?: PartidaDeposito; quiz?: GuardadoQuiz; azar?: AlAzar }
const CLAVE = 'organ-ize-1';
const VACIA: Omit<Partida, 'imagen'> = { notas: {}, fichas: [], efectos: 0.8, musica: 0.45, alta: true, guardias: 0, sensibilidad: 1, texto: 1 };
export function leer(): Partida {
  try { const p = { ...VACIA, notas: {}, fichas: [], ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') }, imagen = sanear(p.imagen, p.alta); return { ...p, imagen, alta: conEfectos(imagen) }; } catch { return { ...VACIA, imagen: conPreajuste('web'), notas: {}, fichas: [] }; }
}
export function guardar(p: Partida) { try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch { /* modo privado: se juega sin guardar */ } }
