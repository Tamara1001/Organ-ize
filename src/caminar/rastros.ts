// Lo que dejaron olvidado, y el carrito. Medidas en metros, apoyado en y = 0. Los objetos chicos van apenas agrandados para que se lean parado.
import * as THREE from 'three';
import type { TipoRastro } from './tipos';
import { Lote, bulto, caja, cil, en, esf, piel, plano, torno, tubo } from './salas/taller';

const PI = Math.PI, std = (roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness, ...extra });
let mats: Record<string, THREE.Material> | null = null;
/** Se comparten entre todos los rastros y duran toda la partida. */
function materiales() {
  if (mats) return mats;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d')!;
  // izquierda: hoja de cuaderno. derecha: etiqueta del carrito
  x.fillStyle = '#fdf8e8'; x.fillRect(0, 0, 366, 512); x.strokeStyle = 'rgba(95,145,185,.45)'; x.lineWidth = 2; for (let y = 60; y < 500; y += 25) { x.beginPath(); x.moveTo(0, y); x.lineTo(366, y); x.stroke(); }
  x.strokeStyle = 'rgba(205,80,70,.6)'; x.beginPath(); x.moveTo(52, 0); x.lineTo(52, 512); x.stroke(); x.strokeStyle = '#27457f'; x.lineWidth = 3.4; x.lineCap = 'round';
  for (let i = 0; i < 13; i++) if (i % 5 !== 3) { const y = 82 + i * 25, l = 160 + ((i * 71) % 130); x.beginPath(); x.moveTo(66, y); for (let a = 66; a < 66 + l; a += 6) x.lineTo(a, y - 5 + Math.sin(a * 1.3 + i * 2) * 5); x.stroke(); }
  x.fillStyle = 'rgba(255,226,80,.55)'; x.fillRect(62, 118, 190, 24); x.strokeStyle = '#c8402f'; x.beginPath(); x.ellipse(170, 440, 92, 27, -0.05, 0, 7); x.stroke(); x.fillStyle = '#c8402f'; x.font = '34px "Patrick Hand"'; x.textAlign = 'center'; x.fillText('¡ojo!', 170, 451);
  const g = x.createLinearGradient(0, 236, 0, 276); g.addColorStop(0, 'rgba(90,60,30,0)'); g.addColorStop(0.5, 'rgba(90,60,30,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 236, 366, 40);
  x.fillStyle = '#f7ecd0'; x.fillRect(370, 0, 142, 200); x.fillStyle = '#a8483c'; x.fillRect(370, 0, 142, 46); x.fillStyle = '#35261c'; x.font = '38px "Patrick Hand"'; ['Anatomía', 'carrito 2', '(el que', 'anda)'].forEach((t, i) => x.fillText(t, 441, 82 + i * 34));
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return (mats = { mate: std(0.85), brillo: std(0.26, { envMapIntensity: 1.2 }), metal: std(0.3, { metalness: 0.92, envMapIntensity: 1.8 }), tela: std(1, { side: THREE.DoubleSide }), papel: std(0.92, { map, side: THREE.DoubleSide }), vidrio: std(0.06, { transparent: true, opacity: 0.32, depthWrite: false, envMapIntensity: 2.5 }) });
}
const recorte = (g: THREE.BufferGeometry, x0: number, y0: number, x1: number, y1: number) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (x0 + u.getX(i) * (x1 - x0)) / 512, 1 - (y1 - u.getY(i) * (y1 - y0)) / 512); return g; };

const HACER: Record<TipoRastro, (l: Lote) => number> = {
  nota(l) {
    const g = piel(8, 10, (u, v) => { const a = u * 2 - 1, b = 1 - v * 2; return [a * 0.075, 0.004 + 0.017 * a * a * b * b + 0.012 * Math.max(0, 1 - Math.abs(b) * 5) + (a > 0 && b < 0 ? 0.012 * a * b * b : 0), b * 0.105]; });
    l.pon('papel', recorte(g, 0, 0, 366, 512), '#ffffff'); return 1.3;
  },
  mochila(l) {
    const az = '#2c6a78', os = '#1d4653', mo = '#d9a441';
    l.dentro(en(0, 0, 0, 0, -0.1), () => {
      l.pon('tela', bulto(0.33, 0.43, 0.2, 0.42, 28, 18, (a, b) => 1 + 0.018 * Math.sin(a * 5 + b * 6) + 0.012 * Math.sin(b * 13 + a * 2)), az, 0, 0.215, 0);
      l.pon('tela', bulto(0.25, 0.2, 0.09, 0.45, 22, 12, (a, b) => 1 + 0.02 * Math.sin(a * 4 + b * 8)), mo, 0, 0.14, 0.095);
      l.pon('mate', bulto(0.335, 0.05, 0.205, 0.4, 20, 6), os, 0, 0.03, 0);
      l.pon('metal', tubo(0.005, 16, 5, [-0.1, 0.205, 0.128], [0, 0.222, 0.142], [0.1, 0.205, 0.128]), '#c9c4b8'); l.pon('metal', caja(0.008, 0.035, 0.005), '#e0d8c4', 0.07, 0.19, 0.143, 0, 0, 0.2);
      l.pon('mate', tubo(0.005, 24, 5, [-0.158, 0.2, 0.03], [-0.13, 0.37, 0.05], [0, 0.42, 0.06], [0.13, 0.37, 0.05], [0.158, 0.2, 0.03]), os);
      l.pon('tela', tubo(0.012, 14, 7, [-0.05, 0.42, -0.02], [-0.035, 0.485, -0.02], [0.035, 0.485, -0.02], [0.05, 0.42, -0.02]), os);
      for (const s of [-1, 1]) l.pon('tela', tubo(0.02, 18, 7, [s * 0.06, 0.4, -0.08], [s * 0.11, 0.33, -0.16], [s * 0.13, 0.17, -0.16], [s * 0.12, 0.05, -0.08]), os, 0, 0, 0);
      l.pon('brillo', cil(0.022, 0.022, 0.008, 18), '#cc4632', -0.085, 0.31, 0.098, 0, 1.4); l.pon('brillo', cil(0.017, 0.017, 0.008, 16), '#f3e6c4', -0.04, 0.335, 0.094, 0, 1.35);
    });
    return 1;
  },
  taza(l) {
    const cr = '#f3e4c8';
    l.pon('brillo', torno(28, [0, 0.004], [0.03, 0], [0.04, 0.008], [0.043, 0.03], [0.043, 0.094], [0.041, 0.097], [0.039, 0.094], [0.039, 0.07], [0.0385, 0.012]), cr);
    l.pon('brillo', cil(0.0436, 0.0436, 0.02, 28, true), '#c8402f', 0, 0.062, 0); l.pon('brillo', cil(0.0436, 0.0436, 0.005, 28, true), '#c8402f', 0, 0.043, 0);
    l.pon('brillo', cil(0.039, 0.039, 0.002, 24), '#4a2a18', 0, 0.077, 0); l.pon('brillo', tubo(0.0062, 18, 8, [0.041, 0.077, 0], [0.066, 0.079, 0], [0.072, 0.05, 0], [0.06, 0.028, 0], [0.041, 0.027, 0]), cr);
    l.pon('metal', cil(0.0025, 0.003, 0.13, 6), '#e6e6e2', -0.018, 0.085, 0.008, 0, 0, 0.42); l.pon('metal', esf(0.009, 10, 6), '#e6e6e2', -0.046, 0.146, 0.008, 0, 0, 0.42, [0.8, 1.4, 0.35]);
    return 1.3;
  },
  paraguas(l) {
    // se arma a lo largo de x, con la puntera hacia -x
    const n = 8, tela = piel(48, 14, (u, v) => { const a = -u * PI * 2, t = 1 - v, r = (0.012 + 0.028 * Math.pow(t, 0.75) * (1 - Math.pow(t, 9) * 0.35)) * (1 + 0.24 * Math.abs(Math.sin((a * n) / 2 + v * 5)) - 0.1); return [0.17 - v * 0.55, 0.046 + Math.sin(a) * r, Math.cos(a) * r]; });
    l.pon('tela', tela, '#8c2f3d'); l.pon('metal', cil(0.0045, 0.003, 0.09, 8), '#e2ded4', -0.42, 0.046, 0, 0, 0, PI / 2); l.pon('metal', cil(0.0055, 0.0055, 0.2, 8), '#d8d4ca', 0.24, 0.046, 0, 0, 0, PI / 2);
    l.pon('brillo', tubo(0.0125, 26, 9, [0.28, 0.046, 0], [0.36, 0.046, 0], [0.405, 0.044, 0.012], [0.425, 0.036, 0.05], [0.4, 0.026, 0.085], [0.36, 0.018, 0.085]), '#9a5a2c');
    l.pon('tela', cil(0.0375, 0.0375, 0.022, 20, true), '#d9a441', 0.03, 0.046, 0, 0, 0, PI / 2); l.pon('metal', cil(0.007, 0.007, 0.008, 10), '#e8d8a8', 0.03, 0.084, 0.008);
    return 1;
  },
  anteojos(l) {
    const ca = '#5a2f1c';
    for (const s of [-1, 1]) {
      const aro = new THREE.TorusGeometry(0.0255, 0.0042, 8, 26); l.pon('brillo', aro, ca, s * 0.034, 0.029, 0, 0, -0.08, 0, [1.08, 1, 1]); l.pon('vidrio', new THREE.CircleGeometry(0.025, 22), '#dcefee', s * 0.034, 0.029, 0, 0, -0.08, 0, [1.08, 1, 1]);
      l.pon('brillo', tubo(0.0032, 14, 6, [s * 0.062, 0.038, 0], [s * 0.069, 0.037, -0.02], [s * 0.071, 0.02, -0.095], [s * 0.068, 0.004, -0.13]), ca);
    }
    l.pon('brillo', tubo(0.0038, 8, 6, [-0.01, 0.033, 0], [0, 0.038, 0.002], [0.01, 0.033, 0]), ca); return 1.45;
  },
  auriculares(l) {
    const ne = '#33313a', co = '#e2705a';
    l.dentro(en(0, 0.022, 0.02, 0, -PI / 2 + 0.2), () => { l.pon('tela', tubo(0.0105, 30, 8, [-0.082, -0.01, 0], [-0.078, 0.06, 0.004], [-0.04, 0.108, 0.008], [0, 0.12, 0.01], [0.04, 0.108, 0.008], [0.078, 0.06, 0.004], [0.082, -0.01, 0]), ne); l.pon('brillo', tubo(0.0115, 14, 8, [-0.036, 0.11, 0.0085], [0, 0.121, 0.0105], [0.036, 0.11, 0.0085]), co); });
    for (const s of [-1, 1]) l.dentro(en(s * 0.082, 0.036, 0.035, s * 0.25, 0, 0), () => { l.pon('tela', new THREE.TorusGeometry(0.0235, 0.0115, 10, 22), ne, -s * 0.012, 0, 0, PI / 2); l.pon('mate', cil(0.024, 0.024, 0.006, 18), '#1f1d24', -s * 0.01, 0, 0, 0, 0, PI / 2); l.pon('brillo', bulto(0.022, 0.062, 0.062, 0.75, 18, 10), co, s * 0.006, 0, 0); });
    const cable: [number, number, number][] = []; for (let i = 0; i < 34; i++) { const a = i * 0.62, r = 0.034 + 0.006 * Math.sin(i * 1.9); cable.push([0.02 + Math.cos(a) * r * 1.25, 0.003 + (i % 5) * 0.0011, 0.1 + Math.sin(a) * r]); } l.pon('mate', tubo(0.0022, 150, 5, [0.075, 0.012, 0.055], ...cable, [0.12, 0.003, 0.12]), ne);
    return 1.3;
  },
  llaves(l) {
    l.pon('metal', new THREE.TorusGeometry(0.0155, 0.0016, 7, 26), '#e4e2dc', 0, 0.0035, 0, 0, PI / 2);
    ([['#d9ae52', 0.5], ['#d8d8d6', 1.15], ['#c98f4a', 1.85]] as const).forEach(([c, a], i) => l.dentro(en(0, 0.004 + i * 0.0012, 0, a), () => {
      const f = new THREE.Shape(); f.absarc(0, 0.026, 0.0115, 0, PI * 2); const ag = new THREE.Path(); ag.absarc(0, 0.0195, 0.0032, 0, PI * 2); f.holes.push(ag); l.pon('metal', new THREE.ExtrudeGeometry(f, { depth: 0.0024, bevelEnabled: false, curveSegments: 12 }), c, 0, 0, 0, 0, PI / 2);
      l.pon('metal', caja(0.0062, 0.0024, 0.036), c, 0, -0.0012, 0.054); for (let k = 0; k < 4; k++) l.pon('metal', caja(0.0032 + (k % 2) * 0.0016, 0.0024, 0.0036), c, 0.0042, -0.0012, 0.049 + k * 0.0062);
    }));
    // llavero: un riñoncito de plástico
    l.pon('metal', tubo(0.0013, 12, 5, [-0.014, 0.0035, -0.004], [-0.022, 0.003, -0.01], [-0.03, 0.006, -0.012]), '#e4e2dc');
    l.pon('brillo', piel(22, 12, (u, v) => { const a = -u * PI * 2, b = (v - 0.5) * PI, x = Math.cos(b) * Math.cos(a), z = Math.sin(b), y = Math.cos(b) * Math.sin(a); return [x * 0.0165 + (z * z) * 0.013, 0.0095 + y * 0.0095, z * 0.0255]; }), '#e2748a', -0.047, 0, -0.014, -0.3); return 1.5;
  },
  libro(l) {
    const t = '#7d2b33';
    for (const y of [0.0018, 0.0442]) l.pon('mate', caja(0.18, 0.0036, 0.25, 0.0015), t, 0, y, 0);
    l.pon('mate', piel(4, 10, (u, v) => { const a = (v - 0.5) * PI; return [-0.09 - Math.cos(a) * 0.007, 0.023 + Math.sin(a) * 0.023, (0.5 - u) * 0.25]; }), t); l.pon('mate', caja(0.172, 0.039, 0.241), '#efe3c6', 0.0005, 0.023, 0);
    for (let i = 0; i < 5; i++) l.pon('mate', caja(0.1735, 0.0008, 0.2425), '#cdbd98', 0.0005, 0.009 + i * 0.007, 0);
    const o = '#dcb45c'; l.pon('brillo', caja(0.12, 0.0006, 0.004), o, 0.008, 0.0462, -0.092); l.pon('brillo', caja(0.12, 0.0006, 0.004), o, 0.008, 0.0462, 0.092); l.pon('brillo', caja(0.09, 0.0006, 0.014), o, 0.008, 0.0462, -0.055); l.pon('brillo', caja(0.06, 0.0006, 0.009), o, 0.008, 0.0462, -0.033);
    l.pon('brillo', new THREE.TorusGeometry(0.021, 0.0016, 5, 24), o, 0.008, 0.0462, 0.03, 0, PI / 2); l.pon('brillo', caja(0.012, 0.0006, 0.026), o, 0.008, 0.0462, 0.03, 0.5); for (const z of [-0.08, 0.08]) l.pon('brillo', cil(0.0236, 0.0236, 0.005, 14, true).scale(0.33, 1, 1), o, -0.0905, 0.023, z, 0, PI / 2);
    l.pon('tela', tubo(0.0025, 10, 4, [0.03, 0.03, 0.11], [0.032, 0.024, 0.135], [0.04, 0.004, 0.15], [0.05, 0.003, 0.175]), '#d9a441'); l.pon('mate', caja(0.03, 0.0008, 0.02), '#ffd968', 0.1, 0.034, -0.05, 0.1); return 1.15;
  },
  campera(l) {
    const v1 = '#66713f', cresta = (a: number, b: number) => { const q = a * 2 + Math.sin(b * 3 + 1) * 1.1, p = b * 4.2 + Math.sin(a * 3) * 0.9; return 0.8 + 0.26 * Math.pow(Math.abs(Math.sin(q + p * 0.5)), 0.6) + 0.12 * Math.abs(Math.sin(a * 5 - b * 5 + 2)) - 0.05 * Math.sin(a * 9 + b * 3); };
    l.pon('tela', piel(64, 28, (u, v) => { const a = -u * PI * 2, b = v * PI * 0.5, k = cresta(a, b), r = Math.cos(b) * (1 + 0.14 * Math.sin(a * 3 + 0.6) + 0.08 * Math.sin(a * 7)); return [Math.cos(a) * r * 0.23 * k, 0.002 + Math.pow(Math.sin(b), 0.75) * 0.155 * k * (1 + 0.25 * Math.cos(a) * Math.cos(b)), Math.sin(a) * r * 0.19 * k]; }), v1);
    const manga = (p: [number, number, number][], r: number) => { const c = new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), F = c.computeFrenetFrames(60), P = c.getSpacedPoints(60); return piel(16, 30, (u, v) => { const i = Math.min(60, Math.max(0, Math.round(v * 60))), a = -u * PI * 2, k = r * (1 + 0.13 * Math.sin(v * 34 + Math.sin(a) * 1.6) + 0.05 * Math.sin(v * 71 + a)) * (1 - v * 0.22), q = P[i], n = F.normals[i], b = F.binormals[i]; return [q.x + (n.x * Math.cos(a) + b.x * Math.sin(a)) * k, Math.max(0.002, q.y + (n.y * Math.cos(a) + b.y * Math.sin(a)) * k * 0.8), q.z + (n.z * Math.cos(a) + b.z * Math.sin(a)) * k]; }); };
    const m: [number, number, number][] = [[0.09, 0.1, 0.08], [0.19, 0.075, 0.13], [0.26, 0.05, 0.08], [0.31, 0.042, -0.02]]; const g = manga(m, 0.055); g.computeVertexNormals(); l.pon('tela', g, '#6f7a45'); l.pon('tela', cil(0.044, 0.044, 0.028, 16), '#4c552e', 0.318, 0.042, -0.035, 0.2, PI / 2);
    // capucha con corderito
    const cor: [number, number, number][] = []; for (let i = 0; i <= 12; i++) { const a = (i / 12) * PI * 1.25 - 0.4; cor.push([-0.12 + Math.cos(a) * 0.1, 0.13 + Math.sin(a) * 0.045, 0.045 + Math.sin(a) * 0.075]); } l.pon('tela', tubo(0.021, 40, 9, ...cor), '#efe0c2'); for (let i = 0; i < 40; i++) { const q = cor[i % 13], a = i * 2.4; l.pon('tela', esf(0.0125, 6, 5), i % 3 ? '#f6ead2' : '#e2d0ac', q[0] + Math.cos(a) * 0.016, q[1] + 0.008 + Math.sin(a * 1.7) * 0.011, q[2] + Math.sin(a) * 0.016); }
    l.pon('tela', bulto(0.17, 0.05, 0.13, 0.8, 18, 8), '#8d4a34', -0.115, 0.128, 0.06, 0.2, 0.3); l.pon('metal', tubo(0.0045, 26, 5, [-0.05, 0.158, 0.09], [0.0, 0.17, 0.075], [0.06, 0.14, 0.12], [0.1, 0.07, 0.165]), '#d8c48c'); return 1;
  },
  mate(l) {
    l.pon('mate', torno(24, [0, 0.004], [0.034, 0.002], [0.036, 0.012], [0.03, 0.02], [0, 0.02]), '#4a2a1a');
    l.pon('brillo', torno(28, [0, 0.012], [0.02, 0.013], [0.034, 0.026], [0.0395, 0.045], [0.0375, 0.064], [0.0315, 0.08], [0.029, 0.088]), '#8a4426'); for (let i = 0; i < 6; i++) { const a = i * PI / 3; l.pon('mate', caja(0.003, 0.034, 0.002), '#e2b56a', Math.cos(a) * 0.0385, 0.05, Math.sin(a) * 0.0385, PI / 2 - a); }
    l.pon('metal', new THREE.TorusGeometry(0.0292, 0.0045, 10, 28), '#ececea', 0, 0.089, 0, 0, PI / 2); l.pon('metal', cil(0.0325, 0.034, 0.012, 28, true), '#dededa', 0, 0.081, 0);
    l.pon('mate', piel(20, 6, (u, v) => { const a = -u * PI * 2, r = 0.027 * (1 - v); return [Math.cos(a) * r, 0.084 + 0.004 * Math.sin(a) * (1 - v) + 0.0014 * Math.sin(a * 9 + v * 20), Math.sin(a) * r]; }), '#7c8f3c');
    l.pon('metal', tubo(0.0029, 14, 7, [0.012, 0.08, 0], [0.026, 0.13, 0], [0.036, 0.162, 0], [0.05, 0.18, 0]), '#efece2'); l.pon('metal', cil(0.0042, 0.0042, 0.018, 8), '#dcb45c', 0.028, 0.136, 0, 0, 0, -0.27); return 1.4;
  },
};
export function crearRastro(tipo: TipoRastro): THREE.Object3D {
  const l = new Lote(), k = HACER[tipo](l), g = l.armar(materiales(), ['vidrio']); g.scale.setScalar(k); g.name = tipo;
  return g;
}

/** Carrito de dos bandejas: huella 0,62 x 0,95. Las superficies quedan a 0,32 y 0,78; la manija, en +z. */
export function crearCarrito(): THREE.Group {
  const l = new Lote(), M = materiales(), ve = '#7fa596', ac = '#d9d6ce';
  for (const y of [0.32, 0.78]) {
    l.pon('mate', caja(0.575, 0.022, 0.875, 0.006), '#b9854f', 0, y - 0.011, 0); for (let i = 1; i < 5; i++) l.pon('mate', caja(0.003, 0.0012, 0.86), '#8a5c34', -0.28 + i * 0.112, y - 0.0002, 0);
    for (const s of [-1, 1]) { l.pon('brillo', caja(0.018, 0.084, 0.9, 0.007), ve, s * 0.291, y + 0.006, 0); l.pon('brillo', caja(0.6, 0.084, 0.018, 0.007), ve, 0, y + 0.006, s * 0.441); }
  }
  for (const s of [-1, 1]) {
    l.pon('metal', cil(0.0125, 0.0125, 0.74, 10), ac, s * 0.297, 0.475, -0.44); l.pon('metal', esf(0.0145, 10, 6), ac, s * 0.297, 0.845, -0.44);
    l.pon('metal', tubo(0.0125, 20, 10, [s * 0.297, 0.105, 0.44], [s * 0.297, 0.6, 0.44], [s * 0.297, 0.9, 0.441], [s * 0.297, 0.975, 0.45], [s * 0.285, 0.998, 0.46], [s * 0.25, 1, 0.4625]), ac);
    l.pon('metal', cil(0.006, 0.006, 0.76, 6), ac, 0, 0.55, -0.45, 0, 0, s * 0.95); l.pon('metal', caja(0.018, 0.018, 0.88), ac, s * 0.291, 0.115, 0);
  }
  l.pon('metal', cil(0.0125, 0.0125, 0.52, 10), ac, 0, 1, 0.4625, 0, 0, PI / 2); l.pon('mate', cil(0.0175, 0.0175, 0.4, 14), '#a8402f', 0, 1, 0.4625, 0, 0, PI / 2); for (const s of [-1, 1]) l.pon('mate', cil(0.02, 0.02, 0.012, 14), '#7d2b22', s * 0.2, 1, 0.4625, 0, 0, PI / 2);
  l.pon('tela', tubo(0.0016, 8, 4, [0.13, 0.985, 0.47], [0.132, 0.95, 0.478], [0.13, 0.925, 0.478]), '#efe0c2'); l.pon('papel', recorte(plano(0.085, 0.12), 370, 0, 512, 200), '#ffffff', 0.13, 0.866, 0.478, 0, 0, 0.06); l.pon('papel', recorte(plano(0.085, 0.12), 370, 0, 512, 200), '#ffffff', 0.13, 0.866, 0.476, PI, 0, -0.06);
  const ruedas: THREE.Object3D[] = [];
  for (const x of [-0.27, 0.27]) for (const z of [-0.4, 0.4]) {
    for (const s of [-1, 1]) l.pon('metal', caja(0.004, 0.07, 0.03), '#b8b4aa', x + s * 0.0185, 0.075, z); l.pon('metal', cil(0.02, 0.02, 0.014, 12), '#b8b4aa', x, 0.108, z);
    const q = new Lote(); q.pon('mate', torno(20, [0.034, -0.013], [0.046, -0.013], [0.05, -0.007], [0.05, 0.007], [0.046, 0.013], [0.034, 0.013]), '#3a3836', 0, 0, 0, 0, 0, PI / 2);
    q.pon('mate', cil(0.011, 0.011, 0.028, 10), '#e2c068', 0, 0, 0, 0, 0, PI / 2); for (let i = 0; i < 5; i++) q.pon('mate', caja(0.012, 0.03, 0.009), '#e2c068', 0, Math.cos(i * PI * 0.4) * 0.022, Math.sin(i * PI * 0.4) * 0.022, 0, i * PI * 0.4);
    const w = q.armar(M); w.position.set(x, 0.05, z); ruedas.push(w);
  }
  const g = l.armar(M, ['papel']); g.add(...ruedas); g.userData.ruedas = ruedas; g.name = 'carrito';
  return g;
}
