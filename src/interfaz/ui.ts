import { TURNOS } from '../caminar/contenido';
import { cambiarIdioma, num, type Idioma } from '../idioma';
import './estilo.css';
import type { DatosPieza } from '../contenido/piezas';
import { NIVELES, NOMBRE_PREMIO, type Nivel } from '../contenido/niveles';
import type { Partida } from '../guardado';
import { ENTRADAS, montarCuaderno, sabidas } from './cuaderno';
import { deMemoria } from '../reglas/quiz';
import { ICONO } from './iconos';
import { LOGO, MASCOTA } from './logo';
import { comunes, creditos, selectorIdioma, tocarImagen } from './ventanas';
import { PIEZA } from '../contenido/piezas';
import type { Modo, Rotulo } from '../escena/armario';
import type { Objeto } from '../escena/objetos';
import { AL_AZAR, CRITERIOS, veredicto, type AlAzar } from '../reglas/clasificar';

export interface Acciones {
  deposito(): void; quiz(): void;
  /** El menú marcó un cajón; `abrir` cuando se entra. */
  cajon(id: Modo | null, abrir: boolean, callado?: boolean): void;
  /** Escribe el papel de cada cajón. */
  rotular(l: Partial<Record<Modo, Rotulo>>): void;
  /** Lo mismo con las cosas que están arriba del mueble; `tocar` cuando se les hace clic. */
  objeto(id: Objeto | null): void; tocar(id: Objeto): void;
  /** Botones de la vista del maniquí. */
  maniqui(que: 'antes' | 'sigue' | 'leer' | 'salir'): void;
  jugar(n: Nivel): void; guardia(o: AlAzar): void; menu(): void; pista(): void; reiniciar(): void; siguiente(): void;
  opciones(): void; foto(id: string): string; sonar(que: 'papel' | 'hover' | 'pista'): void; borrar(): void;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** Cómo están puestos los cajones y las cosas del menú, para moverse con las flechas. */
const FILAS: [Objeto[], Modo[], Modo[]] = [['maniqui', 'planta', 'calavera', 'corazon', 'hueso', 'cuaderno'], ['ajustes', 'historia', 'creditos'], ['quiz', 'categorizar']];
const COSAS: Record<Objeto, string> = { maniqui: 'Maniquí', cuaderno: 'Cuaderno', calavera: 'Calavera', corazon: 'Corazón', hueso: 'Fémur', planta: 'Planta' };
const VOLVER = (t: string) => `<button class="boton cerrar" data-a="volver">${t}</button>`;

export class UI {
  private raiz = document.getElementById('ui')!;
  private $ = <T extends HTMLElement>(s: string) => this.raiz.querySelector<T>(s)!;
  private etiqueta: HTMLElement;
  constructor(private a: Acciones, private p: Partida) {
    this.raiz.innerHTML = `
      <div id="consigna" class="nota fuera"><h2></h2><p></p><footer>Marta, JTP</footer></div>
      <div id="barra" hidden>
        <button class="boton" data-a="pista">Pista<kbd>H</kbd></button><button class="boton" data-a="cuaderno">${ICONO.cuaderno}Cuaderno<kbd>Tab</kbd></button><button class="boton" data-a="pausa">Pausa<kbd>Esc</kbd></button>
      </div>
      <div id="progreso" hidden></div><div id="ayuda" hidden></div><div id="etiqueta"></div><div id="avisos" aria-live="polite"></div><div id="capa"></div><div id="quiz" hidden></div>`;
    document.querySelector<HTMLLinkElement>('link[rel=icon]')!.href = 'data:image/svg+xml,' + encodeURIComponent(MASCOTA);
    this.etiqueta = this.$('#etiqueta');
    this.raiz.addEventListener('click', (e) => {
      const l = (e.target as HTMLElement).closest<HTMLElement>('[data-idioma]'); if (l) { cambiarIdioma(l.dataset.idioma as Idioma); return; }
      const im = (e.target as HTMLElement).closest<HTMLElement>('[data-imagen]'); if (im) { tocarImagen(this.p, im.dataset.imagen!, im.dataset.v!); this.a.sonar('papel'); this.a.opciones(); return; }
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-a]');
      if (b) { this.a.sonar('papel'); this.accion(b.dataset.a!, b.dataset.v); }
    });
    this.raiz.addEventListener('pointerover', (e) => { if ((e.target as HTMLElement).closest('button:not(:disabled)') && !(e.relatedTarget as HTMLElement | null)?.closest?.('button')) this.a.sonar('hover'); });
  }
  get marcoQuiz() { return this.$('#quiz'); }
  get abierta() { return !!this.$('#capa').querySelector('.panel:not(#fin):not(#inicio)'); }
  private capa(html: string) { this.$('#capa').innerHTML = html; }
  cerrar() { this.capa(''); }
  ocultar(si: boolean) { this.raiz.hidden = si; }
  /** Lo mismo que tocar el botón de volver del panel abierto. */
  volver() { this.$('#capa').querySelector<HTMLButtonElement>('.cerrar, [data-a="volver"]')?.click(); }
  private accion(a: string, v?: string) {
    switch (a) {
      case 'deposito': this.a.deposito(); break;
      case 'quiz': this.enMenu = false; this.a.quiz(); break;
      case 'pista': this.a.pista(); break;
      case 'cuaderno': this.cuaderno(); break;
      case 'pausa': this.pausa(); break;
      case 'niveles': this.niveles(); break;
      case 'elegir': if (this.elegido === +v!) this.accion('empezar'); else { this.elegido = +v!; this.niveles(`[data-a="elegir"][data-v="${v}"]`); } break;
      case 'empezar': this.cerrar(); if (this.elegido < 0) this.a.guardia(this.azar); else this.a.jugar(NIVELES[this.elegido]); break;
      case 'azar': { const [k, x] = JSON.parse(v!) as [keyof AlAzar, never]; this.azar[k] = x; this.a.opciones(); this.niveles(`[data-k="${k}"][aria-checked="true"]`); break; }
      case 'guardia': this.cerrar(); this.a.guardia(this.azar); break;
      case 'siguiente': this.cerrar(); this.a.siguiente(); break;
      case 'reiniciar': this.cerrar(); this.a.reiniciar(); break;
      case 'menu': this.cerrar(); this.a.menu(); break;
      case 'ajustes': this.ajustes(); break;
      case 'creditos': this.creditos(); break;
      case 'seguir': this.cerrar(); break;
      case 'volver': { const p = this.vuelveA; this.vuelveA = ''; this.cerrar(); if (this.mirando) this.maniqui(...this.mirando); else if (this.enMenu) this.inicio(); else if (p) this.accion(p); break; }
      case 'mq': this.a.maniqui(v as 'antes'); break;
      case 'borrar': if (confirm('¿Borrar todo el progreso?')) this.a.borrar(); break;
    }
  }
  private enMenu = true;
  /** Panel desde el que se abrió otro, para volver ahí y no a la mesa. */
  private vuelveA: '' | 'pausa' = '';
  /** Práctico marcado en el selector; -1 es al azar. */
  private elegido = 0;
  private get azar() { return (this.p.azar ??= { ...AL_AZAR }); }
  private cajon: Modo = 'historia';
  /** El menú: los cajones del mueble para jugar y, arriba, las cosas para tocar. El elegido se entreabre o se levanta. */
  inicio() {
    this.enMenu = true; this.mirando = undefined; this.senalada = null; this.juego(false);
    const mesa = NIVELES.filter((n) => this.p.notas[n.id] > 0).length, dep = TURNOS.filter((t) => t.id in (this.p.deposito?.turnos ?? {})).length, q = this.p.quiz ? deMemoria(this.p.quiz) : 0;
    const op: [Modo, string, string, string, string][] = [
      ['ajustes', 'ajustes', 'Ajustes', '', ''],
      ['historia', 'deposito', 'Jugar modo historia', 'Niveles por secciones, para ordenar', dep ? `${dep} de ${TURNOS.length} turnos` : ''],
      ['creditos', 'creditos', 'Créditos', '', ''],
      ['quiz', 'quiz', 'Quiz', this.p.quiz?.seg === 0 ? 'Sin reloj: escribí el nombre de cada pieza' : 'Contra reloj: escribí el nombre de cada pieza', q ? `${q} de ${ENTRADAS.length} de memoria` : ''],
      ['categorizar', 'niveles', 'Categorizar', 'Piezas en una mesa, para separarlas por categoría', mesa ? `${mesa} de ${NIVELES.length} prácticos` : ''],
    ];
    this.capa(`<div class="panel" id="inicio">${LOGO}<nav class="cajones" aria-label="Modos de juego">${op.map(([k, a, t, x, n]) => `<button data-cajon="${k}" data-ir="${a}" aria-label="${[t, x, n].filter(Boolean).join('. ')}"></button>`).join('')}</nav><nav class="cosas" aria-label="Arriba del mueble">${FILAS[0].map((k) => `<button data-cosa="${k}" aria-label="${COSAS[k]}"></button>`).join('')}</nav><div class="idioma">${selectorIdioma()}</div></div>`);
    // lo que se lee está escrito en el papel de cada cajón: estos botones no se ven, son para el teclado y los lectores de pantalla
    this.a.rotular(Object.fromEntries(op.map(([k, , titulo, que, va]) => [k, { titulo, que, va }])));
    const o = this.$('.cosas');
    for (const [ev, si] of [['pointerover', true], ['focusin', true], ['pointerout', false], ['focusout', false]] as const) o.addEventListener(ev, (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-cosa]'); if (b) this.senalar(si ? (b.dataset.cosa as Objeto) : null); });
    o.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-cosa]'); if (b) this.tocarCosa(b.dataset.cosa as Objeto); });
    const c = this.$('.cajones');
    c.addEventListener('pointerover', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-cajon]'); if (b) this.marcar(b.dataset.cajon as Modo); });
    c.addEventListener('focusin', (e) => this.marcar((e.target as HTMLElement).dataset.cajon as Modo));
    c.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-cajon]'); if (b) this.entrar(b.dataset.cajon as Modo); });
    this.marcar(this.cajon, true);
  }
  private senalada: Objeto | null = null;
  /** Levanta una de las cosas de arriba del mueble y enciende su nombre. */
  senalar(id: Objeto | null) {
    if (id === this.senalada || !this.menuALaVista) return;
    this.senalada = id; this.raiz.querySelectorAll<HTMLElement>('[data-cosa]').forEach((b) => b.classList.toggle('si', b.dataset.cosa === id)); this.a.objeto(id); if (id) this.a.sonar('hover');
  }
  tocarCosa(id: Objeto) { this.a.tocar(id); if (id === 'cuaderno') { this.a.sonar('papel'); this.cuaderno(); } }
  get menuALaVista() { return !!this.raiz.querySelector('#inicio'); }
  marcar(k: Modo, callado = false) {
    if (!this.menuALaVista || this.yendo) return;
    this.cajon = k; this.raiz.querySelectorAll<HTMLElement>('[data-cajon]').forEach((b) => b.classList.toggle('si', b.dataset.cajon === k)); this.a.cajon(k, false, callado);
  }
  private yendo = false;
  /** El cajón termina de abrirse antes de cambiar de modo. */
  entrar(k: Modo) {
    const b = this.raiz.querySelector<HTMLElement>(`[data-cajon="${k}"]`); if (!b || this.yendo) return;
    this.marcar(k); this.yendo = true; this.a.cajon(k, true); this.$('#inicio').classList.add('yendo');
    setTimeout(() => { this.yendo = false; if (b.dataset.ir === 'quiz') this.cerrar(); this.accion(b.dataset.ir!); }, 420);
  }
  /** Flechas y Enter en el menú. */
  teclaMenu(k: string): boolean {
    if (!this.menuALaVista) return false;
    if (/^arrow/.test(k)) {
      const boton = (id: string) => this.raiz.querySelector<HTMLElement>(`[data-cajon="${id}"], [data-cosa="${id}"]`)!, foco = document.activeElement as HTMLElement | null, de = foco?.dataset?.cosa ?? this.cajon, f = FILAS.findIndex((l) => (l as string[]).includes(de)), l = FILAS[f] as string[];
      if (foco?.closest('.idioma')) return false;
      if (k === 'arrowleft' || k === 'arrowright') { boton(l[(l.indexOf(de) + (k === 'arrowright' ? 1 : l.length - 1)) % l.length]).focus(); return true; }
      // hacia arriba y abajo, a lo que esté más cerca
      const otra = FILAS[f + (k === 'arrowdown' ? 1 : -1)] as string[] | undefined, medio = (id: string) => { const r = boton(id).getBoundingClientRect(); return r.x + r.width / 2; };
      if (otra) boton([...otra].sort((a, b) => Math.abs(medio(a) - medio(de)) - Math.abs(medio(b) - medio(de)))[0]).focus();
      return true;
    }
    if (k === 'enter' && !(document.activeElement instanceof HTMLButtonElement)) { this.entrar(this.cajon); return true; }
    return false;
  }
  /** Pone cada etiqueta justo sobre el cartel de su cajón. La letra sale del alto del cartel, así que entra en cualquier ventana. */
  ubicarCajones(l: { x: number; y: number; w: number; h: number }[]) {
    this.raiz.querySelectorAll<HTMLElement>('[data-cajon]').forEach((b, i) => { const c = l[i]; if (!c) return; b.style.width = c.w + 'px'; b.style.height = c.h + 'px'; b.style.transform = `translate(${c.x}px, ${c.y}px)`; });
  }
  /** El logo va adentro del pizarrón: entre su marco de arriba (o el borde de la ventana, si no se ve) y lo más alto que tiene debajo. */
  ubicarLogo(techo: number, piso: number, ancho: number) {
    const l = this.raiz.querySelector<SVGElement>('#inicio .logo'); if (!l) return;
    const t = Math.max(10, techo), w = Math.min(ancho, ((piso - t - 4) * 1210) / 460), h = (w * 460) / 1210; l.style.width = w + 'px'; l.style.marginLeft = -w / 2 + 'px'; l.style.top = t + (piso - t - h) * 0.42 + 'px';
  }
  /** Mientras el mueble sube y la cámara se acomoda, los carteles esperan: si no, se los ve correr por la pantalla. */
  llegando(si: boolean) { this.raiz.querySelector('#inicio')?.classList.toggle('llegando', si); }
  ubicarCosas(l: { x: number; y: number }[]) {
    const z = +document.documentElement.style.getPropertyValue('--esc') || 1;
    this.raiz.querySelectorAll<HTMLElement>('[data-cosa]').forEach((b, i) => { b.style.transform = `translate(${l[i].x / z}px, ${l[i].y / z}px) translate(-50%, -50%)`; });
  }
  private mirando?: [Pick<DatosPieza, 'nombre' | 'latin'> | null, number];
  /** La vista del maniquí: qué pieza es, para pasar a la de al lado y para leerla. */
  maniqui(d: Pick<DatosPieza, 'nombre' | 'latin'> | null, n: number) {
    this.mirando = [d, n];
    if (this.abierta) return;
    let e = this.raiz.querySelector<HTMLElement>('#maniqui');
    if (!e) {
      this.capa(`<div id="maniqui"><button class="boton cerrar" data-a="mq" data-v="salir">${ICONO.volver}Volver<kbd>Esc</kbd></button><div class="mq-pie"><button class="boton" data-a="mq" data-v="antes" aria-label="Pieza anterior">${ICONO.izquierda}</button><div class="mq-dato" aria-live="polite"></div><button class="boton" data-a="mq" data-v="sigue" aria-label="Pieza siguiente">${ICONO.derecha}</button><button class="boton fuerte" data-a="mq" data-v="leer">${ICONO.cuaderno}Leer en el cuaderno</button></div></div>`);
      e = this.$('#maniqui');
    }
    e.querySelector('.mq-dato')!.innerHTML = d ? `<b>${esc(d.nombre)}</b><i class="latin" lang="la">${esc(d.latin)}</i>` : `<b>Modelo anatómico</b><small>Arrastrá para girarlo. Tocá una de sus ${n} piezas para leerla.</small>`;
    e.querySelector<HTMLButtonElement>('[data-v="leer"]')!.disabled = !d;
  }
  /** Cuántas piezas ya están en un cajón cerrado. */
  progreso(n: number, total: number) { const t = `<b>${n}</b> de ${total} guardadas`, e = this.$('#progreso'); if (e.innerHTML !== t) e.innerHTML = t; }
  juego(si: boolean) { this.$('#progreso').hidden = !si; this.$('#barra').hidden = !si; this.$('#ayuda').hidden = !si; if (si) this.enMenu = false; else { this.$('#consigna').classList.add('fuera'); this.$('#avisos').innerHTML = ''; this.nombre(null); } }
  consigna(n: Nivel) {
    this.$('#consigna h2').textContent = n.titulo; this.$('#consigna p').textContent = n.consigna;
    this.$('#consigna').classList.remove('fuera');
  }
  esconderConsigna() { this.$('#consigna').classList.add('fuera'); }
  ayuda(html: string) { const e = this.$('#ayuda'); if (e.innerHTML !== html) e.innerHTML = html; }
  nombre(t: string | null, x = 0, y = 0, latin = '') {
    this.etiqueta.classList.toggle('si', !!t); const z = +document.documentElement.style.getPropertyValue('--esc') || 1;
    if (t) { if (this.etiqueta.textContent !== t + latin) { this.etiqueta.textContent = t; if (latin) { const i = document.createElement('i'); i.className = 'latin'; i.lang = 'la'; i.textContent = latin; this.etiqueta.append(i); } } this.etiqueta.style.transform = `translate(${Math.min(innerWidth / z - 230, x / z + 18)}px, ${Math.max(8, y / z - 42)}px)`; }
  }
  aviso(t: string, tipo: 'mal' | 'bien' | 'pista', seg = 5) {
    const c = this.$('#avisos'), d = document.createElement('div');
    while (c.children.length > 2) c.firstElementChild!.remove();
    d.className = 'nota aviso ' + tipo; d.innerHTML = `${ICONO[tipo]}<span>${esc(t)}</span>`; c.append(d);
    setTimeout(() => { d.classList.add('va'); setTimeout(() => d.remove(), 320); }, seg * 1000);
  }
  examen(d: DatosPieza | null, oculto = false) {
    this.$('#capa').querySelector('#examen')?.remove();
    if (!d) return;
    const e = document.createElement('div'); e.id = 'examen';
    e.innerHTML = `<h3>${oculto ? '¿Qué pieza es?' : esc(d.nombre)}</h3>${oculto ? '' : `<i class="latin" lang="la">${esc(d.latin)}</i>`}<p>${esc(d.pistas[0])}</p><p class="teclas">Arrastrá para girarla. Clic afuera o Esc para dejarla.</p>`;
    this.$('#capa').append(e);
  }
  /** El selector: la lista de prácticos a la izquierda y, a la derecha, el elegido con todo lo que trae. */
  niveles(foco = '') {
    if (!foco) { const i = NIVELES.findIndex((n) => !(this.p.notas[n.id] > 0)); this.elegido = i < 0 ? 0 : i; }
    const notas = this.p.notas, proximo = NIVELES.findIndex((n) => !(notas[n.id] > 0)), z = this.azar, e = this.elegido, n = NIVELES[e], arriba = foco ? this.raiz.querySelector('.nv-lista')?.scrollTop ?? 0 : 0;
    const opta = <K extends keyof AlAzar>(k: K, nombre: string, ops: [AlAzar[K], string][]) => `<div class="ajuste ancho"><span>${nombre}</span><div class="opta" role="radiogroup" aria-label="${nombre}">${ops.map(([v, t]) => `<button role="radio" aria-checked="${z[k] === v}" data-a="azar" data-k="${k}" data-v='${JSON.stringify([k, v])}'>${t}</button>`).join('')}</div></div>`;
    const NOMBRES = { region: 'Región', forma: 'Forma', cavidad: 'Cavidad', sistema: 'Sistema' };
    const boton = (i: number, marca: string, t: string, x: string) => `<li><button data-a="elegir" data-v="${i}" aria-pressed="${i === e}" class="${i === proximo ? 'proximo' : ''}"><b>${marca}</b><span>${t}</span>${x}</button></li>`;
    const detalle = n ? `<h3>${esc(n.titulo)}</h3><p class="nv-consigna">${esc(n.consigna)}</p>
        <h4>${n.cajones.length} cajones</h4><ul class="nv-cajones">${n.cajones.map((c) => `<li>${esc(c.rotulo)}</li>`).join('')}</ul>
        <h4>${n.piezas.length} piezas${n.sinNombres ? ', sin los nombres a la vista' : ''}</h4><div class="nv-piezas">${n.piezas.map((id) => `<img src="${this.a.foto(id)}" alt="${n.sinNombres ? 'Pieza' : esc(PIEZA.get(id)!.nombre)}">`).join('')}</div>
        <p class="nv-nota">${notas[n.id] > 0 ? `Tu mejor nota: <em class="calif">${num(notas[n.id])}</em>` : n.premio ? 'Al terminarlo ganás algo para decorar el depósito.' : 'Todavía sin nota.'}</p>`
      : `<h3>Al azar</h3><p class="nv-consigna">Piezas y cajones distintos cada vez, de todo el cuaderno. Elegí cómo querés que venga.</p>
        ${opta('criterio', 'Se ordena por', [['', 'Sorpresa'], ...CRITERIOS.map((c) => [c, NOMBRES[c]] as [AlAzar['criterio'], string])])}${opta('cantidad', 'Piezas', [[8, '8'], [12, '12'], [16, '16']])}${opta('sinNombres', 'Nombres', [[false, 'Se ven'], [true, 'No se ven']])}
        <p class="nv-nota">${this.p.guardias ? `Ya hiciste ${this.p.guardias}.` : 'No suma nota: es para practicar.'}</p>`;
    this.capa(`<div class="panel velo${foco ? ' repinta' : ''}" id="niveles"><div class="hoja"><header><h2>Categorizar</h2><p>${NIVELES.filter((x) => notas[x.id] > 0).length} de ${NIVELES.length} prácticos aprobados</p></header>
      <ol class="nv-lista">${NIVELES.map((x, i) => boton(i, String(i + 1), esc(x.titulo), notas[x.id] > 0 ? `<em class="calif">${num(notas[x.id])}</em>` : '')).join('')}${boton(-1, ICONO.dado, 'Al azar', '')}</ol>
      <section class="nv-detalle" aria-live="polite">${detalle}</section>
      <footer><button class="boton cerrar" data-a="${this.enMenu ? 'volver' : 'menu'}">${ICONO.volver}Volver al menú</button><button class="boton fuerte" data-a="empezar">Empezar</button></footer></div></div>`);
    this.$('.nv-lista').scrollTop = arriba; this.$(foco || '[data-a="empezar"]').focus({ preventScroll: true });
  }
  /** Con `id`, abierto en esa ficha. */
  cuaderno(id?: string) {
    this.guardarVuelta();
    this.capa(`<div class="panel velo" id="cuaderno"><div class="hoja con-cuaderno"><header><h2>Cuaderno</h2><p>Ya guardaste bien ${sabidas(this.p.fichas)} de ${ENTRADAS.length}</p>${VOLVER(this.enMenu || this.vuelveA ? 'Volver<kbd>Esc</kbd>' : 'Cerrar<kbd>Tab</kbd>')}</header><div></div></div></div>`);
    montarCuaderno(this.$('.con-cuaderno > div'), { foto: (i) => this.a.foto(i), guardadas: this.p.fichas, id, sonar: () => this.a.sonar('papel') });
  }
  private guardarVuelta() { this.vuelveA = this.raiz.querySelector('#pausa') ? 'pausa' : ''; }
  get enCuaderno() { return !!this.raiz.querySelector('#cuaderno') && !this.enMenu && !this.vuelveA; }
  pausa() {
    const b = (a: string, t: string) => `<button class="boton" data-a="${a}">${t}</button>`;
    this.capa(`<div class="panel velo" id="pausa"><div class="hoja"><header><h2>Pausa</h2></header><div class="apilado"><button class="boton fuerte cerrar" data-a="seguir">Seguir jugando<kbd>Esc</kbd></button>${b('reiniciar', 'Desordenar de nuevo')}${b('niveles', 'Elegir otro práctico')}${b('menu', `${ICONO.volver}Volver al menú principal`)}</div>
      <div class="apilado">${b('cuaderno', `${ICONO.cuaderno}Abrir cuaderno`)}${b('ajustes', `${ICONO.ajustes}Ajustes`)}</div></div></div>`);
    this.$('[data-a="seguir"]').focus({ preventScroll: true });
  }
  private ajustes() {
    this.guardarVuelta(); const p = this.p;
    this.capa(`<div class="panel velo" id="opciones"><div class="hoja ventana-ajustes"><header><h2>Ajustes</h2>${VOLVER('Listo<kbd>Esc</kbd>')}</header>${comunes(p)}
      ${this.enMenu ? `<h3>Idioma</h3><div class="ajuste ancho"><span>Español o inglés</span>${selectorIdioma()}</div>` : ''}<h3>Partida</h3><div class="ajuste ancho"><span>Notas, fichas, récords y logros</span><button class="boton" data-a="borrar">Borrar progreso</button></div></div></div>`);
    this.$('#opciones').addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.dataset.o) { p[t.dataset.o as 'efectos' | 'musica'] = +t.value; t.parentElement!.querySelector('output')!.textContent = Math.round(+t.value * 100) + '%'; } this.a.opciones(); });
  }
  private creditos() { this.capa(`<div class="panel velo" id="creditos"><div class="hoja ventana-creditos"><header><h2>Créditos</h2>${VOLVER('Volver<kbd>Esc</kbd>')}</header>${creditos()}</div></div>`); }
  fin(n: Nivel, nota: number, errores: number, pistas: number, fotos: [string, string], nuevo: boolean, hayMas: boolean) {
    const frase = errores === 0 && pistas === 0 ? 'Impecable. ¿Seguro que no sos docente?' : errores < 3 ? 'Muy bien. Ya se puede caminar por acá.' : 'Quedó ordenado, que es lo que importa. Repasá las fichas.';
    this.esconderConsigna();
    this.capa(`<div class="panel" id="fin"><div class="hoja"><div class="sello">${nota}<small>${veredicto(nota).toUpperCase()}</small></div><h2>${esc(n.titulo)}</h2><p>${frase}</p>
      <div class="fotos"><figure><img src="${fotos[0]}" alt="La mesa revuelta">Antes</figure><figure><img src="${fotos[1]}" alt="La mesa ordenada">Después</figure></div>
      <p>${errores === 0 ? 'Sin errores' : errores === 1 ? '1 pieza equivocada' : `${errores} piezas equivocadas`}, ${pistas === 0 ? 'sin pistas' : pistas === 1 ? '1 pista' : `${pistas} pistas`}.</p>
      ${nuevo && n.premio ? `<p class="premio">Para el depósito: ${NOMBRE_PREMIO[n.premio]}.</p>` : ''}
      <div class="fila"><button class="boton fuerte" data-a="${hayMas ? 'siguiente' : 'guardia'}">${hayMas ? 'Siguiente' : n.id === 'guardia' ? 'Otro al azar' : 'Uno al azar'}</button><button class="boton" data-a="reiniciar">Repetir</button><button class="boton" data-a="niveles">Elegir práctico</button><button class="boton" data-a="menu">Volver al menú</button></div></div></div>`);
  }
}
