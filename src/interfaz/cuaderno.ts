// El cuaderno: índice de piezas a la izquierda y la ficha a la derecha. Lo usan la Mesa y el Depósito.
import { FICHAS, type Ficha } from '../contenido/fichas';
import { PIEZAS, conLado, type DatosPieza } from '../contenido/piezas';
import { AMPLIADAS, juntarFuentes, type Ampliada } from '../contenido/ampliadas';
import { ICONO } from './iconos';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mayus = (s: string) => s[0].toUpperCase() + s.slice(1);

/** Capítulos del cuaderno, en orden. Cada ficha cae en el primero que la acepta. */
const GRUPOS: [string, (p: DatosPieza) => boolean][] = (() => {
  const h = (p: DatosPieza, r: string) => p.tipo === 'hueso' && p.region!.includes(r), c = (p: DatosPieza, r: string) => !!p.cavidad?.includes(r);
  const mano = /^(escafoides|semilunar|piramidal|pisiforme|trape|hueso_grande|ganchoso|metacarpiano|falange_\w+_mano)/, pie = /^(calcaneo|astragalo|navicular|cuboides|cuna|metatarsiano|falange_\w+_pie)/;
  return [
    ['mano', (p) => mano.test(p.id)], ['pie', (p) => pie.test(p.id)], ['miembro superior', (p) => h(p, 'miembro superior')], ['miembro inferior', (p) => h(p, 'miembro inferior')], ['tronco', (p) => h(p, 'tronco')], ['huesos de la cabeza', (p) => h(p, 'cabeza')],
    ['dientes', (p) => /^(incisivo|canino|premolar|molar)$/.test(p.id)], ['sistema nervioso y sentidos', (p) => !!p.sistema?.some((s) => s === 'nervioso' || s === 'sentidos') && p.id !== 'lengua'], ['boca y cuello', (p) => c(p, 'cabeza y cuello')],
    ['tórax', (p) => c(p, 'torácica')], ['aparato reproductor', (p) => !!p.sistema?.includes('reproductor')], ['abdomen', (p) => c(p, 'abdominal')], ['pelvis', (p) => c(p, 'pélvica')], ['otros', () => true],
  ];
})();
export interface Entrada { ids: string[]; nombre: string; p: DatosPieza; f: Ficha; grupo: string; m?: Ampliada }
/** Cuántas fichas tienen al menos una pieza guardada bien. */
export const sabidas = (guardadas: string[]) => ENTRADAS.filter((e) => e.ids.some((i) => guardadas.includes(i))).length;
/** Los pares con la misma ficha (fémur derecho e izquierdo) van en una sola entrada. */
export const ENTRADAS: Entrada[] = (() => {
  const r: Entrada[] = [];
  for (const p of PIEZAS) {
    const f = FICHAS[p.id]; if (!f) continue;
    const ya = r.find((e) => e.f === f); if (ya) { ya.ids.push(p.id); continue; }
    const par = PIEZAS.some((q) => q !== p && q.nombre === p.nombre && FICHAS[q.id] !== f);
    r.push({ ids: [p.id], nombre: par ? conLado(p) : p.nombre, p, f, m: AMPLIADAS[p.id], grupo: GRUPOS.find(([, si]) => si(p))![0] });
  }
  const orden = (e: Entrada) => GRUPOS.findIndex(([g]) => g === e.grupo);
  return r.sort((a, b) => orden(a) - orden(b));
})();

function hoja(e: Entrada, foto: (id: string) => string, guardadas: string[], lugar = ''): string {
  const { p, f, m } = e, lado = e.ids.length > 1 ? 'derecho e izquierdo' : '';
  const datos = ([['Tipo', p.tipo === 'hueso' ? `hueso ${(p.forma ?? []).join(' y ')}` : 'órgano'], ['Región', (p.region ?? []).join(' y ')], ['Cavidad', (p.cavidad ?? []).join(' y ')], ['Sistema', (p.sistema ?? []).join(' y ')], ['Hay dos', lado]] as const).filter(([, v]) => v);
  const parte = (t: string, x?: string) => (x ? `<h4>${t}</h4><p>${esc(x)}</p>` : ''), seccion = (t: string, x?: string) => (x ? `<section>${parte(t, x)}</section>` : '');
  return `<header><img src="${foto(e.ids[0])}" alt="Modelo de ${esc(e.nombre.toLowerCase())}"><div><h3>${esc(e.nombre)}</h3><i class="latin" lang="la">${esc(f.latin)}</i><p class="cu-que">${esc(f.que)}</p>
    <dl>${datos.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${e.ids.some((i) => guardadas.includes(i)) ? `<p class="cu-si">${ICONO.bien}Ya la guardaste bien</p>` : ''}</div></header>${lugar}
    <div class="cu-partes"><section>${parte('Dónde está', f.donde)}</section><section>${parte('Para qué sirve', f.funcion)}</section><section>${parte('Cómo reconocerla', f.reconocer)}</section><section>${parte('En la clínica', f.clinica)}</section></div>
    ${m?.partes?.length ? `<h4 class="cu-titulo">Partes para ubicar</h4><dl class="cu-ubicar">${m.partes.map((x) => `<div><dt>${esc(x.n)}</dt><dd>${esc(x.t)}</dd></div>`).join('')}</dl>` : ''}
    ${m ? `<div class="cu-partes">${seccion(p.tipo === 'hueso' ? 'Con qué articula' : 'Qué tiene alrededor', m.relaciones)}${seccion('No confundir', m.noConfundir)}${seccion('Músculos y ligamentos', m.musculos)}${seccion('Irrigación', m.irrigacion)}${seccion('Inervación', m.inervacion)}${seccion('Medidas', m.medidas)}${(m.extra ?? []).map((x) => seccion(esc(x.titulo), x.texto)).join('')}</div>` : ''}
    ${p.id.startsWith('pulmon') ? '<p class="cu-nota">El modelo del pulmón es una forma aproximada, reconstruida para el juego.</p>' : ''}
    <footer><h4>De dónde sale</h4><ul>${juntarFuentes(f.fuentes, m?.fuentes).map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.titulo)}${ICONO.afuera}</a></li>`).join('')}</ul><p>Términos en latín según Terminologia Anatomica. Es un repaso: no reemplaza la bibliografía de tu cátedra.</p></footer>`;
}

export function montarCuaderno(en: HTMLElement, o: { foto(id: string): string; guardadas: string[]; id?: string; sonar?(): void; /** Bloque con el mueble donde se guarda, si se sabe. */ donde?(ids: string[]): string }) {
  const grupos = new Map<string, Entrada[]>();
  for (const e of ENTRADAS) grupos.set(e.grupo, [...(grupos.get(e.grupo) ?? []), e]);
  en.classList.add('cu');
  en.innerHTML = `<nav class="cu-indice" aria-label="Piezas">${[...grupos].map(([g, es]) => `<h4>${esc(mayus(g))}</h4><ul>${es.map((e) => `<li><button data-ficha="${e.ids[0]}"><img src="${o.foto(e.ids[0])}" alt="" loading="lazy"><span>${esc(e.nombre)}</span>${e.ids.some((i) => o.guardadas.includes(i)) ? ICONO.bien : ''}</button></li>`).join('')}</ul>`).join('')}</nav><article class="cu-ficha" tabindex="0"></article>`;
  const art = en.querySelector('article')!;
  const abrir = (id: string) => {
    const e = ENTRADAS.find((x) => x.ids.includes(id)) ?? ENTRADAS[0];
    art.innerHTML = hoja(e, o.foto, o.guardadas, o.donde?.(e.ids)); art.scrollTop = 0;
    for (const b of en.querySelectorAll<HTMLElement>('[data-ficha]')) { const si = b.dataset.ficha === e.ids[0]; b.setAttribute('aria-current', String(si)); if (si) b.scrollIntoView({ block: 'nearest' }); }
  };
  en.addEventListener('click', (ev) => { const b = (ev.target as Element).closest<HTMLElement>('[data-ficha]'); if (b) { o.sonar?.(); abrir(b.dataset.ficha!); } });
  abrir(o.id ?? ENTRADAS[0].ids[0]);
}
