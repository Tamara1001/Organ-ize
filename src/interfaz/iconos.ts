// Íconos de la interfaz: todos sobre una caja de 24 y con el mismo trazo.
const i = (cuerpo: string) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${cuerpo}</svg>`;
export const ICONO = {
  bien: i('<path d="M4.5 12.500l5 5L19.500 7"/>'),
  mal: i('<path d="M6 6l12 12M18 6L6 18"/>'),
  pista: i('<path d="M9.500 17.500h5M10.500 21h3M8.800 14.500a6 6 0 1 1 6.400 0c-.5.400-.7.900-.7 1.500h-5c0-.6-.2-1.100-.7-1.500z"/>'),
  candado: i('<path d="M7.500 11V8a4.500 4.500 0 0 1 9 0v3"/><rect x="5" y="11" width="14" height="9.500" rx="1.500"/>'),
  carrito: i('<path d="M2.500 5h2.500l2.500 10.500h10.500l2.500-8H6"/><circle cx="9" cy="19.500" r="1.400"/><circle cx="16.500" cy="19.500" r="1.400"/>'),
  cuaderno: i('<path d="M7 3.500h11.500v17H7zM7 3.500v17M4.500 8H9M4.500 12H9M4.500 16H9M12 8h3.500"/>'),
  afuera: i('<path d="M10 5H5v14h14v-5M14 4.500h5.500V10M19 5l-8 8"/>'),
  lupa: i('<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.500"/>'),
  izquierda: i('<path d="M14.500 5.500L8 12l6.500 6.500"/>'),
  derecha: i('<path d="M9.500 5.500L16 12l-6.500 6.500"/>'),
  ajustes: i('<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500"/><circle cx="8.500" cy="17" r="2.500"/>'),
  creditos: i('<path d="M12 20s-7.500-4.500-7.500-10A4 4 0 0 1 12 7.500 4 4 0 0 1 19.500 10c0 5.500-7.500 10-7.500 10z"/>'),
  dado: i('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.500 8.500h.01M15.500 8.500h.01M12 12h.01M8.500 15.500h.01M15.500 15.500h.01"/>'),
  volver: i('<path d="M10 6l-6 6 6 6M4.500 12H20"/>'),
};
