// Las tomas del corto vertical (1080x1920). Usan las situaciones de tomas.js, pero con encuadre parado, sin interfaz y mucho más rápidas.
// Para sumar o cambiar una: tocarla acá y correr  FORMA=v node Trailer/trailer.mjs grabar nombre
import { S, V, animar, centro, cerrar, cine, clic, curva, dicho, e, esperar, frente, llevar, llueven, lugar, mirar, mueble, ordenada, parado, pieza, quitarOlvidos, sala, suLugar, tomar, turno, interfaz } from './estudio.js';
import { TOMAS as H, centroLado, cerca, dejados, enMesa, falta, plano } from './tomas.js';
const d = () => S.dep, rapida = { curva: curva.lineal };
/** La misma situación de una toma horizontal, con otra cámara. */
const otra = (h, dur, poses, o = rapida) => ({ ...h, dur, antes: async () => { await h.antes(); cine(poses(), dur, o); } });
/** En primera persona se ve la pieza en la mano, pero ningún panel. Con la pantalla parada la mano va más al centro: si no, queda afuera. */
const limpio = (x, fov = 78) => ({ ...x, antes: async () => {
  await x.antes(); document.body.classList.add('sin-hud'); const D = d(); D.cam.fov = fov; D.cam.updateProjectionMatrix();
  D.sitioOriginal ??= D.sitioMano.bind(D); D.sitioMano = (i, activa) => { const s = D.sitioOriginal(i, activa); if (activa) s.p.set(0.1, -0.34, -0.8); return s; };
} });
/** Cierra un cajón ya lleno: entra la última pieza, se cierra y cae el sello. */
const sello = (h) => ({ ...h, dur: 1.8, previa: 0.3, antes: async () => { await h.antes(); const l = S.l, m = l.mueble.def.id, k = centroLado(l), y = centro(l).y; cine([{ p: frente(m, 2.5, k + 1.1, y + 1), m: frente(m, 0.2, k + 0.1, y + 0.2), f: 70 }, { p: frente(m, 1.35, k + 0.1, y + 0.55), m: frente(m, 0.3, k, y + 0.08), f: 64 }], 1.7, rapida); }, hace: async () => { const D = d(), p = S.ps[0]; if (p) { p.nodo.position.copy(frente(S.l.mueble.def.id, 1, centroLado(S.l) - 0.3, centro(S.l).y + 0.7)); D.guardarEn(p, S.l); if (p.viaje) p.viaje.dur = 0.24; } await esperar(0.3); D.cerrar(S.l); } });
/** El cuaderno y el Quiz, acomodados a la pantalla parada: una columna, letra más grande y sin los filtros. */
const PARADA = `.hd-juego{visibility:hidden!important}.con-cuaderno>header p{display:none}
.velo{background:rgba(12,16,36,.34)!important;backdrop-filter:none!important}
.hoja.con-cuaderno{position:fixed!important;left:50%!important;top:var(--arriba,250px)!important;margin:0!important;width:596px!important;height:var(--alto,760px)!important;max-width:none!important;max-height:none!important;zoom:1.62;translate:-50% 0;transform:translateY(calc((1 - var(--k,1))*1200px)) rotate(calc((1 - var(--k,1))*14deg - .8deg)) scale(var(--z,1));animation:none!important}
.cu{grid-template-columns:minmax(0,1fr)!important}.cu-hoja{grid-column:1!important;scrollbar-width:none!important}.cu-grupos,.cu-filtros .opta,.cu-sala,.cu-pasar,.con-cuaderno>header .boton{display:none!important}
.cu-ficha header{grid-template-columns:210px 1fr!important;gap:20px!important;margin-top:14px}.cu-ficha h3{font-size:46px!important}.cu-ficha .latin{font-size:25px!important}.cu-partes,.cu-ficha .cu-ubicar{grid-template-columns:1fr!important}.cu-grilla{grid-template-columns:repeat(4,1fr)!important}
.cu-ficha footer{font-size:18.5px!important;line-height:1.3;padding-bottom:40px}.cu-ficha footer h4{font-size:27px!important;color:var(--rojo)}.cu-ficha footer li{margin:7px 0}.cu-ficha footer a{display:inline!important;color:var(--tinta)!important;font-weight:600;text-decoration:none!important;background:linear-gradient(#ffe45c,#ffe45c) 0 60%/calc(var(--m,0)*100%) 78% no-repeat}.cu-ficha footer a .ico{display:none}
#qz-arriba,#qz-botones,.qz-ficha footer,.qz-ficha h4:nth-of-type(n+2),.qz-ficha h4:nth-of-type(n+2)+p{display:none!important}
#qz-abajo{zoom:1.75!important;top:690px!important;bottom:auto!important;left:50%!important;width:560px!important;max-width:none!important}
#qz-abajo label{font-size:30px!important}#qz-abajo input{font-size:27px!important}#qz-abajo .fila+.fila{display:none!important}
#qz-panel{zoom:1.75!important;left:50%!important;right:auto!important;translate:-50% 0;top:610px!important;bottom:auto!important;width:570px!important;max-width:none!important;border-radius:6px;padding:20px 30px 22px 44px!important;overflow:visible!important}.qz-ficha h2{font-size:50px!important}.qz-ficha .latin{font-size:27px!important}`;
const papel = (si) => { document.getElementById('parada')?.remove(); if (!si) return; const s = document.createElement('style'); s.id = 'parada'; s.textContent = PARADA + si; document.head.append(s); };
const pon = (k, v) => document.documentElement.style.setProperty(k, v);
/** Una toma con el cuaderno abierto sobre la sala. */
const libro = (dur, id, css, hace) => ({ dur, pag: 'huesos', previa: 1.2, antes: async () => { await turno('d1'); quitarOlvidos(); interfaz(true); parado(-1.2, 4.6, V(-3.4, 1, 1)); S.forzar = 'nada'; papel(css); pon('--k', 0); pon('--z', 1); d().abrirCuaderno(id && pieza(id).datos.id); if (!id) document.querySelector('.cu [data-indice]')?.click(); }, hace: async () => { void animar(0.32, (k) => pon('--k', k), curva.frena); void animar(dur, (k) => pon('--z', 1 + k * 0.035), curva.lineal); await hace(document.querySelector('.cu-hoja')); }, despues: () => { papel(''); d().hud.cerrar(); } });

/** Toca algo de la sala de ayudantes, como si se lo estuviera mirando. */
const toca = (accion) => d().hacer({ accion, titulo: '', puede: true, objetos: [] });
const enLaSala = (dur, poses, hace) => ({ dur, pag: 'huesos', antes: async () => { const D = d(); D.save.turnos = {}; for (const [i, t] of ['d1', 'd2', 'e1', 'e2', 'd3', 'd4', 'c1'].entries()) D.save.turnos[t] = { nota: [9, 8.5, 10, 9.5, 8, 9, 10][i], dificil: false, nivel: 2, puntos: 1500 }; D.save.puntos = 9200; await sala(0, 1.8); cine(poses, dur, rapida); D.manosG.visible = false; }, hace });

export const TOMAS = {
  // ---------- el mueble del menú y la sala de ayudantes ----------
  menu: { ...H.menu, dur: 2, antes: async () => { window.juego.ui.raiz.querySelector('.idiomas')?.remove(); }, hace: async () => { const b = (q) => document.querySelector(q), en = (q) => b(q).dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); en('[data-cosa="calavera"]'); b('[data-cosa="calavera"]').click(); en('[data-cajon="quiz"]'); await esperar(0.75); en('[data-cajon="categorizar"]'); } },
  nivel: enLaSala(1.8, [{ p: [-1.9, 1.6, 0.1], m: [-1.9, 1.5, -3.1], f: 64 }, { p: [-0.35, 1.6, -0.35], m: [-0.3, 1.5, -3.1], f: 62 }], async () => { await esperar(0.35); toca({ a: 'turno', v: 4 }); await esperar(0.5); toca({ a: 'turno', v: 7 }); }),
  nivel2: enLaSala(1.8, [{ p: [2.3, 1.65, 0.35], m: [2.5, 1.5, -3.1], f: 64 }, { p: [2.5, 1.62, -0.35], m: [2.56, 1.5, -3.1], f: 62 }], async () => { await esperar(0.3); toca({ a: 'preset', v: 'medio' }); await esperar(0.5); toca({ a: 'preset', v: 'dificil' }); }),
  // ---------- el lío ----------
  lluvia: { ...H.organos, dur: 3, antes: async () => { await H.organos.antes(); cine([{ p: [-6.6, 2.5, 4.4], m: [-3.4, 0.9, -0.2], f: 74 }, { p: [-3.5, 2, 3], m: [-3.6, 0.72, 0], f: 66 }], 2.4, rapida); }, hace: () => { llueven((p) => cerca(-3.9, 0.4, 4)(p), 1.25, 1.6); } },
  huesos: plano(1.6, 'huesos', 'd2', () => [{ p: [0.4, 3.1, 5.6], m: [-2.4, 0.3, 0.4], f: 76 }, { p: [-2.4, 1.65, 3.7], m: [-3.7, 0.7, 0.9], f: 70 }], { ...rapida, antes: () => { dejados(); d().carro.visible = false; } }),
  ojos: otra(H.s4b, 1.6, () => [{ p: [-4.9, 1.75, 3.1], m: [-4.35, 0.86, 1.1], f: 62 }, { p: [-4.25, 1.3, 2.5], m: [-4.36, 0.86, 1.3], f: 58 }]),
  // ---------- vos ----------
  femur: limpio({ dur: 2.4, pag: 'huesos', antes: async () => { await turno('d1'); quitarOlvidos(); interfaz(true); const p = (S.p = pieza('Fémur', V(-3.6, 0.8, 1.6))); parado(p.nodo.position.x + 0.35, 2.85, V(-3.5, 0.9, 1.2)); S.forzar = 'nada'; }, hace: async () => { await tomar(S.p, 0.22); } }),
  agarra: limpio({ dur: 2.4, pag: 'huesos', antes: async () => { await turno('d1'); quitarOlvidos(); interfaz(true); const u = new Set(); S.lista = d().piezas.filter((x) => enMesa(x) && cerca(4.3, 1.2, 1.4)(x)).filter((p) => !u.has(p.datos.id) && u.add(p.datos.id)).sort((a, b) => a.nodo.position.x - b.nodo.position.x).slice(0, 5); parado(4.2, 2.55, V(4.1, 0.8, 1.2)); S.forzar = 'nada'; }, hace: async () => { for (const p of S.lista) await tomar(p, 0.1); } }),
  guarda: limpio({ dur: 3, pag: 'huesos', antes: async () => { await turno('d1'); quitarOlvidos(); interfaz(true); const { l, ps } = falta('Fémur derecho', 4); S.l = l; ordenada((p) => ps.includes(p)); llevar(ps); d().abrir(l); const c = frente('inferior', 1.35, centroLado(l) + 0.1, 0); parado(c.x, c.z, centro(l)); S.forzar = 'nada'; S.n = ps.length; }, hace: async () => { S.forzar = { que: 'lugar', l: S.l }; await esperar(0.1); for (let i = 0; i < S.n; i++) { e(); await esperar(0.333); } await esperar(0.1); await cerrar(S.l, 0.12); } }),
  sello1: sello(H.sello1), sello2: sello(H.sello2), sello3: sello(H.sello3), sello4: sello(H.sello4),
  mal: limpio({ ...H.mal, dur: 2.6, antes: async () => { await H.mal.antes(); const c = frente('superior', 1.5, centroLado(S.l), 0); parado(c.x, c.z, centro(S.l)); }, hace: async () => { S.forzar = { que: 'lugar', l: S.l }; await esperar(0.15); e(); await esperar(0.42); await cerrar(S.l, 0.12); await esperar(0.5); await mirar(() => S.p.nodo.getWorldPosition(V(0, 0, 0)), 0.3); } }),
  // ---------- si no la sabés ----------
  indice: libro(2.6, '', ':root{--arriba:285px;--alto:735px}', async (h) => { await esperar(0.35); await animar(2.1, (k) => { h.scrollTop = k * 1900; }, curva.suave); }),
  ficha: libro(5, 'Fémur', ':root{--arriba:58px;--alto:690px}', async (h) => { pon('--m', 0); await esperar(1.15); const f = h.querySelector('footer'), y = h.scrollTop + f.getBoundingClientRect().top / 1.62 - h.getBoundingClientRect().top / 1.62 - 60; await animar(1.05, (k) => { h.scrollTop = k * y; }, curva.suave); await animar(0.7, (k) => pon('--m', k), curva.frena); }),
  quiz: { ...H.quiz, dur: 3.4, previa: 1.1, antes: async () => { papel('.hoja{}'); await H.quiz.antes(); const j = window.juego, q = j.quiz; q.e.correr = () => {}; q.ronda.cola[0].id = 'corazon'; q.pregunta(); j.cam.zoom = 1.3; j.cam.updateProjectionMatrix(); }, hace: async () => { const q = window.juego.quiz; await esperar(0.35); const c = document.querySelector('#qz-campo'); const n = dicho('Corazón'); for (const x of n) { c.value += x; c.dispatchEvent(new Event('input', { bubbles: true })); await esperar(0.525 / n.length); } await esperar(0.12); q.enviar(); }, despues: () => { papel(''); window.juego.cam.zoom = 1; } },
  // ---------- las salas, de a un segundo ----------
  s1: otra(H.s1, 1.35, () => [{ p: [-0.9,2.7,5.9], m: [-3.7,0.55,0.4], f: 76 }, { p: [-5.7,2.6,4.9], m: [-1.4,0.75,-1.6], f: 76 }]),
  s2: otra(H.s2, 1.35, () => [{ p: [0.6,2.5,5.3], m: [3.6,0.55,0.4], f: 76 }, { p: [6.5,2.5,4.5], m: [1.4,0.75,-1.6], f: 76 }]),
  s3: otra(H.s3, 1.35, () => [{ p: [0.6,2.4,5.3], m: [3.6,0.55,0.3], f: 76 }, { p: [6.5,2.4,4.5], m: [1.4,0.75,-1.6], f: 76 }]),
  s4: otra(H.s4, 1.35, () => [{ p: [-0.9,2.6,5.5], m: [-3.9,0.55,0.4], f: 76 }, { p: [-5.8,2.5,4.7], m: [-1.6,0.75,-1.6], f: 76 }]),
  s5: otra(H.s5, 1.35, () => [{ p: [8.4,3.3,6.6], m: [1.8,0.4,-1.4], f: 76 }, { p: [2.6,2.7,6.2], m: [-1.6,0.6,-2.6], f: 76 }]),
  // ---------- las ayudas ----------
  campana: limpio({ ...H.campana, dur: 3, antes: async () => { await H.campana.antes(); parado(-1.5, 3.1, V(-3.3, 0.45, -0.3)); }, hace: async () => { await esperar(0.25); d().save.mejoras.campanita = 1; d().campanaDeBolsillo(); await esperar(0.85); await mirar(V(0, 0.5, -1.9), 0.6); } }),
  carro: limpio({ ...H.carro, dur: 3.4 }),
  // ---------- todo a su lugar ----------
  // un mueble de frente: los cajones se abren, todo entra volando desde atrás de la cámara y se cierran
  ordena: plano(3.8, 'huesos', 'd2', () => [{ p: frente('tronco', 4.1, 1.5, 2.1), m: frente('tronco', 0, 0.3, 1.05), f: 70 }, { p: frente('tronco', 2.8, -0.4, 1.65), m: frente('tronco', 0, 0, 1), f: 62 }], { ...rapida,
    antes: () => { quitarOlvidos(); d().terminar = () => {}; ordenada((p) => suLugar(p)?.mueble.def.id === 'tronco'); },
    hace: async () => { const D = d(), L = D.lugares.filter((l) => D.pendientes.has(l) && l.mueble.def.id === 'tronco').sort((a, b) => centro(b).y - centro(a).y), n = L.length; await Promise.all(L.map(async (l, i) => { await esperar(0.1 + (i / n) * 1.1); D.abrir(l); await esperar(0.12); for (const [j, p] of D.piezas.filter((x) => x.donde === 'sala' && suLugar(x) === l).entries()) { if (j < 5) p.nodo.position.copy(frente('tronco', 2.6, (j - 2) * 0.5, 1.9 + (j % 2) * 0.5)); D.guardarEn(p, l); if (p.viaje) { p.viaje.dur = 0.42; p.viaje.arco = 0.35; } await esperar(0.05); } await esperar(0.5); D.cerrar(l); })); } }),
  listo: otra({ ...H.otravez, hace: async () => { await esperar(1); const p = S.una, q = p.nodo.quaternion.clone(); p.nodo.visible = true; p.nodo.position.y = 2.6; p.irA(d().escena, V(0.1, 0, 1.9), q, p.nodo.scale.x, 0.34, 0, () => { d().d.son.soltarMesa('hueso', 1); }); } }, 2.8, () => [{ p: [0.3, 1.75, 5.4], m: [0, 0.95, -1], f: 62 }, { p: [0.2, 1.25, 3.7], m: [0.1, 0.3, 1.5], f: 54 }]),
  cierre: { dur: 4, pag: 'arte' },
};
