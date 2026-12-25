// Hallazgos: cosas de estudio que quedaron olvidadas y enseñan a reconocer una pieza. Medidas en metros, apoyadas en y = 0.
// Los objetos chicos van apenas agrandados para que se lean parado.
import * as THREE from 'three';
import { MODELOS } from '../escena/modelos';
import { ingles } from '../idioma';
import type { TipoRastro } from './tipos';
import { Lote, V3, bulto, caja, cil, en, esf, piel, simplificar, torno, tubo } from './salas/taller';

const PI = Math.PI, LADO = 1024, std = (roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, ...extra });
type P2 = [number, number]; type P3 = [number, number, number]; type Rec = [number, number, number, number];
/** Dónde está cada dibujo en el lienzo común: x, y, ancho y alto. */
const REC = { mano: [0, 0, 400, 500], pulmones: [404, 0, 620, 440], mariposa: [0, 504, 230, 330], planta: [234, 504, 200, 516], cinta: [440, 990, 580, 30], disco: [700, 660, 320, 320], escala: [440, 446, 130, 530], rotulo: [576, 446, 300, 90] } satisfies Record<string, Rec>;

/** Los huesos de una mano de frente: carpo (en un cuadrado de lado 1, con el pulgar a la izquierda) y rayos. */
const CARPO: [number, number, number, number, number][] = [[-0.3, 0.2, 0.17, 0.25, 0.6], [-0.03, 0.28, 0.16, 0.17, 0], [0.22, 0.24, 0.15, 0.16, -0.4], [0.36, 0.12, 0.1, 0.1, 0], [-0.42, -0.1, 0.16, 0.15, 0.3], [-0.2, -0.16, 0.12, 0.14, 0], [0.02, -0.1, 0.15, 0.25, 0], [0.27, -0.12, 0.17, 0.2, 0.3]];
const DEDOS: { de: P2; ang: number; l: number[]; a: number }[] = [{ de: [-0.52, -0.2], ang: -0.72, l: [0.42, 0.3, 0.22], a: 0.115 }, { de: [-0.25, -0.32], ang: -0.16, l: [0.62, 0.38, 0.24, 0.18], a: 0.095 }, { de: [0, -0.34], ang: -0.02, l: [0.6, 0.42, 0.28, 0.19], a: 0.1 }, { de: [0.2, -0.32], ang: 0.1, l: [0.54, 0.39, 0.26, 0.19], a: 0.092 }, { de: [0.38, -0.26], ang: 0.25, l: [0.49, 0.31, 0.19, 0.17], a: 0.085 }];

function dibujar(x: CanvasRenderingContext2D) {
  const dice = (es: string, en: string) => (ingles() ? en : es);
  const en2 = ([a, b, w, h]: Rec, f: (w: number, h: number) => void) => { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.translate(a, b); f(w, h); x.restore(); };
  const linea = (l: P2[], cerrar = false) => { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); if (cerrar) x.closePath(); };
  x.lineCap = x.lineJoin = 'round';
  // ---------- radiografía ----------
  en2(REC.mano, (w, h) => {
    const f = x.createRadialGradient(w / 2, h * 0.55, 40, w / 2, h * 0.5, 330); f.addColorStop(0, '#2b4358'); f.addColorStop(1, '#0c151f'); x.fillStyle = f; x.fillRect(0, 0, w, h);
    const s = 168; x.translate(w * 0.51, h * 0.69); x.lineWidth = 0.02 * s;
    // la carne, apenas
    x.fillStyle = 'rgba(150,185,205,.15)'; x.strokeStyle = 'rgba(150,185,205,.15)';
    x.beginPath(); x.ellipse(0, -0.42 * s, 0.58 * s, 0.8 * s, 0, 0, 7); x.fill(); x.fillRect(-0.42 * s, 0.1 * s, 0.84 * s, 2 * s);
    for (const d of DEDOS) { const t = d.l.reduce((a, b) => a + b) * s; x.lineWidth = d.a * 2.7 * s; linea([[d.de[0] * s, d.de[1] * s], [d.de[0] * s + Math.sin(d.ang) * t, d.de[1] * s - Math.cos(d.ang) * t]]); x.stroke(); }
    const hueso = (cx: number, cy: number, a: number, l: number, ang: number) => {
      x.save(); x.translate(cx, cy); x.rotate(ang); const g = x.createLinearGradient(-a, 0, a, 0); g.addColorStop(0, '#f4f8f6'); g.addColorStop(0.5, '#a9bfc8'); g.addColorStop(1, '#f4f8f6'); x.fillStyle = g;
      x.beginPath(); x.moveTo(-a, 0); x.quadraticCurveTo(-a * 0.42, -l * 0.5, -a * 0.88, -l); x.quadraticCurveTo(0, -l - a * 0.7, a * 0.88, -l); x.quadraticCurveTo(a * 0.42, -l * 0.5, a, 0); x.quadraticCurveTo(0, a * 0.55, -a, 0); x.fill(); x.restore();
    };
    for (const d of DEDOS) { let [px, py] = [d.de[0] * s, d.de[1] * s]; d.l.forEach((l, i) => { const L = l * s; hueso(px, py, d.a * s * (1 - i * 0.13), L * 0.9, d.ang); px += Math.sin(d.ang) * L; py -= Math.cos(d.ang) * L; }); }
    CARPO.forEach(([cx, cy, rx, ry, g]) => { const k = x.createRadialGradient(cx * s, cy * s, 2, cx * s, cy * s, ry * s); k.addColorStop(0, '#b4c8cf'); k.addColorStop(1, '#f2f7f5'); x.fillStyle = k; x.strokeStyle = '#20344a'; x.lineWidth = 3; x.beginPath(); x.ellipse(cx * s, cy * s, rx * s, ry * s, g, 0, 7); x.fill(); x.stroke(); });
    hueso(-0.2 * s, 0.98 * s, 0.17 * s, 0.4 * s, 0.03); x.fillStyle = '#d6e2e2'; x.beginPath(); x.moveTo(-0.47 * s, 0.42 * s); x.quadraticCurveTo(-0.15 * s, 0.6 * s, 0.12 * s, 0.47 * s); x.lineTo(0.0 * s, 0.85 * s); x.lineTo(-0.02 * s, 2 * s); x.lineTo(-0.34 * s, 2 * s); x.lineTo(-0.36 * s, 0.85 * s); x.fill();
    x.beginPath(); x.moveTo(0.18 * s, 0.52 * s); x.lineTo(0.42 * s, 0.47 * s); x.lineTo(0.36 * s, 0.8 * s); x.lineTo(0.36 * s, 2 * s); x.lineTo(0.16 * s, 2 * s); x.fill();
    x.strokeStyle = '#ff4a3a'; x.lineWidth = 8; x.beginPath(); x.ellipse(-0.3 * s, 0.2 * s, 0.3 * s, 0.33 * s, 0.3, 0.2, 6.6); x.stroke();
    x.fillStyle = '#eef4f2'; x.font = '700 34px Arial'; x.fillText('D', w * 0.36, -h * 0.6);
  });
  // ---------- pulmones ----------
  en2(REC.pulmones, (w, h) => {
    x.fillStyle = '#f7efd9'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a8443a'; x.lineWidth = 3; x.strokeRect(12, 12, w - 24, h - 24);
    x.fillStyle = '#3a2c26'; x.textAlign = 'center'; x.font = '700 34px Georgia'; x.fillText(dice('Pulmones', 'Lungs'), w / 2 + 34, 52); x.translate(w / 2 + 34, 86); x.scale(0.96, 1);
    x.strokeStyle = '#4c3a34'; x.fillStyle = '#e6dcc0'; x.lineWidth = 3; x.beginPath(); x.moveTo(-13, -14); x.lineTo(-13, 92); x.lineTo(-62, 142); x.lineTo(-48, 156); x.lineTo(0, 114); x.lineTo(48, 156); x.lineTo(62, 142); x.lineTo(13, 92); x.lineTo(13, -14); x.fill(); x.stroke(); for (let y = 0; y < 92; y += 13) { linea([[-13, y], [13, y]]); x.stroke(); }
    // el derecho queda a la izquierda del que mira
    const pulmon = (lob: string[], cis: () => void, izq: boolean) => { const p = new Path2D(izq ? 'M52 14C92-8 150 44 168 130C184 200 186 246 170 268C130 262 96 268 76 282C84 246 66 226 46 210C36 170 44 60 52 14Z' : 'M-52 14C-92 -8 -152 44 -172 130C-190 200 -192 246 -176 268C-130 254 -84 258 -46 284C-34 200 -44 60 -52 14Z'); x.save(); x.fillStyle = lob[0]; x.fill(p); x.clip(p); cis(); x.restore(); x.lineWidth = 4.5; x.stroke(p); };
    const llenar = (c: string, l: P2[]) => { linea(l, true); x.fillStyle = c; x.fill(); x.lineWidth = 4; x.stroke(); };
    pulmon(['#e88f83'], () => { llenar('#f7cdb4', [[-210, 120], [-30, 112], [-30, 330], [-210, 330]]); llenar('#c95f58', [[-210, 108], [-28, 262], [-28, 330], [-210, 330]]); }, false);
    pulmon(['#e88f83'], () => llenar('#c95f58', [[30, 96], [200, 262], [200, 330], [30, 330]]), true);
    x.fillStyle = '#7c2620'; x.font = '700 46px Georgia'; x.fillText('3', -112, 78); x.fillText('2', 106, 90); x.fillStyle = '#3a2c26'; x.font = '600 25px Georgia'; x.fillText(dice('derecho', 'right'), -116, 324); x.fillText(dice('izquierdo', 'left'), 124, 324);
  });
  // ---------- tarjeta con la mariposa ----------
  en2(REC.mariposa, (w, h) => {
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8402f'; x.fillRect(0, 0, w, 34); x.translate(w / 2, h * 0.5); x.strokeStyle = '#2c3f73'; x.lineWidth = 5; x.fillStyle = '#f2c879';
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1);
      x.fillStyle = '#e39a5b'; x.beginPath(); x.moveTo(6, 8); x.bezierCurveTo(40, 14, 62, 44, 50, 76); x.bezierCurveTo(44, 98, 26, 92, 24, 70); x.bezierCurveTo(22, 48, 10, 40, 4, 28); x.fill(); x.stroke();
      x.fillStyle = '#f2c879'; x.beginPath(); x.moveTo(8, 0); x.bezierCurveTo(14, -52, 62, -112, 98, -96); x.bezierCurveTo(118, -84, 104, -26, 78, 2); x.bezierCurveTo(58, 20, 28, 18, 8, 8); x.fill(); x.stroke(); x.fillStyle = '#c8402f'; x.beginPath(); x.ellipse(74, -58, 12, 17, 0.6, 0, 7); x.fill();
      x.lineWidth = 4; x.beginPath(); x.moveTo(4, -38); x.quadraticCurveTo(10, -78, 28, -88); x.stroke(); x.lineWidth = 5; x.restore(); }
    x.fillStyle = '#fff3d6'; x.beginPath(); x.ellipse(0, 0, 11, 40, 0, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#2c3f73'; x.textAlign = 'center'; x.font = '700 40px Georgia'; x.fillText('¿?', 0, 142);
  });
  // ---------- plantilla: pie derecho visto de arriba ----------
  en2(REC.planta, (w, h) => {
    x.fillStyle = '#f1dcb4'; x.fillRect(0, 0, w, h); x.strokeStyle = '#4b2f22'; x.lineWidth = 4;
    const h2 = (c: string, l: P2[]) => { x.beginPath(); const n = l.length, m = (a: P2, b: P2): P2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; x.moveTo(...m(l[n - 1], l[0])); l.forEach((p, i) => x.quadraticCurveTo(...p, ...m(p, l[(i + 1) % n]))); x.closePath(); x.fillStyle = c; x.fill(); x.stroke(); };
    const cr = '#fff8e6'; h2(cr, [[70, 390], [128, 384], [146, 440], [132, 506], [72, 506], [58, 444]]); h2(cr, [[60, 330], [104, 320], [112, 384], [78, 402], [54, 380]]);
    h2('#e8846f', [[42, 296], [100, 286], [108, 318], [84, 330], [44, 330]]); h2('#f2c879', [[34, 246], [60, 244], [62, 292], [38, 296]]); h2('#f2c879', [[64, 252], [82, 250], [82, 288], [66, 290]]); h2('#f2c879', [[86, 252], [106, 254], [106, 288], [86, 288]]); h2('#8fb7a4', [[112, 268], [150, 280], [146, 350], [116, 372], [108, 322]]);
    const met: [P2, P2, number][] = [[[46, 240], [46, 142], 13], [[74, 246], [80, 128], 8], [[97, 248], [110, 136], 8], [[120, 264], [136, 152], 8], [[142, 278], [160, 176], 8]]; for (const [a, b, g] of met) h2(cr, [[a[0] - g, a[1]], [b[0] - g, b[1]], [b[0] + g, b[1]], [a[0] + g, a[1]]]);
    const ded: [number, number, number, number][] = [[46, 100, 14, 34], [82, 92, 8, 28], [112, 104, 8, 24], [139, 124, 8, 20], [164, 152, 7, 16]]; for (const [a, b, r, l] of ded) { h2(cr, [[a - r, b + l], [a - r, b], [a + r, b], [a + r, b + l]]); h2(cr, [[a - r, b - 6], [a - r, b - l * 0.9], [a + r, b - l * 0.9], [a + r, b - 6]]); }
  });
  // ---------- cinta métrica: 58 cm, 10 px por cm ----------
  en2(REC.cinta, (w, h) => { x.fillStyle = '#ffd84d'; x.fillRect(0, 0, w, h); x.fillStyle = '#23211f'; x.textAlign = 'center'; x.font = '700 14px Arial'; for (let i = 1; i < 58; i++) { x.fillRect(i * 10 - 1, 0, 2, i % 5 ? 7 : 13); if (i % 5 === 0) x.fillText(String(i), i * 10, 27); } x.fillStyle = 'rgba(214,40,30,.9)'; x.fillRect(446, 0, 8, h); });
  // ---------- goniómetro ----------
  en2(REC.disco, (w) => { x.fillStyle = '#eef5f3'; x.fillRect(0, 0, w, w); x.translate(w / 2, w / 2); x.fillStyle = '#22394d'; x.textAlign = 'center'; for (let a = 0; a < 360; a += 5) { x.save(); x.rotate((a * PI) / 180); x.fillRect(-1.5, -152, 3, a % 30 ? 12 : 24); if (a % 30 === 0) { x.font = '700 21px Arial'; x.fillText(String(a > 180 ? 360 - a : a), 0, -106); } x.restore(); } x.strokeStyle = '#22394d'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 90, 0, 7); x.stroke(); });
  // ---------- probeta: 0 a 500 ml ----------
  en2(REC.escala, (w, h) => { x.fillStyle = '#fbf8ee'; x.fillRect(0, 0, w, h); x.fillStyle = '#27323a'; x.textAlign = 'left'; const y = (ml: number) => h - 14 - (ml / 500) * (h - 40); for (let m = 0; m <= 500; m += 10) x.fillRect(0, y(m) - 1.5, m % 50 ? 18 : 40, 3); x.font = '700 24px Arial'; for (let m = 100; m < 500; m += 100) x.fillText(String(m), 48, y(m) + 8); x.fillStyle = '#c8402f'; for (const [m, t] of [[50, dice('vesícula', 'gallbladder')], [500, dice('vejiga', 'bladder')]] as const) { x.fillRect(0, y(m) - 5, w, 6); x.font = '30px "Patrick Hand", Arial'; x.fillText(t, 26, y(m) + (m > 60 ? 28 : -10)); } });
  en2(REC.rotulo, (w, h) => { x.fillStyle = '#fbf6e6'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a8443a'; x.lineWidth = 5; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#33261f'; x.textAlign = 'center'; x.font = 'italic 700 38px Georgia'; x.fillText('cervical', w / 2, h / 2 + 12); });
}
let mats: Record<string, THREE.Material> | null = null;
/** Se comparten entre todos los hallazgos y duran toda la partida. */
function materiales() {
  if (mats) return mats;
  const c = document.createElement('canvas'); c.width = c.height = LADO; dibujar(c.getContext('2d')!);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  return (mats = { mate: std(0.85), brillo: std(0.26, { envMapIntensity: 1.2 }), metal: std(0.3, { metalness: 0.92, envMapIntensity: 1.8 }), tela: std(1, { side: THREE.DoubleSide }), goma: std(0.5, { side: THREE.DoubleSide }), papel: std(0.9, { map, side: THREE.DoubleSide }), placa: std(0.2, { map, side: THREE.DoubleSide, envMapIntensity: 1.1 }), vidrio: std(0.06, { transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 2.5 }) });
}
/** Lleva el cuadrado de la geometría a uno de los dibujos. */
const recorte = (g: THREE.BufferGeometry, [a, b, w, h]: Rec) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (a + 1 + u.getX(i) * (w - 2)) / LADO, 1 - (b + h - 1 - u.getY(i) * (h - 2)) / LADO); return g; };
/** Hoja apoyada en el piso, con las puntas apenas levantadas. */
const hojaPiso = (w: number, h: number, alto: number, rec: Rec, y = 0.002) => recorte(piel(10, 12, (u, v) => { const a = u * 2 - 1, b = 1 - v * 2; return [(a * w) / 2, y + alto * a * a * b * b + alto * 0.35 * Math.max(0, a) ** 3, (b * h) / 2]; }), rec);
/** Forma recortada, de pie sobre el piso con `alto` de espesor. */
const chata = (f: THREE.Shape, alto: number, bisel = 0) => new THREE.ExtrudeGeometry(f, { depth: alto - bisel * 2, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, bisel).rotateX(-PI / 2);
/** Caño blando: sin quiebres en los puntos. */
const manguera = (r: number, pasos: number, ...p: P3[]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V3(...p), false, 'centripetal'), pasos, r, 9);
const forma = (l: P2[]) => new THREE.Shape(new THREE.SplineCurve([...l, l[0]].map((p) => new THREE.Vector2(...p))).getPoints(90));

/** Cada objeto se arma en el piso y devuelve cuánto se agranda. */
const HACER: Record<TipoRastro, (l: Lote) => number> = {
  cinta(l) {
    // estuche de lado y 58 cm de cinta afuera
    l.pon('brillo', caja(0.072, 0.066, 0.034, 0.014), '#c8402f', -0.3, 0.034, 0); l.pon('mate', caja(0.05, 0.044, 0.0365, 0.012), '#8d2a20', -0.3, 0.034, 0); l.pon('metal', cil(0.0105, 0.0105, 0.039, 18), '#e4e2dc', -0.3, 0.034, 0, 0, PI / 2); l.pon('metal', caja(0.004, 0.04, 0.012), '#d8d4ca', -0.334, 0.036, 0.022);
    l.pon('placa', recorte(piel(40, 4, (u, v) => { const b = 0.5 - v; return [-0.265 + (1 - u) * 0.58, 0.0035 + b * b * 0.011 + 0.004 * Math.max(0, u - 0.9) * 10, b * 0.03]; }), REC.cinta), '#ffffff'); l.pon('metal', caja(0.002, 0.014, 0.03), '#e4e2dc', 0.316, 0.007, 0);
    return 1.1;
  },
  martillo(l) {
    const f = new THREE.Shape(); f.moveTo(0.0, -0.036); f.quadraticCurveTo(0.004, -0.041, 0.009, -0.036); f.lineTo(0.031, -0.006); f.quadraticCurveTo(0.035, 0, 0.031, 0.006); f.lineTo(0.009, 0.036); f.quadraticCurveTo(0.004, 0.041, 0, 0.036); f.closePath();
    l.dentro(en(0, 0.0014, 0, 0, 0, -0.012), () => {
      l.pon('mate', chata(f, 0.02, 0.0035), '#d2482f', 0.085, 0.002, 0); l.pon('metal', cil(0.013, 0.013, 0.024, 20), '#e6e4de', 0.099, 0.012, 0);
      l.pon('metal', cil(0.0042, 0.0042, 0.175, 12), '#e6e4de', 0.001, 0.012, 0, 0, 0, PI / 2); l.pon('metal', bulto(0.08, 0.011, 0.016, 0.5, 18, 8), '#dcdad4', -0.075, 0.012, 0); for (let i = 0; i < 6; i++) l.pon('mate', caja(0.0025, 0.012, 0.0145, 0.002), '#7d7c78', -0.05 - i * 0.009, 0.0122, 0); l.pon('metal', new THREE.TorusGeometry(0.0125, 0.0032, 8, 22), '#e6e4de', -0.125, 0.012, 0, 0, PI / 2);
    }); return 1.35;
  },
  resina(l) {
    const w = 0.105, h = 0.062, d = 0.09, g = MODELOS.get('cervical'); l.pon('vidrio', caja(w, h, d, 0.004), '#d9ecec', 0, 0.008 + h / 2, 0); l.pon('mate', caja(w + 0.016, 0.008, d + 0.016, 0.002), '#5a3322', 0, 0.004, 0);
    if (g) { const b = g.boundingBox!, t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), s = Math.min(0.092 / t.x, 0.05 / t.y, 0.08 / t.z), k = Math.min(0.092 / t.x, 0.05 / t.z, 0.08 / t.y); if (t.y < t.z) l.pon('mate', simplificar(g, Math.max(t.x, t.y, t.z) / 60), '#fff3da', -c.x * s, 0.04 - c.y * s, -c.z * s, 0, 0, 0, s); else l.dentro(en(0, 0.04, 0, 0, -PI / 2), () => l.pon('mate', simplificar(g, Math.max(t.x, t.y, t.z) / 60), '#fff3da', -c.x * k, -c.y * k, -c.z * k, 0, 0, 0, k)); }
    l.pon('papel', recorte(new THREE.PlaneGeometry(0.05, 0.015), REC.rotulo), '#ffffff', 0, 0.019, d / 2 + 0.0012); return 1.35;
  },
  ferula(l) {
    // canaleta a lo largo de x: codo en -x, mano en +x, con el hueco del pulgar en -z
    const radio = (v: number) => 0.047 - 0.017 * Math.min(1, v / 0.68) + 0.01 * Math.max(0, v - 0.68) / 0.32, cuna = (k: number, r0: number) => piel(26, 30, (u, v) => { const abre = 1.95 - 0.55 * Math.max(0, (v - 0.7) / 0.3), hueco = u < 0.5 ? Math.exp(-(((v - 0.76) / 0.075) ** 2)) * 0.85 : 0, a = -abre + hueco * (1 - u * 2) + (u * 2) * abre * (1 - 0) - (u < 0 ? 0 : 0), r = radio(v) * k; return [-0.14 + v * 0.29, 0.05 - Math.cos(a) * r + r0, Math.sin(a) * r]; });
    l.pon('goma', cuna(1.07, 0), '#3f7f9c'); l.pon('tela', cuna(0.97, 0.0005), '#f1e4c8');
    for (const [v, c] of [[0.12, '#27323a'], [0.42, '#27323a'], [0.66, '#c8402f']] as const) l.pon('tela', piel(28, 1, (u, q) => { const a = -PI * 1.02 + u * PI * 2.04, r = radio(v) * 1.1 + 0.0008; return [-0.14 + v * 0.29 + (q - 0.5) * 0.026, 0.05 - Math.cos(a) * r, Math.sin(a) * r]; }), c);
    for (const v of [0.12, 0.42, 0.66]) l.pon('metal', caja(0.03, 0.022, 0.004, 0.002), '#d8d4ca', -0.14 + v * 0.29, 0.056, radio(v) * 1.1 + 0.002);
    return 1;
  },
  guante(l) {
    const c = '#9cc9d6', s = 0.082, h = 0.017; // un guante inflado apenas, con el puño enrollado
    /** Altura de la goma en ese punto: la palma o el puño, lo que quede arriba. */
    const sobre = (x: number, z: number) => 0.0009 + h * 0.74 + Math.max(h * 0.765 * Math.max(0, 1 - Math.pow(Math.abs(x) / 0.046, 3.226) - Math.pow(Math.abs(z + 0.012) / 0.056, 3.226)) ** 0.31, z > 0.025 ? h * 0.63 * Math.sqrt(Math.max(0, 1 - (x / 0.041) ** 2)) : 0);
    l.dentro(en(0, 0, 0.03), () => {
      l.pon('goma', bulto(0.092, h * 1.5, 0.112, 0.62, 30, 12, (a, b) => 1 + 0.03 * Math.sin(a * 3 + b * 5)), c, 0, h * 0.74, -0.012);
      l.pon('goma', piel(30, 8, (u, v) => { const a = -u * PI * 2, k = 0.041 - 0.004 * Math.sin(v * PI) + 0.006 * v; return [Math.cos(a) * k, h * 0.7 + Math.sin(a) * h * 0.66 * (1 - v * 0.25), 0.025 + v * 0.075]; }), c); l.pon('goma', piel(30, 8, (u, v) => { const a = -u * PI * 2, b = v * PI * 2; return [Math.cos(a) * (0.0465 + Math.cos(b) * 0.003), h * 0.7 + Math.sin(a) * (h * 0.5 + Math.cos(b) * 0.003), 0.1 + Math.sin(b) * 0.003]; }), '#86b7c5');
      for (const [i, d] of DEDOS.entries()) { const L = d.l.slice(i ? 1 : 0).reduce((a, b) => a + b) * s * (i ? 1.12 : 0.92), de: P2 = i ? [d.de[0] * s * 1.22 + Math.sin(d.ang) * 0.03, -0.052 + Math.abs(i - 2) * 0.004] : [-0.034, 0.002], g = i ? d.ang * 1.15 : -0.86; l.pon('goma', bulto(0.0205, h * 0.98, L + 0.022, 0.72, 18, 12, (a, b) => 1 + 0.035 * Math.sin(b * 9 + a * 2 + i)), c, de[0] + Math.sin(g) * L * 0.5, h * 0.54, de[1] - Math.cos(g) * L * 0.5, -g); }
      // los ocho huesos, con fibra: el primero relleno
      CARPO.forEach(([x, z, rx, ry, g], i) => { const q: P3[] = []; for (let k = 0; k <= 18; k++) { const a = (k / 18) * PI * 2, X = Math.cos(a) * rx * 0.86, Z = Math.sin(a) * ry * 0.86, px = (x + X * Math.cos(g) - Z * Math.sin(g)) * s * 0.96, pz = (z + X * Math.sin(g) + Z * Math.cos(g)) * s * 0.96 + 0.012; q.push([px, sobre(px, pz), pz]); } l.pon('mate', tubo(0.00115, 40, 5, ...q), i < 4 ? '#1d2f6b' : '#b3261e'); });
    }); return 1.25;
  },
  radiografia(l) { l.pon('placa', hojaPiso(0.24, 0.3, 0.012, REC.mano), '#ffffff'); return 1.15; },
  plantilla(l) {
    const pie: P2[] = [[-0.012, -0.128], [0.02, -0.108], [0.042, -0.068], [0.044, -0.03], [0.034, 0.03], [0.034, 0.09], [0.012, 0.126], [-0.018, 0.12], [-0.032, 0.085], [-0.026, 0.03], [-0.032, -0.02], [-0.043, -0.06], [-0.042, -0.108]];
    const f = forma(pie.map(([x, z]) => [x, -z])), g = new THREE.ShapeGeometry(f, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + 0.05) / 0.1, (p.getY(i) + 0.129) / 0.258); g.rotateX(-PI / 2);
    l.pon('mate', chata(f, 0.008, 0.0015), '#2f7f8c'); l.pon('papel', recorte(g, REC.planta), '#ffffff', 0, 0.0088, 0); return 1.2;
  },
  estetoscopio(l) {
    const c = '#a23a35', r = 0.0052; l.pon('metal', torno(30, [0, 0.002], [0.019, 0.002], [0.0225, 0.005], [0.0225, 0.0085], [0.017, 0.012], [0.009, 0.015], [0.008, 0.021], [0, 0.022]), '#e8e6e0', -0.09, 0, 0.1); l.pon('mate', new THREE.TorusGeometry(0.0215, 0.0022, 8, 30), '#2b2a2c', -0.09, 0.0055, 0.1, 0, PI / 2);
    l.pon('goma', manguera(r, 110, [-0.09, 0.018, 0.092], [-0.091, 0.013, 0.066], [-0.076, 0.006, 0.035], [-0.035, 0.006, 0.036], [0.02, 0.006, 0.078], [0.08, 0.006, 0.098], [0.127, 0.006, 0.07], [0.125, 0.006, 0.018], [0.08, 0.006, -0.014], [0.02, 0.006, -0.03]), c);
    for (const s of [-1, 1]) { l.pon('goma', manguera(r * 0.94, 30, [0.02, 0.006, -0.03], [-0.0, 0.006, -0.036 + s * 0.006], [-0.03, 0.006, -0.045 + s * 0.026], [-0.06, 0.006, -0.055 + s * 0.036]), c); l.pon('metal', manguera(0.0031, 40, [-0.055, 0.006, -0.0535 + s * 0.035], [-0.1, 0.006, -0.066 + s * 0.05], [-0.15, 0.007, -0.08 + s * 0.05], [-0.18, 0.009, -0.088 + s * 0.026]), '#e8e6e0'); l.pon('mate', esf(0.0068, 12, 8), '#2b2a2c', -0.182, 0.0095, -0.0885 + s * 0.022); }
    l.pon('metal', tubo(0.0022, 20, 6, [-0.1, 0.0062, -0.018], [-0.085, 0.0062, -0.06], [-0.1, 0.0062, -0.113]), '#cfccc4'); return 1.15;
  },
  lamina(l) {
    const w = 0.46, h = 0.34, giro = PI * 3.4, r0 = 0.022, plana = 0.88; // el lado izquierdo quedó enrollado
    l.pon('papel', recorte(piel(64, 6, (u, v) => { const z = (0.5 - v) * h, x = (1 - u) * w; if (u > 1 - plana) return [x < 0 ? 0 : w / 2 - x, 0.0025 + 0.004 * Math.max(0, u - 0.9) * 10 * Math.abs(v - 0.5) * 2, z]; const t = 1 - u / (1 - plana), a = t * giro, r = r0 - t * 0.006; return [w / 2 - plana * w - Math.sin(a) * r, 0.0025 + r0 - Math.cos(a) * r, z]; }), REC.pulmones), '#ffffff');
    l.pon('mate', cil(0.0055, 0.0055, h + 0.03, 12), '#8a5a34', w / 2, 0.0072, 0, 0, PI / 2); for (const s of [-1, 1]) l.pon('mate', esf(0.008, 12, 8), '#6a3f22', w / 2, 0.008, s * (h / 2 + 0.017)); l.pon('mate', cil(0.007, 0.007, h + 0.03, 12), '#8a5a34', w / 2 - plana * w, 0.027, 0, 0, PI / 2); for (const s of [-1, 1]) l.pon('mate', esf(0.0095, 12, 8), '#6a3f22', w / 2 - plana * w, 0.027, s * (h / 2 + 0.017));
    return 1;
  },
  probeta(l) {
    const r = 0.027, y0 = 0.02, H = 0.32, liq = 0.036; l.pon('mate', chata(new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos((i * PI) / 3) * 0.05, Math.sin((i * PI) / 3) * 0.05))), 0.013, 0.002), '#2f7f8c'); l.pon('brillo', torno(24, [0.031, 0.013], [0.029, 0.021], [0.0, 0.021]), '#2f7f8c');
    l.pon('vidrio', piel(28, 20, (u, v) => { const a = -u * PI * 2, k = Math.max(0, v - 0.95) * 20, pico = Math.exp(-(((Math.abs(((a + PI * 2.5) % (PI * 2)) - PI)) / 0.32) ** 2)); return [Math.cos(a) * (r + k * 0.003), y0 + v * H, Math.sin(a) * (r + k * (0.003 + pico * 0.01))]; }), '#e4f3f3'); l.pon('brillo', new THREE.TorusGeometry(r + 0.003, 0.0014, 6, 30), '#dff0f0', 0, y0 + H, 0, 0, PI / 2);
    l.pon('brillo', cil(r - 0.0015, r - 0.0015, liq, 24), '#8a9a34', 0, y0 + 0.002 + liq / 2, 0); l.pon('papel', recorte(new THREE.CylinderGeometry(r + 0.0012, r + 0.0012, H * 0.9, 10, 1, true, -0.62, 1.24), REC.escala), '#ffffff', 0, y0 + 0.004 + H * 0.45, 0);
    return 1.1;
  },
  porotos(l) {
    const R = 0.046; l.pon('vidrio', piel(36, 3, (u, v) => { const a = -u * PI * 2; return [Math.cos(a) * R, 0.003 + v * 0.013, Math.sin(a) * R]; }), '#dcefee'); for (const y of [0.003, 0.016]) l.pon('brillo', new THREE.TorusGeometry(R, 0.0013, 6, 40), '#d3e8e8', 0, y, 0, 0, PI / 2); l.pon('mate', cil(R - 0.002, R - 0.002, 0.0015, 36), '#f4f1e4', 0, 0.0028, 0);
    const p = () => piel(26, 16, (u, v) => { const a = -u * PI * 2, b = (v - 0.5) * PI, x = Math.cos(b) * Math.cos(a), z = Math.sin(b), y = Math.cos(b) * Math.sin(a), k = x > 0 ? 1 - 0.42 * Math.exp(-((z / 0.34) ** 2)) : 1; return [x * 0.0098 * k - z * z * -0.0052, y * 0.0072, z * 0.0165]; });
    for (const [x, z, g, c] of [[-0.013, -0.012, 0.5, '#8c2f2a'], [0.017, -0.004, -0.7, '#9c3a30'], [-0.004, 0.021, 1.9, '#7d2824']] as const) { l.dentro(en(x, 0.0108, z, g), () => { l.pon('brillo', p(), c); l.pon('mate', bulto(0.002, 0.0026, 0.0052, 1, 10, 6), '#f2dfc4', 0.0053, 0.0006, 0); }); } return 1.8;
  },
  dentadura(l) {
    // arcada de arriba apoyada sobre el zócalo, con los dientes hacia arriba y los incisivos hacia adelante (+z)
    const y = '#dcb980', d = '#fffaf0', arco = (t: number): P3 => [Math.sin(t) * 0.027 * (1 + 0.1 * Math.abs(t)), 0, Math.cos(t) * 0.036 - 0.004 - Math.max(0, Math.abs(t) - 1.45) * 0.03];
    const f = forma([[0, -0.043], [0.022, -0.036], [0.037, -0.012], [0.041, 0.02], [0.036, 0.034], [0, 0.034], [-0.036, 0.034], [-0.041, 0.02], [-0.037, -0.012], [-0.022, -0.036]]); l.pon('mate', chata(f, 0.016, 0.002), y);
    const enc: P3[] = []; for (let i = 0; i <= 24; i++) { const [x, , z] = arco(-1.92 + (i / 24) * 3.84); enc.push([x, 0.0165, z]); } l.pon('mate', tubo(0.0062, 60, 10, ...enc), '#d4ae74'); for (const k of [0, 24]) l.pon('mate', esf(0.0062, 10, 8), '#d4ae74', ...enc[k]);
    // [ancho sobre la arcada, espesor, alto, puntas]
    const T: [number, number, number, number][] = [[0.0086, 0.0062, 0.0108, 0], [0.0066, 0.0056, 0.0098, 0], [0.0074, 0.0074, 0.012, 1], [0.0068, 0.0088, 0.0092, 2], [0.0066, 0.0088, 0.0088, 2], [0.0098, 0.0108, 0.0082, 4], [0.0092, 0.0106, 0.0078, 4], [0.0082, 0.0098, 0.0072, 4]];
    for (const s of [-1, 1]) { let L = 0; for (const [a, e, h, n] of T) { const m = L + a / 2; L += a + 0.0005; let t = 0, q = arco(0), rec = 0; while (rec < m && t < 2.2) { t += 0.004; const z = arco(t); rec += Math.hypot(z[0] - q[0], z[2] - q[2]); q = z; } const w = arco(t + 0.02), g = Math.atan2(-(w[2] - q[2]), w[0] - q[0]);
      l.dentro(en(s * q[0], 0.0195, q[2], s * g), () => {
        if (n === 0) l.pon('mate', piel(14, 8, (u, v) => { const k = -u * PI * 2, c = Math.sign(Math.cos(k)) * Math.abs(Math.cos(k)) ** 0.5, z = Math.sign(Math.sin(k)) * Math.abs(Math.sin(k)) ** 0.6, cierra = v > 0.93 ? (1 - v) / 0.07 : 1; return [c * a * 0.5 * (0.78 + 0.22 * v) * (cierra ** 0.3), Math.min(1, v) * h, z * e * 0.5 * (1 - 0.72 * v) * cierra]; }), d);
        else if (n === 1) l.pon('mate', piel(14, 8, (u, v) => { const k = -u * PI * 2, r = Math.cos((v ** 1.7 * PI) / 2); return [Math.cos(k) * a * 0.52 * r, v * h, Math.sin(k) * e * 0.5 * r]; }), d);
        else { l.pon('mate', bulto(a, h * 1.3, e, 0.42, 16, 8), d, 0, h * 0.2, 0); const cu: P2[] = n === 2 ? [[0, -0.27], [0, 0.27]] : [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]; for (const [x, z] of cu) l.pon('mate', bulto(a * (n === 2 ? 0.8 : 0.47), h * 0.62, e * 0.44, 0.95, 12, 8), d, x * a, h * 0.8, z * e); }
      }); } }
    return 1.7;
  },
  tarjetas(l) {
    const w = 0.092, h = 0.132, cl = ['#7fb3a6', '#f3c65f', '#e8846f', '#fffaf0', '#8fb0cf', '#fffaf0']; cl.forEach((c, i) => l.dentro(en(-0.035, 0, -0.054, (i - 5) * 0.075), () => l.pon('mate', caja(w, 0.0022, h, 0.001), c, 0.035, 0.0013 + i * 0.0026, 0.054)));
    l.pon('papel', recorte(new THREE.PlaneGeometry(w - 0.002, h - 0.002), REC.mariposa), '#ffffff', 0, 0.0159, 0, 0, -PI / 2); l.pon('metal', new THREE.TorusGeometry(0.0125, 0.0013, 8, 28), '#e4e2dc', -0.041, 0.0142, -0.06, 0.8, 0.25); return 1.35;
  },
  otoscopio(l) {
    const ne = '#2b2a2f'; l.dentro(en(0, 0, 0, 0.0), () => {
      l.pon('metal', cil(0.0135, 0.0135, 0.1, 22), '#dcdad4', -0.045, 0.0145, 0, 0, 0, PI / 2); for (let i = 0; i < 9; i++) l.pon('mate', cil(0.0143, 0.0143, 0.0045, 22), ne, -0.082 + i * 0.008, 0.0145, 0, 0, 0, PI / 2); l.pon('metal', cil(0.0145, 0.0125, 0.008, 22), '#e8e6e0', -0.098, 0.0145, 0, 0, 0, PI / 2);
      l.pon('mate', cil(0.0105, 0.0085, 0.026, 18), ne, 0.016, 0.0145, 0, 0, 0, PI / 2); l.pon('brillo', bulto(0.036, 0.029, 0.034, 0.7, 22, 12), ne, 0.043, 0.0147, 0); l.pon('metal', cil(0.0128, 0.0128, 0.005, 22), '#e8e6e0', 0.043, 0.0147, 0.0185, 0, PI / 2);
      l.pon('brillo', cil(0.0035, 0.0112, 0.032, 20), '#c8402f', 0.043, 0.0147, 0.036, 0, PI / 2); l.pon('vidrio', cil(0.0132, 0.0132, 0.004, 22), '#dcefee', 0.043, 0.0147, -0.0185, 0, PI / 2); l.pon('mate', new THREE.TorusGeometry(0.0132, 0.0019, 8, 24), ne, 0.043, 0.0152, -0.0195);
    }); return 1.5;
  },
  goniometro(l) {
    const c = '#dfeae6', R = 0.037; const brazo = (y: number, a: number, col: string) => l.dentro(en(0, y, 0, a), () => { l.pon('brillo', caja(0.2, 0.0026, 0.026, 0.001), col, 0.1, 0, 0); l.pon('mate', caja(0.15, 0.0004, 0.0022), '#22394d', 0.118, 0.0016, 0); for (let i = 0; i < 14; i++) l.pon('mate', caja(0.0011, 0.0004, i % 5 ? 0.005 : 0.009), '#22394d', 0.055 + i * 0.01, 0.0016, 0.0125 - (i % 5 ? 0.0025 : 0.0045)); });
    brazo(0.002, 0, c); l.pon('brillo', cil(R, R, 0.003, 40), c, 0, 0.0052, 0); l.pon('papel', recorte(new THREE.CircleGeometry(R - 0.001, 40), REC.disco), '#ffffff', 0, 0.0071, 0, 0, -PI / 2); brazo(0.0092, 0.95, '#e4604a'); l.pon('metal', cil(0.0058, 0.0066, 0.005, 18), '#e8e6e0', 0, 0.0125, 0); return 1.25;
  },
  collarin(l) {
    // anillo de espuma, más alto adelante (+z), con la escotadura del mentón
    const alto = (a: number) => 0.078 + 0.018 * Math.max(0, Math.cos(a)) - 0.022 * Math.exp(-((a / 0.42) ** 2)), base = (a: number) => 0.012 * Math.exp(-((a / 0.5) ** 2));
    const aro = (e: number, dy: number, y0: number, y1: number, r0: number, a0 = -PI, a1 = PI) => piel(56, 16, (u, v) => { const a = a0 + (a1 - a0) * u, q = v * PI * 2, c = Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.5, s = Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.5, b = base(a), t = alto(a), m = b + (t - b) * (y0 + y1) / 2, H = ((t - b) * (y1 - y0)) / 2, r = r0 + e * c + 0.004 * (m + H * s) / 0.08; return [Math.sin(a) * r * 1.06, dy + m + H * s, Math.cos(a) * r]; });
    l.pon('tela', aro(0.0085, 0.001, 0, 1, 0.062), '#f3e3c4'); l.pon('goma', aro(0.0022, 0.001, 0.2, 0.74, 0.0715, -1.15, 1.15), '#fbf7ec'); l.pon('tela', aro(0.0014, 0.001, 0.32, 0.62, 0.0725, 1.1, PI * 2 - 1.1), '#3f7f9c'); for (const s of [-1, 1]) l.pon('tela', aro(0.0016, 0.001, 0.28, 0.66, 0.0745, s * 1.02 - 0.2, s * 1.02 + 0.2), '#27506a');
    for (let i = -2; i <= 2; i++) l.pon('mate', cil(0.0032, 0.0032, 0.002, 12), '#b9ab8c', Math.sin(i * 0.22) * 0.0805, 0.043, Math.cos(i * 0.22) * 0.0762, i * 0.22, PI / 2); return 1.15;
  },
};
export function crearRastro(tipo: TipoRastro): THREE.Object3D {
  const l = new Lote(), k = HACER[tipo](l), g = l.armar(materiales(), ['vidrio']); g.scale.setScalar(k); g.name = tipo;
  return g;
}
