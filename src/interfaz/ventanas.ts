// Partes de las ventanas que comparten el menú, la Mesa y el Depósito.
import { idioma } from '../idioma';
import { cambiar, conEfectos, sanear, type OpcionesImagen } from '../escena/imagen';
import { selectorTexto } from './tema';
import './imagen.css';

export interface Sonidos { efectos: number; musica: number; alta: boolean; imagen?: OpcionesImagen }
export const barra = (k: string, nombre: string, valor: number, min = 0, max = 1) =>
  `<label class="ajuste"><span>${nombre}</span><input type="range" min="${min}" max="${max}" step=".05" value="${valor}" data-o="${k}"><output>${Math.round(valor * 100)}%</output></label>`;
/** Lo que se puede ajustar en cualquier modo. */
export const comunes = (o: Sonidos) => `<h3>Sonido</h3>${barra('efectos', 'Efectos', o.efectos)}${barra('musica', 'Música', o.musica)}
  <h3>Imagen</h3>${typeof document !== 'undefined' && document.fullscreenEnabled ? `<div class="ajuste ancho"><span>Pantalla completa</span><div class="opta" role="radiogroup" aria-label="Pantalla completa">${([[0, 'No'], [1, 'Sí']] as const).map(([v, t]) => `<button role="radio" data-pantalla="${v}" aria-checked="${!!document.fullscreenElement === !!v}">${t}</button>`).join('')}</div></div>` : ''}${seccionImagen(sanear(o.imagen, o.alta))}<div class="ajuste ancho"><span>Tamaño del texto</span>${selectorTexto()}</div>`;

/** En pantalla completa el navegador deja usar Control + W sin cerrar la pestaña. */
async function pantalla(si: boolean) {
  try {
    if (!si) { if (document.fullscreenElement) await document.exitFullscreen(); return; }
    await document.documentElement.requestFullscreen(); await (navigator as { keyboard?: { lock?(k: string[]): Promise<void> } }).keyboard?.lock?.(['KeyW', 'KeyS', 'KeyD', 'KeyA', 'KeyR', 'KeyT', 'KeyN', 'Tab']);
  } catch { /* el navegador o la página que lo contiene no lo permiten */ }
}
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => { const b = (e.target as Element).closest?.<HTMLElement>('[data-pantalla]'); if (b) void pantalla(b.dataset.pantalla === '1'); });
  document.addEventListener('fullscreenchange', () => document.querySelectorAll<HTMLElement>('[data-pantalla]').forEach((b) => b.setAttribute('aria-checked', String(!!document.fullscreenElement === (b.dataset.pantalla === '1')))));
}

type Fila = [clave: keyof OpcionesImagen, nombre: string, que: string, valores: [string | number, string][]];
const SI_NO: [number, string][] = [[0, 'No'], [1, 'Sí']];
const CALIDAD: Fila = ['preajuste', 'Calidad', 'Web es la de siempre. Alta y Ultra piden una placa de video.', [['rendimiento', 'Rendimiento'], ['web', 'Web'], ['alta', 'Alta'], ['ultra', 'Ultra']]];
const DETALLES: Fila[] = [
  ['resolucion', 'Resolución', 'Más puntos, bordes más limpios. Exige mucho.', [[0, 'Baja'], [1, 'Media'], [2, 'Normal'], [3, 'Extra']]],
  ['oclusion', 'Sombras de contacto', 'Oscurecen rincones y apoyos. Exigen bastante.', [[0, 'No'], [1, 'Suaves'], [2, 'Completas']]],
  ['sombras', 'Detalle de las sombras', 'Quietas no siguen lo que se mueve. Finas exigen más.', [[0, 'Quietas'], [1, 'Normales'], [2, 'Finas'], [3, 'Muy finas']]],
  ['bordes', 'Borde de las sombras', 'Exige poco.', [[0, 'Marcado'], [1, 'Normal'], [2, 'Suave']]],
  ['lamparas', 'Lámparas con sombra', 'En el depósito, además de la luz principal. Exigen mucho.', [[0, 'Ninguna'], [1, 'Dos'], [2, 'Cuatro']]],
  ['reflejos', 'Reflejos en el piso', 'En el depósito. Dibujan la sala dos veces: exigen mucho.', SI_NO],
  ['resplandor', 'Resplandor', 'El halo de lámparas y ventanas. Exige poco.', [[0, 'No'], [1, 'Suave'], [2, 'Fuerte']]],
  ['enfoque', 'Fondo desenfocado', 'Al mirar una pieza de cerca. Exige poco.', SI_NO],
  ['aire', 'Polvo y haces de luz', 'En el depósito. Exigen poco.', SI_NO],
  ['acabado', 'Viñeta y grano', 'Bordes oscuros y textura de foto. Exigen poco.', SI_NO],
];
const fila = (o: OpcionesImagen, [k, nombre, que, valores]: Fila) => `<div class="ajuste ancho im-fila"><span>${nombre}<small>${que}</small></span><div class="opta" role="radiogroup" aria-label="${nombre}">${valores.map(([v, n]) => `<button role="radio" data-imagen="${k}" data-v="${v}" aria-checked="${o[k] === v}">${n}</button>`).join('')}</div></div>`;
const seccionImagen = (o: OpcionesImagen) => `${fila(o, CALIDAD)}<details class="im-mas" ${o.preajuste === 'medida' ? 'open' : ''}><summary><b>Elegir cada detalle</b><em class="im-medida" ${o.preajuste === 'medida' ? '' : 'hidden'}>A medida</em></summary>${DETALLES.map((f) => fila(o, f)).join('')}</details>`;
/** Un clic en `[data-imagen]`: cambia la opción en `p` y pone al día los botones que estén a la vista. Falta aplicarlo y guardar. */
export function tocarImagen(p: { alta: boolean; imagen?: OpcionesImagen }, clave: string, valor: string) {
  const o = (p.imagen = cambiar(sanear(p.imagen, p.alta), clave, valor)); p.alta = conEfectos(o);
  document.querySelectorAll<HTMLElement>('[data-imagen]').forEach((b) => b.setAttribute('aria-checked', String(String(o[b.dataset.imagen as keyof OpcionesImagen]) === b.dataset.v)));
  document.querySelectorAll<HTMLElement>('.im-medida').forEach((b) => { b.hidden = o.preajuste !== 'medida'; });
}

/** Cada idioma va escrito en el suyo. Al cambiarlo se vuelve a abrir el juego, así que solo está en el menú. */
export const selectorIdioma = () => `<div class="opta" role="radiogroup" aria-label="Idioma, language">${([['es', 'Español'], ['en', 'English']] as const).map(([v, n]) => `<button role="radio" lang="${v}" data-idioma="${v}" aria-checked="${idioma() === v}">${n}</button>`).join('')}</div>`;

const CC4 = 'CC Atribución 4.0 Internacional';
const FUENTES: [string, string, string][] = [
  ['La mayoría de los huesos y órganos', 'BodyParts3D, © The Database Center for Life Science', `${CC4}. Simplificados y coloreados. Los pulmones son una reconstrucción aproximada.`],
  ['Útero, trompa, ovario, parótida, amígdala, médula espinal y cóccix', 'HuBMAP CCF 3D Reference Object Library, de Browne, Schlehlein, Herr, Quardokus, Bueckle y Börner', `${CC4}. A partir del Visible Human de la National Library of Medicine; adaptados.`],
  ['Martillo, yunque y estribo', 'OpenEar, de Sieber, Erfurt, John, Ribeiro dos Santos, Schurzig, Sørensen y Lenarz', `${CC4}. Adaptados y ampliados.`],
  ['Tiroides', 'TotalSegmentator, de Jakob Wasserthal', `${CC4}. Suavizada.`],
  ['Fichas del cuaderno', 'Texto propio, a partir de OpenStax Anatomy and Physiology 2e, TeachMeAnatomy, Kenhub, SEER y el Manual MSD', 'OpenStax: CC BY 4.0. Cada ficha enlaza las suyas.'],
  ['Letras', 'Archivo y Manuale, de Omnibus-Type, y Patrick Hand', 'SIL Open Font License.'],
];
export const creditos = () => `<p class="lema">Un juego gratis para aprender anatomía ordenando el desorden de otros.</p>
  <dl class="fuentes">${FUENTES.map(([que, quien, como]) => `<div><dt>${que}</dt><dd><b>${quien}</b>${como}</dd></div>`).join('')}</dl>
  <p class="creditos">El código está en <a href="https://github.com/Tamara1001/Organ-ize" target="_blank" rel="noopener noreferrer">github.com/Tamara1001/Organ-ize</a>. Es un juego: no reemplaza la bibliografía de tu cátedra.</p>`;
