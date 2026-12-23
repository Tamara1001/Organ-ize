// Planta de una sala vista desde arriba, con los muebles donde están de verdad. La usan el mapa de turnos, el plano, el mapita y el cuaderno.
import { MEDIDAS, type DefMueble, type DefSala } from '../tipos';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** Huella del mueble y hacia dónde mira su frente. */
export function huella(m: DefMueble) {
  const a = m.columnas * MEDIDAS[m.tipo].col, b = MEDIDAS[m.tipo].fondo, g = m.giro % 2 === 1;
  return { w: g ? b : a, d: g ? a : b, fx: [0, 1, 0, -1][m.giro], fz: [1, 0, -1, 0][m.giro] };
}
export interface OpcionesPlanta {
  /** Escribe el número de cada mueble. */
  numeros?: boolean;
  /** Mueble que se pinta de rojo. */
  marca?: string;
  /** Flecha de quien juega; se mueve con `moverYo`. */
  yo?: boolean;
  /** Caja fija, para que varias salas se dibujen a la misma escala. */
  pareja?: boolean;
  clase?: string;
}
export function planta(s: DefSala, o: OpcionesPlanta = {}): string {
  const w = s.ancho / 2, f = s.fondo / 2, m = 0.6;
  const r = (x: number, z: number, a: number, b: number, c: string) => `<rect x="${x - a / 2}" y="${z - b / 2}" width="${a}" height="${b}" class="${c}"/>`;
  const muebles = s.muebles.map((q, i) => {
    const h = huella(q);
    return `<g data-mueble="${q.id}" class="mueble${q.id === o.marca ? ' marca' : ''}">${r(q.x, q.z, h.w, h.d, 'mu ' + q.tipo)}${o.numeros ? `<circle class="numero" cx="${q.x + h.fx * 1.15}" cy="${q.z + h.fz * 1.15}" r=".62"/><text x="${q.x + h.fx * 1.15}" y="${q.z + h.fz * 1.15 + 0.3}">${i + 1}</text>` : ''}</g>`;
  }).join('');
  const caja = o.pareja ? '-12.6 -8.6 25.2 18' : `${-w - m} ${-f - m} ${s.ancho + m * 2} ${s.fondo + m * 2 + 0.3}`;
  return `<svg class="hd-planta-dibujo ${o.clase ?? ''}" viewBox="${caja}" role="img" aria-label="Plano: ${esc(s.nombre)}">${r(0, 0, s.ancho, s.fondo, 'piso')}
    <path class="pared" d="M-1.1 ${f}H${-w}V${-f}H${w}V${f}H1.1"/><path class="puerta" d="M-1.1 ${f}V${f - 2.2}A2.2 2.2 0 0 1 1.1 ${f}"/>
    ${s.apoyos.map((a) => r(a.x, a.z, a.w, a.d, a.hub ? 'apoyo hub' : 'apoyo')).join('')}${s.estanterias.map((e) => r(e.x, e.z, e.w, e.d, 'estante')).join('')}${muebles}<circle class="maniqui" cx="${s.maniqui.x}" cy="${s.maniqui.z}" r=".34"/>
    ${o.yo ? '<path class="yo" d="M0 -.85L.62 .7L0 .36L-.62 .7Z"/>' : ''}</svg>`;
}
/** Pared contra la que está el mueble, para decirlo en palabras al entrar por la puerta. */
export function donde(m: DefMueble): string {
  return m.giro === 1 ? 'contra la pared izquierda' : m.giro === 3 ? 'contra la pared derecha' : m.x < -1.5 ? 'al fondo, a la izquierda' : m.x > 1.5 ? 'al fondo, a la derecha' : 'al fondo, en el centro';
}
