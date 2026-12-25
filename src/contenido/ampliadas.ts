// Lo que se suma a cada ficha: partes para ubicar, relaciones, irrigación y demás. Los datos están en `mas/*.json`, con sus fuentes.
import type { Fuente } from './fichas';
import huesos from './mas/huesos.json';
import organos from './mas/organos.json';
import nuevas from './mas/nuevas.json';
import { traducir } from '../idioma';

export interface Ampliada {
  partes?: { n: string; t: string }[];
  relaciones?: string; musculos?: string; irrigacion?: string; inervacion?: string; medidas?: string; noConfundir?: string;
  extra?: { titulo: string; texto: string }[];
  fuentes: (Fuente & { para?: string[] })[];
}
export const AMPLIADAS: Record<string, Ampliada | undefined> = traducir({ ...huesos, ...organos, ...nuevas }) as unknown as Record<string, Ampliada>;
/** Fuentes de la ficha y de lo ampliado, sin repetir la misma página. */
export function juntarFuentes(a: Fuente[], b: Fuente[] = []): Fuente[] {
  const limpia = (u: string) => u.replace(/[#?].*$/, '').replace(/\/$/, '');
  return [...a, ...b].filter((x, i, t) => t.findIndex((y) => limpia(y.url) === limpia(x.url)) === i);
}
