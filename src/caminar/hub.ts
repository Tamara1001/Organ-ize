// El escritorio de quien juega: cuaderno, radio y carpeta de logros sobre la mesa, y al lado un pizarrón con el mapa de la sala.
import * as THREE from 'three';
import { aTextura } from '../escena/texturas';
import { huella } from './interfaz/planta';
import { Lote, caja, cil, en, esf, tubo } from './salas/taller';
import type { Caja, DefSala } from './tipos';
import { garabato } from './salas/garabatos';

let mascota: HTMLCanvasElement | undefined;

export type CosaHub = 'cuaderno' | 'pizarron' | 'radio' | 'logros';
export interface Hub {
  grupo: THREE.Group;
  caja: Caja;
  apuntar(ray: THREE.Raycaster): { que: CosaHub; d: number } | null;
  /** Levanta un poquito lo que se mira. */
  resaltar(que: CosaHub | null): void;
  /** Vuelve a dibujar el pizarrón: `faltan` por mueble. */
  dibujar(faltan: number[]): void;
  paso(dt: number, hora: number, musica: boolean): void;
  soltar(): void;
}
const TIZA = '#f3f0e2', TIZA2 = 'rgba(243,240,226,.55)', AMARILLA = '#f4d06a';

function pizarra(def: DefSala, c: HTMLCanvasElement, faltan: number[]) {
  const x = c.getContext('2d')!, W = c.width, H = c.height; x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = '#23463c'; x.fillRect(0, 0, W, H);
  // restos de lo que se borró
  for (let i = 0; i < 26; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(255,255,255,.045)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate(((i * 197) % W), ((i * 131) % H)); x.rotate(i); x.scale(190, 46); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = TIZA; x.font = '700 52px Archivo, sans-serif'; x.fillText(def.nombre, W / 2, 50);
  // la mascota, dibujada por alguien que pasó por el escritorio
  mascota ??= garabato(150, 'tiza', 'mascota', 5); const nombre = x.measureText(def.nombre).width; x.save(); x.translate(W / 2 - nombre / 2 - 62, 50); x.rotate(-0.12); x.drawImage(mascota, -38, -43, 76, 86); x.restore();
  const k = Math.min((W - 90) / def.ancho, (H - 165) / def.fondo), cx = W / 2, cy = 92 + (H - 135) / 2, X = (a: number) => cx + a * k, Y = (a: number) => cy + a * k;
  x.strokeStyle = TIZA; x.lineWidth = 6; x.lineCap = x.lineJoin = 'round'; const w = def.ancho / 2, f = def.fondo / 2;
  x.beginPath(); x.moveTo(X(-1.1), Y(f)); x.lineTo(X(-w), Y(f)); x.lineTo(X(-w), Y(-f)); x.lineTo(X(w), Y(-f)); x.lineTo(X(w), Y(f)); x.lineTo(X(1.1), Y(f)); x.stroke();
  x.strokeStyle = TIZA2; x.lineWidth = 3; x.setLineDash([9, 9]); for (const a of [...def.apoyos, ...def.estanterias]) x.strokeRect(X(a.x - a.w / 2), Y(a.z - a.d / 2), a.w * k, a.d * k); x.setLineDash([]);
  x.fillStyle = TIZA2; x.font = '500 27px Archivo, sans-serif'; x.fillText('entrada', X(0), Y(f) + 24);
  const hub = def.apoyos.find((a) => a.hub)!; x.fillStyle = AMARILLA; x.font = '650 25px Archivo, sans-serif'; x.fillText('escritorio', X(hub.x), Y(hub.z));
  def.muebles.forEach((m, i) => {
    const h = huella(m), falta = faltan[i] ?? 0; x.fillStyle = falta ? 'rgba(243,240,226,.2)' : 'rgba(150,220,170,.38)'; x.strokeStyle = TIZA; x.lineWidth = 4;
    x.beginPath(); x.rect(X(m.x - h.w / 2), Y(m.z - h.d / 2), h.w * k, h.d * k); x.fill(); x.stroke();
    x.save(); const l = m.giro === 1 ? -1 : m.giro === 3 ? 1 : 0; x.translate(X(m.x + h.fx * 1.1), Y(m.z + h.fz * 1.1)); if (l) x.rotate((l * Math.PI) / 2);
    x.fillStyle = TIZA; let t = 42; do x.font = `650 ${t}px Archivo, sans-serif`; while (x.measureText(m.cartel).width > Math.max(h.w, h.d) * k + 90 && --t > 24); x.fillText(m.cartel, 0, 0);
    x.fillStyle = falta ? AMARILLA : '#a9e6bb'; x.font = '600 31px Archivo, sans-serif'; x.fillText(falta ? (falta === 1 ? 'falta 1' : `faltan ${falta}`) : 'completo', 0, 39); x.restore();
  });
}

export function armarHub(def: DefSala): Hub {
  const mesa = def.apoyos.find((a) => a.hub)!, grupo = new THREE.Group(); grupo.name = 'hub';
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({ vertexColors: true, ...o });
  const M: Record<string, THREE.Material> = { mate: std({ roughness: 0.75 }), papel: std({ roughness: 0.95 }), brillo: std({ roughness: 0.3, envMapIntensity: 1.1 }), metal: std({ roughness: 0.3, metalness: 0.9, envMapIntensity: 1.6 }) };
  const partes = {} as Record<CosaHub, THREE.Group>, blancos = {} as Record<CosaHub, THREE.Mesh>, invisible = new THREE.MeshBasicMaterial({ visible: false });
  const poner = (que: CosaHub, x: number, z: number, giro: number, zona: [number, number, number], arma: (l: Lote) => void) => {
    const l = new Lote(), g = new THREE.Group(); arma(l); l.armar(M, [], g); g.position.set(mesa.x + x, mesa.alto, mesa.z + z); g.rotation.y = giro; grupo.add(g); partes[que] = g;
    const b = new THREE.Mesh(new THREE.BoxGeometry(...zona), invisible); b.position.y = zona[1] / 2; g.add(b); blancos[que] = b;
  };
  // cuaderno abierto, con anillado, señaladores y una birome
  poner('cuaderno', 0, 0.08, 0, [0.62, 0.12, 0.44], (l) => {
    l.pon('mate', caja(0.56, 0.012, 0.38, 0.005), '#b5202d', 0, 0.006, 0);
    for (const s of [-1, 1]) { l.pon('papel', caja(0.262, 0.018, 0.355, 0.004), '#cfc8b4', s * 0.136, 0.021, 0); for (let i = 0; i < 9; i++) l.pon('papel', caja(0.2 - ((i * 7) % 4) * 0.016, 0.0006, 0.0035), '#7f9db8', s * 0.136 - ((i * 7) % 4) * 0.008, 0.0305, -0.125 + i * 0.031); l.pon('papel', caja(0.0025, 0.0007, 0.35), '#d9594f', s < 0 ? -0.24 : 0.032, 0.0305, 0); }
    for (let i = 0; i < 12; i++) l.pon('metal', new THREE.TorusGeometry(0.012, 0.0022, 6, 12), '#d8d8d4', 0, 0.026, -0.16 + i * 0.029, Math.PI / 2 * 0, 0, 0);
    for (const [i, c] of ['#f0b429', '#4f9d69', '#4a7fb0', '#b5202d'].entries()) l.pon('papel', caja(0.034, 0.002, 0.03), c, 0.282, 0.02 + i * 0.003, -0.12 + i * 0.055);
    l.pon('brillo', cil(0.0055, 0.0055, 0.15, 10), '#23406b', 0.15, 0.037, 0.08, 0.5, 0, Math.PI / 2); l.pon('metal', cil(0.0055, 0.001, 0.016, 10), '#d8d8d4', 0.077, 0.037, 0.12, 0.5, 0, Math.PI / 2);
  });
  // radio de madera con perillas
  poner('radio', -mesa.w / 2 + 0.3, -0.16, 0.35, [0.36, 0.4, 0.2], (l) => {
    l.pon('brillo', caja(0.32, 0.19, 0.13, 0.024), '#8a4b2a', 0, 0.105, 0); l.pon('mate', caja(0.16, 0.13, 0.006, 0.01), '#e6d3a8', -0.062, 0.105, 0.065);
    for (let i = 0; i < 7; i++) l.pon('mate', caja(0.14, 0.0055, 0.004), '#7a5a36', -0.062, 0.057 + i * 0.016, 0.0695);
    l.pon('brillo', cil(0.031, 0.031, 0.008, 28), '#f7ecd0', 0.09, 0.135, 0.066, 0, Math.PI / 2); l.pon('mate', caja(0.003, 0.026, 0.002), '#b5202d', 0.095, 0.142, 0.0715, 0, 0, -0.5);
    for (const s of [0, 1]) l.pon('metal', cil(0.012, 0.012, 0.016, 16), '#e0c890', 0.068 + s * 0.044, 0.066, 0.072, 0, Math.PI / 2);
    for (const a of [-1, 1]) for (const b of [-1, 1]) l.pon('mate', cil(0.01, 0.008, 0.012, 10), '#2a1a12', a * 0.13, 0.005, b * 0.045);
    l.pon('metal', tubo(0.0026, 4, 6, [0.13, 0.19, -0.04], [0.19, 0.38, -0.05]), '#e8e6de'); l.pon('metal', esf(0.006, 8, 6), '#e8e6de', 0.19, 0.38, -0.05);
  });
  // carpeta roja de logros con medalla
  poner('logros', mesa.w / 2 - 0.33, -0.02, -0.22, [0.36, 0.12, 0.42], (l) => {
    l.pon('mate', caja(0.29, 0.02, 0.36, 0.006), '#7c1520', 0, 0.01, 0); l.pon('papel', caja(0.27, 0.012, 0.345, 0.002), '#fdf8e8', 0.004, 0.024, 0); l.pon('mate', caja(0.29, 0.008, 0.36, 0.004), '#b5202d', 0, 0.034, 0);
    l.pon('papel', caja(0.15, 0.002, 0.07), '#fdf8e8', 0, 0.039, -0.09);
    for (const s of [-1, 1]) l.pon('mate', caja(0.026, 0.003, 0.09), s < 0 ? '#23406b' : '#e9e4d2', s * 0.016, 0.0405, 0.035, s * 0.24); l.pon('metal', cil(0.034, 0.034, 0.008, 28), '#e2b64a', 0, 0.043, 0.095); l.pon('metal', cil(0.024, 0.024, 0.003, 24), '#f6dc8c', 0, 0.048, 0.095);
  });
  // lapicero, para que la mesa no quede tan prolija
  { const l = new Lote(); l.dentro(en(mesa.x + mesa.w / 2 - 0.68, mesa.alto, mesa.z - 0.28), () => { l.pon('brillo', cil(0.036, 0.032, 0.095, 18), '#2d6a6a', 0, 0.0475, 0); for (const [i, c] of ['#e0a32c', '#b5202d', '#3b6ea5', '#2a2a2a'].entries()) l.pon('mate', cil(0.004, 0.004, 0.15, 7), c, Math.cos(i * 1.7) * 0.016, 0.1, Math.sin(i * 1.7) * 0.016, 0, Math.sin(i * 1.7) * 0.16, -Math.cos(i * 1.7) * 0.16); }); l.armar(M, [], grupo); }
  // pizarrón de pie
  const lienzo = document.createElement('canvas'); lienzo.width = 1152; lienzo.height = 832; const tex = aTextura(lienzo); tex.anisotropy = 8;
  const pie = new THREE.Group(); pie.position.set(def.pizarron.x, 0, def.pizarron.z); pie.rotation.y = def.pizarron.giro; grupo.add(pie); partes.pizarron = pie;
  { const l = new Lote(), MAD = '#9a6236'; for (const s of [-1, 1]) { l.pon('mate', caja(0.045, 1.82, 0.045, 0.006), MAD, s * 0.63, 0.94, 0); l.pon('mate', caja(0.05, 0.05, 0.56, 0.008), MAD, s * 0.63, 0.06, 0); for (const t of [-1, 1]) l.pon('metal', cil(0.026, 0.026, 0.02, 14), '#3a3a3a', s * 0.63, 0.026, t * 0.24, 0, 0, Math.PI / 2); }
    l.pon('mate', caja(1.26, 0.05, 0.035, 0.006), MAD, 0, 1.83, 0); l.pon('mate', caja(1.26, 0.05, 0.035, 0.006), MAD, 0, 0.945, 0); l.pon('mate', caja(1.2, 0.86, 0.018), '#5a3a22', 0, 1.387, -0.004); l.pon('mate', caja(0.9, 0.014, 0.07, 0.004), MAD, 0, 0.965, 0.05);
    for (const [i, c] of ['#f7f4e8', '#f4d06a', '#e79a9a'].entries()) l.pon('papel', cil(0.006, 0.006, 0.06 - i * 0.012, 8), c, -0.2 + i * 0.1, 0.979, 0.055, 0.3 * i, 0, Math.PI / 2); l.pon('mate', caja(0.12, 0.035, 0.045, 0.008), '#3d4a55', 0.28, 0.99, 0.052); l.armar(M, [], pie); }
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.866), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, envMapIntensity: 0.45 })); cara.position.set(0, 1.387, 0.0065); cara.receiveShadow = true; pie.add(cara);
  const zona = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1, 0.12), invisible); zona.position.y = 1.39; pie.add(zona); blancos.pizarron = zona;
  // notas que salen de la radio
  const cn = document.createElement('canvas'); cn.width = cn.height = 64; { const x = cn.getContext('2d')!; x.fillStyle = '#fff4d0'; x.beginPath(); x.ellipse(22, 48, 12, 9, -0.3, 0, 7); x.fill(); x.fillRect(31, 10, 5, 38); x.beginPath(); x.moveTo(36, 10); x.quadraticCurveTo(54, 18, 50, 34); x.quadraticCurveTo(48, 24, 36, 22); x.fill(); }
  const tn = aTextura(cn), notas = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tn, transparent: true, depthWrite: false, opacity: 0 })); s.scale.setScalar(0.07); grupo.add(s); return s; });

  const alza: Record<CosaHub, number> = { cuaderno: 0, pizarron: 0, radio: 0, logros: 0 }; let mirada: CosaHub | null = null, antes = '';
  const c = Math.abs(Math.cos(def.pizarron.giro)), s = Math.abs(Math.sin(def.pizarron.giro)), w = (1.32 * c + 0.5 * s) / 2, d = (1.32 * s + 0.5 * c) / 2, q = def.pizarron, ENTRADA = new THREE.Vector3();
  return {
    grupo, caja: { x0: q.x - w, x1: q.x + w, z0: q.z - d, z1: q.z + d, alto: 1.85 },
    apuntar(ray) {
      if (ray.ray.origin.distanceTo(ENTRADA.set(mesa.x, mesa.alto, mesa.z)) > 6) return null;
      const t = ray.intersectObjects(Object.values(blancos), false)[0]; if (!t) return null;
      return { que: (Object.keys(blancos) as CosaHub[]).find((k) => blancos[k] === t.object)!, d: t.distance };
    },
    resaltar(que) { mirada = que; },
    dibujar(faltan) { const k = faltan.join(); if (k === antes) return; antes = k; pizarra(def, lienzo, faltan); tex.needsUpdate = true; },
    paso(dt, hora, musica) {
      for (const k of ['cuaderno', 'radio', 'logros'] as const) { const v = mirada === k ? 1 : 0; if (Math.abs(alza[k] - v) < 0.002 && !v) { alza[k] = 0; partes[k].position.y = mesa.alto; continue; } alza[k] += (v - alza[k]) * (1 - Math.exp(-dt * 12)); partes[k].position.y = mesa.alto + alza[k] * 0.018; }
      const r = partes.radio; r.scale.y = musica ? 1 + Math.max(0, Math.sin(hora * 9)) * 0.012 : 1;
      notas.forEach((n, i) => { const t = (hora * 0.35 + i / 3) % 1; n.visible = musica; n.position.set(r.position.x + 0.05 + Math.sin(t * 7 + i) * 0.05, r.position.y + 0.24 + t * 0.34, r.position.z); (n.material as THREE.SpriteMaterial).opacity = Math.sin(t * Math.PI) * 0.75; });
    },
    soltar() { grupo.removeFromParent(); grupo.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); for (const m of [...Object.values(M), invisible, cara.material as THREE.Material, ...notas.map((n) => n.material)]) m.dispose(); tex.dispose(); tn.dispose(); },
  };
}
