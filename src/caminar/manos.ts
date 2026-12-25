// Lo que se lleva y qué hace cada tecla en cada momento. Puro: sin escena ni interfaz, para poder probarlo.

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

/** Lo que hacen la E y el clic, que son lo mismo: depende solo de a dónde se mira. */
export type Accion = 'agarrar' | 'sacar' | 'guardar' | 'cargar' | 'abrir' | 'cerrar' | 'empujar' | 'estacionar' | 'lleno';
export interface Situacion {
  /** `frente`: la parte de afuera de un cajón o la puerta de una heladera. `adentro`: su interior, si está abierto. */
  mira: 'nada' | 'suelta' | 'frente' | 'adentro' | 'bandeja' | 'manija';
  /** Hay algo elegido en la mano. */
  mano: boolean;
  /** Entra algo más en la mano, o en el carrito si se lo está empujando. */
  cabe: boolean;
  /** Se está empujando el carrito. */
  empuja: boolean;
  /** El cajón, la heladera o la vitrina que se mira está abierto. */
  abierto?: boolean;
  /** La pieza guardada que se está mirando: si es igual a la de la mano, u otra. */
  pieza?: 'igual' | 'otra' | null;
  /** En lo que se mira queda lugar. */
  entra?: boolean;
  /** Lo último que se hizo acá mismo, recién: se sigue con eso, para no meter y sacar lo mismo. */
  venia?: 'sacar' | 'guardar' | null;
}
/** Una pieza se agarra, un hueco se llena, el frente se abre o se cierra y la manija del carrito se toma o se suelta. */
export function queHace(s: Situacion): Accion | null {
  switch (s.mira) {
    case 'nada': return null;
    case 'suelta': return s.cabe ? 'agarrar' : 'lleno';
    case 'frente': return s.abierto ? 'cerrar' : 'abrir';
    case 'manija': return s.empuja ? 'estacionar' : 'empujar';
  }
  // con algo en la mano se guarda, salvo que se mire justo una pieza distinta o que se venga sacando
  const guarda = s.mano && s.venia !== 'sacar' && (!s.pieza || s.venia === 'guardar' || !s.cabe || (s.pieza === 'igual' && s.mira === 'adentro'));
  if (guarda && s.entra) return s.mira === 'adentro' ? 'guardar' : 'cargar';
  if (guarda && (!s.pieza || s.venia === 'guardar' || !s.cabe)) return 'lleno';
  if (!s.pieza || (!s.mano && s.venia === 'guardar')) return null;
  return s.cabe ? 'sacar' : 'lleno';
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
