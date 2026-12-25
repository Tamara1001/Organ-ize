// Saca la foto de cada sala para la cartelera de niveles, en public/salas/<id>.webp. Con el servidor de pruebas andando (npx vite --config herramientas/vite-quieto.mjs):
//   node herramientas/promo/fotos-salas.mjs [huesos extremos frio craneo aula]
//   SALE=carpeta las deja en otro lado, para mirarlas antes
// Abre el juego de verdad, arma un turno con pocas piezas sobre las mesas, para el reloj y apoya la cámara donde dice VISTAS.
import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { abrir, dormir } from './chrome.mjs';
const SALE = process.env.SALE ?? join(import.meta.dirname, '../../public/salas'); mkdirSync(SALE, { recursive: true });
const ANCHO = 768, ALTO = 432, PESO = +(process.env.PESO ?? 56) * 1024;
/** Turno que se arma, posición de la cámara, a dónde mira y apertura. */
const VISTAS = {
  huesos: ['d1', [5.75, 1.42, 2.75], [0.2, 0.95, -3.6], 50],
  extremos: ['e1', [-5.35, 1.32, 2.2], [0.3, 1.0, -3.6], 50],
  frio: ['d3', [5.2, 1.42, 1.55], [0.2, 0.9, -3.2], 50],
  craneo: ['c1', [-5.8, 1.4, 2.5], [0.2, 1.05, -3.9], 50],
  aula: ['d5', [6.4, 1.5, 4.1], [-0.4, 1.0, -3.6], 50],
};
const c = await abrir(1600, 900), pide = process.argv.slice(2), lista = pide.length ? pide : Object.keys(VISTAS);
setTimeout(async () => { console.log('se pasó de tiempo', c.errores); await c.cerrar(); process.exit(1); }, 1000 * (process.env.LIMITE ?? 170));
const hasta = async (codigo, que) => { for (let i = 0; !(await c.js(`return !!(${codigo})`).catch(() => false)); i++) { if (i > 300) throw new Error(que + ': ' + c.errores.join()); await dormir(0.2); } };
try {
  await c.tam(1600, 900); await c.ir((process.env.SERVIDOR ?? 'http://localhost:5179') + '/?lang=es'); await hasta('window.juego', 'el juego no cargó');
  await c.js('await juego.alDeposito()'); await hasta('juego.caminar?.sala', 'no abrió el Depósito');
  for (const id of lista) {
    const [turno, pos, mira, fov] = VISTAS[id];
    const url = await c.js(`
      const m = juego.caminar, { TURNOS } = await import('/src/caminar/contenido.ts');
      Object.assign(m.save.ajustes, { cantidad: 0.5, donde: 'mesas', lados: 'algunos', rotulos: 'es', guia: false }); m.save.tutorial = true;
      { let s = 7; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; } // el desorden cae siempre igual
      await m.empezar(TURNOS.find((t) => t.id === ${JSON.stringify(turno)}), true); await m.trayendo; m.d.r.setAnimationLoop(null);
      m.sala.calidad(true); m.post.alta = true; m.manosG.visible = false; m.flecha.visible = false; m.fx.grupo.visible = false; if (m.carro) m.carro.visible = false;
      m.d.r.setPixelRatio(1); m.d.r.setSize(1920, 1080, false); m.post.tam(1920, 1080, 1);
      m.cam.fov = ${fov}; m.cam.aspect = 16 / 9; m.cam.updateProjectionMatrix(); m.cam.position.set(${pos}); m.cam.up.set(0, 1, 0); m.cam.lookAt(${mira}); m.cam.updateMatrixWorld(true);
      for (let i = 0; i < 4; i++) { m.sala.paso(0.05, 3 + i * 0.05); m.d.r.shadowMap.needsUpdate = true; m.post.dibujar(3, 0, 0); await new Promise((r) => setTimeout(r, 60)); }
      m.post.dibujar(3, 0, 0); const l = document.createElement('canvas'); l.width = ${ANCHO}; l.height = ${ALTO}; const x = l.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(m.d.r.domElement, 0, 0, ${ANCHO}, ${ALTO});
      let q = 0.9, u = ''; do { u = l.toDataURL('image/webp', q); q -= 0.04; } while (u.length * 0.75 > ${PESO} && q > 0.4);
      m.estado = 'fuera'; return u;`);
    const b = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(join(SALE, id + '.webp'), b); console.log(id, (b.length / 1024).toFixed(0) + ' KB');
  }
  if (c.errores.length) console.log('errores', c.errores);
} catch (e) { console.log('FALLA', e.message, c.errores.slice(0, 3)); process.exitCode = 1; } finally { await c.cerrar(); process.exit(); }
