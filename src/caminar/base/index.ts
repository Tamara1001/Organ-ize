// La Sala de ayudantes: el cuarto donde se elige la partida. Al entrar se ve lo justo: enfrente el nivel y la dificultad, a la izquierda la salida al menú y a la derecha la puerta para jugar.
// A la espalda, para cuando se quiera mirar, quedan los logros, las mejoras y las cosas olvidadas. En los costados, el sillón, el maniquí y el escritorio.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { conLado, PIEZA } from '../../contenido/piezas';
import { aTextura, madera } from '../../escena/texturas';
import { Resorte } from '../../escena/util';
import { MEJORAS, SALAS } from '../contenido';
import { cargarManiqui, type Maniqui } from '../maniqui';
import { crearRastro } from '../rastros';
import { haces, polvo, type Hueco } from '../salas/aire';
import { hojaLapiz } from '../salas/garabatos';
import { Obra, type Lado } from '../salas/obra';
import { afuera, revoque, type Pintor } from '../salas/papeles';
import { Lote, bulto, caja, cil, en, esf, piel, torno, tubo } from '../salas/taller';
import type { Toma } from '../cine';
import type { DefSala, IdMejora, IdSala } from '../tipos';
import { cabezaHallazgos, cartelPuerta, cartelPuntos, compra, etiquetaMejora, fichaSala, panelLogros, paso, pizarronDificultad, RASTROS, resumen } from './carteles';
import { chinche, cuaderno, MEJORA, radio, TAM_MEJORA, velador } from './cosas';
import { AMARILLA, CHAPA, escribir, Marco, ROJO, suave, Tablero, type DefTablero } from './pincel';
import type { AccionBase, ApuntadoBase, Base, EstadoBase } from './tipos';

export type { AccionBase, ApuntadoBase, Base, EstadoBase } from './tipos';

const PI = Math.PI, A = 7.6, F = 6.2, H = 3.1, MADERA_OSC = '#ffffff';
/** Hasta dónde se le puede apuntar a los carteles y a los objetos. */
const LEJOS = 6.2, CERCA = 2.9;
const PUERTA = { z: -1.86, w: 1.7, h: 2.3 }, SALIDA = { z: -1.9, w: 1.0, h: 2.15 }, VENTANA = { z: 1.15, y: 1.12, w: 1.9, h: 1.4 }, MESADA = { x: -0.55, w: 2.95, d: 0.56, h: 0.9 }, ESCRITORIO = { z: 0.95, w: 1.6, d: 0.7, h: 0.76 }, REPISA = { x: 2.12, w: 1.9, d: 0.34, col: 5, fil: 5, y: 0.3, paso: 0.36 }, LOGRO = { x: -2.86, y: 1.66 }, MANIQUI = { x: -3.28, z: -0.62, giro: Math.PI / 2 - 0.35 };
/** Lo que se muestra la primera vez que se entra: qué hay en cada pared y en qué orden se usa. */
const RECORRIDO: Toma[] = [
  { dur: 3, texto: ['Sala de ayudantes', 'Acá se arma cada partida'], de: { p: [2.7, 1.95, 2.3], m: [-0.9, 1.35, -2.4] }, a: { p: [1.5, 1.85, 2.0], m: [-0.4, 1.4, -2.6] } },
  { dur: 3.4, texto: ['Paso 1', 'Elegí el nivel'], de: { p: [-2.3, 1.6, -0.75], m: [-2.1, 1.62, -3.1] }, a: { p: [-0.2, 1.6, -0.75], m: [-0.4, 1.62, -3.1] } },
  { dur: 2.8, texto: ['Paso 2', 'Elegí la dificultad'], de: { p: [1.9, 1.62, -0.95], m: [2.4, 1.7, -3.1] }, a: { p: [2.4, 1.62, -1.15], m: [2.5, 1.7, -3.1] } },
  { dur: 3, texto: ['Paso 3', 'Entrá por la puerta de la derecha'], de: { p: [0.5, 1.6, -1.35], m: [3.8, 1.65, -1.8] }, a: { p: [1.5, 1.6, -1.7], m: [3.8, 1.65, -1.86] } },
  { dur: 3.6, texto: ['A tu espalda', 'Canjeá tus puntos por mejoras'], de: { p: [1.5, 1.7, 0.1], m: [1.2, 1.45, 3.1] }, a: { p: [-0.7, 1.7, 0.1], m: [-0.6, 1.45, 3.1] } },
  { dur: 2.4, texto: ['A la izquierda', 'Por acá se vuelve al menú'], de: { p: [-0.6, 1.65, -1.2], m: [-3.8, 1.75, -1.8] }, a: { p: [-1.1, 1.65, -1.5], m: [-3.8, 1.75, -1.9] } },
  { dur: 2.6, texto: ['Es tu turno', 'Apuntá y hacé clic, o tocá la E'], de: { p: [0.9, 1.8, 2.3], m: [0.2, 1.5, -3.1] }, a: { p: [0, 1.62, 1.85], m: [0, 1.62, -3.1] } },
];
const LOMOS = ['#8f3d33', '#3f6b63', '#c0924a', '#4f618a', '#cdbb94', '#586f3f', '#a86a3a'] as const;

const alfombra: Pintor = (x, w, h) => {
  const f = (c: string, m: number) => { x.fillStyle = c; x.fillRect(m, m, w - m * 2, h - m * 2); }; f('#cdb98e', 0); f('#6a2327', h * 0.018); f('#cdb98e', h * 0.075); f('#33504a', h * 0.088); f('#cdb98e', h * 0.15); f('#742a2d', h * 0.16);
  const u = h * 0.105, m = h * 0.19, nx = Math.round((w - m * 2) / u), ny = Math.round((h - m * 2) / u), rombo = (a: number, b: number, k: number, c: string) => { x.fillStyle = c; x.beginPath(); x.moveTo(a - k, b); x.lineTo(a, b - k); x.lineTo(a + k, b); x.lineTo(a, b + k); x.fill(); };
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const a = m + ((w - m * 2) * i) / nx, b = m + ((h - m * 2) * j) / ny; if ((i + j) % 2) { rombo(a, b, u * 0.13, '#b79a66'); continue; } rombo(a, b, u * 0.36, '#cdb98e'); rombo(a, b, u * 0.27, '#742a2d'); rombo(a, b, u * 0.14, '#33504a'); }
  for (let i = 0; i < 44; i++) for (const y of [0.119, 0.881]) rombo(h * 0.119 + ((w - h * 0.238) * i) / 43, h * y, h * 0.014, '#cdb98e'); for (let i = 1; i < 26; i++) for (const e of [h * 0.119, w - h * 0.119]) rombo(e, h * 0.119 + (h * 0.762 * i) / 26, h * 0.014, '#cdb98e');
  for (let i = 0; i < h; i += 3) { x.fillStyle = `rgba(${i % 2 ? '0,0,0' : '255,240,210'},.055)`; x.fillRect(0, i, w, 1.5); }
};
/** Corcho: granos claros y oscuros. */
function corcho() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!; x.fillStyle = '#c79a63'; x.fillRect(0, 0, 512, 512); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { x.fillStyle = ['rgba(120,76,38,.34)', 'rgba(226,186,128,.42)', 'rgba(168,118,66,.4)', 'rgba(90,54,28,.24)'][i % 4]; x.beginPath(); x.ellipse(r() * 512, r() * 512, 1 + r() * 5, 1 + r() * 3, r() * 3, 0, 7); x.fill(); }
  const t = aTextura(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.6, 1.6); return t;
}
const mismo = (a: AccionBase, b: AccionBase) => a.a === b.a && ('v' in a ? a.v : 0) === ('v' in b ? b.v : 0) && ('k' in a ? a.k : 0) === ('k' in b ? b.k : 0);

/** Algo que se toca y no es un cartel. */
interface Cosa {
  accion: AccionBase; g: THREE.Object3D; blanco: THREE.Mesh; alcance: number;
  dice(e: EstadoBase): { titulo: string; detalle?: string; puede: boolean };
  /** Cuánto se levanta al mirarlo. */ alza: number; y: number; r: Resorte; salto: number; bien: boolean;
}

export function armarBase(r: THREE.WebGLRenderer, escena: THREE.Scene): Base {
  const def: DefSala = { id: 'base' as IdSala, nombre: 'Sala de ayudantes', ancho: A, fondo: F, alto: H, muebles: [], apoyos: [], estanterias: [], planilla: { x: 0, z: 0 }, carrito: { x: 0, z: 0 }, perdidos: { x: 0, z: 0 }, maniqui: MANIQUI, pizarron: { x: 0, z: 0, giro: 0 } };
  const CAL = '#ffe3bf', tab = madera('#7a5434', '#c39a6c', 13);
  const o = new Obra(def, r, escena, {
    semilla: 7, maderas: ['#8d6238', '#ddb27c', '#5d3d28', '#a87a4e'], mueble: 'madera', acento: ROJO, pisoTipo: 'madera', altoPapeles: 2048, piso: { ...tab, bumpScale: 0, bumpMap: null, roughness: 0.42, color: '#f2e9de' }, trama: { tipo: 'tablas' },
    focos: [[-2.5, 2.86, -2.4], [0, 2.86, -2.4], [2.5, 2.86, -2.4], [-3.1, 2.86, -1.9], [3.1, 2.86, -1.86], [-0.55, 2.86, 2.4], [2.1, 2.86, 2.4]].map(([x, y, z]) => ({ x, y, z, color: CAL, fuerza: 0.62, alcance: 1.5 })),
    pared: { map: revoque(3, 0.5), color: '#f2ecdf' }, techo: { map: revoque(8, 0.5), color: '#f6f1e6' },
  });
  tab.bumpMap.dispose(); const { l, M } = o, tc = corcho(), aniso = Math.min(16, r.capabilities.getMaxAnisotropy());
  M.corcho = new THREE.MeshStandardMaterial({ map: tc, vertexColors: true, roughness: 0.96 }); o.basura.push(tc);

  // ---------- paredes, ventana y cornisas ----------
  const sol = new THREE.Vector3(-1, 0.56, 0.3).normalize(), hs: Hueco[] = [{ centro: new THREE.Vector3(-A / 2, VENTANA.y + VENTANA.h / 2, VENTANA.z), ancho: new THREE.Vector3(0, 0, VENTANA.w / 2), alto: new THREE.Vector3(0, VENTANA.h / 2, 0) }];
  o.pared('n'); o.pared('s'); o.pared('e', [[PUERTA.z, 0, PUERTA.w, PUERTA.h]]); o.pared('o', [[-VENTANA.z, VENTANA.y, VENTANA.w, VENTANA.h], [-SALIDA.z, 0, SALIDA.w, SALIDA.h]]); o.cielo(afuera('tarde'), 1.3);
  const zocalo = (lado: Lado, x0: number, x1: number) => o.muro(lado, () => { const w = x1 - x0, c = (x0 + x1) / 2, n = Math.max(1, Math.round(w / 0.8)); l.pon('mueble', caja(w, 0.8, 0.018), '#d8cabb', c, 0.4, 0.009); l.pon('mueble', caja(w, 0.06, 0.05, 0.01), MADERA_OSC, c, 0.82, 0.025); l.pon('mueble', caja(w, 0.13, 0.034, 0.008), MADERA_OSC, c, 0.065, 0.02); for (let i = 0; i <= n; i++) l.pon('mueble', caja(0.08, 0.66, 0.028), MADERA_OSC, Math.min(x1 - 0.04, Math.max(x0 + 0.04, x0 + (w * i) / n)), 0.46, 0.0235); });
  zocalo('n', -A / 2, A / 2); zocalo('s', -A / 2, A / 2); zocalo('e', -F / 2, PUERTA.z - PUERTA.w / 2 - 0.1); zocalo('e', PUERTA.z + PUERTA.w / 2 + 0.1, F / 2); zocalo('o', -F / 2, -SALIDA.z - SALIDA.w / 2 - 0.09); zocalo('o', -SALIDA.z + SALIDA.w / 2 + 0.09, F / 2);
  for (const s of ['n', 's', 'e', 'o'] as const) o.muro(s, () => { l.pon('mueble', caja(o.largo(s), 0.1, 0.08, 0.016), MADERA_OSC, 0, H - 0.05, 0.04); });
  for (const x of [-1, 1]) for (const z of [-1, 1]) l.pon('mueble', caja(0.045, H, 0.045, 0.008), MADERA_OSC, x * (A / 2 - 0.018), H / 2, z * (F / 2 - 0.018));
  for (const z of [-1.55, 1.55]) l.pon('mueble', caja(A, 0.2, 0.15, 0.012), '#e8dccd', 0, H - 0.1, z);
  o.muro('o', () => {
    const x = -VENTANA.z, { y, w, h } = VENTANA, m = '#f5ecd8'; l.pon('cielo', new THREE.PlaneGeometry(7, 3.4), '#ffffff', x, 2.0, -1.3);
    for (const [cw, ch, a, b, p] of [[w + 0.14, 0.08, 0, h + 0.02, 0.15], [0.07, h, -w / 2, h / 2, 0.15], [0.07, h, w / 2, h / 2, 0.15], [0.05, h, 0, h / 2, 0.07], [w, 0.04, 0, h * 0.66, 0.06]] as const) l.pon('mate', caja(cw, ch, p), m, x + a, y + b, -0.02); l.pon('mate', caja(w + 0.26, 0.045, 0.26, 0.01), m, x, y - 0.02, 0.06);
    // cortinas recogidas a los costados y macetas en el alféizar
    l.pon('metal', cil(0.011, 0.011, w + 0.66, 10), '#d9ab5c', x, y + h + 0.17, 0.1, 0, 0, PI / 2); for (const s of [-1, 1]) { l.pon('metal', esf(0.024, 12, 8), '#d9ab5c', x + s * (w / 2 + 0.34), y + h + 0.17, 0.1); l.pon('tela', piel(46, 10, (u, v) => { const q = u * 2 - 1, an = 0.17 - 0.055 * Math.sin(PI * Math.min(1, v * 1.35)); return [q * an + s * 0.02 * v, -v * (h + 0.32), 0.028 * Math.sin(u * PI * 11) * (0.7 + v * 0.4)]; }), '#b8323c', x + s * (w / 2 + 0.17), y + h + 0.165, 0.1); }
    for (const [px, c, k] of [[-0.55, '#b5583a', 1], [-0.2, '#e8dcc2', 0.8], [0.62, '#a8442f', 1.1]] as const) l.dentro(en(x + px, y + 0.004, 0.1, px * 5, 0, 0, k), () => { l.pon('mate', torno(20, [0, 0], [0.045, 0], [0.06, 0.085], [0.068, 0.087], [0.068, 0.108], [0.058, 0.108], [0.054, 0.09], [0, 0.09]), c); for (let i = 0; i < 13; i++) { const a = i * 2.4, q = 0.6 + (i % 4) * 0.22; l.pon('tela', piel(3, 6, (u, v) => { const s = (u - 0.5) * 0.05 * Math.sin(PI * Math.min(1, v * 0.92 + 0.08)); return [Math.sin(v * 1.5 * q) * 0.12, 0.09 + v * 0.17 * (1.3 - q * 0.42) - v * v * 0.05 * q, s]; }), i % 3 ? '#5f8a4a' : '#7ba35c', 0, 0, 0, a); } });
  });
  // brazos de bronce con una lamparita, arriba de cada cartel
  const foco = (lado: Lado, ...xs: number[]) => o.muro(lado, () => { for (const x of xs) { l.pon('metal', cil(0.03, 0.034, 0.012, 18), '#d9ab5c', x, H - 0.17, 0.006, 0, PI / 2); l.pon('metal', tubo(0.0065, 18, 8, [x, H - 0.17, 0], [x, H - 0.13, 0.16], [x, H - 0.13, 0.3], [x, H - 0.19, 0.38]), '#d9ab5c'); l.dentro(en(x, H - 0.225, 0.392, 0, 0.42), () => { l.pon('brillo', torno(24, [0.012, 0.045], [0.026, 0.04], [0.034, 0.0], [0.062, -0.046], [0.064, -0.055]), CHAPA); l.pon('luz', torno(24, [0.061, -0.053], [0.032, -0.008], [0.01, 0.0]), '#ffe2ae'); l.pon('luz', esf(0.021, 12, 8), '#fff3d4', 0, -0.03, 0); }); } });
  foco('n', -2.4, 0.1, 2.5); foco('s', -LOGRO.x, 0.0, 1.1, -REPISA.x);
  // lámpara del medio
  { const y = 2.34; l.pon('mate', cil(0.006, 0.006, H - y - 0.08, 5), '#2a211b', 0, (H + y + 0.08) / 2, 0.1); l.pon('metal', cil(0.026, 0.034, 0.09, 14), '#d9ab5c', 0, y + 0.1, 0.1); l.pon('brillo', torno(36, [0.036, 0.08], [0.09, 0.066], [0.17, 0.02], [0.25, -0.06], [0.262, -0.078]), '#f3e8cf', 0, y, 0.1); l.pon('luz', torno(36, [0.257, -0.074], [0.165, 0.012], [0.03, 0.058]), '#ffdfae', 0, y, 0.1); l.pon('luz', esf(0.05, 16, 12), '#fff1cf', 0, y - 0.02, 0.1); }

  // ---------- chapas de cada zona ----------
  const clara = (t: string, w: number, h: number, x: number, y: number) => { l.pon('papel', o.papel(t, w, h, Math.round(w * 420), (c, W, H) => { suave(c, W, H); escribir(c, t, W / 2, H * 0.53, H * 0.5, { al: 'center', peso: 750, max: W - H * 0.6 }); }), '#ffffff', x, y, 0.0315); fondoChapa(w, h, x, y, '#8a6a48'); };
  const fondoChapa = (w: number, h: number, x: number, y: number, c = '#7f1a22') => l.pon('brillo', caja(w + 0.03, h + 0.03, 0.022, 0.006), c, x, y, 0.0195);
  /** Las del frente dicen el orden en que se hacen las cosas. */
  const numerada = (n: number, t: string, w: number, h: number, x: number, y: number) => { l.pon('papel', o.papel('paso' + n, w, h, Math.round(w * 520), paso(n, t)), '#ffffff', x, y, 0.0315); fondoChapa(w, h, x, y); };
  const marco = (w: number, h: number, x: number, y: number, b = 0.05, color = MADERA_OSC, mat = 'madera') => { for (const s of [-1, 1]) { l.pon(mat, caja(b, h + b * 2, 0.045, 0.009), color, x + s * (w / 2 + b / 2), y, 0.0225); l.pon(mat, caja(w, b, 0.045, 0.009), color, x, y + s * (h / 2 + b / 2), 0.0225); } };

  // ---------- pared del fondo: niveles y dificultad ----------
  const NIV = { x: -1.14, y: 1.55, w: 4.72, h: 1.32 }, PIZ = { x: 2.52, y: 1.6, w: 2.0, h: 1.22 }, CAB = 2.46;
  o.muro('n', () => {
    l.pon('corcho', caja(NIV.w, NIV.h, 0.016), '#ffffff', NIV.x, NIV.y, 0.01); marco(NIV.w, NIV.h, NIV.x, NIV.y); numerada(1, 'Elegí el nivel', 2.1, 0.36, NIV.x, CAB);
    numerada(2, 'Elegí la dificultad', 2.1, 0.36, PIZ.x, CAB); marco(PIZ.w, PIZ.h, PIZ.x, PIZ.y, 0.05); l.pon('madera', caja(1.7, 0.016, 0.1, 0.005), MADERA_OSC, PIZ.x, PIZ.y - PIZ.h / 2 - 0.045, 0.09);
    for (const [i, c] of ['#f7f4e8', '#ffd867', '#e79a9a', '#f7f4e8'].entries()) l.pon('mate', cil(0.007, 0.007, 0.075 - i * 0.012, 9), c, PIZ.x - 0.5 + i * 0.14, PIZ.y - PIZ.h / 2 - 0.0295, 0.09 + (i % 2) * 0.015, 0.4 * i, 0, PI / 2); l.pon('mate', caja(0.15, 0.03, 0.055, 0.008), '#8a5a3a', PIZ.x + 0.45, PIZ.y - PIZ.h / 2 - 0.022, 0.09, 0.12); l.pon('mate', caja(0.146, 0.018, 0.052, 0.004), '#4a5a60', PIZ.x + 0.45, PIZ.y - PIZ.h / 2 - 0.002, 0.09, 0.12);
  });
  o.muro('e', () => numerada(3, 'Entrá a jugar', 1.86, 0.36, PUERTA.z, 2.62));

  // ---------- mejoras ----------
  { const { x: mx, w, d, h } = MESADA, mz = F / 2 - d / 2 - 0.02; l.dentro(en(mx, 0, mz, PI), () => {
    l.pon('madera', caja(w, 0.05, d, 0.014), MADERA_OSC, 0, h - 0.025, 0); l.pon('mueble', caja(w - 0.08, 0.09, d - 0.1), '#8a7464', 0, 0.045, -0.02); l.pon('mueble', caja(w - 0.04, h - 0.14, d - 0.06), '#e4d6c6', 0, 0.09 + (h - 0.14) / 2, -0.01); const n = 5;
    for (let i = 0; i < n; i++) { const x = -w / 2 + 0.02 + ((w - 0.04) * (i + 0.5)) / n, a = (w - 0.04) / n - 0.03; l.pon('mueble', caja(a, 0.17, 0.022, 0.008), MADERA_OSC, x, 0.745, d / 2 - 0.035); l.pon('metal', caja(0.1, 0.012, 0.018, 0.004), '#d9ab5c', x, 0.745, d / 2 - 0.016); l.pon('mueble', caja(a, 0.52, 0.022, 0.008), MADERA_OSC, x, 0.375, d / 2 - 0.035); l.pon('mueble', caja(a - 0.12, 0.4, 0.012, 0.006), '#d8cabb', x, 0.375, d / 2 - 0.025); l.pon('metal', esf(0.013, 10, 8), '#d9ab5c', x + (i % 2 ? -1 : 1) * (a / 2 - 0.045), 0.4, d / 2 - 0.012); }
  }); o.solido(mx, mz, w, d, h, 0.85, 0.16); }
  o.muro('s', () => { clara('Mejoras', 1.3, 0.24, -MESADA.x, 2.4); marco(1.98, 0.5, -MESADA.x, 1.93, 0.035); });

  // ---------- estante de hallazgos ----------
  { const { x: rx, w, d, col, fil, y, paso } = REPISA, rz = F / 2 - d / 2 - 0.01, alto = y + fil * paso + 0.03; l.dentro(en(rx, 0, rz, PI), () => {
    l.pon('madera', caja(w - 0.03, alto - 0.01, 0.018), '#e2cfb4', 0, alto / 2, -d / 2 + 0.01); for (const s of [-1, 1]) l.pon('madera', caja(0.032, alto, d, 0.005), MADERA_OSC, s * (w / 2 - 0.016), alto / 2, 0); for (let i = 1; i < col; i++) l.pon('madera', caja(0.016, alto - y, d - 0.03), MADERA_OSC, -w / 2 + (w * i) / col, y + (alto - y) / 2 - 0.02, -0.005);
    for (let j = 0; j <= fil; j++) l.pon('madera', caja(w - 0.05, 0.02, d - 0.014), MADERA_OSC, 0, y + j * paso, 0); l.pon('madera', caja(w + 0.05, 0.035, d + 0.04, 0.01), MADERA_OSC, 0, alto, 0.01); l.pon('mueble', caja(w - 0.05, 0.07, d - 0.03), '#8a7464', 0, 0.035, 0); for (const s of [-1, 1]) { l.pon('madera', caja(w / 2 - 0.05, y - 0.11, 0.02, 0.006), '#f0e0c8', s * (w / 4 - 0.008), 0.07 + (y - 0.09) / 2, d / 2 - 0.018); l.pon('metal', esf(0.012, 10, 8), '#d9ab5c', s * 0.05, 0.16, d / 2); }
    // los tres lugares que sobran, con cosas de la casa
    const cx = (i: number) => -w / 2 + (w * ((i % col) + 0.5)) / col, cy = (i: number) => y + 0.01 + (fil - 1 - Math.floor(i / col)) * paso; o.libros(cx(22) - 0.15, cy(22), 0.31, 0.22, LOMOS); o.frasco(cx(23), cy(23), 0.02, 0.09, 0.26, '#d9a040', 'vertebra'); o.pilaPapeles(cx(24), cy(24), 0, 7, 0.2);
  }); o.solido(rx, rz, w, d, alto, 0.85, 0.12); o.muro('s', () => fondoChapa(1.86, 0.24, -rx, 2.4, '#8a6a48')); }

  // ---------- escritorio ----------
  { const { z, w, d, h } = ESCRITORIO; l.dentro(en(A / 2 - d / 2 - 0.03, 0, z, -PI / 2), () => {
    l.pon('mueble', caja(w, 0.045, d, 0.013), MADERA_OSC, 0, h - 0.0225, 0); for (const s of [-1, 1]) { l.pon('mueble', caja(0.4, h - 0.1, d - 0.08, 0.008), MADERA_OSC, s * (w / 2 - 0.23), 0.055 + (h - 0.1) / 2, 0); for (let i = 0; i < 3; i++) { l.pon('mueble', caja(0.355, 0.18, 0.02, 0.007), '#e9dccd', s * (w / 2 - 0.23), 0.16 + i * 0.2, d / 2 - 0.036); l.pon('metal', new THREE.TorusGeometry(0.024, 0.0045, 6, 14), '#d9ab5c', s * (w / 2 - 0.23), 0.15 + i * 0.2, d / 2 - 0.02); } } l.pon('mueble', caja(w - 0.9, 0.36, 0.02), MADERA_OSC, 0, 0.5, -d / 2 + 0.08);
    l.dentro(en(-0.6, h, -0.12, 0.7), () => velador(l)); l.pon('papel', o.papel('carpeta', 0.62, 0.42, 200, (x, a, b) => { x.fillStyle = '#7c2a30'; x.fillRect(0, 0, a, b); x.strokeStyle = 'rgba(246,220,140,.6)'; x.lineWidth = 2; x.strokeRect(8, 8, a - 16, b - 16); }), '#ffffff', 0.0, h + 0.002, 0.1, 0, -PI / 2);
    // lapicero, mate y papeles
    l.dentro(en(0.36, h, -0.22), () => { l.pon('brillo', cil(0.038, 0.034, 0.1, 20), '#2d6a6a', 0, 0.05, 0); for (const [i, c] of ['#e0a32c', '#b5202d', '#3b6ea5', '#2a2a2a', '#e8dcc2'].entries()) l.pon('mate', cil(0.004, 0.004, 0.155, 7), c, Math.cos(i * 1.4) * 0.017, 0.105, Math.sin(i * 1.4) * 0.017, 0, Math.sin(i * 1.4) * 0.17, -Math.cos(i * 1.4) * 0.17); });
    l.dentro(en(-0.36, h, 0.2, -0.5), () => { l.pon('brillo', torno(24, [0, 0], [0.024, 0], [0.041, 0.028], [0.038, 0.058], [0.03, 0.078], [0.027, 0.074], [0, 0.07]), '#8a4426'); l.pon('metal', new THREE.TorusGeometry(0.029, 0.004, 8, 24), '#ececea', 0, 0.078, 0, 0, PI / 2); l.pon('mate', cil(0.026, 0.026, 0.004, 16), '#7c8f3c', 0, 0.073, 0); l.pon('metal', cil(0.003, 0.003, 0.13, 7), '#efece2', 0.022, 0.115, 0, 0, 0, -0.3); });
    o.pilaPapeles(0.1, h, -0.24, 4, 0.19);
  }); o.solido(A / 2 - d / 2 - 0.03, z, d, w, h, 0.85, 0.16); o.silla(2.62, z + 0.06, PI / 2 + 0.22, false, '#ffffff', '#7c1f28'); }
  o.muro('s', () => { marco(1.46, 0.86, -LOGRO.x, LOGRO.y, 0.045); });
  // arriba del escritorio, un dibujo; abajo de los logros, una planta de pie
  o.muro('e', () => { l.pon('papel', o.papel('logo-lapiz', 0.92, 0.65, 620, hojaLapiz('', 2)), '#ffffff', ESCRITORIO.z, 1.72, 0.014); marco(0.92, 0.65, ESCRITORIO.z, 1.72, 0.04); });
  l.dentro(en(-2.95, 0, F / 2 - 0.34), () => {
    l.pon('mate', torno(28, [0, 0], [0.15, 0], [0.19, 0.3], [0.21, 0.305], [0.21, 0.36], [0.185, 0.36], [0.175, 0.31], [0, 0.31]), '#b5583a');
    for (let i = 0; i < 17; i++) { const a = i * 2.4, q = 0.55 + (i % 5) * 0.2; l.pon('tela', piel(4, 8, (u, v) => { const s = (u - 0.5) * 0.12 * Math.sin(PI * Math.min(1, v * 0.9 + 0.1)); return [Math.sin(v * 1.35 * q) * 0.24, 0.3 + v * 0.62 * (1.25 - q * 0.42) - v * v * 0.12 * q, s]; }), i % 3 ? '#4f7d46' : '#6d9a55', 0, 0, 0, a); }
  }); o.solido(-2.95, F / 2 - 0.34, 0.4, 0.4, 0.9, 0.8, 0.14);

  // ---------- a la izquierda: el sillón bajo la ventana ----------
  l.dentro(en(-A / 2 + 0.5, 0, VENTANA.z, PI / 2), () => {
    const c = '#8a3a34', c2 = '#9c4840'; l.pon('tela', bulto(1.62, 0.26, 0.74, 0.24, 36, 10), c, 0, 0.27, 0); for (const s of [-1, 1]) { l.pon('tela', bulto(0.7, 0.17, 0.62, 0.38, 24, 8), c2, s * 0.355, 0.42, 0.06); l.pon('tela', bulto(0.72, 0.52, 0.2, 0.42, 24, 12, (a, b) => 1 + 0.012 * Math.sin(a * 7) * Math.cos(b * 5)), c2, s * 0.36, 0.66, -0.22, 0, -0.16); l.pon('tela', bulto(0.19, 0.42, 0.76, 0.4, 18, 10), c, s * 0.85, 0.4, 0.0); for (const k of [-1, 1]) l.pon('mueble', cil(0.024, 0.016, 0.16, 8), '#ffffff', s * 0.74, 0.08, k * 0.28); } l.pon('tela', bulto(1.7, 0.7, 0.18, 0.3, 30, 12), c, 0, 0.5, -0.32, 0, -0.1);
    l.pon('tela', bulto(0.4, 0.37, 0.13, 0.5, 20, 10), '#d8a94e', -0.56, 0.64, 0.0, 0.25, -0.32, 0.18); l.pon('tela', bulto(0.36, 0.33, 0.12, 0.5, 20, 10), '#efe3c6', 0.58, 0.63, 0.0, -0.3, -0.34, -0.12);
  }); o.solido(-A / 2 + 0.44, VENTANA.z, 0.82, 1.9, 0.85, 0.8, 0.16);
  // la salida: el cartel verde de siempre, prendido, y abajo a dónde lleva
  o.muro('o', () => {
    const x = -SALIDA.z; l.pon('mate', caja(0.86, 0.3, 0.09, 0.012), '#dfe5df', x, 2.5, 0.045);
    l.pon('visor', o.papel('salida', 0.8, 0.24, 520, (c, W, H) => {
      c.fillStyle = '#157a4a'; c.fillRect(0, 0, W, H); escribir(c, 'SALIDA', H * 1.42, H * 0.54, H * 0.6, { peso: 800, color: '#ffffff', max: W - H * 1.65 });
      // alguien que se va por una puerta
      const u = H / 24; c.save(); c.translate(H * 0.2, 0); c.fillStyle = '#ffffff'; c.fillRect(1 * u, 4 * u, 9 * u, 16 * u); c.strokeStyle = '#157a4a'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = 2.4 * u; c.fillStyle = '#157a4a'; c.beginPath(); c.arc(7 * u, 7.6 * u, 1.7 * u, 0, 7); c.fill();
      c.beginPath(); c.moveTo(6.6 * u, 11 * u); c.lineTo(5.4 * u, 15 * u); c.lineTo(7.4 * u, 17 * u); c.lineTo(7 * u, 20 * u); c.moveTo(5.4 * u, 15 * u); c.lineTo(3.4 * u, 18.4 * u); c.stroke(); c.lineWidth = 1.7 * u; c.beginPath(); c.moveTo(3.4 * u, 13 * u); c.lineTo(4.6 * u, 11 * u); c.lineTo(8.6 * u, 11.4 * u); c.stroke();
      c.strokeStyle = '#ffffff'; c.lineWidth = 2.4 * u; c.beginPath(); c.moveTo(12.5 * u, 12 * u); c.lineTo(21 * u, 12 * u); c.moveTo(17.4 * u, 8.2 * u); c.lineTo(21.2 * u, 12 * u); c.lineTo(17.4 * u, 15.8 * u); c.stroke(); c.restore();
    }), '#ffffff', x, 2.5, 0.092);
    l.pon('papel', o.papel('al-menu', 0.74, 0.3, 420, (c, W, H) => { suave(c, W, H); escribir(c, 'Volver al menú', W / 2, H * 0.53, H * 0.42, { al: 'center', peso: 750, max: W - H * 0.4 }); }), '#ffffff', x, 1.62, 0.052);
  });
  l.pon('papel', o.papel('alfombra', 3.3, 2.1, 1180, alfombra), '#ffffff', -0.1, 0.006, -0.05, 0, -PI / 2, 0); o.sombras.push({ x: -0.1, z: -0.05, w: 3.3, d: 2.1, f: 0.22, difusa: 0.05 }); o.charcos.push({ x: 0, z: 0.1, r: 2.4, color: 'rgb(26,20,12)' });
  o.papelera(3.42, -0.22);

  // ---------- puertas ----------
  const hoja = (p: Lote, w: number, alto: number, lado: number, vidrio: string) => {
    const m = 0.11, y0 = 0.78, yv = (alto + y0) / 2 - 0.02, av = alto - y0 - 0.2, c = '#c98f5c'; p.pon('madera', caja(w, y0, 0.045), c, 0, y0 / 2 + 0.005, 0); p.pon('madera', caja(w, 0.14, 0.045), c, 0, alto - 0.075, 0); for (const k of [-1, 1]) p.pon('madera', caja(m, alto - y0 - 0.1, 0.045), c, k * (w / 2 - m / 2), (alto + y0) / 2 - 0.04, 0);
    p.pon('madera', caja(0.028, av + 0.14, 0.034), c, 0, yv - 0.04, 0); for (const k of [-0.17, 0.17]) p.pon('madera', caja(w - m * 2, 0.028, 0.034), c, 0, yv + av * k, 0); p.pon('luz', new THREE.PlaneGeometry(w - m * 2 + 0.02, av + 0.14), vidrio, 0, yv - 0.04, -0.012); p.pon('madera', caja(w - 0.24, y0 - 0.28, 0.018, 0.008), '#e0ac78', 0, y0 / 2 + 0.02, 0.026);
    p.pon('metal', caja(0.05, 0.2, 0.01, 0.004), '#d9ab5c', lado * (w / 2 - 0.055), 1.02, 0.026); p.pon('metal', tubo(0.009, 14, 8, [lado * (w / 2 - 0.055), 1.04, 0.03], [lado * (w / 2 - 0.055), 1.04, 0.07], [lado * (w / 2 - 0.09), 1.04, 0.075], [lado * (w / 2 - 0.17), 1.035, 0.073]), '#d9ab5c');
  };
  o.muro('e', () => { const { z, w, h } = PUERTA; for (const s of [-1, 1]) l.pon('mueble', caja(0.11, h + 0.1, 0.18, 0.012), MADERA_OSC, z + s * (w / 2 + 0.045), (h + 0.1) / 2, 0.02); l.pon('mueble', caja(w + 0.2, 0.11, 0.18, 0.012), MADERA_OSC, z, h + 0.045, 0.02); l.pon('luz', new THREE.PlaneGeometry(w + 1.6, h + 0.8), '#f0c98c', z, h / 2, -0.9); l.pon('madera', caja(w, 0.016, 0.9), '#c9a47c', z, 0.0, -0.45); });
  o.muro('o', () => { const { z, w, h } = SALIDA, x = z; for (const s of [-1, 1]) l.pon('mueble', caja(0.1, h + 0.09, 0.17, 0.012), MADERA_OSC, -x + s * (w / 2 + 0.04), (h + 0.09) / 2, 0.02); l.pon('mueble', caja(w + 0.18, 0.1, 0.17, 0.012), MADERA_OSC, -x, h + 0.04, 0.02); l.dentro(en(-x, 0, -0.02), () => hoja(l, w - 0.02, h - 0.01, 1, '#b98f60')); l.pon('tela', caja(0.8, 0.014, 0.46, 0.005), '#6b4a3a', -x, 0.007, 0.42); });

  // ---------- lo que se mueve ----------
  const din = new THREE.Group(); o.grupo.add(din); const inv = new THREE.MeshBasicMaterial({ visible: false }); o.basura.push(inv);
  const BASE: Record<Lado, THREE.Matrix4> = { n: en(0, 0, -F / 2), s: en(0, 0, F / 2, PI), o: en(-A / 2, 0, 0, PI / 2), e: en(A / 2, 0, 0, -PI / 2) };
  /** Cuelga algo de una pared, en las mismas coordenadas que `muro`. */
  const colgar = <T extends THREE.Object3D>(q: T, lado: Lado, x: number, y: number, z: number, giro = 0): T => { BASE[lado].clone().multiply(en(x, y, z, 0, 0, giro)).decompose(q.position, q.quaternion, q.scale); din.add(q); return q; };
  const tableros: Tablero[] = [], tabla = (d: DefTablero, lado: Lado, x: number, y: number, z: number, giro = 0) => { const t = new Tablero(d, o.amb, aniso); tableros.push(t); colgar(t.malla, lado, x, y, z, giro); return t; };
  // fotos de las salas
  const fotos = new Map<string, HTMLImageElement>(); let vivo = true, e: EstadoBase | null = null;
  const traerFotos = Promise.all(SALAS.map(async (s) => { const i = new Image(); i.src = `./salas/${s.id}.webp`; try { await i.decode(); fotos.set(s.id, i); } catch { console.warn('Sin foto de', s.id); } }));
  const fichas = SALAS.map((s, i) => { const x = NIV.x + (i - 2) * 0.932, g = [0.006, -0.008, 0.004, -0.005, 0.009][i], t = tabla(fichaSala(s, () => fotos.get(s.id) ?? null, [-0.012, 0.014, -0.008, 0.011, -0.014][i]), 'n', x, NIV.y - 0.004, 0.0225, g); o.muro('n', () => { l.pon('sombrita', new THREE.PlaneGeometry(1.1, 1.48), '#ffffff', x + 0.008, NIV.y - 0.02, 0.0195, 0, 0, g); for (const k of [-1, 1]) l.pon('metal', cil(0.0085, 0.0085, 0.004, 14), '#d9ab5c', x + k * 0.415, NIV.y + 0.575, 0.0245, 0, PI / 2); }); return t; });
  tabla(pizarronDificultad, 'n', PIZ.x, PIZ.y, 0.014); tabla(cartelPuntos, 's', -MESADA.x, 1.93, 0.014); tabla(cabezaHallazgos, 's', -REPISA.x, 2.4, 0.0315); tabla(panelLogros, 's', -LOGRO.x, LOGRO.y, 0.014);
  // el cartel de la puerta cuelga de dos cadenitas, por delante de las hojas
  const tPuerta = tabla(cartelPuerta((s) => fotos.get(s) ?? null), 'e', PUERTA.z, 1.5, 0.1255); o.muro('e', () => { const z = PUERTA.z; l.pon('mueble', caja(1.3, 1.22, 0.024, 0.008), MADERA_OSC, z, 1.5, 0.1125); for (const s of [-1, 1]) { l.pon('metal', cil(0.0035, 0.0035, 0.2, 6), '#e0c890', z + s * 0.5, 2.215, 0.1125); for (let i = 0; i < 6; i++) l.pon('metal', new THREE.TorusGeometry(0.009, 0.0022, 5, 10), '#e0c890', z + s * 0.5, 2.13 + i * 0.032, 0.1125, i % 2 ? PI / 2 : 0); } });
  const hojas = [-1, 1].map((s) => { const q = new THREE.Group(), g = new THREE.Group(), p = new Lote(), w = PUERTA.w / 2 - 0.002; hoja(p, w, PUERTA.h - 0.01, -s, '#e2b478'); if (s > 0) p.pon('madera', caja(0.04, PUERTA.h - 0.02, 0.016, 0.005), '#c98f5c', -w / 2, PUERTA.h / 2, 0.028); p.armar(M, ['luz'], g); g.position.x = -s * w / 2; q.add(g); return colgar(q, 'e', PUERTA.z + s * (PUERTA.w / 2), 0, -0.02); });
  const giroHojas = hojas.map((h) => h.rotation.y);

  // objetos sueltos
  const cosas: Cosa[] = [], cosa = (accion: AccionBase, g: THREE.Object3D, zona: [number, number, number], dice: Cosa['dice'], alza = 0.02, alcance = CERCA) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(...zona), inv); b.position.y = zona[1] / 2; g.add(b); const c: Cosa = { accion, g, blanco: b, alcance, dice, alza, y: g.position.y, r: new Resorte(0, 260, 17), salto: 9, bien: true }; cosas.push(c); return c;
  };
  const armada = (hace: (l: Lote) => void) => { const g = new THREE.Group(), p = new Lote(); hace(p); p.armar(M, ['luz', 'papel'], g); return g; };
  const enPuerta = (e: EstadoBase) => { const q = resumen(e); return { titulo: 'Jugar', detalle: `${q.sala}, ${q.turno}`, puede: q.puede }; };
  cosa({ a: 'empezar' }, colgar(new THREE.Group(), 'e', PUERTA.z, 0, 0.02), [PUERTA.w, PUERTA.h, 0.06], enPuerta, 0, LEJOS); cosa({ a: 'salir' }, colgar(new THREE.Group(), 'o', -SALIDA.z, 0, 0.05), [SALIDA.w, 2.56, 0.08], () => ({ titulo: 'Volver al menú', puede: true }), 0, LEJOS);
  // mejoras: el objeto adelante y su etiqueta apoyada contra la pared
  const mej = MEJORAS.map((m, i) => {
    const x = -MESADA.x - MESADA.w / 2 + (MESADA.w * (i + 0.5)) / MEJORAS.length, t = tabla(etiquetaMejora(m.id), 's', x, MESADA.h + 0.42, 0.0285, [0.008, -0.01, 0.006, -0.006, 0.01][i]); l.dentro(BASE.s, () => { l.pon('mueble', caja(0.55, 0.47, 0.016, 0.006), MADERA_OSC, x, MESADA.h + 0.42, 0.0185); });
    const g = new THREE.Group(), cuerpo = new THREE.Group(); g.add(cuerpo); colgar(g, 's', x, MESADA.h, 0.36); return { m, t, g, cuerpo, n: -1, c: cosa({ a: 'comprar', v: m.id }, g, TAM_MEJORA[m.id], (e) => { const k = compra(e.partida, m); return { titulo: m.nombre, detalle: `${m.texto} ${k.texto}.`, puede: k.puede }; }, 0.025) };
  });
  const rearmar = (id: IdMejora, n: number) => { const q = mej.find((k) => k.m.id === id)!; if (q.n === n) return; q.n = n; for (const k of [...q.cuerpo.children]) { (k as THREE.Mesh).geometry.dispose(); k.removeFromParent(); } const p = new Lote(); MEJORA[id](p, n); p.armar(M, ['luz'], q.cuerpo); q.cuerpo.updateMatrixWorld(true); r.shadowMap.needsUpdate = true; };
  // escritorio
  const sobre = (hace: (l: Lote) => void, x: number, z: number, giro: number) => { const g = armada(hace), p = ESCRITORIO; BASE.e.clone().multiply(en(p.z + x, p.h, p.d / 2 + 0.03 + z, giro)).decompose(g.position, g.quaternion, g.scale); din.add(g); return g; };
  cosa({ a: 'cuaderno' }, sobre(cuaderno, 0.02, 0.1, 0.12), [0.3, 0.09, 0.36], () => ({ titulo: 'Cuaderno', detalle: 'Las fichas de todas las piezas', puede: true })); const gRadio = sobre(radio, 0.58, -0.08, -0.3); cosa({ a: 'radio' }, gRadio, [0.42, 0.32, 0.22], (e) => ({ titulo: 'Radio', detalle: e.musica ? 'Apagar la música' : 'Prender la música', puede: true }));
  // hallazgos: un lugar por cosa olvidada
  const lugar = (i: number) => { const { x, w, d, col, fil, y, paso } = REPISA; return { x: -x - w / 2 + (w * ((i % col) + 0.5)) / col, y: y + 0.01 + (fil - 1 - Math.floor(i / col)) * paso, z: d / 2 + 0.03 }; };
  const enRepisa = new THREE.Group(); din.add(enRepisa); let hallados = '?';
  const huecos = RASTROS.map(({ r: q, t }, i) => {
    const p = lugar(i), g = colgar(new THREE.Group(), 's', p.x, p.y, p.z), frente = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), inv); frente.scale.set(REPISA.w / REPISA.col - 0.03, REPISA.paso - 0.03, 1); frente.position.set(0, REPISA.paso / 2 - 0.012, REPISA.d / 2 - 0.02); g.add(frente);
    const c = cosa({ a: 'hallazgo', v: q.id }, g, [REPISA.w / REPISA.col - 0.02, REPISA.paso - 0.02, REPISA.d - 0.03], (e) => (e.partida.rastros.includes(q.id) ? { titulo: q.titulo, detalle: t.titulo, puede: true } : { titulo: 'Todavía no lo encontraste', detalle: `Alguien lo dejó en «${t.titulo}»`, puede: false }), 0); return { q, p, frente, c };
  });
  const vacio: Pintor = (x, w, h) => { x.fillStyle = '#f7eed8'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,90,60,.55)'; x.lineWidth = w * 0.03; x.setLineDash([w * 0.07, w * 0.055]); x.strokeRect(w * 0.1, w * 0.1, w * 0.8, h - w * 0.2); x.setLineDash([]); x.fillStyle = 'rgba(120,90,60,.7)'; x.font = `700 ${h * 0.5}px Archivo, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', w / 2, h * 0.53); }; const gVacio = o.papel('vacio', 0.17, 0.2, 128, vacio);
  /** Todo lo encontrado se une en pocas mallas: son hasta veintidós objetos con varios materiales cada uno. */
  function llenarRepisa(tiene: string[]) {
    const k = RASTROS.filter((q) => tiene.includes(q.r.id)).map((q) => q.r.id).join(); if (k === hallados) return; hallados = k; for (const q of [...enRepisa.children]) { (q as THREE.Mesh).geometry.dispose(); q.removeFromParent(); }
    const porMat = new Map<THREE.Material, THREE.BufferGeometry[]>(), p = new Lote(), caja3 = new THREE.Box3(), tam = new THREE.Vector3(), cen = new THREE.Vector3();
    huecos.forEach(({ q, p: s }, i) => {
      if (!tiene.includes(q.id)) { p.dentro(BASE.s, () => { p.pon('papel', gVacio, '#ffffff', s.x, s.y + 0.1, s.z - 0.02, 0.0, -0.13, ((i * 7) % 5 - 2) * 0.012); p.pon('madera', caja(0.1, 0.014, 0.03, 0.003), '#ffffff', s.x, s.y + 0.007, s.z + 0.002); }); return; }
      const c = crearRastro(q.tipo); c.updateMatrixWorld(true); caja3.setFromObject(c, true); caja3.getSize(tam);
      // lo chato va parado contra el fondo, para que se vea qué es
      if (tam.y < Math.max(tam.x, tam.z) * 0.32) { c.rotation.set(1.25, 0, 0); c.updateMatrixWorld(true); caja3.setFromObject(c, true); caja3.getSize(tam); } caja3.getCenter(cen); const giro = ((i * 5) % 7 - 3) * 0.07, e = Math.min(1.35, 0.3 / tam.x, 0.29 / tam.y, 0.27 / tam.z);
      const m = BASE.s.clone().multiply(en(s.x, s.y, s.z, giro, 0, 0, e)).multiply(new THREE.Matrix4().makeTranslation(-cen.x, -caja3.min.y, -cen.z));
      c.traverse((h) => { if (!(h instanceof THREE.Mesh)) return; const g = (h.geometry as THREE.BufferGeometry).clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(m, h.matrixWorld)); h.geometry.dispose(); const mat = h.material as THREE.Material; if (!porMat.has(mat)) porMat.set(mat, []); porMat.get(mat)!.push(g); });
    });
    p.armar(M, ['papel'], enRepisa); for (const [m, gs] of porMat) { const u = gs.length > 1 ? mergeGeometries(gs) : gs[0], lista = u ? [u] : gs; if (u && gs.length > 1) for (const g of gs) g.dispose(); for (const g of lista) { const k = new THREE.Mesh(g, m); k.castShadow = !m.transparent; k.receiveShadow = true; enRepisa.add(k); } } enRepisa.updateMatrixWorld(true); r.shadowMap.needsUpdate = true;
  }
  // la chinche que marca lo elegido
  const pin = armada(chinche); pin.traverse((q) => { q.castShadow = false; }); din.add(pin); const pinEn = new THREE.Vector3(), pinDe = new THREE.Vector3(), pinQ = BASE.n.clone(); let pinT = 1, conPin = false; pin.quaternion.setFromRotationMatrix(pinQ).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.32, 0.22, 0))); pin.scale.setScalar(1.15); pin.visible = false;
  // marcos de luz: uno sigue a la mirada y el otro responde al toque
  const mira = new Marco(), golpe = new Marco(); din.add(mira.malla, golpe.malla); let mirado: { t?: Tablero; c?: Cosa; tono: string } | null = null, miraA = 0, golpeT = 9;
  // notas que salen de la radio
  const cn = document.createElement('canvas'); cn.width = cn.height = 64; { const x = cn.getContext('2d')!; x.fillStyle = '#fff4d0'; x.beginPath(); x.ellipse(22, 48, 12, 9, -0.3, 0, 7); x.fill(); x.fillRect(31, 10, 5, 38); x.beginPath(); x.moveTo(36, 10); x.quadraticCurveTo(54, 18, 50, 34); x.quadraticCurveTo(48, 24, 36, 22); x.fill(); } const tn = aTextura(cn), notas = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tn, transparent: true, depthWrite: false, opacity: 0 })); s.scale.setScalar(0.07); s.visible = false; din.add(s); o.basura.push(s.material); return s; }); o.basura.push(tn);
  // papelitos que saltan al canjear
  const PAPELITOS = 26, papelitos = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.017, 0.024), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), PAPELITOS), vuela = Array.from({ length: PAPELITOS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), g: 0 })); papelitos.visible = false; papelitos.frustumCulled = false; for (let i = 0; i < PAPELITOS; i++) papelitos.setColorAt(i, new THREE.Color(['#b5202d', '#fdf8e8', '#e2b64a', '#3f7a66'][i % 4])); din.add(papelitos); o.basura.push(papelitos.material as THREE.Material); let papelT = 9; const mp = new THREE.Matrix4(), qp = new THREE.Quaternion(), ep = new THREE.Euler(), UNO = new THREE.Vector3(1, 1, 1);

  // ---------- luz ----------
  o.luzPrincipal('#ffd9ae', 3.6, sol, 3); o.grupo.add(new THREE.HemisphereLight('#fffaf2', '#b9ada2', 1.5));
  const medio = new THREE.SpotLight(CAL, 9, 6, 1.25, 0.9, 1.5); medio.position.set(0, 2.3, 0.1); medio.target.position.set(0, 0, 0.1); const mesa = new THREE.SpotLight('#ffd08e', 2.4, 2.2, 0.85, 0.8, 1.6); BASE.e.clone().multiply(en(ESCRITORIO.z - 0.56, ESCRITORIO.h + 0.34, 0.36)).decompose(mesa.position, new THREE.Quaternion(), new THREE.Vector3()); mesa.target.position.copy(mesa.position).add(new THREE.Vector3(-0.1, -0.5, 0.12)); o.grupo.add(medio, medio.target, mesa, mesa.target);
  const baja = sol.clone().negate(); o.agregarAire(haces(hs, baja, '#ffd3a0', 0.1, 2)); o.agregarAire(polvo(130, o.amb.medidas, hs, baja, '#ffd9a0'));
  din.traverse((q) => { q.userData.quieto = false; }); const sala = o.terminar('#8a6f54', [8, 40], 0.95); for (const q of [mira, golpe]) q.malla.matrixAutoUpdate = false;

  // ---------- maniquí ----------
  let maniqui: Maniqui | null = null; const cm = Math.abs(Math.cos(MANIQUI.giro)), sm = Math.abs(Math.sin(MANIQUI.giro)), mw = (0.66 * cm + 0.48 * sm) / 2, md = (0.66 * sm + 0.48 * cm) / 2;
  const traerManiqui = cargarManiqui().then((m) => { if (!vivo) { m.soltar(); return; } maniqui = m; m.grupo.position.set(MANIQUI.x, 0, MANIQUI.z); m.grupo.rotation.y = MANIQUI.giro; o.grupo.add(m.grupo); m.grupo.updateMatrixWorld(true); r.shadowMap.needsUpdate = true; }).catch((x) => console.warn('Sin maniquí:', x));

  function dibujar(n: EstadoBase, forzar = false) {
    e = n; for (const t of tableros) t.dibujar(n, forzar && fichas.includes(t)); for (const q of mej) rearmar(q.m.id, n.partida.mejoras[q.m.id] ?? 0); llenarRepisa(n.partida.rastros);
    // la chinche va a la tarjeta elegida
    const quiere: AccionBase = n.extra ? { a: 'extra', v: n.extra } : { a: 'turno', v: n.elegido };
    for (const t of fichas) { const i = t.zonas.findIndex((z) => mismo(z.accion, quiere)); if (i < 0) continue; const m = t.marco(i), p = new THREE.Vector3(0.0, 0.5, 0).applyMatrix4(m.matrixWorld); p.y -= 0.012; if (conPin && p.distanceTo(pinEn) < 0.002) break; pinDe.copy(conPin ? pin.position : p); pinEn.copy(p); pinT = conPin ? 0 : 1; if (!conPin) pin.position.copy(p); conPin = pin.visible = true; break; }
  }
  const listo = Promise.all([traerFotos.then(() => { if (vivo && e) dibujar(e, true); }), traerManiqui]).then(() => {});
  const tono = (t?: Tablero) => (t?.def.tiza ? AMARILLA : ROJO), mallas = tableros.map((t) => t.malla), blancos = cosas.map((c) => c.blanco);

  return {
    grupo: sala.grupo, ancho: A, fondo: F, inicio: { x: 0, z: 1.85, yaw: 0 }, recorrido: RECORRIDO, piso: 'madera', listo,
    cajas: [...sala.cajas, { x0: MANIQUI.x - mw, x1: MANIQUI.x + mw, z0: MANIQUI.z - md, z1: MANIQUI.z + md, alto: 1.77 }],
    apuntar(ray) {
      if (!e) return null; const lejos = ray.far; ray.far = LEJOS; const da = ray.intersectObjects([...mallas, ...blancos], false); ray.far = Math.min(lejos, CERCA); const m = maniqui?.apuntar(ray); ray.far = lejos; let q: ApuntadoBase | null = null;
      for (const h of da) {
        const k = mallas.indexOf(h.object as THREE.Mesh);
        if (k >= 0) { const t = tableros[k], i = t.en(h.uv!); if (h.distance > (t.def.alcance ?? LEJOS)) break; if (i < 0) { if (t === tPuerta) continue; break; } const z = t.zonas[i]; if (!z.puede && h.distance > 3.6) break; /* de lejos no se avisa que algo está cerrado: el candado ya se ve */ q = { accion: z.accion, d: h.distance, titulo: z.titulo, detalle: z.detalle, puede: z.puede, objetos: [t.marco(i)] }; break; }
        const c = cosas[blancos.indexOf(h.object as THREE.Mesh)]; if (h.distance > c.alcance) continue; q = { accion: c.accion, d: h.distance, ...c.dice(e), objetos: c.accion.a === 'empezar' ? [tPuerta.marco(0)] : c.accion.a === 'salir' ? [] : [c.g] }; break;
      }
      if (m && (!q || m.d < q.d)) { const p = PIEZA.get(m.id); if (p) q = { accion: { a: 'ficha', v: m.id }, d: m.d, titulo: p.lado ? conLado(p) : p.nombre, detalle: 'Ver la ficha', puede: true, objetos: [] }; }
      return q;
    },
    resaltar(q) {
      maniqui?.resaltar(q?.accion.a === 'ficha' ? q.accion.v : null); if (!q || q.accion.a === 'ficha') { mirado = null; return; }
      let t = tableros.find((k) => k.zonas.some((z, i) => mismo(z.accion, q.accion) && q.objetos.includes(k.marco(i)))), c = cosas.find((k) => mismo(k.accion, q.accion)); if (!t && q.accion.a === 'empezar') t = tPuerta;
      // la etiqueta y su objeto se marcan juntos
      if (q.accion.a === 'comprar') { const id = q.accion.v; t = mej.find((k) => k.m.id === id)!.t; } if (t && q.accion.a !== 'comprar') c = undefined;
      const sobre = t ? t.marco(t.zonas.findIndex((z) => mismo(z.accion, q.accion))) : q.accion.a === 'hallazgo' ? huecos.find((k) => k.c === c)!.frente : null; mirado = { t, c, tono: tono(t) }; if (sobre) { mira.apoyar(sobre, t === tPuerta ? 0.01 : 0.007); mira.color(q.puede ? mirado.tono : t?.def.tiza ? '#f3f0e2' : '#7d705f', q.accion.a === 'comprar' ? 0.05 : 0.09); miraA = 1; } else miraA = 0;
    },
    dibujar: (n) => dibujar(n),
    toque(q, bien) {
      const c = cosas.find((k) => mismo(k.accion, q)); if (c) { c.salto = 0; c.bien = bien; }
      let t: Tablero | undefined, i = -1; for (const k of tableros) { i = k.zonas.findIndex((z) => mismo(z.accion, q)); if (i >= 0) { t = k; break; } }
      if (t) { golpe.apoyar(t.marco(i), 0.008, 0.005); golpe.color(bien ? (q.a === 'comprar' ? '#2f8a55' : tono(t)) : '#d3202f', bien ? 0.26 : 0.32); golpeT = 0; }
      if (q.a === 'comprar' && bien) { const g = mej.find((k) => k.m.id === q.v)!.g; for (const [k, w] of vuela.entries()) { const a = k * 2.4; w.p.copy(g.position).add(new THREE.Vector3(0, 0.12, 0)); w.v.set(Math.sin(a) * 0.65, 1.5 + (k % 5) * 0.22, -0.35 + Math.cos(a) * 0.55); w.g = a; } papelT = 0; }
    },
    paso(dt, hora) {
      sala.paso(dt, hora);
      const quiere = mirado && miraA ? 1 : 0; mira.alfa += (quiere - mira.alfa) * (1 - Math.exp(-dt * 20)); if (golpeT < 1) { golpeT += dt; golpe.alfa = Math.max(0, 1 - golpeT / 0.45); }
      for (const c of cosas) {
        c.r.obj = mirado?.c === c ? 1 : 0; const mueve = c.salto < 1.2 || c.r.obj || Math.abs(c.r.x) > 0.001; if (!mueve || !(c.alza || c.salto < 1.2)) continue; c.r.paso(dt); let y = c.r.x * c.alza, giro = 0, k = 1;
        if (c.salto < 1.2) { c.salto += dt; const s = c.salto; if (c.accion.a === 'hallazgo') { /* está unido al resto: solo brilla su lugar */ } else if (c.bien) { y += Math.max(0, Math.sin(Math.min(1, s / 0.42) * PI)) * (c.accion.a === 'comprar' ? 0.16 : 0.035); if (c.accion.a === 'comprar') giro = Math.min(1, s / 0.5) * PI * 2; k = 1 + 0.12 * Math.exp(-s * 7) * Math.sin(s * 34); } else giro = 0.2 * Math.exp(-s * 6) * Math.sin(s * 46); }
        const cu = mej.find((q) => q.c === c)?.cuerpo; if (cu) { cu.position.y = y; cu.rotation.y = giro; cu.scale.setScalar(k); } else { c.g.position.y = c.y + y; if (c.accion.a !== 'empezar' && c.accion.a !== 'salir') c.g.scale.setScalar(k); }
      }
      if (pinT < 1) { pinT = Math.min(1, pinT + dt / 0.34); const s = pinT * pinT * (3 - 2 * pinT); pin.position.lerpVectors(pinDe, pinEn, s); pin.position.z += Math.sin(pinT * PI) * 0.16; }
      // las hojas se abren al empezar
      const pu = cosas[0]; if (pu.salto < 1.2 && pu.bien) { const s = Math.min(1, pu.salto / 0.8), a = (1 - (1 - s) ** 3) * 1.15; hojas.forEach((h, i) => { h.rotation.y = giroHojas[i] + (i ? -a : a); }); } else if (hojas[0].rotation.y !== giroHojas[0] && pu.salto >= 1.2) hojas.forEach((h, i) => { h.rotation.y += (giroHojas[i] - h.rotation.y) * (1 - Math.exp(-dt * 3)); if (Math.abs(h.rotation.y - giroHojas[i]) < 0.002) h.rotation.y = giroHojas[i]; });
      const on = !!e?.musica; notas.forEach((n, i) => { const t = (hora * 0.35 + i / 3) % 1; n.visible = on; if (!on) return; n.position.set(gRadio.position.x - 0.04, gRadio.position.y + 0.25 + t * 0.34, gRadio.position.z + Math.sin(t * 7 + i) * 0.05); n.material.opacity = Math.sin(t * PI) * 0.75; }); if (on) gRadio.scale.y = 1 + Math.max(0, Math.sin(hora * 9)) * 0.012;
      if (papelT < 1.6) { papelT += dt; papelitos.visible = papelT < 1.6; for (const [i, w] of vuela.entries()) { w.v.y -= 4.6 * dt; w.v.multiplyScalar(1 - dt * 1.4); w.p.addScaledVector(w.v, dt); w.g += dt * 9; mp.compose(w.p, qp.setFromEuler(ep.set(w.g, w.g * 0.7, i)), UNO); papelitos.setMatrixAt(i, mp); } papelitos.instanceMatrix.needsUpdate = true; }
    },
    calidad: (o) => sala.calidad(o),
    soltar() { vivo = false; maniqui?.grupo.removeFromParent(); maniqui?.soltar(); maniqui = null; for (const t of tableros) t.soltar(); mira.soltar(); golpe.soltar(); papelitos.dispose(); sala.soltar(); },
  };
}
