// Hallazgos: el panel que se abre al levantar uno y su dibujo chico para las listas.
import { ENTRADAS } from '../../interfaz/cuaderno';
import type { DefRastro, TipoRastro } from '../tipos';
import './hallazgos.css';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const DIBUJOS: Record<TipoRastro, string> = {
  cinta: '<rect x="6" y="14" width="30" height="34" rx="8" fill="#d2503c"/><circle cx="21" cy="31" r="7" fill="#fffdf6"/><path d="M34 40h25v9H22" fill="#ffd84d"/><path d="M40 40v4M46 40v5M52 40v4M59 38v13"/>',
  martillo: '<path d="M38 6l19 13-6 9-23-6z" fill="#d2503c"/><path d="M41 23L18 53"/><circle cx="14.5" cy="57" r="4" fill="#fffdf6"/><path d="M27 34l6 4M24 39l6 4"/>',
  resina: '<path d="M8 18l10-8h38v34l-10 8H8z" fill="#dcecee"/><path d="M8 18h38v34M46 18l10-8"/><circle cx="27" cy="30" r="6" fill="#fff3d6"/><path d="M21 27c-7-3-9 4-3 6M33 27c7-3 9 4 3 6M27 36v9"/><path d="M5 57h46"/>',
  ferula: '<path d="M7 27c14-5 28-3 34-2l3 7 6-9 8 3v19c-16 2-34 4-51 1z" fill="#6f9fb8"/><path d="M15 25l-1 21M22 24l-1 23" /><path d="M35 24v22" stroke="#d2503c"/><path d="M41 24v22" stroke="#d2503c"/>',
  guante: '<path d="M19 57V41L9 30c-3-4 2-8 5-5l8 7-3-18c-1-5 5-6 6-1l3 14 1-18c0-5 6-5 6 0l1 18 5-15c2-5 8-2 6 2l-4 17 5-8c3-4 7-1 5 3l-8 19v11z" fill="#a9d0da"/><circle cx="26" cy="43" r="3"/><circle cx="34" cy="43" r="3"/><circle cx="41" cy="42" r="2.5"/><path d="M18 52h28"/>',
  radiografia: '<rect x="11" y="6" width="42" height="52" rx="2" fill="#2b4054"/><g stroke="#f4f8f6"><path d="M27 57V46M35 57V46M31 36V15M25 37l-3-18M37 37l3-19M41 39l6-14M23 41l-7-9M26 41h11"/></g><circle cx="25" cy="42" r="6" stroke="#ff5a48"/>',
  plantilla: '<path d="M25 5c9-1 17 6 17 17 0 9-3 12-2 20 1 9-3 17-10 17s-10-6-10-13c0-8 3-10 0-20C17 16 17 6 25 5z" fill="#f1dcb4"/><path d="M24 28h7v6h-8zM36 27l4 8-4 5z" fill="#e8846f"/><circle cx="30" cy="50" r="5" fill="#fffdf6"/><path d="M24 22v-9M30 22V11M35 22v-8"/>',
  estetoscopio: '<path d="M14 7h-4v13c0 8 5 13 11 13s11-5 11-13V7h-4M21 33v10c0 15 26 15 26 0v-9"/><circle cx="47" cy="27" r="7" fill="#d2503c"/><circle cx="47" cy="27" r="2"/>',
  lamina: '<path d="M12 12h42v40H12z" fill="#fffdf6"/><rect x="6" y="9" width="8" height="46" rx="4" fill="#d9b98a"/><path d="M33 19v9l-3 3M33 28l3 3"/><path d="M28 24c-8 2-9 14-8 20 4-2 7-1 9 0zM38 24c8 2 9 14 8 20-4-2-7-1-9 0z" fill="#e8846f"/><path d="M20 33l8 4M38 34l8 4M20 38l8 1"/>',
  probeta: '<path d="M23 6h20l-3 4v41H26V10z" fill="#eaf4f4"/><path d="M26 41h14v10H26z" fill="#b9bf4c"/><path d="M15 58l5-7h26l5 7z" fill="#5f9aa5"/><path d="M34 17h6M36 23h4M34 29h6M36 35h4"/>',
  porotos: '<ellipse cx="32" cy="34" rx="27" ry="22" fill="#eef5f3"/><g fill="#a8433a"><path d="M17 28c-3-7 7-13 12-7 3 4-2 5-1 8s-8 6-11-1z"/><path d="M38 24c5-6 14 1 11 8-2 5-5 1-8 3s-8-6-3-11z"/><path d="M24 43c0-7 6-5 9-7s11 3 8 9-17 6-17-2z"/></g>',
  dentadura: '<path d="M7 50c-3-46 53-46 50 0-1 7-11 7-12 0-2-24-24-24-26 0-1 7-11 7-12 0z" fill="#e3c58f"/><g fill="#fffdf6"><path d="M25 15l1 9h6V14zM32 14v10h6l1-9zM18 19l3 9 5-4-1-9zM46 19l-3 9-5-4 1-9z"/><circle cx="15" cy="32" r="5"/><circle cx="13" cy="43" r="5.5"/><circle cx="49" cy="32" r="5"/><circle cx="51" cy="43" r="5.5"/></g>',
  tarjetas: '<path d="M8 19l27-9 13 38-27 9z" fill="#f3c65f"/><path d="M18 9h34v46H18z" fill="#fffdf6"/><path d="M35 25c-3-10-15-9-13-1 1 6 9 8 13 5 4 3 12 1 13-5 2-8-10-9-13 1zM35 22v13" fill="#f2c879"/><path d="M34 31c-5 2-7 8-3 10 3 0 3-6 4-9 1 3 1 9 4 9 4-2 2-8-3-10" fill="#e8846f"/><path d="M29 49h12"/>',
  otoscopio: '<path d="M23 33h14l-2 26H25z" fill="#d9d7d0"/><path d="M24 41h12M24 47h12M25 53h10"/><circle cx="30" cy="22" r="13" fill="#4c4a50"/><path d="M41 14l17 5v5l-17 5z" fill="#d2503c"/><circle cx="29" cy="22" r="5" fill="#dcecf2"/>',
  goniometro: '<path d="M22 37h38v10H22z" fill="#eef5f3"/><path d="M15 36L41 6l8 7-24 31z" fill="#e8846f"/><circle cx="20" cy="42" r="14" fill="#fffdf6"/><circle cx="20" cy="42" r="3" fill="#3b2f2a"/><path d="M20 32v-2M10 42H8M20 52v2M41 37v4M48 37v4M55 37v4"/>',
  collarin: '<path d="M8 22c0-15 48-15 48 0v21c0 17-48 17-48 0z" fill="#f3e3c4"/><path d="M8 22c0 11 14 7 24 13 10-6 24-2 24-13" fill="#fffaf0"/><path d="M8 33c8 14 40 14 48 0v9c-8 13-40 13-48 0z" fill="#6f9fb8"/>',
};
/** Dibujo del objeto, del tamaño que le dé quien lo pone. */
export const dibujoHallazgo = (tipo: TipoRastro) => `<svg class="hz-dibujo" viewBox="0 0 64 64" aria-hidden="true"><g fill="none" stroke="#3b2f2a" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${DIBUJOS[tipo]}</g></svg>`;

/** Lo de adentro del panel. `visto`: se mira de nuevo en la repisa de la sala de ayudantes. */
export function panelHallazgo(def: DefRastro, foto: (id: string) => string, visto = false): string {
  // el derecho y el izquierdo comparten ficha: van una sola vez
  const fichas = [...new Set(def.piezas.map((id) => ENTRADAS.find((e) => e.ids.includes(id))!))].filter(Boolean);
  return `<article class="hoja hz">
      <header>${dibujoHallazgo(def.tipo)}<h2>${esc(def.titulo)}</h2></header>
      <p class="hz-texto">${esc(def.texto)}</p>
      <ul class="hz-piezas${fichas.length > 4 ? ' muchas' : ''}">${fichas.map((e) => `<li><button data-a="ver-ficha" data-v="${e.ids[0]}"><img src="${foto(e.ids[0])}" alt=""><span>${esc(e.nombre)}</span></button></li>`).join('')}</ul>
      <p class="hz-nota">${fichas.length > 1 ? 'El truco queda anotado en sus fichas del cuaderno.' : 'El truco queda anotado en su ficha del cuaderno.'}</p>
      <button class="boton hd-dejar" data-a="dejar" data-foco>${visto ? 'Dejarlo en su lugar' : 'Guardarlo'}<kbd>E</kbd></button></article>`;
}
