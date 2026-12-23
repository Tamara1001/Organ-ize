// Los primeros pasos: cada uno se cumple haciendo la acción, no leyendo.
export type IdPaso = 'caminar' | 'agarrar' | 'abrir' | 'guardar' | 'cerrar' | 'cuaderno' | 'mapa' | 'empujar';
export interface Paso { id: IdPaso; titulo: string; texto(x: { mueble: string }): string; teclas: string[] }
export const PASOS: Paso[] = [
  { id: 'caminar', titulo: 'Date una vuelta', texto: () => 'Caminá hasta alguna mesa con huesos. Con Shift vas más rápido.', teclas: ['W', 'A', 'S', 'D'] },
  { id: 'agarrar', titulo: 'Agarrá una pieza', texto: () => 'Apuntale con el punto del centro. Podés llevar varias a la vez. Para soltarla, E de vuelta sin apuntar a nada, o Q.', teclas: ['E', 'Clic'] },
  { id: 'abrir', titulo: 'Abrí su cajón', texto: (x) => `${x.mueble ? `Va en el mueble «${x.mueble}». ` : ''}Seguí la flecha y leé los cartelitos.`, teclas: ['E', 'Clic'] },
  { id: 'guardar', titulo: 'Guardala', texto: () => 'Con la pieza en la mano, apuntá adentro del cajón. Si tenés más iguales, dejá apretado.', teclas: ['E', 'Clic'] },
  { id: 'cerrar', titulo: 'Cerralo', texto: () => 'Al cerrar se revisa. Si queda completo, se sella. Si te quedaron piezas en la mano, se cierra con F.', teclas: ['E', 'F'] },
  { id: 'cuaderno', titulo: 'Mirá tu cuaderno', texto: () => 'Está en tu escritorio, en el medio de la sala. Si lo tocás con una pieza en la mano, se abre en esa página. También se abre con C.', teclas: ['C'] },
  { id: 'mapa', titulo: 'Fijate en el mapa', texto: () => 'Dice qué guarda cada mueble y cuánto le falta. Está en el pizarrón, junto al escritorio.', teclas: ['M'] },
  { id: 'empujar', titulo: 'Llevate el carrito', texto: () => 'Está cerca de la puerta. Entran muchas más piezas: empujalo, y lo que agarres va directo ahí.', teclas: ['E'] },
];
