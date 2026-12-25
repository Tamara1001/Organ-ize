// Los objetos de la Sala de ayudantes que se pueden tocar. En metros, apoyados en y = 0 y con el frente a +z.
import * as THREE from 'three';
import { Lote, bulto, caja, cil, en, esf, torno, tubo } from '../salas/taller';
import type { IdMejora } from '../tipos';

const PI = Math.PI, ROJO = '#b5202d', CREMA = '#f6ecd4', BRONCE = '#e2b64a';
/** Cada mejora según el nivel que se tiene: al canjear, algo se agrega o se enciende. */
export const MEJORA: Record<IdMejora, (l: Lote, n: number) => void> = {
  // mancuernita: un disco más por nivel, sobre dos libros gordos
  brazos(l, n) {
    l.pon('mate', caja(0.3, 0.045, 0.21, 0.006), '#3f6b63', 0, 0.0225, 0, 0.05); l.pon('mate', caja(0.285, 0.036, 0.2), '#f5ecd6', 0.004, 0.0225, 0.002, 0.05); l.pon('mate', caja(0.27, 0.04, 0.19, 0.006), '#c0924a', 0.005, 0.066, 0, -0.09); l.pon('mate', caja(0.256, 0.031, 0.18), '#f5ecd6', 0.009, 0.066, 0.002, -0.09);
    const y = 0.086 + 0.056; l.dentro(en(0, y, 0, 0.22), () => {
      l.pon('metal', cil(0.0125, 0.0125, 0.3, 18), '#e4e6e8', 0, 0, 0, 0, 0, PI / 2); for (let i = 0; i < 9; i++) l.pon('mate', new THREE.TorusGeometry(0.0132, 0.0022, 6, 18), '#3a3432', -0.036 + i * 0.009, 0, 0, PI / 2);
      for (const s of [-1, 1]) for (let i = 0; i <= n; i++) { const r = 0.056 - i * 0.005; l.pon('brillo', torno(32, [0, -0.011], [r - 0.006, -0.011], [r, -0.006], [r, 0.006], [r - 0.006, 0.011], [0, 0.011]), i % 2 ? CREMA : ROJO, s * (0.066 + i * 0.024), 0, 0, 0, 0, PI / 2); }
      for (const s of [-1, 1]) l.pon('metal', cil(0.019, 0.019, 0.012, 18), '#c9ced2', s * (0.086 + n * 0.024), 0, 0, 0, 0, PI / 2);
    });
  },
  // bandejas de acero apiladas, y arriba un par de huesitos
  carrito(l, n) {
    for (let i = 0; i <= n; i++) l.dentro(en(i % 2 ? 0.012 : -0.006, i * 0.042, 0, (i % 2 ? 0.1 : -0.05)), () => {
      const w = 0.36, d = 0.24, h = 0.045; l.pon('metal', caja(w - 0.03, 0.006, d - 0.03), '#c9d3d8', 0, 0.004, 0);
      for (const s of [-1, 1]) { l.pon('metal', caja(w - 0.01, h, 0.006), '#d6dee2', 0, h / 2, s * (d / 2 - 0.01), 0, s * 0.2); l.pon('metal', caja(0.006, h, d - 0.01), '#d6dee2', s * (w / 2 - 0.01), h / 2, 0, 0, 0, -s * 0.2); l.pon('metal', cil(0.0045, 0.0045, w, 8), '#eef2f4', 0, h, s * (d / 2 - 0.004), 0, 0, PI / 2); l.pon('metal', cil(0.0045, 0.0045, d, 8), '#eef2f4', s * (w / 2 - 0.004), h, 0, 0, PI / 2); l.pon('metal', tubo(0.005, 10, 6, [s * (w / 2 - 0.004), h, -0.04], [s * (w / 2 + 0.026), h + 0.004, -0.035], [s * (w / 2 + 0.026), h + 0.004, 0.035], [s * (w / 2 - 0.004), h, 0.04]), '#eef2f4'); }
    });
  },
  // zapatillas de lona: con cada nivel, una tira más
  zapatillas(l, n) {
    for (const s of [-1, 1]) l.dentro(en(s * 0.068, 0, s * 0.012, -s * 0.13), () => {
      const suela = (g: number, y: number, h: number, c: string) => { const f = new THREE.Shape(); f.moveTo(-0.031 - g, -0.1); f.bezierCurveTo(-0.034 - g, -0.146 - g, 0.034 + g, -0.146 - g, 0.031 + g, -0.1); f.bezierCurveTo(0.029 + g, -0.03, 0.044 + g, 0.03, 0.043 + g, 0.085); f.bezierCurveTo(0.04 + g, 0.146 + g, -0.034 - g, 0.146 + g, -0.041 - g, 0.085); f.bezierCurveTo(-0.044 - g, 0.03, -0.029 - g, -0.03, -0.031 - g, -0.1); l.pon('mate', new THREE.ExtrudeGeometry(f, { depth: h, bevelEnabled: true, bevelSize: 0.0025, bevelThickness: 0.0025, bevelSegments: 2, curveSegments: 10 }), c, 0, y + h + 0.0025, 0, 0, PI / 2); };
      suela(0.002, 0, 0.008, '#8a5a3a'); suela(0.003, 0.012, 0.016, '#fffaf0'); l.pon('tela', bulto(0.082, 0.092, 0.15, 0.62, 22, 12), ROJO, 0, 0.062, -0.052); l.pon('tela', bulto(0.084, 0.056, 0.19, 0.7, 22, 12), ROJO, 0, 0.05, 0.036); l.pon('mate', bulto(0.084, 0.044, 0.07, 0.75, 18, 10), '#fffaf0', 0, 0.045, 0.106);
      l.pon('mate', cil(0.03, 0.027, 0.03, 20).scale(1, 1, 1.42), '#4a1a1c', 0, 0.0975, -0.06, 0, -0.12); l.pon('tela', new THREE.TorusGeometry(0.031, 0.0065, 8, 24).scale(1, 1.42, 1), '#8f1822', 0, 0.111, -0.06, 0, PI / 2 - 0.12); l.pon('tela', bulto(0.044, 0.014, 0.09, 0.6, 12, 8), CREMA, 0, 0.096, 0.012, 0, 0.42);
      for (let i = 0; i < 4; i++) { const z = -0.012 + i * 0.017, y = 0.1125 - i * 0.0085; for (const k of [-1, 1]) l.pon('mate', cil(0.0026, 0.0026, 0.046, 6), '#ffffff', 0, y, z, k * 0.32, 0.4, PI / 2); }
      for (let i = 0; i <= n; i++) for (const k of [-1, 1]) l.pon('mate', caja(0.004, 0.04, 0.0095, 0.0015), '#fffaf0', k * 0.0415, 0.056, -0.048 + i * 0.02, 0, 0.42);
    });
  },
  // lector de etiquetas en su base; con la mejora, la luz queda prendida
  lector(l, n) {
    l.pon('mate', caja(0.15, 0.02, 0.15, 0.008), '#3a3634', 0, 0.01, 0.0); l.pon('mate', cil(0.017, 0.024, 0.05, 16), '#3a3634', 0, 0.045, -0.02);
    l.dentro(en(0, 0.06, -0.02, 0.5, 0.16), () => {
      l.pon('mate', bulto(0.046, 0.15, 0.052, 0.42, 20, 12), '#4a4543', 0, 0.06, -0.004, 0, -0.18); l.pon('brillo', bulto(0.082, 0.062, 0.16, 0.4, 24, 12), CREMA, 0, 0.155, 0.03); l.pon('brillo', caja(0.076, 0.012, 0.13, 0.005), ROJO, 0, 0.184, 0.026); l.pon('mate', caja(0.064, 0.04, 0.012, 0.004), '#1c1a1a', 0, 0.154, 0.11); l.pon(n ? 'luz' : 'brillo', caja(0.05, 0.009, 0.004), n ? '#ff5a4a' : '#5c2a28', 0, 0.154, 0.1175); l.pon('mate', caja(0.018, 0.026, 0.014, 0.005), ROJO, 0, 0.105, 0.028, 0, 0.2); l.pon(n ? 'luz' : 'mate', esf(0.0055, 10, 8), n ? '#8df0a2' : '#6b6460', 0.02, 0.191, -0.02);
      l.pon('mate', tubo(0.0042, 26, 7, [0, -0.012, -0.012], [0.02, -0.05, -0.06], [0.1, -0.052, -0.07], [0.13, -0.05, 0.02], [0.17, -0.052, 0.05]), '#2a2726');
    });
    // una etiqueta para probarlo
    l.dentro(en(0.11, 0.001, 0.09, -0.3), () => { l.pon('mate', caja(0.1, 0.002, 0.066), '#fffaf0', 0, 0.001, 0); let u = -0.038; for (const w of [3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1]) { l.pon('mate', caja(w * 0.0014, 0.0006, 0.036), '#1c1a1a', u + w * 0.0007, 0.0024, -0.006); u += w * 0.0014 + 0.0026; } });
  },
  // campanita de mano
  campanita(l) {
    l.pon('mate', torno(30, [0, 0], [0.085, 0], [0.09, 0.006], [0.085, 0.014], [0, 0.014]), '#5b2f1c'); l.dentro(en(0, 0.014, 0, 0, 0, 0.0), () => {
      l.pon('metal', torno(36, [0.057, 0], [0.061, 0.004], [0.052, 0.02], [0.041, 0.05], [0.034, 0.076], [0.02, 0.092], [0, 0.096]), BRONCE); l.pon('metal', torno(30, [0.054, 0.001], [0.038, 0.048], [0.02, 0.085]), '#8f6a1e'); l.pon('metal', new THREE.TorusGeometry(0.0535, 0.0025, 8, 36), '#f8de95', 0, 0.017, 0, 0, PI / 2);
      l.pon('brillo', torno(24, [0.011, 0.094], [0.016, 0.1], [0.0115, 0.112], [0.017, 0.14], [0.0185, 0.162], [0.012, 0.18], [0, 0.184]), ROJO);
    });
  },
};
/** Alto de cada mejora, para la zona que se apunta. */
export const TAM_MEJORA: Record<IdMejora, [number, number, number]> = { brazos: [0.38, 0.24, 0.26], carrito: [0.44, 0.2, 0.3], zapatillas: [0.3, 0.18, 0.34], lector: [0.34, 0.3, 0.28], campanita: [0.24, 0.24, 0.24] };

export function radio(l: Lote) {
  l.pon('brillo', caja(0.34, 0.2, 0.14, 0.024), '#8a4b2a', 0, 0.112, 0); l.pon('mate', caja(0.17, 0.14, 0.006, 0.01), '#e6d3a8', -0.066, 0.112, 0.07); for (let i = 0; i < 7; i++) l.pon('mate', caja(0.15, 0.0055, 0.004), '#7a5a36', -0.066, 0.061 + i * 0.017, 0.0745);
  l.pon('brillo', cil(0.033, 0.033, 0.008, 28), '#f7ecd0', 0.096, 0.143, 0.071, 0, PI / 2); l.pon('mate', caja(0.003, 0.028, 0.002), ROJO, 0.101, 0.15, 0.0765, 0, 0, -0.5); for (const s of [0, 1]) l.pon('metal', cil(0.0125, 0.0125, 0.016, 16), '#e0c890', 0.073 + s * 0.046, 0.07, 0.077, 0, PI / 2);
  for (const a of [-1, 1]) for (const b of [-1, 1]) l.pon('mate', cil(0.01, 0.008, 0.013, 10), '#2a1a12', a * 0.138, 0.0055, b * 0.048); l.pon('metal', tubo(0.0026, 4, 6, [0.138, 0.2, -0.04], [0.2, 0.4, -0.05]), '#e8e6de'); l.pon('metal', esf(0.006, 8, 6), '#e8e6de', 0.2, 0.4, -0.05);
}
/** Cuaderno de tapa roja, con espiral y lápiz encima. */
export function cuaderno(l: Lote) {
  l.pon('mate', caja(0.232, 0.004, 0.31, 0.002), '#7c1520', 0, 0.003, 0); l.pon('mate', caja(0.222, 0.017, 0.3), '#fbf6e6', 0.002, 0.0135, 0); l.pon('mate', caja(0.232, 0.004, 0.31, 0.002), ROJO, 0, 0.024, 0); l.pon('mate', caja(0.018, 0.0045, 0.31), '#8f1822', 0.085, 0.0241, 0);
  for (let i = 0; i < 17; i++) l.pon('metal', new THREE.TorusGeometry(0.0135, 0.0015, 6, 16), '#e4e4e0', -0.113, 0.0135, -0.136 + i * 0.017); l.pon('brillo', cil(0.0038, 0.0038, 0.17, 7), '#e0a32c', 0.03, 0.03, 0.085, 0, 0.0, PI / 2 - 0.0); l.pon('mate', new THREE.ConeGeometry(0.0038, 0.013, 7), '#f1d9b0', 0.1215, 0.03, 0.085, 0, 0, -PI / 2); l.pon('mate', cil(0.0039, 0.0039, 0.014, 8), '#e58c86', -0.062, 0.03, 0.085, 0, 0, PI / 2);
}
/** Chinche grande: la punta queda en z = 0. */
export function chinche(l: Lote) {
  l.pon('brillo', torno(24, [0, 0.056], [0.021, 0.056], [0.023, 0.051], [0.019, 0.044], [0.0125, 0.037], [0.0115, 0.022], [0.021, 0.013], [0.024, 0.008], [0.02, 0.004], [0, 0.004]), '#cf2230', 0, 0, 0, 0, PI / 2); l.pon('metal', cil(0.0017, 0.0017, 0.03, 6), '#dcdcd8', 0, 0, -0.006, 0, PI / 2);
}
/** Lámpara de escritorio con pantalla enlozada. */
export function velador(l: Lote) {
  l.pon('brillo', torno(30, [0, 0], [0.088, 0], [0.092, 0.008], [0.08, 0.02], [0.022, 0.028], [0, 0.028]), ROJO); l.pon('metal', tubo(0.0065, 20, 9, [0, 0.026, 0], [0.004, 0.2, -0.02], [0.0, 0.33, -0.01], [0, 0.39, 0.05]), BRONCE); l.pon('metal', cil(0.016, 0.02, 0.04, 16), BRONCE, 0, 0.385, 0.062, 0, 0.45);
  l.dentro(en(0, 0.366, 0.074, 0, 0.45), () => { l.pon('brillo', torno(32, [0.02, 0.03], [0.045, 0.014], [0.088, -0.05], [0.0925, -0.066], [0.0935, -0.068]), ROJO); l.pon('luz', torno(32, [0.0905, -0.066], [0.084, -0.05], [0.042, 0.008], [0.012, 0.018]), '#ffe2ae'); l.pon('luz', esf(0.024, 14, 10), '#fff3d4', 0, -0.022, 0); });
}
