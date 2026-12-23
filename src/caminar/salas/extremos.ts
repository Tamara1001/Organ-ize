// Taller de ortopedia y yesos: sol de mañana, azulejo verde agua y manos de yeso que saludan desde el estante.
import * as THREE from 'three';
import { MODELOS } from '../../escena/modelos';
import type { DefSala, Sala } from '../tipos';
import { haces, polvo, type Hueco } from './aire';
import { Obra, type Lado } from './obra';
import { afuera, conFlecos, horario, lamina, retrato, revoque, type Pintor } from './papeles';
import { hojaLapiz, pizarrita } from './garabatos';
import { Lote, ambientar, bulto, caja, cil, en, esf, piel, torno, tubo } from './taller';

const PI = Math.PI, YESO = '#f4eee2', LOMOS = ['#4f8f86', '#d9a441', '#c9694a', '#6f8fae', '#efe3c6', '#7d9a5c'] as const;
type V = [number, number, number, number];

// ---------- mano y pie armados con los huesos del juego: sirven para las láminas y para el modelo del taller ----------
/** id, x, y (0 a 1, dedos hacia arriba), largo y giro. */
type Hueso = [string, number, number, number, number];
const MANO: Hueso[] = [
  ['escafoides', 0.415, 0.85, 0.085, 0], ['semilunar', 0.49, 0.865, 0.075, 0], ['piramidal', 0.56, 0.85, 0.068, 0], ['pisiforme', 0.615, 0.83, 0.05, 0], ['trapecio', 0.352, 0.79, 0.075, 0], ['trapezoide', 0.42, 0.775, 0.062, 0], ['hueso_grande', 0.49, 0.775, 0.095, 0], ['ganchoso', 0.568, 0.775, 0.085, 0],
  ['metacarpiano_1', 0.275, 0.705, 0.155, 0], ['metacarpiano_2', 0.4, 0.64, 0.2, 0], ['metacarpiano_3', 0.49, 0.63, 0.195, 0], ['metacarpiano_4', 0.572, 0.645, 0.175, 0], ['metacarpiano_5', 0.648, 0.665, 0.16, 0],
  ['falange_proximal_mano', 0.185, 0.575, 0.105, -0.55], ['falange_proximal_mano', 0.375, 0.465, 0.125, -0.1], ['falange_proximal_mano', 0.49, 0.452, 0.135, 0], ['falange_proximal_mano', 0.602, 0.485, 0.128, 0.12], ['falange_proximal_mano', 0.712, 0.54, 0.1, 0.28],
  ['falange_media_mano', 0.36, 0.36, 0.08, -0.1], ['falange_media_mano', 0.49, 0.337, 0.09, 0], ['falange_media_mano', 0.622, 0.375, 0.085, 0.14], ['falange_media_mano', 0.742, 0.456, 0.062, 0.3],
  ['falange_distal_mano', 0.13, 0.49, 0.075, -0.45], ['falange_distal_mano', 0.351, 0.288, 0.058, -0.1], ['falange_distal_mano', 0.49, 0.258, 0.063, 0], ['falange_distal_mano', 0.636, 0.3, 0.06, 0.15], ['falange_distal_mano', 0.764, 0.396, 0.052, 0.3],
];
const PIE: Hueso[] = [
  ['calcaneo', 0.545, 0.855, 0.21, 0], ['astragalo', 0.475, 0.745, 0.175, 0], ['navicular', 0.425, 0.64, 0.125, 0], ['cuboides', 0.575, 0.665, 0.125, 0], ['cuna_medial', 0.35, 0.565, 0.09, 0], ['cuna_intermedia', 0.425, 0.565, 0.07, 0], ['cuna_lateral', 0.495, 0.575, 0.08, 0],
  ['metatarsiano_1', 0.325, 0.44, 0.17, -0.45], ['metatarsiano_2', 0.418, 0.425, 0.2, -0.05], ['metatarsiano_3', 0.498, 0.44, 0.195, -0.12], ['metatarsiano_4', 0.573, 0.47, 0.19, -0.4], ['metatarsiano_5', 0.645, 0.52, 0.19, -0.55],
  ['falange_proximal_pie', 0.312, 0.298, 0.1, -0.45], ['falange_proximal_pie', 0.417, 0.288, 0.066, -0.45], ['falange_proximal_pie', 0.503, 0.307, 0.062, -0.4], ['falange_proximal_pie', 0.588, 0.345, 0.058, -0.35], ['falange_proximal_pie', 0.668, 0.4, 0.054, -0.3],
  ['falange_distal_pie', 0.31, 0.205, 0.075, -0.5], ['falange_distal_pie', 0.42, 0.232, 0.042, -0.5], ['falange_distal_pie', 0.51, 0.255, 0.04, -0.45], ['falange_distal_pie', 0.6, 0.297, 0.038, -0.4], ['falange_distal_pie', 0.683, 0.357, 0.038, -0.35],
];
function dibujoArmado(r: THREE.WebGLRenderer, hs: Hueso[], n = 760): HTMLCanvasElement {
  const c = document.createElement('canvas'), fotos = new Map<string, HTMLCanvasElement>(); c.width = c.height = n; const x = c.getContext('2d')!;
  for (const [id, a, b, t, g] of hs) { let f = fotos.get(id); if (!f) fotos.set(id, (f = retrato(r, id, [PI / 2, 0, 0], 224))); const w = t * 1.06 * n; x.save(); x.translate(a * n, b * n); x.rotate(PI + g); x.drawImage(f, -w / 2, -w / 2, w, w); x.restore(); }
  return c;
}

// ---------- dibujos propios ----------
/** Huella de una mano mojada en témpera. */
const huellaMano = (c: string, espejo: boolean): Pintor => (x, w, h) => {
  x.fillStyle = '#fbf5e6'; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, h * 0.54); x.scale(espejo ? -w : w, w); x.fillStyle = c; x.strokeStyle = c; x.lineCap = 'round';
  x.beginPath(); x.ellipse(0, 0.13, 0.17, 0.18, 0, 0, 7); x.fill();
  for (const [a, b, d, e, g] of [[-0.12, -0.02, -0.17, -0.25, 0.085], [-0.04, -0.05, -0.05, -0.33, 0.09], [0.045, -0.04, 0.07, -0.3, 0.086], [0.12, 0.0, 0.18, -0.2, 0.075], [-0.15, 0.14, -0.31, 0.0, 0.095]]) { x.lineWidth = g; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }
  x.fillStyle = 'rgba(251,245,230,.5)'; x.beginPath(); x.ellipse(0.02, 0.15, 0.07, 0.05, 0.5, 0, 7); x.fill(); x.strokeStyle = 'rgba(251,245,230,.55)'; x.lineWidth = 0.012; for (const s of [0, 1]) { x.beginPath(); x.arc(-0.06 + s * 0.1, 0.24 - s * 0.16, 0.12, 3.6 + s, 5 + s); x.stroke(); } x.restore();
};
/** Alfombra de goma con las pisadas para practicar la marcha. */
const marcha: Pintor = (x, w, h) => {
  x.fillStyle = '#3f8478'; x.fillRect(0, 0, w, h); x.strokeStyle = '#e9dcb8'; x.lineWidth = w * 0.02; x.strokeRect(w * 0.06, w * 0.06, w * 0.88, h - w * 0.12);
  for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1; x.save(); x.translate(w * (0.5 + s * 0.17), h * (0.9 - i * 0.128)); x.scale(s * w * 0.3, w * 0.3); x.rotate(0.1); x.fillStyle = '#f3e7c6'; x.beginPath(); x.moveTo(-0.08, 0.55); x.bezierCurveTo(-0.27, 0.45, -0.1, 0.1, -0.24, -0.2); x.bezierCurveTo(-0.3, -0.5, 0.25, -0.5, 0.24, -0.15); x.bezierCurveTo(0.24, 0.1, 0.2, 0.6, -0.08, 0.55); x.fill(); for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(-0.19 + k * 0.105, -0.57 + k * k * 0.018, 0.075 - k * 0.009, 0.09 - k * 0.011, 0, 0, 7); x.fill(); } x.restore(); }
  for (let i = 0; i < h; i += 5) { x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(0, i, w, 2); }
};

// ---------- yesos ----------
/** Mano de yeso de 20 cm parada sobre la muñeca. `d`: cada dedo estirado (1) o doblado (0), desde el índice; el último es el pulgar. */
function manoYeso(l: Lote, d: number[], color = YESO, mat = 'mate') {
  l.pon(mat, cil(0.027, 0.033, 0.06, 10), color, 0, 0.03, 0, 0, 0, 0, [1, 1, 0.78]); l.pon(mat, bulto(0.09, 0.105, 0.036, 0.62, 12, 7), color, 0, 0.098, 0);
  [0.066, 0.076, 0.07, 0.054].forEach((la, i) => { const x = 0.033 - i * 0.022, r = 0.0105 - (i === 3 ? 0.0015 : 0); if (d[i]) l.pon(mat, new THREE.CapsuleGeometry(r, la, 2, 7), color, x * 1.12, 0.14 + la / 2, 0.002, 0, 0.08, -x * 2.6); else { l.pon(mat, new THREE.CapsuleGeometry(r * 1.1, 0.02, 2, 7), color, x, 0.143, 0.014, 0, 1.2); l.pon(mat, new THREE.CapsuleGeometry(r, 0.022, 2, 7), color, x, 0.122, 0.028); } });
  if (d[4]) l.pon(mat, new THREE.CapsuleGeometry(0.0125, 0.05, 2, 7), color, 0.058, 0.118, 0.006, 0, 0, -0.62); else l.pon(mat, new THREE.CapsuleGeometry(0.012, 0.042, 2, 7), color, 0.012, 0.105, 0.032, 0, 0, 1.15);
}
/** Pie de 25 cm con la punta hacia +z. Sin dedos queda una horma de zapato. */
function pie(l: Lote, color = YESO, mat = 'mate', dedos = true) {
  const lis = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  l.pon(mat, piel(12, 9, (u, v) => { const a = u * PI * 2, p = Math.pow(Math.max(0, Math.sin(PI * Math.min(1, 0.035 + v * 0.93))), 0.42), w = (0.058 + 0.034 * lis(0.3, 0.75, v)) * p, h = (0.078 - 0.052 * lis(0.35, 0.95, v)) * p; return [Math.cos(a) * w * 0.5 + 0.008 * Math.sin(v * 3), (Math.sin(a) * 0.5 + 0.5) * h, -0.075 + v * 0.215]; }), color);
  if (dedos) { for (let i = 0; i < 5; i++) l.pon(mat, esf(0.0145 - i * 0.0016, 8, 6), color, -0.03 + i * 0.0165, 0.013, 0.144 - i * i * 0.0022, 0, 0, 0, [0.85, 0.85, 1.25]); l.pon(mat, torno(12, [0.036, 0], [0.031, 0.05], [0.034, 0.11], [0.03, 0.115], [0, 0.112]), color, 0, 0.045, -0.034); }
  else { l.pon(mat, torno(10, [0.03, 0], [0.026, 0.03], [0.028, 0.05], [0, 0.052]), color, 0, 0.05, -0.034, 0, 0, 0, [0.85, 1, 1.15]); l.pon('metal', cil(0.006, 0.006, 0.002, 7), '#ffffff', 0, 0.1035, -0.034); }
}
const GESTOS = [[1, 1, 1, 1, 1], [1, 1, 0, 0, 0], [0, 0, 0, 0, 1], [1, 1, 1, 1, 0], [1, 0, 0, 1, 1], [1, 0, 0, 0, 0]];

export function salaExtremos(def: DefSala, r: THREE.WebGLRenderer, escena: THREE.Scene): Sala {
  const { ancho: A, fondo: F, alto: H } = def, CAL = '#ffedd0', AGUA = '#8fcabb', HOJA = '#eef3ea';
  const glo: [number, number][] = [[-5.6, -2.6], [5.6, -2.6], [0, 0.5], [-5.6, 2.6], [5.6, 2.6]];
  const o = new Obra(def, r, escena, {
    semilla: 23, maderas: ['#b98d5c', '#ecca98', '#9a7048', '#cfa270'], mueble: '#a8cfc2', acento: '#2f8f80', pisoTipo: 'madera', piso: { map: null, roughness: 0.46, color: '#ffffff' }, trama: { tipo: 'tablas' },
    focos: glo.map(([x, z]) => ({ x, y: H - 0.95, z, color: CAL, fuerza: 0.32, alcance: 2.3 })), pared: { map: revoque(21, 0.3), color: '#f7f0e2' }, techo: { map: revoque(5, 0.15), color: '#ffffff' },
  }), { l, d } = o;
  // el piso usa la misma madera clara que los muebles
  { const p = o.M.piso as THREE.MeshStandardMaterial, m = (o.M.madera as THREE.MeshStandardMaterial).map!.clone(); m.repeat.set(1, 1); m.needsUpdate = true; p.map = m; p.color.set('#efe6da'); o.basura.push(m); }
  o.M.azulejo = ambientar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, envMapIntensity: 1.1 }), o.amb, { trama: { tipo: 'baldosa', tam: 0.15, junta: 0.005, colorJunta: '#dfe9e0', inclina: 0.02, varia: 0.17, franja: { filas: [7], color: '#f3e6c6' } }, reflejo: true });

  // ---------- ventanas de taller al este: la mañana ----------
  const vs: V[] = [[3.7, 0.95, 2.8, 2.6], [-1.2, 2.45, 3.9, 1.1], [-4.75, 0.95, 1.7, 2.6]], sol = new THREE.Vector3(1, 0.68, 0.06).normalize(), PUE: V = [0, 0, 1.94, 2.55];
  const hs: Hueco[] = vs.map(([z, y, w, h]) => ({ centro: new THREE.Vector3(A / 2, y + h / 2, z), ancho: new THREE.Vector3(0, 0, w / 2), alto: new THREE.Vector3(0, h / 2, 0) }));
  o.pared('n'); o.pared('o'); o.pared('s', [[0, 0, 1.7, 2.45]]); o.pared('e', vs); o.cielo(afuera('manana'), 1.25);
  /** Azulejo a media altura, con remate de madera, esquivando las aberturas. */
  const zocalo = (lado: Lado, huecos: V[] = []) => { const L = o.largo(lado), T = 1.2, k = [-L / 2, L / 2]; for (const [x, , w] of huecos) k.push(x - w / 2, x + w / 2); k.sort((a, b) => a - b); o.muro(lado, () => { for (let i = 0; i < k.length - 1; i++) { const w = k[i + 1] - k[i], m = (k[i] + k[i + 1]) / 2, h = huecos.find(([x, y, a]) => Math.abs(m - x) < a / 2 && y < T), t = h ? h[1] : T; if (w < 0.01 || t < 0.02) continue; l.pon('azulejo', new THREE.PlaneGeometry(w, t), AGUA, m, t / 2, 0.006); if (!h) l.pon('madera', caja(w, 0.05, 0.035, 0.01), '#ffffff', m, T + 0.02, 0.018); l.pon('madera', caja(w, 0.1, 0.025), '#ffffff', m, 0.05, 0.013); } }); };
  zocalo('n'); zocalo('o'); zocalo('e', vs); zocalo('s', [PUE]);
  o.muro('e', () => {
    l.pon('cielo', new THREE.PlaneGeometry(F + 8, 6.4), '#ffffff', 0, 2.5, -2.2); const m = '#e9f0e8';
    for (const [x, y, w, h] of vs) {
      for (const [a, b, c, e] of [[w + 0.14, 0.08, 0, h], [0.07, h, -w / 2, h / 2], [0.07, h, w / 2, h / 2]]) l.pon('mate', caja(a, b, 0.17), m, x + c, y + e, -0.02);
      const nx = Math.round(w / 0.46), ny = Math.round(h / 0.52); for (let i = 1; i < nx; i++) l.pon('mate', caja(0.026, h, 0.035), m, x - w / 2 + (i * w) / nx, y + h / 2, -0.02); for (let j = 1; j < ny; j++) l.pon('mate', caja(w, 0.026, 0.035), m, x, y + (j * h) / ny, -0.02);
      l.pon('madera', caja(w + 0.26, 0.05, 0.34, 0.012), '#ffffff', x, y - 0.02, 0.08);
    }
  });
  // cielo raso: tirantes claros, cornisa y globos opalinos
  for (let i = 0; i < 5; i++) l.pon('madera', caja(0.16, 0.2, F, 0.012), '#f6ead6', -7.2 + i * 3.6, H - 0.1, 0);
  for (const s of ['n', 's', 'e', 'o'] as const) o.muro(s, () => l.pon('mate', caja(o.largo(s), 0.1, 0.08, 0.02), HOJA, 0, H - 0.05, 0.04));
  for (const [x, z] of glo) { l.pon('metal', cil(0.009, 0.009, 0.62, 6), '#d9b56a', x, H - 0.31, z); l.pon('metal', torno(14, [0.05, 0], [0.065, -0.03], [0, -0.035]), '#d9b56a', x, H, z); l.pon('metal', cil(0.055, 0.075, 0.07, 14), '#d9b56a', x, H - 0.65, z); l.pon('luz', esf(0.17, 20, 14), '#fff3da', x, H - 0.83, z); }

  /** Planta en maceta: hojas curvas alrededor. `cae` las hace colgar. */
  const planta = (x: number, y: number, z: number, s: number, n: number, maceta: string, cae = 0, m = 0) => l.dentro(en(x, y, z, m, 0, 0, s), () => { l.pon('mate', torno(16, [0, 0], [0.1, 0], [0.135, 0.19], [0.15, 0.19], [0.15, 0.235], [0.128, 0.235], [0.122, 0.2], [0, 0.2]), maceta); for (let i = 0; i < n; i++) { const a = i * 2.4, k = 0.7 + ((i * 7) % 5) * 0.1, q = cae ? 1.3 + (i % 3) * 0.5 : 0.35 + (i % 4) * 0.28, L = cae ? 0.3 + (i % 4) * cae * 0.2 : 0.42; l.pon('tela', piel(2, 6, (u, v) => { const e = (u - 0.5) * 2, w = (cae ? 0.05 : 0.08) * Math.sin(PI * Math.pow(v, 0.7)); return [e * w, cae ? L * (Math.sin(v * 1.2) * 0.35 - v * v * cae) : v * L * Math.cos(v * q), cae ? 0.1 * v + Math.sin(v * 1.6) * 0.1 : v * v * L * Math.sin(q) + Math.abs(e) * w * 0.4]; }), ['#5a9a55', '#79b064', '#458050', '#93bf72'][i % 4], Math.sin(a) * 0.05, 0.2, Math.cos(a) * 0.05, a, 0, 0, k); } });

  // ---------- pared del fondo: el banco del yesero ----------
  const mano = dibujoArmado(r, MANO), pieD = dibujoArmado(r, PIE), R = (id: string) => retrato(r, id, [PI / 2, 0, 0], 256);
  o.muro('n', () => {
    // estante corrido con la colección de moldes
    const y = 2.5, L = 11.6; l.pon('mate', caja(L, 0.62, 0.02), '#86bfb0', 0, y + 0.29, 0.012); l.pon('madera', caja(L + 0.06, 0.045, 0.05, 0.01), '#ffffff', 0, y + 0.61, 0.026); l.pon('madera', caja(L, 0.04, 0.3, 0.01), '#ffffff', 0, y - 0.02, 0.16); for (let i = 0; i < 9; i++) { const x = -L / 2 + 0.3 + (i * (L - 0.6)) / 8; l.pon('madera', caja(0.035, 0.22, 0.24, 0.008), '#ffffff', x, y - 0.15, 0.125); }
    for (let i = 0; i < 21; i++) { const x = -5.5 + i * 0.55, k = i % 7; if (Math.abs(x) < 0.3) continue; if (k === 6) { planta(x, y, 0.17, 0.62, 10, ['#d98a5c', '#f3e6c6', '#d9a441'][i % 3], 1, i); continue; } l.dentro(en(x, y, 0.16, d.entre(-0.35, 0.35), 0, 0, d.entre(1.6, 1.9)), () => { l.pon('madera', caja(0.11, 0.014, 0.11, 0.004), '#e6c79a', 0, 0.007, 0); l.dentro(en(0, 0.014, 0), () => { if (k === 2 || k === 4) l.dentro(en(0, 0, -0.01, (k - 3) * 0.7, 0, 0, 0.92), () => pie(l, i % 2 ? YESO : '#efe0cf')); else manoYeso(l, GESTOS[i % GESTOS.length], i % 5 === 3 ? '#efd9c8' : YESO); }); }); }
    o.cartel('TALLER DE MANOS Y PIES|yesos, plantillas y arreglos', 0, 3.46, 2.3, 0.5, { fondo: '#2f8f80', tinta: '#fbf4dc', fuente: 'serif' }, 0, 0.034); for (const s of [-1, 1]) { l.pon('madera', caja(2.42, 0.05, 0.05, 0.01), '#ffffff', 0, 3.46 + s * 0.27, 0.025); l.pon('madera', caja(0.05, 0.5, 0.05, 0.01), '#ffffff', s * 1.185, 3.46, 0.025); }
    // tablero de herramientas
    l.pon('madera', caja(1.96, 0.86, 0.025, 0.006), '#f3dcb6', 0, 1.88, 0.02); const g = (x: number, f: () => void) => { l.pon('metal', cil(0.006, 0.006, 0.05, 6), '#ffffff', x, 2.2, 0.05, 0, PI / 2); l.dentro(en(x, 2.18, 0.05), f); };
    g(-0.8, () => { l.pon('madera', cil(0.014, 0.017, 0.3, 8), '#d9a062', 0, -0.17, 0); l.pon('metal', caja(0.14, 0.045, 0.045, 0.01), '#cfd4d2', 0, 0, 0); }); g(-0.5, () => { l.pon('metal', caja(0.075, 0.42, 0.004), '#dfe3e0', 0, -0.24, 0, 0, 0, 0.06); l.pon('madera', caja(0.11, 0.12, 0.026, 0.02), '#c9824a', 0.012, 0.0, 0); });
    g(-0.2, () => { for (const s of [-1, 1]) { l.pon('metal', caja(0.018, 0.2, 0.006), '#dfe3e0', s * 0.018, -0.26, 0, 0, 0, s * 0.12); l.pon('brillo', new THREE.TorusGeometry(0.032, 0.008, 6, 14), '#c9694a', s * 0.034, -0.03, 0); l.pon('metal', caja(0.014, 0.12, 0.006), '#dfe3e0', s * 0.014, -0.11, 0, 0, 0, -s * 0.2); } });
    for (let i = 0; i < 3; i++) g(0.08 + i * 0.13, () => { l.pon('madera', cil(0.01, 0.013, 0.15, 7), ['#c9694a', '#2f8f80', '#d9a441'][i], 0, -0.07, 0); l.pon('metal', caja(0.02 + i * 0.014, 0.13, 0.004), '#dfe3e0', 0, -0.21, 0); });
    g(0.62, () => { l.pon('madera', caja(0.045, 0.52, 0.012, 0.003), '#f0d090', 0, -0.26, 0); l.pon('madera', caja(0.2, 0.03, 0.02, 0.004), '#d9a062', 0.06, -0.08, 0.004); l.pon('madera', caja(0.2, 0.03, 0.02, 0.004), '#d9a062', 0.06, -0.44, 0.004); }); o.cartel('mide-pies', 0.68, 1.55, 0.16, 0.06, { fuente: 'mano' }, 0, 0.036); o.cartel('Yeso fresco:|no dar la mano', 0.84, 2.08, 0.2, 0.17, { fuente: 'mano', fondo: '#ffd968' }, 0.05, 0.036);
  });
  o.solido(0, -F / 2 + 0.32, 2.1, 0.62, 0.92, 0.85);
  l.dentro(en(0, 0, -F / 2 + 0.33), () => {
    l.pon('brillo', caja(2.1, 0.05, 0.62, 0.014), '#efe9dc', 0, 0.895, 0); for (const s of [-1, 1]) for (const k of [-1, 1]) l.pon('madera', caja(0.07, 0.87, 0.07, 0.008), '#ffffff', s * 0.98, 0.435, k * 0.25); l.pon('madera', caja(1.98, 0.1, 0.03), '#ffffff', 0, 0.82, 0.26); l.pon('madera', caja(1.98, 0.03, 0.54), '#ffffff', 0, 0.2, 0);
    // bolsas de yeso y baldes
    for (let i = 0; i < 3; i++) l.pon('tela', bulto(0.56, 0.16, 0.36, 0.5, 16, 8), ['#e9dfc8', '#f1e8d4', '#e4d8bd'][i], -0.6 + (i === 2 ? 0.03 : 0), 0.29 + i * 0.13, 0, i * 0.08); o.cartel('YESO París|20 kg (pesan 25)', -0.6, 0.42, 0.34, 0.12, { fuente: 'maquina', fondo: '#f6efdc' }, 0.02, 0.186);
    for (const [x, c] of [[0.05, '#8fcabb'], [0.42, '#f3e6c6'], [0.78, '#d98a5c']] as const) { l.pon('brillo', torno(18, [0, 0], [0.11, 0], [0.145, 0.27], [0.152, 0.27], [0.152, 0.285], [0.138, 0.285], [0.106, 0.02], [0, 0.02]), c, x, 0.215, 0.02); l.pon('mate', cil(0.13, 0.13, 0.01, 16), '#f7f2e6', x, 0.44, 0.02); l.pon('metal', new THREE.TorusGeometry(0.147, 0.004, 5, 18, PI), '#cfd4d2', x, 0.49, 0.02, 0, 0.9); }
    // la mano articulada, con los huesos de verdad
    l.dentro(en(-0.62, 0.92, 0, 0.12), () => {
      l.pon('madera', caja(0.36, 0.035, 0.2, 0.01), '#d9a062', 0, 0.018, 0); l.pon('metal', cil(0.006, 0.006, 0.14, 7), '#d9b56a', 0, 0.1, -0.012); const S = 0.62;
      for (const [id, x, y, t, q] of MANO) { const b = MODELOS.get(id)?.boundingBox; if (!b) continue; const k = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), e = (t * S * 1.03) / Math.max(k.x, k.z); l.dentro(en((x - 0.5) * S, 0.145 + (0.89 - y) * S, 0, 0, 0, -q), () => l.dentro(en(0, 0, 0, 0, -PI / 2, PI, e), () => o.modelo(id, 'hueso', -c.x, -c.y, -c.z, 1))); }
      o.cartel('27, contados', 0, 0.018, 0.16, 0.026, { fuente: 'maquina' }, 0, 0.102);
    });
    // vendas, espátulas y una batea
    for (const [x, y, z] of [[0, 0, 0], [0.09, 0, 0.01], [0.18, 0, 0], [0.045, 0.07, 0], [0.135, 0.07, 0.005]]) { l.pon('mate', cil(0.042, 0.042, 0.1, 14), '#f8f4ea', -0.12 + x, 0.962 + y, -0.08 + z, 0, PI / 2); l.pon('mate', cil(0.013, 0.013, 0.102, 8), '#c9b48c', -0.12 + x, 0.962 + y, -0.08 + z, 0, PI / 2); }
    l.pon('brillo', torno(20, [0, 0], [0.07, 0], [0.15, 0.09], [0.158, 0.09], [0.158, 0.1], [0.145, 0.1], [0.07, 0.015], [0, 0.015]), '#6fae9f', 0.42, 0.92, 0.06); l.pon('mate', cil(0.125, 0.125, 0.008, 18), '#f7f2e6', 0.42, 0.992, 0.06); l.pon('madera', caja(0.03, 0.008, 0.3, 0.003), '#f0d090', 0.5, 1.03, 0.1, 0.7, -0.12);
    l.pon('brillo', torno(16, [0, 0], [0.045, 0], [0.05, 0.12], [0.045, 0.12], [0.04, 0.01], [0, 0.01]), '#d9a441', 0.72, 0.92, -0.12); for (let i = 0; i < 5; i++) l.pon('madera', cil(0.005, 0.005, 0.22, 5), ['#f0d090', '#d9a062'][i % 2], 0.72 + (i - 2) * 0.014, 1.04, -0.12 + (i % 2) * 0.02, 0, 0, (2 - i) * 0.09);
    l.dentro(en(0.88, 0.92, 0.1, -0.5, 0, 0, 1.05), () => pie(l)); l.pon('mate', caja(0.24, 0.006, 0.3), '#f6efdc', 0.88, 0.923, 0.12, -0.4);
  });

  // ---------- rincones del fondo: láminas grandes, muletas, hormas ----------
  o.muro('n', () => {
    l.pon('papel', o.papel('logo-lapiz', 0.78, 0.46, 600, hojaLapiz('dibujado con la izquierda', 6)), '#ffffff', 2.6, 3.53, 0.012, 0, 0, -0.03);
    o.colgada(o.papel('l-mano', 1.35, 2.0, 470, lamina('La mano', 'derecha, saludando', [{ img: mano, x: 0.5, y: 0.8, t: 1.3, rotulos: [[0.52, 0.255, 'distal'], [0.52, 0.335, 'media'], [0.52, 0.45, 'proximal'], [0.66, 0.665, 'metacarpo'], [0.6, 0.775, 'ganchoso'], [0.39, 0.85, 'escafoides'], [0.3, 0.7, 'pulgar']] }], '#f3e8cb')), -7.4, 2.35, 1.35, 2.0);
    o.colgada(o.papel('l-pie', 1.35, 2.0, 470, lamina('El pie', 'derecho, descansando', [{ img: pieD, x: 0.5, y: 0.8, t: 1.3, rotulos: [[0.6, 0.3, 'falanges'], [0.62, 0.5, 'metatarso'], [0.6, 0.665, 'cuboides'], [0.57, 0.86, 'calcáneo'], [0.42, 0.75, 'astrágalo'], [0.4, 0.64, 'navicular'], [0.33, 0.565, 'cuñas']] }], '#e8edd9')), 7.4, 2.35, 1.35, 2.0);
  });
  planta(-8.45, 0, -5.4, 2.3, 16, '#d98a5c'); o.solido(-8.45, -5.4, 0.7, 0.7, 1.3, 0.75, 0.14);
  // paragüero con muletas y bastones
  l.dentro(en(-7.35, 0, -5.62), () => {
    l.pon('madera', caja(0.95, 0.05, 0.4, 0.01), '#ffffff', 0, 0.05, 0); for (const s of [-1, 1]) { l.pon('madera', caja(0.04, 0.62, 0.38, 0.008), '#ffffff', s * 0.455, 0.33, 0); l.pon('madera', caja(0.95, 0.04, 0.03), '#ffffff', 0, 0.6, s * 0.17); }
    for (const [x, i] of [[-0.24, 0.05], [0.14, -0.06]]) l.dentro(en(x, 0.08, -0.02, 0, -0.07, i), () => { for (const s of [-1, 1]) l.pon('madera', tubo(0.012, 8, 6, [s * 0.012, 0.12, 0], [s * 0.05, 0.6, 0], [s * 0.075, 1.18, 0]), '#e6bd84'); l.pon('madera', cil(0.013, 0.013, 0.24, 7), '#e6bd84', 0, 0.06, 0); l.pon('tela', bulto(0.22, 0.055, 0.06, 0.6, 12, 6), '#c9694a', 0, 1.2, 0); l.pon('madera', cil(0.013, 0.013, 0.13, 7), '#d9a062', 0, 0.78, 0, 0, 0, PI / 2); l.pon('mate', cil(0.02, 0.022, 0.03, 8), '#4a4540', 0, -0.05, 0); });
    l.pon('madera', tubo(0.013, 16, 7, [0.33, 0.08, 0.05], [0.34, 0.85, 0.03], [0.36, 0.94, 0.03], [0.41, 0.93, 0.03], [0.42, 0.87, 0.03]), '#9a6a40');
  }); o.solido(-7.35, -5.62, 0.98, 0.44, 1.3, 0.7);
  // cajonera baja de hormas, al sol
  l.dentro(en(A / 2 - 0.24, 0, -4.75, -PI / 2), () => {
    for (const y of [0.1, 0.44, 0.78]) l.pon('madera', caja(1.7, 0.035, 0.42, 0.008), '#ffffff', 0, y, 0); for (const x of [-0.835, 0, 0.835]) l.pon('madera', caja(0.035, 0.78, 0.42), '#ffffff', x, 0.4, 0); l.pon('mate', caja(1.66, 0.7, 0.012), '#cfe3d8', 0, 0.44, -0.2);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 10; i++) { if ((i * 3 + j * 5) % 11 === 4) continue; l.dentro(en(-0.74 + i * 0.155 + (i > 4 ? 0.075 : 0), 0.118 + j * 0.34, -0.02 + d.entre(-0.02, 0.02), d.entre(-0.08, 0.08), 0, 0, 1.12), () => pie(l, ['#e0ad72', '#c98f58', '#edc793', '#b97f4c'][(i + j) % 4], 'madera', false)); }
    o.cartel('Hormas del 34 al 45.|El 40 izquierdo se fue solo', 0, 0.78, 0.6, 0.032, { fuente: 'maquina' }, 0, 0.2145);
  }); o.solido(A / 2 - 0.24, -4.75, 0.46, 1.72, 0.8, 0.75); o.rincones.push({ x: A / 2 - 0.26, y: 0.798, z: -4.2 }); planta(A / 2 - 0.02, 0.955, -5.25, 0.75, 11, '#f3e6c6'); planta(A / 2 - 0.02, 0.955, -4.55, 0.6, 9, '#6fae9f');

  // ---------- mesas de caballete, escritorio y banco ----------
  const caballete = (a: DefSala['apoyos'][number]) => {
    l.dentro(en(a.x, 0, a.z), () => { l.pon('madera', caja(a.w, 0.05, a.d, 0.014), '#ffffff', 0, a.alto - 0.025, 0); for (const s of [-1, 1]) l.dentro(en(s * (a.w / 2 - 0.42), 0, 0), () => { l.pon('madera', caja(0.07, 0.07, a.d - 0.16, 0.01), '#f3dcb6', 0, a.alto - 0.085, 0); for (const k of [-1, 1]) { for (const q of [-1, 1]) l.pon('madera', caja(0.045, a.alto - 0.08, 0.05, 0.008), '#f3dcb6', q * 0.1, (a.alto - 0.1) / 2, k * (a.d / 2 - 0.16), 0, 0, q * 0.27); l.pon('madera', caja(0.27, 0.04, 0.025), '#f3dcb6', 0, 0.24, k * (a.d / 2 - 0.16)); } l.pon('madera', caja(0.03, 0.05, a.d - 0.34), '#f3dcb6', 0, 0.27, 0); }); });
    o.cajas.push({ x0: a.x - a.w / 2, x1: a.x + a.w / 2, z0: a.z - a.d / 2, z1: a.z + a.d / 2, alto: a.alto }); o.sombras.push({ x: a.x, z: a.z, w: a.w - 0.1, d: a.d - 0.1, f: 0.58, difusa: 0.32 });
  };
  for (const a of def.apoyos) {
    if (a.tipo === 'banco') o.banco(a.x, a.z, a.w, a.d, a.alto); else if (a.tipo !== 'escritorio') caballete(a);
    else {
      l.dentro(en(a.x, 0, a.z), () => { l.pon('madera', caja(a.w, 0.045, a.d, 0.014), '#ffffff', 0, a.alto - 0.0225, 0); for (const s of [-1, 1]) { const x = s * (a.w / 2 - 0.27); l.pon('mate', caja(0.46, a.alto - 0.15, a.d - 0.1, 0.012), '#9ccbbd', x, 0.105 + (a.alto - 0.15) / 2, 0); for (const k of [-1, 1]) { for (let i = 0; i < 3; i++) { l.pon('mate', caja(0.41, 0.18, 0.02, 0.008), '#b5dccf', x, 0.215 + i * 0.2, k * (a.d / 2 - 0.045)); l.pon('metal', esf(0.016, 8, 6), '#d9b56a', x, 0.215 + i * 0.2, k * (a.d / 2 - 0.025)); } for (const q of [-1, 1]) l.pon('madera', cil(0.022, 0.015, 0.11, 8), '#ffffff', x + q * 0.18, 0.055, k * (a.d / 2 - 0.12)); } } l.pon('mate', caja(a.w - 1.0, 0.36, 0.022), '#9ccbbd', 0, 0.55, 0); });
      o.cajas.push({ x0: a.x - a.w / 2, x1: a.x + a.w / 2, z0: a.z - a.d / 2, z1: a.z + a.d / 2, alto: a.alto }); o.sombras.push({ x: a.x, z: a.z, w: a.w, d: a.d, f: 0.75, difusa: 0.26 });
    }
  }
  const CA = '#6f9a90'; o.silla(-4.7, -0.1, 0.12, true, '#ffffff', CA); o.silla(-3.2, 0.0, -0.3, false, '#ffffff', CA); o.silla(-4.1, 2.12, PI + 0.2, true, '#ffffff', CA); o.silla(4.8, -0.08, -0.1, false, '#ffffff', CA); o.silla(0.2, -2.95, 0.15, false, '#ffffff', CA); o.banqueta(3.1, -0.15, 0.62, true, '#ffffff', CA); o.banqueta(-2.1, 1.5, 0.62, true, '#ffffff', CA); o.papelera(-5.75, 0.9);
  // alfombra de marcha
  l.pon('papel', o.papel('marcha', 0.95, 3.9, 250, marcha), '#ffffff', 7.05, 0.006, 3.35, 0, -PI / 2, 0); o.sombras.push({ x: 7.05, z: 3.35, w: 0.95, d: 3.9, f: 0.2, difusa: 0.04 });

  // ---------- estantería ----------
  const ROT = ['Plantillas|(una sola)', 'Dedos|sueltos', 'Vendas|usadas no', 'Pies izq.', 'Pies der.', 'Férulas', 'Pulgares', 'Moldes 1968', 'Medias|sin par'], CAR = ['#d9b27c', '#cfa46a', '#a9cfc2', '#e6cf9f'];
  def.estanterias.forEach((e) => {
    o.estanteria(e, 'madera', '#ffffff', 5, 3, (x, y, w, h, dd, n) => {
      const q = (n * 5) % 7; if (q === 0 || q === 3) { for (let i = 0; i < 2; i++) o.cajaArchivo(x + w * (0.27 + i * 0.48), y, 0.34, d.entre(0.22, 0.3), dd - 0.14, ROT[(n + i * 4) % ROT.length], d.uno(CAR)); }
      else if (q === 1) { for (let i = 0; i < 3; i++) l.dentro(en(x + 0.14 + i * 0.25, y, 0.02, d.entre(-0.4, 0.4) + (i % 2 ? PI : 0), 0, 0, 1.45), () => manoYeso(l, GESTOS[(n + i * 2) % GESTOS.length], i === 1 ? '#efd9c8' : YESO)); }
      else if (q === 2) { for (let i = 0; i < 5; i++) for (let j = 0; j < 2 + (i % 2); j++) for (const s of [-1, 1]) l.pon('mate', cil(0.06, 0.06, 0.11, 12), ['#f8f4ea', '#efe6d2', '#f8f4ea'][j], x + 0.09 + i * 0.14, y + 0.06 + j * 0.118, s * 0.13, 0, PI / 2); }
      else if (q === 4) { for (let i = 0; i < 4; i++) l.dentro(en(x + 0.12 + i * 0.18, y, 0, (i % 2 ? PI : 0) + d.entre(-0.1, 0.1), 0, 0, 1.3), () => pie(l, ['#e0ad72', '#c98f58', '#edc793'][i % 3], 'madera', false)); }
      else if (q === 5) { o.libros(x, y, w * 0.55, 0.26, LOMOS); o.pilaPapeles(x + w * 0.8, y, 0.02, 7, 0.22); }
      else { for (let i = 0; i < 2; i++) l.dentro(en(x + 0.18 + i * 0.4, y, 0, i ? PI + 0.3 : 0.25, 0, 0, 1.45), () => pie(l, i ? '#efe0cf' : YESO)); } void h;
    });
    // el pie grande, de cuando había presupuesto, con una planta en el tobillo
    l.dentro(en(e.x + 0.15, e.alto + 0.015, e.z + 0.02, PI / 2 + 0.25, 0, 0, 3.1), () => pie(l)); planta(e.x + 0.045, e.alto + 0.42, e.z - 0.01, 0.62, 13, YESO, 0.9);
    l.dentro(en(e.x - 0.95, e.alto + 0.015, e.z), () => o.cajaArchivo(0, 0, 0.42, 0.26, 0.4, 'No sé|qué es', '#cfa46a'));
  });

  // ---------- pared izquierda ----------
  o.muro('o', () => {
    ([['#d9694a', false], ['#e0a83c', true], ['#4f9f90', false], ['#5f8fb8', true]] as const).forEach(([c, e], i) => o.cuadro(o.papel('huella' + i, 0.62, 0.74, 200, huellaMano(c, e)), 1.2 - 1.29 + i * 0.86, 3.05 + (i % 2) * 0.06, 0.62, 0.74, '#ffffff', 'madera')); o.cartel('Egresados del jardín de al lado. Vinieron una vez y dejaron esto.', 1.2, 2.5, 1.5, 0.07, { fuente: 'maquina' });
    const c = (id: string, x: number, y: number) => ({ img: R(id), x, y, t: 0.25 }); o.colgada(o.papel('l-carpo', 1.05, 1.5, 400, lamina('Los ocho del carpo', 'formación clásica: cuatro y cuatro', [c('escafoides', 0.2, 0.46), c('semilunar', 0.4, 0.5), c('piramidal', 0.6, 0.5), c('pisiforme', 0.8, 0.46), c('trapecio', 0.2, 0.92), c('trapezoide', 0.4, 0.96), c('hueso_grande', 0.6, 0.96), c('ganchoso', 0.8, 0.92)], '#f3e8cb')), 4.35, 2.3, 1.05, 1.5);
    // espaldera sueca
    l.dentro(en(-2.55, 0, 0), () => { for (const x of [-0.85, 0, 0.85]) l.pon('madera', caja(0.045, 2.5, 0.13, 0.01), '#ffffff', x, 1.27, 0.1); for (let i = 0; i < 13; i++) l.pon('madera', cil(0.017, 0.017, 1.72, 8), '#f0d3a4', 0, 0.22 + i * 0.178, 0.135, 0, 0, PI / 2); l.pon('madera', caja(1.8, 0.05, 0.16, 0.01), '#ffffff', 0, 2.53, 0.1); l.pon('tela', piel(6, 8, (u, v) => { const k = v * PI, a = 0.03 + 0.012 * Math.sin(u * 9); return [0.2 + u * 0.34, 1.65 + (v < 0.5 ? -1 : -0.7) * Math.abs(Math.cos(k)) * 0.42, 0.135 + (v < 0.5 ? 1 : -1) * a * (1 - 0.3 * Math.sin(k))]; }), '#f3e6c6'); o.cartel('Subir de a uno.|Bajar también.', -0.42, 2.72, 0.5, 0.2, { fuente: 'palo', fondo: '#f6efdc' }); });
    o.cartel('Una mano tiene 27 huesos.|Un pie, 26.|*Contalos antes de irte.', -4.55, 1.95, 0.85, 0.52, { fondo: '#f6efdc', marco: '#2f8f80', fuente: 'serif' });
  }); o.solido(-A / 2 + 0.1, 2.55, 0.22, 1.76, 2.5, 0.5, 0.1);
  // canasto de pelotas para hacer fuerza con la mano
  l.dentro(en(-8.45, 0, 5.4), () => { for (let i = 0; i < 5; i++) l.pon('madera', new THREE.TorusGeometry(0.25 + i * 0.013, 0.02, 5, 20), i % 2 ? '#e6bd84' : '#cf9f64', 0, 0.05 + i * 0.075, 0, 0, PI / 2); l.pon('mate', cil(0.24, 0.22, 0.34, 18, true), '#b98a55', 0, 0.18, 0); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i ? 0.15 : 0; l.pon('brillo', esf(0.085, 12, 9), ['#e0a83c', '#d9694a', '#4f9f90', '#5f8fb8', '#f3e6c6'][i % 5], Math.cos(a) * k, 0.33 + (i ? 0 : 0.1) + (i % 3) * 0.015, Math.sin(a) * k); } l.pon('brillo', esf(0.085, 12, 9), '#d9694a', 0.55, 0.085, -0.3); }); o.solido(-8.45, 5.4, 0.62, 0.62, 0.45, 0.7, 0.1);

  // ---------- camilla bajo la ventana grande ----------
  l.dentro(en(A / 2 - 0.42, 0, 3.7), () => {
    for (const s of [-1, 1]) for (const k of [-1, 1]) l.pon('madera', caja(0.055, 0.5, 0.055, 0.008), '#ffffff', s * 0.27, 0.25, k * 0.84); l.pon('madera', caja(0.62, 0.07, 1.82, 0.01), '#ffffff', 0, 0.51, 0); l.pon('madera', caja(0.54, 0.03, 1.66), '#f3dcb6', 0, 0.16, 0); l.pon('tela', bulto(0.68, 0.11, 1.88, 0.22, 20, 8), '#5fa898', 0, 0.595, 0); l.pon('mate', caja(0.46, 0.006, 1.5), '#fbf8ee', 0, 0.652, 0.14); l.pon('mate', cil(0.05, 0.05, 0.48, 14), '#fbf8ee', 0, 0.68, 0.98, 0, 0, PI / 2); l.pon('tela', bulto(0.46, 0.13, 0.3, 0.5, 16, 8), '#f3e6c6', 0, 0.7, -0.68);
    for (let i = 0; i < 3; i++) l.pon('tela', bulto(0.42, 0.08, 0.34, 0.35, 14, 6), ['#d98a5c', '#f3e6c6', '#8fcabb'][i], 0, 0.215 + i * 0.075, -0.45);
  });
  o.solido(A / 2 - 0.42, 3.7, 0.7, 1.95, 0.66, 0.7); o.rincones.push({ x: A / 2 - 0.45, y: 0.657, z: 3.95 });
  planta(A / 2 - 0.02, 0.955, 2.65, 0.75, 11, '#d98a5c'); planta(A / 2 - 0.02, 0.955, 3.25, 0.55, 9, '#f3e6c6', 0, 1); planta(A / 2 - 0.02, 0.955, 4.75, 0.8, 12, '#6fae9f', 0, 2); planta(8.4, 0, 5.4, 2.0, 15, '#f3e6c6', 0, 1); o.solido(8.4, 5.4, 0.62, 0.62, 1.2, 0.7, 0.14);
  o.muro('e', () => { o.cartel('Esta ventana|se abre con maña', 1.75, 1.75, 0.36, 0.26, { fuente: 'mano', fondo: '#fff3c8', cinta: true }, 0.03); o.cartel('Pie derecho|con pie derecho', -3.45, 2.0, 0.4, 0.3, { fondo: '#f6efdc', marco: '#2f8f80' }, -0.02); });

  // ---------- pared de la puerta ----------
  o.muro('s', () => {
    o.cuadro(o.papel('logo-tiza', 1.2, 0.8, 700, pizarrita('Comisión 7, siempre a mano', 7)), -3.5, 2.35, 1.2, 0.8, '#c99a5f', 'madera');
    // corcho
    const cx = 3.1; l.pon('mate', caja(2.0, 1.1, 0.02), '#d0a066', cx, 2.0, 0.015); for (const s of [-1, 1]) { l.pon('madera', caja(2.1, 0.05, 0.04), '#ffffff', cx, 2.0 + s * 0.565, 0.02); l.pon('madera', caja(0.05, 1.1, 0.04), '#ffffff', cx + s * 1.025, 2.0, 0.02); }
    l.pon('papel', o.papel('horario', 0.76, 0.64, 400, horario), '#ffffff', cx - 0.52, 2.13, 0.03, 0, 0, 0.012); o.cartel('Práctico de yeso|*jueves 9 hs|venir con ropa fea', cx + 0.2, 2.24, 0.46, 0.42, { fondo: '#cfe8dc', cabeza: { texto: 'AVISO', fondo: '#2f8f80' } }, -0.03, 0.03); o.cartel('No chocar los cinco|hasta que seque', cx + 0.72, 2.32, 0.34, 0.26, { fuente: 'mano', fondo: '#ffd968' }, 0.05, 0.032); o.cartel('Cambio zapato 38|izquierdo por|38 derecho', cx + 0.7, 1.82, 0.4, 0.34, { fuente: 'mano', fondo: '#f7f3e6' }, -0.04, 0.03); o.cartel('Meñique encontrado.|Preguntar por Marta.', cx - 0.5, 1.63, 0.52, 0.2, { fuente: 'maquina', fondo: '#dbe6ee' }, 0.02, 0.03); o.cartel('¿trapecio o|trapezoide?|(sí)', cx + 0.14, 1.72, 0.28, 0.26, { fuente: 'mano', fondo: '#ffc2b0' }, 0.04, 0.032);
    for (const [x, y] of [[-0.52, 2.42], [0.2, 2.42], [0.72, 2.42], [0.7, 1.96], [-0.5, 1.71], [0.14, 1.83]]) l.pon('brillo', esf(0.013, 8, 6), d.uno(['#d9694a', '#2f8f80', '#e0a83c']), cx + x, y, 0.042);
    // guardapolvos
    o.percha(-6.1, 1.8, 6, 0.36, 'madera'); ([['#fbf8f0', 0.98, -5.3], ['#f7f3e8', 1.02, -5.7], ['#5fa898', 0.72, -6.4], ['#fbf8f0', 0.96, -6.85]] as const).forEach(([c, h, x]) => o.colgado(x, 1.77, 0.03, c, h, h < 0.8)); o.cartel('Delantales con yeso: acá.|Sin yeso: no hay.', -6.1, 2.25, 0.66, 0.26, { fondo: '#f6efdc', marco: '#2f8f80' });
    l.pon('papel', o.papel('flecos', 0.36, 0.46, 220, conFlecos('Se dictan clases|de vendaje.|Traer tobillo', '#ffe9a0')), '#ffffff', -4.35, 1.9, 0.012, 0, 0, 0.03);
    o.cartel('*Entrar con el pie derecho|(o con el otro, nadie mira)', 0, 3.0, 1.9, 0.36, { fondo: '#f6efdc', marco: '#2f8f80', fuente: 'serif' }); l.pon('brillo', caja(0.08, 0.12, 0.015, 0.006), '#f6f4ec', 1.2, 1.4, 0.012);
    l.dentro(en(1.5, 0.8, 0.1), () => { l.pon('brillo', torno(16, [0, 0], [0.075, 0.01], [0.078, 0.04], [0.078, 0.36], [0.05, 0.43], [0.025, 0.45], [0, 0.45]), '#cf4a35'); l.pon('mate', caja(0.05, 0.05, 0.05), '#2a2624', 0, 0.47, 0); l.pon('mate', tubo(0.009, 12, 6, [0.02, 0.48, 0.01], [0.1, 0.46, 0.03], [0.1, 0.25, 0.05], [0.085, 0.14, 0.05]), '#2a2624'); l.pon('mate', cil(0.0785, 0.0785, 0.12, 16, true), '#f6ecd0', 0, 0.2, 0); });
  });
  // puerta de dos hojas pintada, con ojos de buey
  { const p = new Lote(), c = '#7fbcae'; for (const s of [-1, 1]) { p.pon('madera', caja(0.12, 2.5, 0.2, 0.012), '#ffffff', s * 0.91, 1.25, 0.03); p.dentro(en(s * 0.425, 0, -0.02), () => { p.pon('brillo', caja(0.845, 2.42, 0.045, 0.006), c, 0, 1.23, 0); p.pon('brillo', caja(0.6, 0.72, 0.012, 0.006), '#92cabc', 0, 0.62, 0.024); p.pon('luz', new THREE.CircleGeometry(0.19, 28), '#dbe8dc', 0, 1.72, 0.0245); p.pon('metal', new THREE.TorusGeometry(0.2, 0.02, 8, 28), '#d9b56a', 0, 1.72, 0.026); p.pon('metal', caja(0.07, 0.3, 0.008, 0.003), '#d9b56a', -s * 0.35, 1.12, 0.027); p.pon('metal', cil(0.011, 0.011, 0.2, 8), '#d9b56a', -s * 0.35, 1.12, 0.065); for (const k of [-1, 1]) p.pon('metal', cil(0.008, 0.008, 0.045, 6), '#d9b56a', -s * 0.35, 1.12 + k * 0.085, 0.045, 0, PI / 2); p.pon('metal', caja(0.74, 0.16, 0.006), '#d9b56a', 0, 0.13, 0.026); }); } p.pon('madera', caja(1.94, 0.12, 0.2, 0.012), '#ffffff', 0, 2.5, 0.03); p.armar(o.M, ['luz'], o.puerta); }
  o.tablero('FIRMÁ ANTES DE IRTE', 0.012); o.cajaPerdidos('madera', '#ffffff', (q) => {
    q.pon('tela', bulto(0.3, 0.2, 0.28, 0.8, 16, 9, (a, b) => 1 + 0.07 * Math.sin(a * 6 + b * 8)), '#5f8fb8', -0.18, 0.38, 0.02); q.dentro(en(0.2, 0.3, -0.06, 0.4, 0, -0.15, 1.3), () => manoYeso(q, [1, 1, 1, 1, 1])); q.pon('tela', bulto(0.09, 0.24, 0.07, 0.6, 12, 8), '#d9694a', 0.04, 0.44, 0.1, 0, 0, 0.35); for (const y of [0.4, 0.46, 0.52]) q.pon('tela', bulto(0.096, 0.025, 0.076, 0.6, 12, 4), '#fbf5e6', 0.04 + (0.44 - y) * 0.36, y, 0.1, 0, 0, 0.35); q.dentro(en(-0.05, 0.36, -0.14, 0.6, -0.9, 0, 1), () => pie(q, '#e0ad72', 'madera', false));
  });
  // ---------- luz ----------
  o.luzPrincipal('#ffe8c0', 4.6, sol, 3); o.grupo.add(new THREE.HemisphereLight('#f6faff', '#cdb796', 0.95)); for (const z of [-4.4, 3.4]) { const p = new THREE.PointLight('#e6f1ff', 6, 15, 1.35); p.position.set(7.4, 2.7, z); o.grupo.add(p); }
  const baja = sol.clone().negate(); o.agregarAire(haces(hs, baja, '#ffeac2', 0.028, 4)); o.agregarAire(polvo(260, o.amb.medidas, hs, baja, '#dccfae'));
  return o.terminar('#dde4da', [16, 110], 0.9);
}
