import './letras.css';
/** También se usan para dibujar rótulos y papeles en las texturas: tienen que estar antes de armar una sala. */
export const cargarLetras = () => Promise.all(['40px "Patrick Hand"', '700 40px Archivo', '400 20px Archivo', '20px Manuale', 'italic 20px Manuale'].map((f) => document.fonts.load(f)));
