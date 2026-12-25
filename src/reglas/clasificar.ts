// Reglas puras: no conocen la escena ni la interfaz.
import type { Atributo, DatosPieza } from '../contenido/piezas';
import { PIEZAS } from '../contenido/piezas';
import { valor } from '../idioma';
import type { DefCajon, Nivel } from '../contenido/niveles';

export function acepta(pieza: DatosPieza, cajon: DefCajon): boolean {
  return Object.entries(cajon.pide).every(([k, v]) => {
    const x = pieza[k as Atributo];
    return Array.isArray(x) ? x.includes(v) : x === v;
  });
}
export interface Revision { bien: string[]; mal: string[]; falta: boolean }

/** `sueltas`: piezas que todavía no están guardadas en un cajón cerrado y tampoco están en este. */
export function revisar(i: number, dentro: DatosPieza[], sueltas: DatosPieza[], cajones: DefCajon[]): Revision {
  const c = cajones[i];
  return {
    bien: dentro.filter((p) => acepta(p, c)).map((p) => p.id),
    mal: dentro.filter((p) => !acepta(p, c)).map((p) => p.id),
    // solo falta algo si hay una pieza que no puede ir en ningún otro lado
    falta: sueltas.some((p) => acepta(p, c) && !cajones.some((d, j) => j !== i && acepta(p, d))),
  };
}
export function nota(errores: number, pistas: number): number {
  return Math.max(4, Math.round((10 - errores * 0.5 - pistas * 0.25) * 2) / 2);
}
export function veredicto(n: number): string {
  return n >= 10 ? 'Sobresaliente' : n >= 8 ? 'Distinguido' : n >= 6 ? 'Bueno' : 'Aprobado';
}

const TITULOS: Partial<Record<Atributo, string>> = { region: 'por región', forma: 'por forma', cavidad: 'por cavidad', sistema: 'por sistema' };
const mayus = (s: string) => { const v = valor(s); return v[0].toUpperCase() + v.slice(1); };

export const CRITERIOS = ['region', 'forma', 'cavidad', 'sistema'] as const;
export interface AlAzar { criterio: '' | (typeof CRITERIOS)[number]; cantidad: number; sinNombres: boolean }
export const AL_AZAR: AlAzar = { criterio: '', cantidad: 12, sinNombres: false };
/** Práctico al azar con las piezas y criterios existentes. */
export function guardia(azar: () => number, o: AlAzar = AL_AZAR): Nivel {
  const c = o.criterio || CRITERIOS[Math.floor(azar() * CRITERIOS.length)];
  const mezclar = <T,>(a: T[]) => a.map((x) => [azar(), x] as const).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const candidatas = PIEZAS.filter((p) => p[c]);
  const valores = mezclar([...new Set(candidatas.flatMap((p) => p[c]!))]).slice(0, 5);
  const cajones = valores.map((v) => ({ rotulo: mayus(v), pide: { [c]: v } }));
  const vistas = new Set<string>(), piezas: string[] = [];
  const sumar = (p: DatosPieza) => { if (!vistas.has(p.nombre) && piezas.length < o.cantidad) { vistas.add(p.nombre); piezas.push(p.id); } };
  for (const v of valores) mezclar(candidatas.filter((p) => p[c]!.includes(v))).slice(0, 1).forEach(sumar);
  mezclar(candidatas.filter((p) => p[c]!.some((v) => valores.includes(v)))).forEach(sumar);
  // un cajón puede quedar vacío si su única pieza se repitió: se saca
  const usados = cajones.filter((d) => piezas.some((id) => acepta(PIEZAS.find((p) => p.id === id)!, d)));
  return { id: 'guardia', titulo: 'Al azar, ' + TITULOS[c], sinNombres: o.sinNombres, consigna: `Turno extra. Hoy se ordena ${TITULOS[c]}. Nadie sabe cómo llegó todo esto acá.`, cajones: usados, piezas };
}
