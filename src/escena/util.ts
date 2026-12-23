/** Resorte amortiguado: la base de todo el movimiento del juego. */
export class Resorte {
  v = 0;
  obj: number;
  constructor(public x: number, public k = 180, public d = 18) { this.obj = x; }
  paso(dt: number): number {
    this.v += ((this.obj - this.x) * this.k - this.v * this.d) * dt;
    return (this.x += this.v * dt);
  }
  fijar(x: number) { this.x = this.obj = x; this.v = 0; }
}
export const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const mezcla = (a: number, b: number, t: number) => a + (b - a) * t;
export const suave = (t: number) => t * t * (3 - 2 * t);
export const azar = (a: number, b: number) => a + Math.random() * (b - a);
export const giroCorto = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
