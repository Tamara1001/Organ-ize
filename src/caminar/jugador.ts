import * as THREE from 'three';
import { Resorte, clamp, giroCorto } from '../escena/util';
import { AGACHADO, OJOS, type Caja } from './tipos';

const RADIO = 0.29, RADIO_CARRO = 0.44, DIST_CARRO = 0.92;

/** Empuja un círculo fuera de las cajas. Devuelve si tocó algo. */
export function despejar(p: { x: number; z: number }, radio: number, cajas: Caja[]): boolean {
  let toco = false;
  for (let v = 0; v < 3; v++) for (const c of cajas) {
    const x = clamp(p.x, c.x0, c.x1), z = clamp(p.z, c.z0, c.z1), dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz);
    if (d >= radio) continue;
    toco = true;
    if (d > 1e-5) { p.x = x + (dx / d) * radio; p.z = z + (dz / d) * radio; continue; }
    // el centro quedó adentro: sale por el lado más cercano
    const s = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = s.indexOf(Math.min(...s));
    if (m === 0) p.x = c.x0 - radio; else if (m === 1) p.x = c.x1 + radio; else if (m === 2) p.z = c.z0 - radio; else p.z = c.z1 + radio;
  }
  return toco;
}

/** Caminar, mirar y empujar el carrito. */
export class Jugador {
  p = new THREE.Vector3();
  v = new THREE.Vector2();
  yaw = 0; pitch = 0;
  private yawS = 0; private pitchS = 0;
  private paso = 0;
  private bamboleo = 0;
  private hundir = new Resorte(0, 220, 20);
  private lado = new Resorte(0, 90, 15);
  teclas = new Set<string>();
  velocidad = 1;
  agachado = false;
  private altura = OJOS;
  sensibilidad = 1;
  carro: { grupo: THREE.Group; yaw: number; v: number } | null = null;
  alPisar: (corriendo: boolean) => void = () => {};

  colocar(x: number, z: number, yaw: number) { this.p.set(x, 0, z); this.v.set(0, 0); this.yaw = this.yawS = yaw; this.pitch = this.pitchS = -0.08; this.teclas.clear(); this.agachado = false; this.altura = OJOS; }
  mirar(dx: number, dy: number) {
    const k = 0.0021 * this.sensibilidad;
    this.yaw -= dx * k; this.pitch = clamp(this.pitch - dy * k, -1.35, 1.2);
  }
  get frente() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  /** Peso al agarrar o guardar: la cámara acusa el golpe. */
  golpe(f: number) { this.hundir.v -= f; }

  avanzar(dt: number, cajas: Caja[], libre: boolean) {
    const t = this.teclas, a = (s: string, b: string) => (t.has(s) || t.has(b) ? 1 : 0);
    let ax = 0, az = 0;
    if (libre) { ax = a('d', 'arrowright') - a('a', 'arrowleft'); az = a('w', 'arrowup') - a('s', 'arrowdown'); }
    const l = Math.hypot(ax, az) || 1, corre = t.has('shift') && az > 0 && !this.agachado, vel = this.velocidad * (corre ? 4.3 : this.agachado ? 1.6 : 2.75) * (this.carro ? 0.82 : 1) * (az < 0 ? 0.75 : 1);
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), ox = ((ax * c - az * s) / l) * vel, oz = ((-ax * s - az * c) / l) * vel;
    const k = 1 - Math.exp(-dt * (ax || az ? 11 : 14));
    this.v.x += (ox - this.v.x) * k; this.v.y += (oz - this.v.y) * k;
    const antes = this.p.clone();
    this.p.x += this.v.x * dt; this.p.z += this.v.y * dt;
    despejar(this.p, RADIO, cajas);
    if (this.carro) this.empujar(dt, cajas);
    const real = Math.hypot(this.p.x - antes.x, this.p.z - antes.z) / Math.max(dt, 1e-4);
    // si choca, no se queda juntando velocidad contra la pared
    if (real < Math.hypot(this.v.x, this.v.y) * 0.5) this.v.multiplyScalar(0.8);
    this.bamboleo += ((real > 0.4 ? 1 : 0) - this.bamboleo) * (1 - Math.exp(-dt * 8));
    const b = this.paso; this.paso += real * dt * (corre ? 1.12 : 1.32);
    if (Math.floor(this.paso) !== Math.floor(b) && real > 0.4) this.alPisar(corre);
    this.lado.obj = -ax * 0.012; this.lado.paso(dt); this.hundir.paso(dt);
    this.altura += ((this.agachado ? AGACHADO : OJOS) - this.altura) * (1 - Math.exp(-dt * 11));
  }
  private empujar(dt: number, cajas: Caja[]) {
    const g = this.carro!, d = giroCorto(this.yaw - g.yaw), antes = g.grupo.position.clone();
    g.yaw += d * (1 - Math.exp(-dt * 7));
    const p = { x: this.p.x - Math.sin(g.yaw) * DIST_CARRO, z: this.p.z - Math.cos(g.yaw) * DIST_CARRO };
    if (despejar(p, RADIO_CARRO, cajas)) {
      // el carrito tope contra algo: frena a quien lo empuja
      const q = { x: this.p.x, z: this.p.z }, dx = this.p.x - p.x, dz = this.p.z - p.z, l = Math.hypot(dx, dz) || 1;
      if (l < DIST_CARRO) { q.x = p.x + (dx / l) * DIST_CARRO; q.z = p.z + (dz / l) * DIST_CARRO; despejar(q, RADIO, cajas); this.p.x = q.x; this.p.z = q.z; }
    }
    g.grupo.position.set(p.x, 0, p.z); g.grupo.rotation.y = g.yaw;
    const f = (p.x - antes.x) * -Math.sin(g.yaw) + (p.z - antes.z) * -Math.cos(g.yaw);
    g.v += (Math.hypot(p.x - antes.x, p.z - antes.z) / Math.max(dt, 1e-4) - g.v) * (1 - Math.exp(-dt * 10));
    for (const r of (g.grupo.userData.ruedas ?? []) as THREE.Object3D[]) r.rotation.x -= f / 0.07;
  }
  camara(cam: THREE.PerspectiveCamera, dt: number, quieta: boolean, temblor: number, hora: number) {
    const k = quieta ? 1 : 1 - Math.exp(-dt * 38);
    this.yawS += (this.yaw - this.yawS) * k; this.pitchS += (this.pitch - this.pitchS) * k;
    const b = quieta ? 0 : this.bamboleo, f = this.paso * Math.PI, s = temblor * temblor * 0.03;
    cam.position.set(this.p.x + Math.cos(this.yawS) * Math.sin(f) * 0.013 * b + Math.sin(hora * 41) * s, this.altura - Math.abs(Math.sin(f)) * 0.028 * b + this.hundir.x * 0.02 + Math.sin(hora * 53) * s, this.p.z - Math.sin(this.yawS) * Math.sin(f) * 0.013 * b);
    cam.rotation.set(this.pitchS + this.hundir.x * 0.012, this.yawS, quieta ? 0 : this.lado.x + Math.sin(f) * 0.0022 * b, 'YXZ');
  }
}
