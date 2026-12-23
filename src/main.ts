import { cargarLetras } from './interfaz/letras';
import { cargarModelos } from './escena/modelos';
import { Juego } from './juego';

const carga = document.getElementById('carga')!, barra = carga.querySelector('i')!;
async function arrancar() {
  await Promise.all([
    cargarModelos((t) => { barra.style.width = t * 80 + '%'; }),
    cargarLetras(),
  ]);
  barra.style.width = '90%';
  await new Promise((r) => setTimeout(r, 30));
  const j = new Juego(document.getElementById('lienzo') as HTMLCanvasElement);
  await j.preparar();
  barra.style.width = '100%';
  carga.style.opacity = '0';
  setTimeout(() => carga.remove(), 750);
  if (import.meta.env.DEV) (window as unknown as { juego: Juego }).juego = j;
}
arrancar().catch((e) => { console.error(e); carga.querySelector('p')!.textContent = 'No se pudo abrir el depósito. Probá con un navegador actualizado y WebGL activado.'; });
