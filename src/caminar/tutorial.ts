// Los primeros pasos: cada uno se cumple haciendo la acción, no leyendo.
export type IdPaso = 'caminar' | 'agarrar' | 'abrir' | 'guardar' | 'cerrar' | 'cuaderno' | 'mapa' | 'empujar';
export interface Paso { id: IdPaso; titulo: string; texto(x: { mueble: string }): string; teclas: string[] }
export const PASOS: Paso[] = [
  { id: 'caminar', titulo: 'Date una vuelta', texto: () => 'Caminá hasta alguna mesa con huesos. Con Shift vas más rápido y con Control o C te agachás.', teclas: ['W', 'A', 'S', 'D'] },
  { id: 'agarrar', titulo: 'Agarrá una pieza', texto: () => 'Apuntale con el punto del centro: se marca justo la que vas a agarrar. Podés llevar varias a la vez. Con Q tirás al piso la que tenés en la mano.', teclas: ['E', 'Clic'] },
  { id: 'abrir', titulo: 'Abrí su cajón', texto: (x) => `${x.mueble ? `Va en el mueble «${x.mueble}». ` : ''}Seguí la flecha y leé los cartelitos.`, teclas: ['E', 'Clic'] },
  { id: 'guardar', titulo: 'Guardala', texto: () => 'Mirá adentro del cajón: se ve dónde va a quedar. Si en cambio mirás una pieza guardada, la sacás. Si tenés varias iguales, dejá apretado.', teclas: ['E', 'Clic'] },
  { id: 'cerrar', titulo: 'Cerralo', texto: () => 'Mirá el frente del cajón, la parte de afuera. Al cerrar se revisa y, si está completo, se sella. Lo podés volver a abrir cuando quieras.', teclas: ['E', 'Clic'] },
  { id: 'cuaderno', titulo: 'Mirá tu cuaderno', texto: () => 'Lo llevás siempre encima, abajo a la izquierda. Si tenés una pieza en la mano, se abre en su página.', teclas: ['Tab'] },
  { id: 'mapa', titulo: 'Fijate en el mapa', texto: () => 'Dice qué guarda cada mueble y cuánto le falta. Está en el pizarrón, junto al escritorio.', teclas: ['M'] },
  { id: 'empujar', titulo: 'Llevate el carrito', texto: () => 'Está cerca de la puerta: se toma y se deja mirando la manija. Mientras lo empujás, lo que agarres va directo ahí. Para poner o sacar cosas, mirá las bandejas.', teclas: ['E', 'Clic'] },
];
