// Acuerdo entre la Sala de ayudantes y el modo: qué se puede elegir en el cuarto y qué hay que saber para dibujarlo.
import type { OpcionesImagen } from '../../escena/imagen';
import type * as THREE from 'three';
import type { Ajustes, Preset } from '../ajustes';
import type { Toma } from '../cine';
import type { Caja, IdMejora, IdSala, PartidaDeposito } from '../tipos';

export type AccionBase =
  | { a: 'turno'; v: number } | { a: 'extra'; v: IdSala } | { a: 'libre'; v: boolean }
  | { a: 'preset'; v: Preset } | { a: 'ajuste'; k: keyof Ajustes; v: unknown }
  | { a: 'comprar'; v: IdMejora } | { a: 'hallazgo'; v: string } | { a: 'ficha'; v: string }
  | { a: 'cuaderno' } | { a: 'logros' } | { a: 'radio' } | { a: 'empezar' } | { a: 'armar' } | { a: 'salir' };
export interface EstadoBase { partida: PartidaDeposito; elegido: number; /** Sala del turno al azar, si se eligió ese. */ extra: IdSala | null; musica: boolean }
export interface ApuntadoBase {
  accion: AccionBase; d: number;
  /** Lo que dice la mira. */
  titulo: string; detalle?: string;
  /** false: se puede mirar pero no hacer (cerrado, no alcanza). */
  puede: boolean;
  /** Para el contorno. En los carteles es un marquito invisible del tamaño de lo señalado. */
  objetos: THREE.Object3D[];
}
export interface Base {
  /** Ya está agregado a la escena. */
  grupo: THREE.Group;
  /** Paredes y muebles que frenan el paso. El maniquí ya está incluido. */
  cajas: Caja[];
  ancho: number; fondo: number; inicio: { x: number; z: number; yaw: number };
  piso: 'madera';
  /** Las tomas de la primera visita. */
  recorrido: Toma[];
  /** Se cumple cuando llegaron las fotos y el maniquí. Se puede entrar antes. */
  listo: Promise<void>;
  apuntar(ray: THREE.Raycaster): ApuntadoBase | null;
  resaltar(q: ApuntadoBase | null): void;
  /** Rehace solo lo que cambió. */
  dibujar(e: EstadoBase): void;
  /** Respuesta visible al elegir o comprar. */
  toque(q: AccionBase, bien: boolean): void;
  paso(dt: number, hora: number): void;
  calidad(o: OpcionesImagen): void;
  soltar(): void;
}
