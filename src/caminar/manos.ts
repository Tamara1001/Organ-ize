// Lo que se lleva y qué hace E en cada momento. Puro: sin escena ni interfaz, para poder probarlo.

/** Casilleros fijos: cada cosa conserva el suyo aunque se saque otra, así nunca hay dos en el mismo. */
export class Huecos<T> {
  lista: (T | null)[];
  constructor(cupo: number) { this.lista = Array.from({ length: cupo }, () => null); }
  get cupo() { return this.lista.length; }
  get todas(): T[] { return this.lista.filter((x): x is T => x !== null); }
  get cuantas() { return this.todas.length; }
  get lleno() { return !this.lista.includes(null); }
  en(i: number): T | undefined { return this.lista[i] ?? undefined; }
  de(x: T) { return this.lista.indexOf(x); }
  /** Lo pone en `i` si está libre; si no, en el primero que haya. Devuelve dónde quedó, o -1 si no entra. */
  poner(x: T, i = -1): number {
    const ya = this.de(x); if (ya >= 0) return ya;
    const k = i >= 0 && i < this.cupo && this.lista[i] === null ? i : this.lista.indexOf(null);
    if (k >= 0) this.lista[k] = x;
    return k;
  }
  sacar(x: T) { const i = this.de(x); if (i >= 0) this.lista[i] = null; return i; }
  /** El próximo ocupado después de `i`, dando la vuelta; `i` si no hay ninguno. */
  proximo(i: number): number {
    for (let k = 1; k <= this.cupo; k++) { const j = (((i + k) % this.cupo) + this.cupo) % this.cupo; if (this.lista[j] !== null) return j; }
    return i;
  }
  /** Con la rueda se pasa por lo que se lleva y, una vez por vuelta, por la mano vacía (-1). */
  rodar(i: number, paso: 1 | -1): number {
    const vueltas = [-1, ...this.lista.map((x, k) => (x === null ? -1 : k)).filter((k) => k >= 0)], ya = vueltas.indexOf(this.lista[i] ? i : -1);
    return vueltas[(ya + paso + vueltas.length) % vueltas.length];
  }
}

export type Accion = 'agarrar' | 'sacar' | 'guardar' | 'cargar' | 'abrir' | 'cerrar' | 'empujar' | 'estacionar' | 'soltar' | 'lleno';
export interface Situacion {
  mira: 'nada' | 'suelta' | 'lugar' | 'carrito';
  /** Hay algo elegido en la mano. */
  mano: boolean;
  /** Entra algo más en los brazos, o en el carrito si se lo está empujando. */
  cabe: boolean;
  /** Se está empujando el carrito. */
  empuja: boolean;
  /** Cajón, heladera o vitrina que se mira. */
  lugar?: 'cerrado' | 'abierto' | 'sellado';
  /** En lo que se mira hay algo que se puede sacar, justo ahí. */
  hay?: boolean;
  /** En lo que se mira queda lugar. */
  entra?: boolean;
  /** Lo último que se hizo acá mismo: se sigue con eso, para no meter y sacar lo mismo. */
  venia?: 'sacar' | 'guardar' | null;
}
/**
 * Qué hace E (o el clic). La regla es corta: con la mano vacía saca y con algo en la mano guarda.
 * Pero si venís sacando sigue sacando, y si venías guardando y ya no te queda nada, cierra o empuja.
 */
export function queHace(s: Situacion): Accion | null {
  if (s.mira === 'nada') return s.mano ? 'soltar' : s.empuja ? 'estacionar' : null;
  if (s.mira === 'suelta') return s.cabe ? 'agarrar' : 'lleno';
  const saca = !!s.hay && (s.venia === 'sacar' || (!s.mano && s.venia !== 'guardar'));
  if (s.mira === 'lugar') {
    if (s.lugar === 'sellado') return null;
    if (s.lugar === 'cerrado') return 'abrir';
    if (saca) return s.cabe ? 'sacar' : 'lleno';
    return s.mano && s.entra && s.venia !== 'sacar' ? 'guardar' : 'cerrar';
  }
  if (saca) return s.cabe ? 'sacar' : 'lleno';
  if (s.mano && s.venia !== 'sacar') return s.entra ? 'cargar' : 'lleno';
  return s.empuja ? 'estacionar' : 'empujar';
}

/** Dónde va cada casillero del carrito, en metros desde su centro: dos bandejas, tres por fila, sin tocarse. */
export function celdaCarro(i: number, cupo: number) {
  const porBandeja = Math.ceil(cupo / 2), alta = i < porBandeja, j = alta ? i : i - porBandeja, filas = Math.ceil(porBandeja / 3), w = 0.555 / 3, d = 0.85 / filas;
  return { x: ((j % 3) - 1) * w, y: alta ? 0.785 : 0.325, z: 0.425 - d * (Math.floor(j / 3) + 0.5), w, d };
}
/** Escala y giro para que una pieza entre entera en su casillero, con lo largo a lo largo. */
export function entraEn(tam: { x: number; y: number; z: number }, c: { w: number; d: number }) {
  const acostada = tam.x > tam.z !== c.w > c.d, a = acostada ? tam.z : tam.x, b = acostada ? tam.x : tam.z;
  return { s: Math.min(1, (c.w * 0.92) / a, (c.d * 0.94) / b, 0.3 / tam.y), giro: acostada ? Math.PI / 2 : 0 };
}
