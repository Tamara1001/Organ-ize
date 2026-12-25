// Dónde queda tirada cada pieza al empezar un turno. Puro, sin escena.
import { azar } from '../escena/util';
import { MEDIDAS, type Caja, type DefSala, type Reparto } from './tipos';

export interface Huella { w: number; d: number; h: number }
export interface Sitio { x: number; y: number; z: number; giro: number }

const CELDA = 0.05;
/** Relieve de una superficie: cuánto hay apilado en cada celda. Lo que no se puede ocupar vale infinito. */
class Relieve {
  private nx: number; private nz: number; private alto: Float32Array;
  constructor(private x: number, private z: number, private w: number, private d: number, readonly piso: number) {
    this.nx = Math.max(1, Math.ceil(w / CELDA)); this.nz = Math.max(1, Math.ceil(d / CELDA)); this.alto = new Float32Array(this.nx * this.nz);
  }
  private *celdas(x: number, z: number, giro: number, w: number, d: number): Generator<number> {
    const c = Math.cos(giro), s = Math.sin(giro), r = Math.hypot(w, d) / 2, x0 = this.x - this.w / 2, z0 = this.z - this.d / 2;
    const i0 = Math.floor((x - r - x0) / CELDA), i1 = Math.floor((x + r - x0) / CELDA), j0 = Math.floor((z - r - z0) / CELDA), j1 = Math.floor((z + r - z0) / CELDA);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const dx = x0 + (i + 0.5) * CELDA - x, dz = z0 + (j + 0.5) * CELDA - z;
      if (Math.abs(dx * c - dz * s) > w / 2 || Math.abs(dx * s + dz * c) > d / 2) continue;
      yield i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : i * this.nz + j;
    }
  }
  tapar(c: { x0: number; x1: number; z0: number; z1: number }, margen: number) {
    for (const k of this.celdas((c.x0 + c.x1) / 2, (c.z0 + c.z1) / 2, 0, c.x1 - c.x0 + margen * 2, c.z1 - c.z0 + margen * 2)) if (k >= 0) this.alto[k] = Infinity;
  }
  /** Altura a la que apoyaría una pieza ahí. Puede asomar un poco del borde. */
  altura(x: number, z: number, giro: number, h: Huella): number {
    let y = 0, afuera = 0, n = 0;
    for (const k of this.celdas(x, z, giro, h.w * 0.86, h.d * 0.86)) { n++; if (k < 0) afuera++; else y = Math.max(y, this.alto[k]); }
    return afuera > n * 0.14 ? Infinity : y;
  }
  ocupar(x: number, z: number, giro: number, h: Huella, y: number) { for (const k of this.celdas(x, z, giro, h.w * 0.86, h.d * 0.86)) if (k >= 0) this.alto[k] = Math.max(this.alto[k], y + h.h * 0.72); }
}

const PARTES: Record<Reparto, { mesa: number; rincon: number; monton: number }> = {
  mesas: { mesa: 1, rincon: 0, monton: 0 },
  mixto: { mesa: 0.55, rincon: 0.06, monton: 0.15 },
  suelto: { mesa: 0.24, rincon: 0.08, monton: 0.36 },
};

/** Reparte el desorden: en las mesas, en montones o desparramado por el piso. */
export class Desorden {
  private mesas: { r: Relieve; a: DefSala['apoyos'][0] }[];
  private suelo: Relieve;
  private montones: { x: number; z: number }[] = [];
  private libres: { x: number; y: number; z: number }[];
  constructor(private sala: DefSala, cajas: Caja[], rincones: { x: number; y: number; z: number }[], private reparto: Reparto) {
    this.mesas = sala.apoyos.filter((a) => !a.hub).map((a) => ({ a, r: new Relieve(a.x, a.z, a.w, a.d, a.alto) }));
    this.libres = [...rincones].sort(() => Math.random() - 0.5);
    this.suelo = new Relieve(0, 0, sala.ancho - 0.5, sala.fondo - 0.5, 0);
    for (const c of cajas) this.suelo.tapar(c, 0.08);
    // delante de los muebles se deja lugar para que el cajón abra sin tapar nada
    for (const m of sala.muebles) {
      const w = m.columnas * MEDIDAS[m.tipo].col, f = MEDIDAS[m.tipo].fondo, [a, b] = m.giro % 2 ? [f, w] : [w, f];
      const [fx, fz] = [[0, 1], [1, 0], [0, -1], [-1, 0]][m.giro].map((v) => v * 0.85);
      this.suelo.tapar({ x0: m.x - a / 2 + Math.min(0, fx), x1: m.x + a / 2 + Math.max(0, fx), z0: m.z - b / 2 + Math.min(0, fz), z1: m.z + b / 2 + Math.max(0, fz) }, 0.12);
    }
    this.suelo.tapar({ x0: -1, x1: 1, z0: sala.fondo / 2 - 2, z1: sala.fondo / 2 }, 0);
    // el escritorio propio queda despejado, con lugar para pararse adelante
    for (const a of sala.apoyos) if (a.hub) this.suelo.tapar({ x0: a.x - a.w / 2 - 1.6, x1: a.x + a.w / 2 + 1.5, z0: a.z - a.d / 2, z1: a.z + a.d / 2 + 0.9 }, 0);
    this.suelo.tapar({ x0: sala.carrito.x - 0.5, x1: sala.carrito.x + 0.5, z0: sala.carrito.z - 0.7, z1: sala.carrito.z + 0.7 }, 0.1);
    for (let k = 0; k < 400 && this.montones.length < (reparto === 'suelto' ? 6 : 3); k++) {
      const p = this.alAzar(); if (this.suelo.altura(p.x, p.z, 0, { w: 1, d: 1, h: 0 }) === 0 && this.montones.every((m) => Math.hypot(m.x - p.x, m.z - p.z) > 2.6)) this.montones.push(p);
    }
  }
  private alAzar() { return { x: azar(-this.sala.ancho / 2 + 0.6, this.sala.ancho / 2 - 0.6), z: azar(-this.sala.fondo / 2 + 0.6, this.sala.fondo / 2 - 0.6) }; }
  /** Prueba varios lugares y se queda con el más bajo: solo se encima cuando no hay otra. */
  private mejor(r: Relieve, h: Huella, veces: number, tope: number, donde: () => { x: number; z: number }): Sitio | null {
    let q: Sitio | null = null, y0 = tope;
    for (let k = 0; k < veces; k++) { const p = donde(), giro = azar(0, Math.PI * 2), y = r.altura(p.x, p.z, giro, h); if (y < y0 || (y === 0 && !q)) { y0 = y; q = { ...p, y, giro }; if (y === 0) break; } }
    if (!q) return null;
    r.ocupar(q.x, q.z, q.giro, h, q.y); return { ...q, y: q.y + r.piso };
  }
  private enMesa(h: Huella, pila = 0.34): Sitio | null {
    // la mesa se elige por tamaño; los bancos solo reciben piezas chicas
    const M = this.mesas.filter((m) => Math.max(h.w, h.d) < Math.min(m.a.w, m.a.d) * 1.5), suma = M.reduce((s, m) => s + m.a.w * m.a.d, 0);
    for (let v = 0; v < 6 && M.length; v++) {
      let e = Math.random() * suma, j = 0; while (j < M.length - 1 && e > M[j].a.w * M[j].a.d) { e -= M[j].a.w * M[j].a.d; j++; }
      const { a, r } = M[j], q = this.mejor(r, h, 45, v < 3 ? 0.14 : pila, () => ({ x: a.x + azar(-a.w / 2, a.w / 2), z: a.z + azar(-a.d / 2, a.d / 2) }));
      if (q) return q;
    }
    return null;
  }
  enPiso(h: Huella): Sitio { return this.mejor(this.suelo, h, 500, 0.3, () => this.alAzar()) ?? { x: azar(-1, 1), y: 0, z: this.sala.fondo / 2 - 3, giro: azar(0, 6.28) }; }
  poner(h: Huella): Sitio {
    const p = PARTES[this.reparto], u = Math.random(); let q: Sitio | null = null;
    // si se pidió todo sobre las mesas y ya no entra, se apila un poco más: nunca va al piso
    if (u < p.mesa) q = this.enMesa(h) ?? (this.reparto === 'mesas' ? this.enMesa(h, 0.75) : null);
    else if (u < p.mesa + p.rincon && Math.max(h.w, h.d) < 0.42 && this.libres.length) { const c = this.libres.pop()!; return { ...c, giro: azar(0, 6.28) }; }
    else if (u < p.mesa + p.rincon + p.monton && this.montones.length) {
      const m = this.montones[Math.floor(Math.random() * this.montones.length)];
      q = this.mejor(this.suelo, h, 7, 0.26, () => { const a = azar(0, 6.283), r = Math.abs(azar(0, 1) + azar(0, 1) - 1) * 0.85; return { x: m.x + Math.cos(a) * r, z: m.z + Math.sin(a) * r }; });
    }
    return q ?? this.enPiso(h);
  }
}
