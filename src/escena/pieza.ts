import * as THREE from 'three';
import type { DatosPieza } from '../contenido/piezas';
import { MODELOS, materialPieza } from './modelos';
import { Resorte, clamp, giroCorto } from './util';

export type Estado = 'mesa' | 'mano' | 'cajon' | 'examen' | 'espera';
export const MESA = { x: 5.3, z0: 1.8, z1: 4.1 };

const borde = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { uG: { value: 0.03 }, uC: { value: new THREE.Color('#fff1c4') } },
  vertexShader: 'uniform float uG; void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*uG,1.); }',
  fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor=vec4(uC*1.15,1.); }',
});

export class Pieza {
  readonly raiz = new THREE.Group();
  readonly malla: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  readonly contorno: THREE.Mesh;
  readonly tam: THREE.Vector3;
  readonly material: 'hueso' | 'organo';
  estado: Estado = 'espera';
  /** posición: libre en la mesa, con resorte hacia `meta` en el resto */
  p = new THREE.Vector3(0, 9, 3);
  v = new THREE.Vector3();
  meta = new THREE.Vector3();
  giro = new Resorte(0, 130, 15);
  escala = new Resorte(1, 260, 19);
  aplaste = new Resorte(0, 420, 13);
  inclX = new Resorte(0, 150, 13);
  inclZ = new Resorte(0, 150, 13);
  /** orientación libre en el examen */
  q = new THREE.Quaternion();
  examen = 0;
  giroMano = 0;
  cajon = -1;
  apoyada = false;
  resaltada = false;
  bloqueada = false;
  /** media longitud y radio de la cápsula con la que choca en la mesa */
  readonly largo: number;
  readonly radio: number;
  readonly ejeX: boolean;
  alGolpear?: (fuerza: number) => void;

  constructor(readonly datos: DatosPieza) {
    const g = MODELOS.get(datos.id)!;
    this.material = datos.tipo;
    this.malla = new THREE.Mesh(g, materialPieza(datos.tipo === 'organo'));
    this.malla.castShadow = this.malla.receiveShadow = true;
    this.contorno = new THREE.Mesh(g, borde);
    this.contorno.visible = false;
    this.raiz.add(this.malla, this.contorno);
    this.tam = g.boundingBox!.getSize(new THREE.Vector3());
    this.ejeX = this.tam.x > this.tam.z;
    const a = Math.max(this.tam.x, this.tam.z) / 2, b = Math.min(this.tam.x, this.tam.z) / 2;
    this.radio = b * 0.86 + 0.03;
    this.largo = Math.max(0, a - this.radio);
  }
  /** extremos de la cápsula en el plano de la mesa */
  extremos(): [number, number, number, number] {
    const a = this.giro.x + (this.ejeX ? 0 : -Math.PI / 2), c = Math.cos(a) * this.largo, s = -Math.sin(a) * this.largo;
    return [this.p.x - c, this.p.z - s, this.p.x + c, this.p.z + s];
  }
  /** distancia desde un punto del plano hasta el borde de la pieza */
  distancia(x: number, z: number): number {
    const [ax, az, bx, bz] = this.extremos(), dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), e = this.estado === 'cajon' ? this.escala.x : 1;
    return Math.hypot(x - ax - dx * t, z - az - dz * t) - this.radio * e;
  }
  golpe(x: number) { this.aplaste.v += x; }

  paso(dt: number) {
    const { p, v } = this;
    if (this.estado === 'mesa') {
      v.y -= 34 * dt;
      p.addScaledVector(v, dt);
      if (p.y <= 0) {
        p.y = 0;
        if (v.y < -1.2) {
          const f = clamp(-v.y / 14, 0, 1);
          this.alGolpear?.(f);
          this.golpe(this.material === 'organo' ? -f * 9 : -f * 3.4);
          v.y *= this.material === 'organo' ? -0.3 : -0.26;
          v.x *= 0.7; v.z *= 0.7;
        } else v.y = 0;
        this.apoyada = v.y === 0;
      } else this.apoyada = false;
      const roce = Math.exp(-dt * (p.y > 0.02 ? 0.5 : 7));
      v.x *= roce; v.z *= roce;
      if (p.x < -MESA.x) { p.x = -MESA.x; v.x = Math.abs(v.x) * 0.4; } else if (p.x > MESA.x) { p.x = MESA.x; v.x = -Math.abs(v.x) * 0.4; }
      if (p.z < MESA.z0) { v.z += (MESA.z0 - p.z) * 60 * dt; v.z *= 1 - 4 * dt; } else if (p.z > MESA.z1) { v.z += (MESA.z1 - p.z) * 60 * dt; v.z *= 1 - 4 * dt; }
      this.inclX.obj = this.inclZ.obj = 0;
    } else if (this.estado !== 'espera') {
      const k = this.estado === 'mano' ? 330 : this.estado === 'examen' ? 120 : 210, d = this.estado === 'mano' ? 27 : this.estado === 'examen' ? 20 : 21;
      v.x += ((this.meta.x - p.x) * k - v.x * d) * dt; v.y += ((this.meta.y - p.y) * k - v.y * d) * dt; v.z += ((this.meta.z - p.z) * k - v.z * d) * dt;
      p.addScaledVector(v, dt);
      const m = this.estado === 'mano' ? 1 : 0;
      this.inclZ.obj = clamp(-v.x * 0.045, -0.5, 0.5) * m;
      this.inclX.obj = clamp(v.z * 0.045, -0.5, 0.5) * m;
    }
    for (const r of [this.giro, this.escala, this.aplaste, this.inclX, this.inclZ]) r.paso(dt);
    this.aplaste.x = clamp(this.aplaste.x, -0.45, 0.45);
    this.examen += ((this.estado === 'examen' ? 1 : 0) - this.examen) * (1 - Math.exp(-dt * 11));
  }
  girarHacia(a: number) { this.giro.obj = this.giro.x + giroCorto(a - this.giro.x); }

  private static qa = new THREE.Quaternion();
  private static e = new THREE.Euler();
  dibujar(dt: number) {
    this.raiz.visible = this.estado !== 'espera';
    this.raiz.position.copy(this.p);
    if (this.resaltada && this.estado !== 'mano') this.raiz.position.y += 0.07;
    Pieza.e.set(this.inclX.x, this.giro.x, this.inclZ.x, 'XZY');
    this.raiz.quaternion.setFromEuler(Pieza.e);
    if (this.examen > 0.001) {
      this.raiz.quaternion.slerp(Pieza.qa.copy(this.q), this.examen);
      // en el examen gira alrededor de su centro, no de la base
      const c = new THREE.Vector3(0, (this.tam.y / 2) * this.escala.x, 0).applyQuaternion(this.raiz.quaternion);
      this.raiz.position.addScaledVector(c, -this.examen);
    }
    const a = this.aplaste.x, s = this.escala.x;
    this.raiz.scale.set(s * (1 - a * 0.45), s * (1 + a), s * (1 - a * 0.45));
    this.contorno.visible = this.resaltada && !this.bloqueada;
    const em = this.malla.material.emissive, o = this.resaltada ? 0.09 : 0;
    em.setRGB(em.r + (o - em.r) * Math.min(1, dt * 16), em.g + (o * 0.8 - em.g) * Math.min(1, dt * 16), em.b + (o * 0.5 - em.b) * Math.min(1, dt * 16));
  }
  soltarRecursos() { this.malla.material.dispose(); this.raiz.removeFromParent(); }
}

/** Separa las piezas apoyadas para que no se atraviesen. */
export function separar(ps: Pieza[], dt: number) {
  for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
    const a = ps[i], b = ps[j];
    if (a.estado !== 'mesa' || b.estado !== 'mesa') continue;
    if (Math.abs(a.p.y - b.p.y) > 1.2) continue;
    const A = a.extremos(), B = b.extremos();
    let m = 1e9, nx = 0, nz = 0, cx = 0, cz = 0;
    for (const [P, Q, s] of [[A, B, 1], [B, A, -1]] as const) for (const e of [0, 2, 4]) {
      const x = e === 4 ? (P[0] + P[2]) / 2 : P[e], z = e === 4 ? (P[1] + P[3]) / 2 : P[e + 1];
      const dx = Q[2] - Q[0], dz = Q[3] - Q[1], t = clamp(((x - Q[0]) * dx + (z - Q[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      const ox = x - Q[0] - dx * t, oz = z - Q[1] - dz * t, d = Math.hypot(ox, oz);
      if (d < m) { m = d; nx = ox * s; nz = oz * s; cx = x; cz = z; }
    }
    // cruzadas: la menor distancia entre extremos no alcanza, se empuja por los centros
    const cruce = (o: number[], p: number[]) => {
      const s = (ax: number, az: number, bx: number, bz: number, x: number, z: number) => (bx - ax) * (z - az) - (bz - az) * (x - ax);
      return s(o[0], o[1], o[2], o[3], p[0], p[1]) * s(o[0], o[1], o[2], o[3], p[2], p[3]) < 0;
    };
    const min = a.radio + b.radio, x = cruce(A, B) && cruce(B, A);
    if (!x && m >= min) continue;
    if (x || m < 1e-3) { nx = a.p.x - b.p.x + 0.01 * (i - j); nz = a.p.z - b.p.z + 0.013; }
    const l = Math.hypot(nx, nz) || 1, f = Math.min(x ? min : min - m, 0.6) * dt * 9;
    nx /= l; nz /= l;
    a.p.x += nx * f; a.p.z += nz * f; b.p.x -= nx * f; b.p.z -= nz * f;
    // además giran un poco al empujarse
    const giro = (p: Pieza, s: number) => { if (p.largo > 0.25) { const t = ((cz - p.p.z) * nx - (cx - p.p.x) * nz) * s * f * 0.9; p.giro.x += t; p.giro.obj += t; } };
    giro(a, 1); giro(b, -1);
  }
}
