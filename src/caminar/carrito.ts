// El carrito: esmalte rojo y crema, caños cromados y una base de corte en cada bandeja. Medidas en metros, apoyado en y = 0.
import * as THREE from 'three';
import { LOGO, MASCOTA } from '../interfaz/logo';
import { postit } from './salas/papeles';
import { Lote, caja, cil, esf, plano, torno, tubo } from './salas/taller';

const PI = Math.PI, ROJO = '#d02634', BORDO = '#8f1522', CREMA = '#fff4e0', CROMO = '#e9e8e6', GOMA = '#2b2a2d', L = 1024;
let mats: Record<string, THREE.Material> | null = null;
/** Lo comparten todas las salas y dura toda la partida. */
function materiales() {
  if (mats) return mats;
  const c = document.createElement('canvas'); c.width = c.height = L; const x = c.getContext('2d')!;
  const sitio = (a: number, b: number, w: number, h: number, f: (w: number, h: number) => void) => { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); f(w, h); x.restore(); };
  // base de corte: cuadrícula de 5 cm, regla en los bordes y tajos de uso
  sitio(0, 0, 600, 940, (w, h) => {
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#2f8474'); g.addColorStop(1, '#246a60'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const m = 30, p = (w - m * 2) / 12; x.strokeStyle = 'rgba(226,246,226,.2)'; x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i <= 24; i++) { x.moveTo(m + (i * p) / 2, m); x.lineTo(m + (i * p) / 2, h - m); } for (let j = m; j <= h - m; j += p / 2) { x.moveTo(m, j); x.lineTo(w - m, j); } x.stroke();
    x.strokeStyle = 'rgba(236,250,232,.5)'; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i <= 12; i += 2) { x.moveTo(m + i * p, m); x.lineTo(m + i * p, h - m); } for (let j = m; j <= h - m; j += p * 2) { x.moveTo(m, j); x.lineTo(w - m, j); } x.stroke();
    x.lineWidth = 4; x.strokeStyle = 'rgba(240,252,236,.8)'; x.strokeRect(m, m, w - m * 2, h - m * 2); x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 60; i++) { const l = i % 5 ? 7 : 13; x.moveTo(m + (i * p) / 5, m); x.lineTo(m + (i * p) / 5, m - l); x.moveTo(m + (i * p) / 5, h - m); x.lineTo(m + (i * p) / 5, h - m + l); } x.stroke();
    x.strokeStyle = 'rgba(12,48,42,.32)'; x.lineWidth = 1.6; x.beginPath(); for (let i = 0; i < 16; i++) { const a = 60 + ((i * 197) % 460), b = 70 + ((i * 331) % 780), r = i * 1.9, l = 24 + ((i * 53) % 60); x.moveTo(a, b); x.lineTo(a + Math.cos(r) * l, b + Math.sin(r) * l); } x.stroke();
  });
  const papel = () => { // planilla del recorrido
    x.fillStyle = '#fffdf4'; x.fillRect(620, 340, 236, 320); x.fillStyle = '#b5202d'; x.fillRect(620, 340, 236, 50); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 27px Archivo, sans-serif'; x.fillText('RECORRIDO', 738, 367);
    x.textAlign = 'left'; ['Huesos', 'Manos y pies', 'Cámara fría', 'Gabinete', 'Aula 7'].forEach((t, i) => { const y = 424 + i * 48; x.strokeStyle = '#4d5674'; x.lineWidth = 3; x.strokeRect(638, y - 12, 24, 24); if (i < 3) { x.strokeStyle = '#b5202d'; x.lineWidth = 5; x.beginPath(); x.moveTo(642, y); x.lineTo(650, y + 9); x.lineTo(668, y - 16); x.stroke(); } x.fillStyle = '#27457f'; x.font = '30px "Patrick Hand", cursive'; x.fillText(t, 676, y + 1); });
  };
  papel(); sitio(870, 340, 140, 140, (a, b) => postit('el que|anda', 'amarillo')(x, a, b));
  const placa = () => {
    x.save(); x.fillStyle = CREMA; x.beginPath(); x.roundRect(620, 0, 400, 320, 34); x.fill(); x.strokeStyle = ROJO; x.lineWidth = 11; x.beginPath(); x.roundRect(636, 16, 368, 288, 22); x.stroke();
    x.fillStyle = BORDO; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 33px Archivo, sans-serif'; x.fillText('CARRITO 2', 820, 262); x.restore();
  };
  placa();
  // hueso y estrella para pegar en los costados
  x.lineCap = 'round'; for (const [col, w] of [['#ffffff', 58], ['#f3c14b', 38]] as const) { x.strokeStyle = col; x.fillStyle = col; x.lineWidth = w * 0.62; x.beginPath(); x.moveTo(905, 760); x.lineTo(975, 720); x.stroke(); for (const [a, b] of [[894, 746], [906, 776], [974, 704], [988, 733]]) { x.beginPath(); x.arc(a, b, w * 0.42, 0, 7); x.fill(); } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const traer = (svg: string, f: (i: HTMLImageElement) => void) => { const i = new Image(); i.onload = () => { f(i); map.needsUpdate = true; }; i.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(svg); };
  traer(LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="1210" height="460" '), (i) => x.drawImage(i, 645, 66, 350, 350 * (460 / 1210)));
  traer(MASCOTA.replace('<svg ', '<svg width="376" height="464" '), (i) => { x.save(); x.fillStyle = '#fff'; x.beginPath(); x.arc(720, 780, 96, 0, 7); x.fill(); x.drawImage(i, 720 - 62, 780 - 78, 124, 153); x.restore(); });
  void document.fonts?.load('30px "Patrick Hand"').then(() => { papel(); sitio(870, 340, 140, 140, (a, b) => postit('el que|anda', 'amarillo')(x, a, b)); map.needsUpdate = true; });
  const std = (roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, ...extra });
  return (mats = { esmalte: std(0.2, { envMapIntensity: 1.35 }), goma: std(0.78), cromo: std(0.16, { metalness: 1, envMapIntensity: 2 }), dibujo: std(0.7, { map, alphaTest: 0.45, side: THREE.DoubleSide }) });
}
const recorte = (g: THREE.BufferGeometry, x: number, y: number, w: number, h: number) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (x + u.getX(i) * w) / L, 1 - (y + (1 - u.getY(i)) * h) / L); return g; };

/** Contorno de esquinas redondeadas, visto desde arriba. */
function contorno<T extends THREE.Path>(s: T, w: number, d: number, r: number): T { const a = w / 2, b = d / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0, false); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2, false); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI, false); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5, false); return s; }
/** Anillo de chapa: pared vertical de una bandeja, con los cantos matados. */
function anillo(w: number, d: number, r: number, grosor: number, alto: number) {
  const s = contorno(new THREE.Shape(), w, d, r); s.holes.push(contorno(new THREE.Path(), w - grosor * 2, d - grosor * 2, r - grosor));
  return new THREE.ExtrudeGeometry(s, { depth: alto, curveSegments: 7, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 }).rotateX(-PI / 2);
}
/** Caño que sigue el borde de la bandeja. */
function ribete(w: number, d: number, r: number, radio: number) {
  const p = contorno(new THREE.Path(), w, d, r).getSpacedPoints(72).slice(0, -1).map((q) => new THREE.Vector3(q.x, 0, q.y));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true), 96, radio, 8, true);
}

/** Carrito de dos bandejas: huella 0,62 x 0,95. Las superficies quedan a 0,32 y 0,78; la manija, en +z. */
export function crearCarrito(): THREE.Group {
  const l = new Lote(), M = materiales(), W = 0.606, D = 0.916, R = 0.07;
  for (const y of [0.32, 0.78]) {
    const s = new THREE.ShapeGeometry(contorno(new THREE.Shape(), W - 0.02, D - 0.02, R - 0.01), 7).rotateX(-PI / 2);
    l.pon('esmalte', s, CREMA, 0, y - 0.003, 0); l.pon('esmalte', s.clone().rotateX(PI), BORDO, 0, y - 0.032, 0);
    l.pon('dibujo', recorte(plano(0.545, 0.854), 0, 0, 600, 940), '#ffffff', 0, y, 0, 0, -PI / 2);
    l.pon('esmalte', anillo(W, D, R, 0.013, 0.09), ROJO, 0, y - 0.044, 0);
    l.pon('esmalte', anillo(W + 0.005, D + 0.005, R + 0.0025, 0.004, 0.013), CREMA, 0, y - 0.03, 0);
    l.pon('cromo', ribete(W - 0.01, D - 0.01, R - 0.005, 0.0105), CROMO, 0, y + 0.05, 0);
  }
  // armazón: dos caños por lado; los de atrás suben y se vuelven la manija
  for (const s of [-1, 1]) {
    l.pon('cromo', cil(0.0145, 0.0145, 0.72, 14), CROMO, s * 0.262, 0.49, -0.4); l.pon('esmalte', esf(0.021, 14, 10), ROJO, s * 0.262, 0.856, -0.4); l.pon('cromo', cil(0.018, 0.018, 0.012, 14), CROMO, s * 0.262, 0.842, -0.4);
    l.pon('cromo', tubo(0.0145, 34, 12, [s * 0.262, 0.13, 0.4], [s * 0.262, 0.5, 0.4], [s * 0.262, 0.84, 0.402], [s * 0.262, 0.94, 0.42], [s * 0.255, 0.985, 0.444], [s * 0.225, 1, 0.456], [s * 0.18, 1.002, 0.458]), CROMO);
    for (const z of [-0.4, 0.4]) for (const y of [0.262, 0.722]) l.pon('cromo', cil(0.022, 0.022, 0.026, 14), CROMO, s * 0.262, y, z);
    l.pon('esmalte', caja(0.03, 0.034, 0.86, 0.01), ROJO, s * 0.262, 0.15, 0); l.pon('esmalte', caja(0.5, 0.034, 0.03, 0.01), ROJO, 0, 0.15, s * 0.4);
    // paragolpes de goma en las cuatro esquinas
    for (const z of [-1, 1]) { l.pon('goma', cil(0.036, 0.036, 0.04, 18), GOMA, s * 0.262, 0.15, z * 0.4); l.pon('goma', cil(0.0365, 0.0365, 0.008, 18), CREMA, s * 0.262, 0.15, z * 0.4); }
    // empuñadura
    l.pon('cromo', cil(0.026, 0.026, 0.012, 18), CROMO, s * 0.186, 1.002, 0.458, 0, 0, PI / 2);
  }
  l.pon('goma', cil(0.021, 0.021, 0.36, 18), ROJO, 0, 1.002, 0.458, 0, 0, PI / 2); for (let i = 0; i < 13; i++) l.pon('goma', new THREE.TorusGeometry(0.0208, 0.0026, 6, 18), BORDO, -0.15 + i * 0.025, 1.002, 0.458, PI / 2);
  // placa del frente, atornillada entre las dos bandejas
  l.dentro(new THREE.Matrix4().makeRotationY(PI).setPosition(0, 0.55, -0.418), () => {
    l.pon('esmalte', caja(0.43, 0.3, 0.012, 0.005), ROJO); l.pon('dibujo', recorte(plano(0.4, 0.27), 620, 0, 400, 320), '#ffffff', 0, 0, 0.0072);
    for (const a of [-1, 1]) { l.pon('cromo', caja(0.07, 0.018, 0.006, 0.002), CROMO, a * 0.236, 0.08, 0); l.pon('cromo', caja(0.07, 0.018, 0.006, 0.002), CROMO, a * 0.236, -0.08, 0); for (const b of [-1, 1]) l.pon('cromo', esf(0.006, 8, 6), CROMO, a * 0.203, b * 0.138, 0.007); }
    l.pon('dibujo', recorte(plano(0.085, 0.085), 870, 340, 140, 140), '#ffffff', 0.165, -0.1, 0.012, 0, -0.07, -0.1);
  });
  // planilla con broche, colgada de la bandeja de arriba del lado de quien empuja
  l.dentro(new THREE.Matrix4().makeRotationX(-0.06).setPosition(-0.12, 0.625, 0.474), () => { l.pon('esmalte', caja(0.17, 0.225, 0.007, 0.003), '#8a5a34'); l.pon('dibujo', recorte(plano(0.148, 0.2), 620, 340, 236, 320), '#ffffff', 0, -0.006, 0.0045); l.pon('cromo', caja(0.07, 0.024, 0.014, 0.004), CROMO, 0, 0.1, 0.006); });
  // calcomanías
  for (const s of [-1, 1]) l.dentro(new THREE.Matrix4().makeRotationY((s * PI) / 2).setPosition(s * (W / 2 + 0.0055), 0.79, 0), () => { l.pon('dibujo', recorte(plano(0.074, 0.074), 624, 684, 192, 192), '#ffffff', -s * 0.3, 0, 0, 0, 0, 0.12); l.pon('dibujo', recorte(plano(0.07, 0.064), 850, 672, 170, 150), '#ffffff', -s * 0.2, -0.003, 0, 0, 0, -0.1); });
  const ruedas: THREE.Object3D[] = [];
  for (const x of [-0.25, 0.25]) for (const z of [-0.37, 0.37]) {
    for (const s of [-1, 1]) l.pon('cromo', caja(0.005, 0.085, 0.036, 0.002), CROMO, x + s * 0.024, 0.093, z); l.pon('cromo', caja(0.056, 0.007, 0.044, 0.002), CROMO, x, 0.137, z); l.pon('cromo', cil(0.007, 0.007, 0.062, 10), CROMO, x, 0.07, z, 0, 0, PI / 2);
    const q = new Lote(); q.pon('goma', torno(28, [0.046, -0.016], [0.064, -0.016], [0.07, -0.009], [0.07, 0.009], [0.064, 0.016], [0.046, 0.016]), GOMA, 0, 0, 0, 0, 0, PI / 2);
    q.pon('esmalte', torno(28, [0, -0.012], [0.02, -0.013], [0.024, -0.007], [0.046, -0.01], [0.048, 0], [0.046, 0.01], [0.024, 0.007], [0.02, 0.013], [0, 0.012]), CREMA, 0, 0, 0, 0, 0, PI / 2);
    for (let i = 0; i < 5; i++) q.pon('esmalte', cil(0.0065, 0.0065, 0.022, 10), ROJO, 0, Math.cos(i * PI * 0.4) * 0.034, Math.sin(i * PI * 0.4) * 0.034, 0, 0, PI / 2);
    const w = q.armar(M); w.position.set(x, 0.07, z); ruedas.push(w);
  }
  // la silueta de la manija, para marcarla cuando se la mira
  const silueta = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.42, 4, 10).rotateZ(PI / 2), new THREE.MeshBasicMaterial({ visible: false })); silueta.position.set(0, 1.002, 0.458); silueta.raycast = () => {};
  const g = l.armar(M, ['dibujo']); g.add(...ruedas, silueta); g.userData.manija = silueta; g.userData.ruedas = ruedas; g.name = 'carrito';
  return g;
}
