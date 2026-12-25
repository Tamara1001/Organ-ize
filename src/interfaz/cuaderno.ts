// El cuaderno: buscador y filtros arriba, categorías a la izquierda y, a la derecha, el índice con fotos o la ficha abierta. Lo usan la Mesa y el Depósito.
import { FICHAS, type Ficha } from '../contenido/fichas';
import { PIEZAS, conLado, esDiente, rubro, type DatosPieza } from '../contenido/piezas';
import { AMPLIADAS, juntarFuentes, type Ampliada } from '../contenido/ampliadas';
import { ingles, valor } from '../idioma';
import { ICONO } from './iconos';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** Para mostrar un dato: en el idioma del juego y con mayúscula. */
const mayus = (s: string) => { const v = valor(s); return v[0].toUpperCase() + v.slice(1); };
const lista = (l: string[] = []) => l.map(valor).join(ingles() ? ' and ' : ' y ');

/** Capítulos del cuaderno, en orden. Cada ficha cae en el primero que la acepta. */
const GRUPOS: [string, (p: DatosPieza) => boolean][] = (() => {
  const h = (p: DatosPieza, r: string) => p.tipo === 'hueso' && p.region!.includes(r), c = (p: DatosPieza, r: string) => !!p.cavidad?.includes(r);
  const mano = /^(escafoides|semilunar|piramidal|pisiforme|trape|hueso_grande|ganchoso|metacarpiano|falange_\w+_mano)/, pie = /^(calcaneo|astragalo|navicular|cuboides|cuna|metatarsiano|falange_\w+_pie)/;
  return [
    ['mano', (p) => mano.test(p.id)], ['pie', (p) => pie.test(p.id)], ['miembro superior', (p) => h(p, 'miembro superior')], ['miembro inferior', (p) => h(p, 'miembro inferior')], ['tronco', (p) => h(p, 'tronco')], ['huesos de la cabeza', (p) => h(p, 'cabeza')],
    ['dientes', esDiente], ['sistema nervioso y sentidos', (p) => !!p.sistema?.some((s) => s === 'nervioso' || s === 'sentidos') && p.id !== 'lengua' || c(p, 'craneal')], ['boca y cuello', (p) => c(p, 'cabeza y cuello')],
    ['tórax', (p) => c(p, 'torácica')], ['abdomen', (p) => !p.sistema?.includes('reproductor') && c(p, 'abdominal')], ['pelvis y aparato reproductor', (p) => c(p, 'pélvica') || !!p.sistema?.includes('reproductor')], ['otros', () => true],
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

function hoja(e: Entrada, foto: (id: string) => string, guardadas: string[], lugar = '', trucos: string[] = []): string {
  const { p, f, m } = e, lado = e.ids.length > 1 ? 'derecho e izquierdo' : '', formas = lista(p.forma);
  const datos = ([['Tipo', p.tipo !== 'hueso' ? valor(esDiente(p) ? 'diente' : 'órgano') : ingles() ? `${formas} bone` : `hueso ${formas}`], ['Región', lista(p.region)], ['Cavidad', lista(p.cavidad)], ['Sistema', lista(p.sistema)], ['Hay dos', lado]] as const).filter(([, v]) => v);
  lugar = trucos.map((t) => `<p class="cu-truco"><b>Truco:</b> <span>${esc(t)}</span></p>`).join('') + lugar;
  const parte = (t: string, x?: string) => (x ? `<h4>${t}</h4><p>${esc(x)}</p>` : ''), seccion = (t: string, x?: string) => (x ? `<section>${parte(t, x)}</section>` : '');
  return `<header><img src="${foto(e.ids[0])}" alt="Modelo de ${esc(e.nombre.toLowerCase())}"><div><h3>${esc(e.nombre)}</h3><i class="latin" lang="la">${esc(f.latin)}</i><p class="cu-que">${esc(f.que)}</p>
    <dl>${datos.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${e.ids.some((i) => guardadas.includes(i)) ? `<p class="cu-si">${ICONO.bien}Ya la guardaste bien</p>` : ''}</div></header>${lugar}
    <div class="cu-partes"><section>${parte('Dónde está', f.donde)}</section><section>${parte('Para qué sirve', f.funcion)}</section><section>${parte('Cómo reconocerla', f.reconocer)}</section><section>${parte('En la clínica', f.clinica)}</section></div>
    ${m?.partes?.length ? `<h4 class="cu-titulo">Partes para ubicar</h4><dl class="cu-ubicar">${m.partes.map((x) => `<div><dt>${esc(x.n)}</dt><dd>${esc(x.t)}</dd></div>`).join('')}</dl>` : ''}
    ${m ? `<div class="cu-partes">${seccion(p.tipo === 'hueso' ? 'Con qué articula' : 'Qué tiene alrededor', m.relaciones)}${seccion('No confundir', m.noConfundir)}${seccion('Músculos y ligamentos', m.musculos)}${seccion('Irrigación', m.irrigacion)}${seccion('Inervación', m.inervacion)}${seccion('Medidas', m.medidas)}${(m.extra ?? []).map((x) => seccion(esc(x.titulo), x.texto)).join('')}</div>` : ''}
    ${p.id.startsWith('pulmon') ? '<p class="cu-nota">El modelo del pulmón es una forma aproximada, reconstruida para el juego.</p>' : ''}
    <footer><h4>De dónde sale</h4><ul>${juntarFuentes(f.fuentes, m?.fuentes).map((x) => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.titulo)}${ICONO.afuera}</a></li>`).join('')}</ul><p>Términos en latín según Terminologia Anatomica. Es un repaso: no reemplaza la bibliografía de tu cátedra.</p></footer>`;
}

// ---------- buscar y filtrar ----------
const pelar = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Todo lo que se puede escribir para encontrar una ficha, sin tildes. */
const TEXTO = new Map(ENTRADAS.map((e) => [e, pelar([e.nombre, e.f.latin, e.p.latin, ...(e.p.sinonimos ?? []), ...[e.grupo, ...(e.p.region ?? []), ...(e.p.sistema ?? []), ...(e.p.cavidad ?? []), ...(e.p.forma ?? []), ...(esDiente(e.p) ? ['hueso', 'diente'] : [e.p.tipo === 'hueso' ? 'hueso' : 'órgano'])].map(valor)].join(' | '))]));
export interface Filtro { texto: string; tipo: '' | 'hueso' | 'organo'; grupo: string; estado: '' | 'falta' | 'lista'; sala: boolean }
export const SIN_FILTRO: Filtro = { texto: '', tipo: '', grupo: '', estado: '', sala: false };
/** Las que empiezan con lo escrito van primero. `deSala` son las piezas que hay en la sala de ahora. */
export function filtrar(f: Filtro, guardadas: string[], deSala?: Set<string>): Entrada[] {
  const pal = pelar(f.texto).split(/\s+/).filter(Boolean);
  const r = ENTRADAS.filter((e) => (!f.tipo || rubro(e.p) === f.tipo) && (!f.grupo || e.grupo === f.grupo) && (!f.estado || e.ids.some((i) => guardadas.includes(i)) === (f.estado === 'lista')) && (!f.sala || !deSala || e.ids.some((i) => deSala.has(i))) && pal.every((p) => TEXTO.get(e)!.includes(p)));
  if (!pal.length) return r;
  const vale = (e: Entrada) => (pelar(e.nombre).startsWith(pal.join(' ')) ? 0 : pal.every((p) => pelar(e.nombre).includes(p)) ? 1 : 2);
  return [...r].sort((a, b) => vale(a) - vale(b));
}

export interface OpcionesCuaderno {
  foto(id: string): string; guardadas: string[]; id?: string; sonar?(): void;
  /** Bloque con el mueble donde se guarda, si se sabe. */
  donde?(ids: string[]): string;
  /** Trucos ya encontrados en el depósito que ayudan a reconocer esa pieza. */
  trucos?(id: string): string[];
  /** Piezas que hay en la sala de ahora, para poder ver solo esas. */
  deSala?: Set<string>;
  /** Busca la pieza que se tiene en la mano sin saber cuál es. */
  buscar?: { cuesta: boolean; cual(): string };
}
/** Lo último que se miró: al volver a abrirlo sigue ahí. */
let filtro: Filtro = { ...SIN_FILTRO }, abierta = '';

export function montarCuaderno(en: HTMLElement, o: OpcionesCuaderno) {
  if (!o.deSala) filtro.sala = false;
  const sabida = (e: Entrada) => e.ids.some((i) => o.guardadas.includes(i)), $ = <T extends HTMLElement>(s: string) => en.querySelector<T>(s)!;
  const radios = (k: 'tipo' | 'estado', nombre: string, ops: [string, string][]) => `<div class="opta" role="radiogroup" aria-label="${nombre}">${ops.map(([v, t]) => `<button role="radio" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
  en.classList.add('cu');
  en.innerHTML = `<div class="cu-filtros"><label class="cu-buscar">${ICONO.lupa}<input type="search" placeholder="Buscar por nombre, latín o región" aria-label="Buscar en el cuaderno" spellcheck="false" autocomplete="off"></label>
      ${radios('tipo', 'Tipo', [['', 'Todo'], ['hueso', 'Huesos'], ['organo', 'Órganos']])}${radios('estado', 'Lo que ya sabés', [['', 'Todas'], ['falta', 'Por aprender'], ['lista', 'Ya guardadas']])}
      ${o.deSala ? '<label class="cu-sala"><input type="checkbox" data-sala>Solo las de esta sala</label>' : ''}</div>
    <nav class="cu-grupos" aria-label="Categorías"></nav><section class="cu-hoja" tabindex="-1"></section>`;
  const campo = $<HTMLInputElement>('.cu-buscar input'), hojaDe = $('.cu-hoja'); campo.value = filtro.texto;
  const lista = () => filtrar(filtro, o.guardadas, o.deSala);
  const pintarFiltros = () => {
    for (const b of en.querySelectorAll<HTMLElement>('[role="radio"][data-k]')) b.setAttribute('aria-checked', String(filtro[b.dataset.k as 'tipo' | 'estado'] === b.dataset.v));
    const s = en.querySelector<HTMLInputElement>('[data-sala]'); if (s) s.checked = filtro.sala;
    const todas = filtrar({ ...filtro, grupo: '' }, o.guardadas, o.deSala), n = new Map<string, number>(); for (const e of todas) n.set(e.grupo, (n.get(e.grupo) ?? 0) + 1);
    const boton = (g: string, t: string, c: number) => `<button data-grupo="${esc(g)}" aria-pressed="${filtro.grupo === g}" ${c || filtro.grupo === g ? '' : 'disabled'}><span>${esc(t)}</span><b>${c}</b></button>`;
    $('.cu-grupos').innerHTML = boton('', 'Todas las categorías', todas.length) + GRUPOS.map(([g]) => g).filter((g) => ENTRADAS.some((e) => e.grupo === g)).map((g) => boton(g, mayus(g), n.get(g) ?? 0)).join('');
  };
  const tarjeta = (e: Entrada) => `<li><button data-ficha="${e.ids[0]}"><img data-foto="${e.ids[0]}" alt=""><span>${esc(e.nombre)}</span>${sabida(e) ? `<i title="Ya la guardaste bien">${ICONO.bien}</i>` : ''}</button></li>`;
  // las fotos se sacan de a poco, cuando están por verse: son más de cien
  let turno = 0;
  const fotos = (raiz: Element) => {
    const mio = ++turno, cola: HTMLImageElement[] = [], poner = () => { if (mio !== turno || !en.isConnected) return; const t0 = performance.now(); while (cola.length && performance.now() - t0 < 7) { const i = cola.shift()!; i.src = o.foto(i.dataset.foto!); } if (cola.length) requestAnimationFrame(poner); };
    const ojo = new IntersectionObserver((l) => { const vacia = !cola.length; for (const x of l) if (x.isIntersecting) { ojo.unobserve(x.target); cola.push(x.target as HTMLImageElement); } if (vacia && cola.length) requestAnimationFrame(poner); }, { root: raiz.closest('.cu-hoja, .cu-tira'), rootMargin: '250px' });
    for (const i of raiz.querySelectorAll('img[data-foto]')) ojo.observe(i);
  };
  let arriba = 0;
  const indice = () => {
    abierta = ''; pintarFiltros(); const l = lista(), junta = !!filtro.texto, grupos = junta ? [''] : [...new Set(l.map((e) => e.grupo))];
    en.classList.remove('leyendo');
    hojaDe.innerHTML = l.length ? grupos.map((g) => `${g ? `<h3>${esc(mayus(g))}</h3>` : `<h3>${l.length === 1 ? '1 resultado' : `${l.length} resultados`}</h3>`}<ul class="cu-grilla">${(g ? l.filter((e) => e.grupo === g) : l).map(tarjeta).join('')}</ul>`).join('')
      : `<div class="cu-nada"><p>${filtro.texto ? `No hay nada que diga «${esc(filtro.texto)}»${filtro.tipo || filtro.grupo || filtro.estado || filtro.sala ? ' con estos filtros' : ''}.` : filtro.estado === 'falta' ? 'Ya guardaste bien todas estas.' : 'Con estos filtros no queda ninguna.'}</p><button class="boton" data-limpiar>Ver todas</button></div>`;
    hojaDe.scrollTop = arriba; fotos(hojaDe);
  };
  const abrir = (id: string) => {
    if (!abierta) arriba = hojaDe.scrollTop;
    const e = ENTRADAS.find((x) => x.ids.includes(id)) ?? ENTRADAS[0]; let l = lista(); if (!l.includes(e)) { filtro = { ...SIN_FILTRO }; campo.value = ''; l = lista(); }
    abierta = e.ids[0]; pintarFiltros(); en.classList.add('leyendo');
    const k = l.indexOf(e), vecina = (d: number) => l[(k + d + l.length) % l.length];
    hojaDe.innerHTML = `<div class="cu-pasar"><button class="boton" data-indice>${ICONO.volver}Índice</button><p>${k + 1} de ${l.length}${filtro.grupo ? ` en ${esc(filtro.grupo)}` : ''}</p><button class="boton" data-ficha="${vecina(-1).ids[0]}" aria-label="Anterior: ${esc(vecina(-1).nombre)}">${ICONO.izquierda}<span>${esc(vecina(-1).nombre)}</span></button><button class="boton" data-ficha="${vecina(1).ids[0]}" aria-label="Siguiente: ${esc(vecina(1).nombre)}"><span>${esc(vecina(1).nombre)}</span>${ICONO.derecha}</button></div>
      <article class="cu-ficha">${hoja(e, o.foto, o.guardadas, o.donde?.(e.ids), [...new Set(e.ids.flatMap((i) => o.trucos?.(i) ?? []))])}</article>`;
    hojaDe.scrollTop = 0;
  };
  const cambiar = (c: Partial<Filtro>) => { filtro = { ...filtro, ...c }; arriba = 0; indice(); };
  en.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('button'); if (!b) return;
    const d = b.dataset; if (!('ficha' in d || 'grupo' in d || 'indice' in d || 'limpiar' in d || (d.k && b.getAttribute('role') === 'radio'))) return;
    o.sonar?.();
    if ('ficha' in d) { const desde = !!b.closest('.cu-pasar'), sig = b === en.querySelector('.cu-pasar > :last-child'); abrir(d.ficha!); (desde ? en.querySelector<HTMLElement>(`.cu-pasar > :${sig ? 'last-child' : 'nth-last-child(2)'}`) : hojaDe)?.focus({ preventScroll: true }); }
    else if ('grupo' in d) { cambiar({ grupo: d.grupo! }); en.querySelector<HTMLElement>(`[data-grupo="${d.grupo}"]`)?.focus({ preventScroll: true }); }
    else if ('indice' in d) { const antes = abierta; indice(); en.querySelector<HTMLElement>(`[data-ficha="${antes}"]`)?.focus({ preventScroll: true }); }
    else if ('limpiar' in d) { campo.value = ''; cambiar({ ...SIN_FILTRO }); campo.focus(); }
    else cambiar({ [d.k!]: d.v });
  });
  en.addEventListener('change', (ev) => { const t = ev.target as HTMLInputElement; if ('sala' in t.dataset) { o.sonar?.(); cambiar({ sala: t.checked }); } });
  campo.addEventListener('input', () => cambiar({ texto: campo.value, grupo: '' }));
  en.addEventListener('keydown', (ev) => {
    const enCampo = ev.target === campo;
    if (enCampo && ev.key === 'Enter') { const l = lista(); if (l.length) { ev.preventDefault(); o.sonar?.(); abrir(l[0].ids[0]); hojaDe.focus({ preventScroll: true }); } return; }
    const f = ev.key === 'ArrowLeft' ? -1 : ev.key === 'ArrowRight' ? 1 : 0;
    if (abierta && !enCampo && f && !(ev.target as Element).closest('.opta')) { ev.preventDefault(); en.querySelector<HTMLElement>(`.cu-pasar > :${f > 0 ? 'last-child' : 'nth-last-child(2)'}`)!.click(); return; }
    if (abierta && !enCampo && ev.key === 'Backspace') { ev.preventDefault(); en.querySelector<HTMLElement>('[data-indice]')!.click(); return; }
    // en el índice, las flechas se mueven por las tarjetas
    if (abierta || !/^Arrow/.test(ev.key) || (enCampo && ev.key !== 'ArrowDown') || (ev.target as Element).closest('.opta')) return;
    const l = [...hojaDe.querySelectorAll<HTMLElement>('[data-ficha]')], k = l.indexOf(document.activeElement as HTMLElement); if (!l.length) return;
    ev.preventDefault(); if (k < 0) { l[0].focus(); return; }
    if (f) { l[k + f]?.focus(); return; }
    const q = l[k].getBoundingClientRect(), dir = ev.key === 'ArrowDown' ? 1 : -1, cx = q.x + q.width / 2;
    const otra = l.filter((b) => dir * (b.getBoundingClientRect().y - q.y) > 4).sort((a, b) => { const p = a.getBoundingClientRect(), r = b.getBoundingClientRect(); return dir * (p.y - r.y) || Math.abs(p.x + p.width / 2 - cx) - Math.abs(r.x + r.width / 2 - cx); })[0];
    if (otra) otra.focus(); else if (dir < 0) campo.focus();
  });
  if (o.buscar) {
    const b = document.createElement('p'); b.className = 'cu-cual'; b.innerHTML = `<span>Tenés una pieza en la mano.</span><button class="boton">${ICONO.lupa}¿Cuál es?${o.buscar.cuesta ? '<small>cuenta como pista</small>' : ''}</button>`;
    b.querySelector('button')!.addEventListener('click', () => { const id = o.buscar!.cual(); b.remove(); o.sonar?.(); abrir(id); }); $('.cu-filtros').after(b);
  }
  if (o.id) abrir(o.id); else if (abierta && lista().some((e) => e.ids[0] === abierta)) abrir(abierta); else indice();
}
