// Tamaño de la interfaz: acompaña a la ventana y a lo que se elija en las opciones o la pausa.
export interface Vista { texto: number }
const TEXTOS: [number, string][] = [[1, 'Normal'], [1.15, 'Grande'], [1.3, 'Extra']];

let vista: Vista = { texto: 1 };
function aplicar() {
  const r = document.documentElement;
  const esc = Math.max(0.8, Math.min(1.7, innerWidth / 1280, innerHeight / 720)) * vista.texto;
  r.style.setProperty('--esc', String(esc));
  // cuánto lugar queda de verdad, ya descontado el tamaño del texto
  r.dataset.ancho = innerWidth / esc < 1120 ? 'chico' : 'normal';
  for (const b of document.querySelectorAll<HTMLElement>('[data-texto-v]')) b.setAttribute('aria-checked', String(+b.dataset.textoV! === vista.texto));
}
let puesto = false;
/** `v` es la partida guardada: se modifica ahí mismo. */
export function iniciarVista(v: Vista, guardar: () => void) {
  vista = v; aplicar();
  if (puesto) return;
  puesto = true;
  addEventListener('resize', aplicar);
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest?.<HTMLElement>('[data-texto-v]'); if (!b) return;
    vista.texto = +b.dataset.textoV!;
    aplicar(); guardar();
  });
}
export const selectorTexto = () => `<div class="opta" role="radiogroup" aria-label="Tamaño del texto">${TEXTOS.map(([v, n]) => `<button role="radio" data-texto-v="${v}" aria-checked="${vista.texto === v}">${n}</button>`).join('')}</div>`;
