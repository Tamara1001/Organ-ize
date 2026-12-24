// Los primeros pasos: cada uno se cumple haciendo la acción, no leyendo.
export type IdPaso = 'caminar' | 'agarrar' | 'abrir' | 'guardar' | 'cerrar' | 'cuaderno' | 'mapa' | 'empujar';
export interface Paso { id: IdPaso; titulo: string; texto(x: { mueble: string }): string; teclas: string[] }
export const PASOS: Paso[] = [
  { id: 'caminar', titulo: 'Date una vuelta', texto: () => 'Caminá hasta alguna mesa con huesos. Con Shift vas más rápido y con Control o C te agachás.', teclas: ['W', 'A', 'S', 'D'] },
  { id: 'agarrar', titulo: 'Agarrá una pieza', texto: () => 'Apuntale con el punto del centro. Podés llevar varias a la vez. Para soltar la que tenés en la mano, Q.', teclas: ['E'] },
  { id: 'abrir', titulo: 'Abrí su cajón', texto: (x) => `${x.mueble ? `Va en el mueble «${x.mueble}». ` : ''}Seguí la flecha y leé los cartelitos.`, teclas: ['Clic', 'F'] },
  { id: 'guardar', titulo: 'Guardala', texto: () => 'Con la pieza en la mano, apuntá adentro del cajón. Con la mano vacía, en cambio, sacás. Si tenés varias iguales, dejá apretado.', teclas: ['E'] },
  { id: 'cerrar', titulo: 'Cerralo', texto: () => 'Al cerrar se revisa. Si queda completo, se sella. Igual lo podés volver a abrir cuando quieras.', teclas: ['Clic', 'F'] },
  { id: 'cuaderno', titulo: 'Mirá tu cuaderno', texto: () => 'Lo llevás siempre encima, abajo a la izquierda. Si tenés una pieza en la mano, se abre en su página.', teclas: ['Tab'] },
  { id: 'mapa', titulo: 'Fijate en el mapa', texto: () => 'Dice qué guarda cada mueble y cuánto le falta. Está en el pizarrón, junto al escritorio.', teclas: ['M'] },
  { id: 'empujar', titulo: 'Llevate el carrito', texto: () => 'Está cerca de la puerta. Mientras lo empujás, lo que agarres va directo ahí. Con F lo dejás o lo volvés a tomar.', teclas: ['Clic', 'F'] },
];
