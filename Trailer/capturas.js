// Las capturas para la página de itch y el README: qué situación se arma en cada una y desde dónde se mira.
import { S, V, apuntar, centro, enSala, frente, interfaz, llevar, lugar, ordenada, parado, pieza, quitarOlvidos, sala, suLugar, turno } from './estudio.js';
import { TOMAS as T } from './tomas.js';
const d = () => S.dep;
/** Parado en una sala desordenada, con lo que se indique en las manos y la mirada en la pieza `mira` más cercana a ese punto. */
const jugando = (pag, id, x, z, a, manos = [], o = {}) => ({ pag, t: 1.2, antes: async () => { await turno(id, { ajustes: { nombreMano: true, nombreMirada: true, rotulos: 'es' } }); quitarOlvidos(); interfaz(true); llevar(manos.map((n) => pieza(n, V(...a)))); parado(x, z, V(...a)); S.forzar = o.mira ? { que: 'pieza', p: pieza(o.mira, V(...a)) } : 'nada'; }, ...o });
const cartelera = (D) => { D.save.turnos = {}; for (const [i, t] of ['d1', 'd2', 'e1', 'e2', 'd3', 'd4', 'c1'].entries()) D.save.turnos[t] = { nota: [9, 8.5, 10, 9.5, 8, 9, 10][i], dificil: false, nivel: 2, puntos: 1500 }; D.save.puntos = 9200; };

export const TOMAS = {
  '01-camara-fria': jugando('frio', 'd3', -1.9, 2.75, [-3.9, 0.75, -0.2], ['Estómago', 'Tráquea', 'Timo'], { mira: 'Corazón' }),
  '02-sala-de-huesos': jugando('huesos', 'd2', -1.2, 3.9, [-3.2, 0.9, 0.7], ['Fémur', 'Costilla', 'Atlas']),
  '03-menu': { pag: 'menu', t: 1.6, antes: async () => {}, hace: async () => { document.querySelector('[data-cajon="historia"]').dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); } },
  '04-rompecabezas': jugando('craneo', 'c1', -2.9, 3.2, [-4.3, 0.8, 1.1], ['Parietal', 'Vómer'], { mira: 'Mandíbula' }),
  '05-manos-y-pies': { pag: 'extremos', t: 1.4, antes: async () => { await turno('e2', { ajustes: { nombreMano: true, nombreMirada: true, rotulos: 'es' } }); quitarOlvidos(); interfaz(true); const l = (S.l = lugar('Calcáneo')), ps = d().piezas.filter((p) => suLugar(p) === l); llevar([ps[0], pieza('Navicular'), pieza('Cuboides')]); ordenada((p) => suLugar(p)?.mueble !== l.mueble); d().abrir(l); const c = centro(l); parado(c.x + 0.5, c.z + 1.75, c); }, hace: async () => { await apuntar(S.l, 0.3); } },
  '06-categorizar': { ...T.mesa, t: 1.9 },
  '07-quiz': { ...T.quiz, t: 1.7 },
  '08-cuaderno': { pag: 'frio', t: 1.4, antes: async () => { await turno('d3'); quitarOlvidos(); interfaz(true); parado(-1.9, 2.75, V(-3.9, 0.75, -0.2)); S.forzar = 'nada'; d().abrirCuaderno('corazon'); } },
  '09-carrito': { ...T.carro, t: 1.5 },
  '10-campanita': { ...T.campana, t: 1.7 },
  '11-sala-de-ayudantes': { pag: 'huesos', t: 0.9, antes: async () => { const D = d(); cartelera(D); await sala(0.95, 1.5); parado(0.95, 1.5, enSala(0.95, 1.5, (x) => x.a === 'turno' && x.v === 7)); } },
  '12-mejoras': { pag: 'huesos', t: 0.9, antes: async () => { const D = d(); cartelera(D); D.save.mejoras = { brazos: 1 }; await sala(-0.75, 0.55); parado(-0.75, 0.55, enSala(-0.75, 0.55, (x) => x.a === 'comprar' && x.v === 'carrito')); } },
};
