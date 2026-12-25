// Partes de las ventanas que comparten el menú, la Mesa y el Depósito.
import { idioma } from '../idioma';
import { selectorTexto } from './tema';

export interface Sonidos { efectos: number; musica: number; alta: boolean }
export const barra = (k: string, nombre: string, valor: number, min = 0, max = 1) =>
  `<label class="ajuste"><span>${nombre}</span><input type="range" min="${min}" max="${max}" step=".05" value="${valor}" data-o="${k}"><output>${Math.round(valor * 100)}%</output></label>`;
/** Lo que se puede ajustar en cualquier modo. */
export const comunes = (o: Sonidos) => `<h3>Sonido</h3>${barra('efectos', 'Efectos', o.efectos)}${barra('musica', 'Música', o.musica)}
  <h3>Imagen</h3><label class="ajuste"><span>Gráficos completos</span><input type="checkbox" data-o="alta" ${o.alta ? 'checked' : ''}></label><div class="ajuste ancho"><span>Tamaño del texto</span>${selectorTexto()}</div>`;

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
