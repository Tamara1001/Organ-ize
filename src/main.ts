// Primero el idioma: los textos del juego se leen al importar cada archivo.
import { cargarIdioma, idioma, ingles } from './idioma';

const carga = document.querySelector('#carga p')!;
async function abrir() {
  await cargarIdioma(); document.documentElement.lang = idioma(); if (ingles()) carga.textContent = 'Opening the storeroom';
  await (await import('./arranque')).arrancar();
}
abrir().catch((e) => { console.error(e); carga.textContent = ingles() ? 'The storeroom could not be opened. Try an up-to-date browser with WebGL turned on.' : 'No se pudo abrir el depósito. Probá con un navegador actualizado y WebGL activado.'; });
