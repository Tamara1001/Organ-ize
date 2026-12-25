// Cómo se arma una partida: ayudas, cantidad de piezas y objetivo. Puro, sin escena ni interfaz.
export type Meta = 'tranquilo' | 'puntaje' | 'tiempo';
export type Preset = 'aprender' | 'facil' | 'medio' | 'dificil';
export interface Ajustes {
  /** El nombre de lo que llevás en la mano. */
  nombreMano: boolean;
  /** El nombre de la pieza que estás mirando. */
  nombreMirada: boolean;
  rotulos: 'es' | 'latin';
  /** Qué pares van separados en derecha e izquierda. */
  lados: 'no' | 'algunos' | 'todos';
  /** Cuándo se corrige: al cerrar cada lugar o todo junto al final. */
  revisa: 'cerrar' | 'final';
  pistas: 'libres' | 'cuestan' | 'no';
  /** Una flecha marca a dónde va la pieza que tenés en la mano. */
  guia: boolean;
  /** Dónde aparece el desorden: solo sobre las mesas, o por todo el nivel (piso, rincones y mesas). */
  donde: 'mesas' | 'todo';
  meta: Meta;
  /** Piezas sueltas, respecto de las que trae el turno. */
  cantidad: number;
}
/** 0 aprender, 1 fácil, 2 medio, 3 difícil. */
export type Nivel = 0 | 1 | 2 | 3;
export const NOMBRE_NIVEL = ['Aprender', 'Fácil', 'Medio', 'Difícil'] as const;
export const CANTIDADES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

export const PRESETS: Record<Preset, { nombre: string; para: string; ajustes: Omit<Ajustes, 'meta' | 'cantidad'> }> = {
  aprender: { nombre: 'Aprender', para: 'Para empezar de cero. Ves todos los nombres y una flecha te marca el lugar. Sin nota.',
    ajustes: { nombreMano: true, nombreMirada: true, rotulos: 'es', lados: 'algunos', revisa: 'cerrar', pistas: 'libres', guia: true, donde: 'mesas' } },
  facil: { nombre: 'Fácil', para: 'Ves el nombre de cada pieza, pero el lugar lo buscás vos. Está todo sobre las mesas.',
    ajustes: { nombreMano: true, nombreMirada: true, rotulos: 'es', lados: 'algunos', revisa: 'cerrar', pistas: 'cuestan', guia: false, donde: 'mesas' } },
  medio: { nombre: 'Medio', para: 'El nombre aparece recién cuando la agarrás, y hay piezas por todos lados: también en el piso. Desde acá cuentan los logros.',
    ajustes: { nombreMano: true, nombreMirada: false, rotulos: 'es', lados: 'algunos', revisa: 'cerrar', pistas: 'cuestan', guia: false, donde: 'todo' } },
  dificil: { nombre: 'Difícil', para: 'Para estudiantes de medicina de verdad. Sin nombres, rótulos en latín, todos los pares separados y se corrige al final.',
    ajustes: { nombreMano: false, nombreMirada: false, rotulos: 'latin', lados: 'todos', revisa: 'final', pistas: 'cuestan', guia: false, donde: 'todo' } },
};
export const INICIAL: Ajustes = { ...PRESETS.facil.ajustes, meta: 'tranquilo', cantidad: 1 };

/** El preset que coincide exactamente, o null si está hecha a medida. */
export function presetDe(a: Ajustes): Preset | null {
  return (Object.keys(PRESETS) as Preset[]).find((k) => Object.entries(PRESETS[k].ajustes).every(([c, v]) => a[c as keyof Ajustes] === v)) ?? null;
}
/** Qué dificultad vale una partida a medida: la más alta de la que cumple todo. */
export function nivelDe(a: Ajustes): Nivel {
  if (a.guia || a.pistas === 'libres') return 0;
  if (a.nombreMirada || a.lados === 'no') return 1;
  return !a.nombreMano && a.rotulos === 'latin' && a.lados === 'todos' && a.revisa === 'final' && a.donde === 'todo' ? 3 : 2;
}
/** Lo que le falta para que cuente como difícil, en palabras. */
export function faltaPara(a: Ajustes, n: 2 | 3): string[] {
  const f: string[] = [];
  if (a.guia) f.push('apagar la flecha guía');
  if (a.pistas === 'libres') f.push('que las pistas cuesten');
  if (a.nombreMirada) f.push('ocultar el nombre al mirar');
  if (a.lados === 'no') f.push('separar los pares');
  if (n === 3) {
    if (a.nombreMano) f.push('ocultar el nombre en la mano');
    if (a.rotulos !== 'latin') f.push('rótulos en latín');
    if (a.lados === 'algunos') f.push('separar todos los pares');
    if (a.revisa !== 'final') f.push('corregir al final');
    if (a.donde !== 'todo') f.push('piezas por todo el nivel');
  }
  return f;
}
/** Acepta lo guardado de versiones viejas y completa lo que falte. */
export function sanear(a: Partial<Ajustes> | undefined): Ajustes {
  const r = { ...INICIAL, ...a };
  // las partidas viejas no elegían dónde aparece el desorden: toman lo de su dificultad
  if (!a?.donde) r.donde = (Object.values(PRESETS).find((p) => Object.entries(p.ajustes).every(([c, v]) => c === 'donde' || r[c as keyof Ajustes] === v)) ?? PRESETS.facil).ajustes.donde;
  if (!CANTIDADES.includes(r.cantidad)) r.cantidad = 1; return r;
}

// ---------- puntaje y reloj ----------
export const PUNTOS = { pieza: 10, racha: 2, rachaMax: 10, lugar: 50, mal: -20, pista: -15, segundo: 2, rastro: 150 };
/** Multiplica los puntos finales según la dificultad. */
export const FACTOR = [0.5, 1, 1.5, 2.5] as const;
/** Segundos para el modo por tiempo. Cada lugar completo devuelve unos segundos. */
export const tiempoPara = (sueltas: number, n: Nivel) => Math.round((40 + sueltas * [7, 5.5, 5.5, 6.5][n]) / 10) * 10;
export const REGALO = 6;
