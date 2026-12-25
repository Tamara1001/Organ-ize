// Reglas del Quiz: qué piezas salen, qué respuestas valen y cuántos puntos dan. No conoce la escena ni la interfaz.
import { PIEZA, rubro, type DatosPieza } from '../contenido/piezas';
import { ENTRADAS, type Entrada } from '../interfaz/cuaderno';
import { ingles } from '../idioma';

export type Tema = 'todo' | 'hueso' | 'organo';
/** `seg` por pieza, 0 sin reloj. `fotos`: si se ven al buscar en el cuaderno. */
export interface Config { tema: Tema; seg: number; fotos: boolean }
/** `sabe`: -1 la última vez no salió, 0 nunca vista, 1 a 3 cada vez más segura. */
export interface GuardadoQuiz { record: Record<string, number>; sabe: Record<string, number>; tema: Tema; seg: number; fotos: boolean }
export const TIEMPOS = [10, 20, 30, 45, 0];
/** Completa lo que falte y acepta lo guardado cuando solo había 45 segundos o nada. */
export function sanear(g: Partial<GuardadoQuiz> & { reloj?: boolean } = {}): GuardadoQuiz {
  return { record: g.record ?? {}, sabe: g.sabe ?? {}, tema: g.tema ?? 'todo', seg: TIEMPOS.includes(g.seg!) ? g.seg! : g.reloj === false ? 0 : 45, fotos: g.fotos ?? true };
}
export const RONDA = 10, INTENTOS = 3, DE_MEMORIA = 2;
export const PUNTOS = { escrita: 100, cuaderno: 60, cuadernoSinFotos: 80, rapidez: 50, racha: 10, rachaMax: 50, lado: 20, pista: 20, error: 20, minimo: 10 };

// ---------- leer lo que se escribió ----------
const ALIAS: Record<string, string[]> = ingles() ? {
  perone: ['calf bone'], cubito: ['elbow bone'], escapula_d: ['shoulder blade'], rotula: ['kneecap', 'knee cap'], coxal_d: ['innominate', 'pelvic bone', 'ilium'], clavicula: ['collarbone', 'collar bone'], esternon: ['breastbone', 'breast bone'],
  tibia: ['shinbone', 'shin'], femur_d: ['thigh bone', 'thighbone'], vertebra: ['lumbar'], atlas: ['c1', 'first cervical', 'first cervical vertebra'], axis: ['c2', 'second cervical vertebra'], mandibula: ['jawbone', 'lower jaw', 'jaw'], cigomatico: ['cheekbone', 'cheek bone', 'malar'],
  calcaneo: ['heel bone', 'heel'], coccix: ['tailbone', 'tail bone'], suprarrenal: ['adrenal', 'suprarenal', 'suprarenal gland'], vejiga: ['bladder'], traquea: ['windpipe'], intestino_delgado: ['small bowel'], intestino_grueso: ['large bowel'], rinon_d: ['kidney'],
} : {
  perone: ['fíbula'], cubito: ['ulna'], escapula_d: ['omóplato', 'omoplato'], rotula: ['patela'], coxal_d: ['ilíaco', 'innominado', 'coxal'], vertebra: ['lumbar'],
  atlas: ['c1', 'primera cervical', 'primera vértebra cervical'], mandibula: ['maxilar inferior'], vesicula: ['vesícula'],
  suprarrenal: ['suprarrenal', 'adrenal', 'glándula adrenal'], vejiga: ['vejiga urinaria'], humero_d: [], femur_d: [],
};
/** Respuestas que van bien encaminadas pero no alcanzan: no cuentan como error. */
const VAGAS_ES: Record<string, { de: string[]; texto: string }> = {
  cerebro: { de: ['encefalo'], texto: 'El cerebro es una parte. Acá también están el cerebelo y el tronco encefálico: ¿cómo se llama todo junto?' },
  vertebra: { de: ['vertebra', 'atlas'], texto: 'Sí, es una vértebra. ¿Cuál, o de qué región?' },
  'vertebra cervical': { de: ['atlas'], texto: 'Es cervical, sí. Esta tiene nombre propio.' },
  intestino: { de: ['intestino_delgado', 'intestino_grueso'], texto: '¿El delgado o el grueso?' },
  colon: { de: ['intestino_grueso'], texto: 'El colon es una parte. ¿Cómo se llama todo el órgano?' },
  metacarpiano: { de: [1, 2, 3, 4, 5].map((n) => `metacarpiano_${n}`), texto: 'Es un metacarpiano. ¿Cuál de los cinco? Mirá la base.' },
  metatarsiano: { de: [1, 2, 3, 4, 5].map((n) => `metatarsiano_${n}`), texto: 'Es un metatarsiano. ¿Cuál de los cinco? Mirá la base.' },
  falange: { de: ['falange_proximal_mano', 'falange_media_mano', 'falange_distal_mano', 'falange_proximal_pie', 'falange_distal_pie'], texto: 'Es una falange. ¿Proximal, media o distal? ¿De la mano o del pie?' },
  'falange proximal': { de: ['falange_proximal_mano', 'falange_proximal_pie'], texto: '¿De la mano o del pie?' },
  'falange distal': { de: ['falange_distal_mano', 'falange_distal_pie'], texto: '¿De la mano o del pie?' },
  cuneiforme: { de: ['cuna_medial', 'cuna_intermedia', 'cuna_lateral'], texto: 'Es un cuneiforme. ¿Medial, intermedio o lateral?' },
  cuña: { de: ['cuna_medial', 'cuna_intermedia', 'cuna_lateral'], texto: 'Es una cuña. ¿Medial, intermedia o lateral?' },
  diente: { de: ['incisivo', 'canino', 'premolar', 'molar'], texto: 'Es un diente. ¿De qué tipo?' },
  pulmon: { de: ['pulmon_d', 'pulmon_i'], texto: '¿El derecho o el izquierdo? Contá los lóbulos.' },
};
/** Las mismas, como se dirían en inglés. */
const EN_INGLES: Record<string, string> = { cerebro: 'cerebrum', 'vertebra cervical': 'cervical vertebra', intestino: 'intestine', metacarpiano: 'metacarpal', metatarsiano: 'metatarsal', falange: 'phalanx', 'falange proximal': 'proximal phalanx', 'falange distal': 'distal phalanx', cuneiforme: 'cuneiform', diente: 'tooth', pulmon: 'lung' };
const VAGAS = ingles() ? Object.fromEntries(Object.entries(VAGAS_ES).filter(([k]) => k !== 'cuña').map(([k, v]) => [EN_INGLES[k] ?? k, v])) : VAGAS_ES;
export const normal = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();
const SOBRA = new Set(['el', 'la', 'un', 'una', 'hueso', 'os', 'es', 'del', 'de', 'lado', ...(ingles() ? ['the', 'a', 'an', 'bone', 'of', 'is', 'it', 's', 'side'] : [])]);
const base = (s: string) => normal(s.replace(/\(.*?\)/g, ' ')).split(' ').filter((x) => !SOBRA.has(x)).join(' ');
export const entradaDe = (id: string): Entrada => ENTRADAS.find((e) => e.ids.includes(id))!;

/** Todas las formas aceptadas de nombrar cada entrada, ya normalizadas. */
export const NOMBRES: { t: string; e: Entrada }[] = (() => {
  const propio = new Map(ENTRADAS.map((e) => [base(e.p.nombre), e])), vagas = new Set(Object.keys(VAGAS).map(base));
  return ENTRADAS.flatMap((e) => {
    // un sinónimo no puede ser el nombre de otra pieza (lagrimal: el hueso o la glándula) ni quedar a medias
    const otros = [...(e.p.sinonimos ?? []), ...e.ids.flatMap((i) => ALIAS[i] ?? [])].filter((t) => (propio.get(base(t)) ?? e) === e && !vagas.has(base(t)));
    const formas = e.ids[0].startsWith('pulmon') ? [e.nombre] : [e.p.nombre, e.f.latin, e.p.latin, ...otros];
    return [...new Set(formas.map(base))].map((t) => ({ t, e }));
  });
})();
export function distancia(a: string, b: string): number {
  let f = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const g = [i]; for (let j = 1; j <= b.length; j++) g[j] = Math.min(f[j] + 1, g[j - 1] + 1, f[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); f = g; }
  return f[b.length];
}
/** Letras que se perdonan: ninguna en palabras cortas. */
export const tolera = (largo: number) => (largo < 5 ? 0 : largo < 9 ? 1 : 2);

export type Lectura = { que: 'bien'; lado?: 'bien' | 'mal'; corregida: boolean } | { que: 'casi'; texto: string } | { que: 'mal'; otra: Entrada } | { que: 'nada' };
export function leer(texto: string, p: DatosPieza): Lectura {
  const e = entradaDe(p.id), pal = base(texto).split(' ').filter(Boolean);
  const DER = ingles() ? /^right$/ : /^derech[oa]$/, IZQ = ingles() ? /^left$/ : /^izquierd[oa]$/, lado = pal.some((x) => DER.test(x)) ? 'derecho' : pal.some((x) => IZQ.test(x)) ? 'izquierdo' : undefined;
  const t = pal.filter((x) => !DER.test(x) && !IZQ.test(x)).join(' ');
  if (!t) return { que: 'nada' };
  const pulmon = distancia(t, ingles() ? 'lung' : 'pulmon') <= (ingles() ? 0 : 1), buscado = !pulmon || !lado ? t : ingles() ? `${lado === 'derecho' ? 'right' : 'left'} lung` : `pulmon ${lado}`;
  const cerca = (a: string) => { const d = distancia(buscado, a); return d <= tolera(a.length) ? d : 99; };
  // primero lo exacto o casi exacto entre los nombres completos
  let mejor = 99, cuales: Entrada[] = [];
  for (const n of NOMBRES) { const d = cerca(n.t); if (d < mejor) { mejor = d; cuales = [n.e]; } else if (d === mejor && d < 99) cuales.push(n.e); }
  const vaga = Object.entries(VAGAS).map(([k, v]) => ({ d: cerca(k), v })).sort((a, b) => a.d - b.d)[0];
  if (vaga.d < 99 && vaga.d < mejor) return vaga.v.de.includes(p.id) || e.ids.some((i) => vaga.v.de.includes(i)) ? { que: 'casi', texto: vaga.v.texto } : { que: 'mal', otra: entradaDe(vaga.v.de[0]) };
  if (mejor === 99) return { que: 'nada' };
  if (!cuales.includes(e)) return { que: 'mal', otra: cuales[0] };
  return { que: 'bien', lado: lado && p.lado && !pulmon ? (lado === p.lado ? 'bien' : 'mal') : undefined, corregida: mejor > 0 };
}

// ---------- puntaje ----------
export interface Cuenta { base: number; rapidez: number; racha: number; lado: number; resta: number; total: number }
export function contar(o: { via: 'escrita' | 'cuaderno'; sinFotos?: boolean; queda: number; racha: number; errores: number; pistas: number; lado: boolean; repaso: boolean }): Cuenta {
  const b = PUNTOS[o.via === 'cuaderno' && o.sinFotos ? 'cuadernoSinFotos' : o.via], rapidez = Math.round((PUNTOS.rapidez * o.queda) / 5) * 5, racha = Math.min(PUNTOS.rachaMax, o.racha * PUNTOS.racha), lado = o.lado ? PUNTOS.lado : 0;
  const resta = o.errores * PUNTOS.error + o.pistas * PUNTOS.pista, suma = Math.max(PUNTOS.minimo, b + rapidez + racha + lado - resta);
  return { base: b, rapidez, racha, lado, resta, total: o.repaso ? Math.round(suma / 2) : suma };
}

// ---------- qué piezas salen ----------
const PESO: Record<string, number> = { '-1': 6, 0: 3, 1: 2, 2: 1, 3: 0.5 };
export const delTema = (t: Tema) => ENTRADAS.filter((e) => t === 'todo' || rubro(e.p) === t);
/** Al azar y sin repetir. Las que no salieron la última vez aparecen más; las que ya se saben, menos. */
export function elegir(tema: Tema, sabe: Record<string, number>, azar: () => number, n = RONDA): string[] {
  return delTema(tema).map((e) => ({ e, k: Math.pow(azar(), 1 / PESO[sabe[e.ids[0]] ?? 0]) })).sort((a, b) => b.k - a.k).slice(0, n).map(({ e }) => e.ids[Math.floor(azar() * e.ids.length)]);
}

// ---------- la ronda ----------
export interface Resultado { id: string; via: 'escrita' | 'cuaderno' | null; cuenta?: Cuenta; repaso: boolean; lado?: 'bien' | 'mal'; corregida?: boolean; porQue?: 'tiempo' | 'intentos' | 'pasar' }
export class Ronda {
  cola: { id: string; repaso: boolean }[];
  i = 0; puntos = 0; racha = 0; mejorRacha = 0; errores = 0; pistas = 0; queda: number;
  fase: 'pregunta' | 'ficha' | 'fin' = 'pregunta';
  resultados: Resultado[] = [];
  readonly total: number;
  constructor(readonly cfg: Config, private g: GuardadoQuiz, azar: () => number) { this.queda = cfg.seg; this.cola = elegir(cfg.tema, g.sabe, azar).map((id) => ({ id, repaso: false })); this.total = this.cola.length; }
  get actual() { return this.cola[this.i]; }
  get datos() { return PIEZA.get(this.actual.id)!; }
  get ultimo() { return this.resultados[this.resultados.length - 1]; }
  /** Reconocidas en la primera vuelta. */
  get aciertos() { return this.resultados.filter((r) => !r.repaso && r.via).length; }
  /** Corre el reloj. Devuelve true cuando se acaba. */
  paso(dt: number): boolean {
    if (this.fase !== 'pregunta' || !this.cfg.seg) return false;
    this.queda = Math.max(0, this.queda - dt);
    if (this.queda > 0) return false;
    this.perder('tiempo'); return true;
  }
  escribir(texto: string): Lectura {
    const l = leer(texto, this.datos);
    if (this.fase !== 'pregunta') return { que: 'nada' };
    if (l.que === 'bien') this.ganar('escrita', l.lado, l.corregida); else if (l.que === 'mal') this.fallar();
    return l;
  }
  senalar(id: string): boolean {
    if (this.fase !== 'pregunta') return false;
    const bien = entradaDe(id) === entradaDe(this.actual.id);
    if (bien) this.ganar('cuaderno'); else this.fallar();
    return bien;
  }
  pista(): string | null {
    if (this.fase !== 'pregunta' || this.pistas > 2) return null;
    const d = this.datos, n = d.nombre; this.pistas++;
    return this.pistas < 3 ? d.pistas[this.pistas - 1] : `Empieza con «${n[0]}» y tiene ${n.replace(/ /g, '').length} letras${n.includes(' ') ? ', en dos palabras' : ''}.`;
  }
  pasar() { if (this.fase === 'pregunta') this.perder('pasar'); }
  siguiente() {
    if (this.fase !== 'ficha') return;
    this.i++; this.errores = this.pistas = 0; this.queda = this.cfg.seg;
    this.fase = this.i < this.cola.length ? 'pregunta' : 'fin';
  }
  private ganar(via: 'escrita' | 'cuaderno', lado?: 'bien' | 'mal', corregida?: boolean) {
    const { id, repaso } = this.actual, k = entradaDe(id).ids[0], s = this.g.sabe[k] ?? 0;
    const cuenta = contar({ via, sinFotos: !this.cfg.fotos, queda: this.cfg.seg ? this.queda / this.cfg.seg : 0, racha: this.racha, errores: this.errores, pistas: this.pistas, lado: lado === 'bien', repaso });
    this.puntos += cuenta.total; this.racha++; this.mejorRacha = Math.max(this.mejorRacha, this.racha);
    // de memoria es escribirla sin ayuda; encontrarla en el cuaderno la deja como vista
    if (!repaso) this.g.sabe[k] = via === 'escrita' && !this.pistas && !this.errores ? Math.min(3, Math.max(0, s) + 1) : Math.max(1, Math.min(s, 2));
    this.resultados.push({ id, via, cuenta, repaso, lado, corregida }); this.fase = 'ficha';
  }
  private fallar() { this.errores++; this.racha = 0; if (this.errores >= INTENTOS) this.perder('intentos'); }
  private perder(porQue: 'tiempo' | 'intentos' | 'pasar') {
    const { id, repaso } = this.actual; this.racha = 0;
    this.g.sabe[entradaDe(id).ids[0]] = -1;
    // la que no salió vuelve una vez al final
    if (!repaso) this.cola.push({ id, repaso: true });
    this.resultados.push({ id, via: null, repaso, porQue }); this.fase = 'ficha';
  }
}
/** Un récord por combinación. Los nombres de 45 segundos y sin reloj son los de siempre, para no perder los que ya había. */
export const clave = (c: Config) => `${c.tema}-${c.seg === 45 ? 'reloj' : c.seg ? c.seg + 's' : 'libre'}${c.fotos ? '' : '-sin-fotos'}`;
export const deMemoria = (g: GuardadoQuiz, t: Tema = 'todo') => delTema(t).filter((e) => (g.sabe[e.ids[0]] ?? 0) >= DE_MEMORIA).length;
