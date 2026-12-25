// Interfaz del modo Depósito: mira, brazos, avisos y paneles. Comparte estilos, cuaderno y opciones con la Mesa.
import '../../interfaz/estilo.css';
import './hud.css';
import { PIEZAS, sinLado } from '../../contenido/piezas';
import { ENTRADAS, montarCuaderno, sabidas, type OpcionesCuaderno } from '../../interfaz/cuaderno';
import { ICONO } from '../../interfaz/iconos';
import type { OpcionesImagen } from '../../escena/imagen';
import { barra, comunes, tocarImagen } from '../../interfaz/ventanas';
import { veredicto } from '../../reglas/clasificar';
import { NOMBRE_NIVEL, PRESETS, type Meta, type Preset } from '../ajustes';
import { MEJORAS, muebleDe, SALAS, salaPara, TURNOS } from '../contenido';
import { LOGRO, LOGROS } from '../logros';
import { dibujoHallazgo, panelHallazgo } from './hallazgos';
import type { DefRastro, DefSala, PartidaDeposito, Resultado, TipoMira } from '../tipos';
import * as armar from './armar';
import { esc, miles, num } from './armar';
import { donde, planta } from './planta';
import type { Resumen } from '../base/carteles';
import type { AccionBase, EstadoBase } from '../base/tipos';

export interface OpcionesHud { efectos: number; musica: number; alta: boolean; imagen?: OpcionesImagen; sensibilidad: number; fichas: string[] }
export interface Tecla { tecla: string; texto: string }
/** Lo que el juego hace cuando se toca algo en los paneles. */
export interface AccionesHud {
  repetir(): void;
  /** Se cerró un panel chico: el juego recupera el mouse. */
  seguir(): void;
  salir(): void; /** A la sala de ayudantes, donde se eligen turnos. */ base(): void; opciones(): void; guardar(): void; tutorial(): void;
  foto(id: string): string; sonar(que: 'papel' | 'hover' | 'toca'): void;
  /** Cambia algo de la partida desde la planilla. */ elegir(x: AccionBase): void; /** Abre la planilla. */ armar(): void; /** Entra a jugar lo elegido. */ empezar(): void;
}
interface EnMano { id: string; nombre: string; latin: string }
type Deslizable = 'efectos' | 'musica' | 'sensibilidad';
type Panel = '' | 'rastro' | 'resultado' | 'confirmar' | 'pausa' | 'cuaderno' | 'plano' | 'logros' | 'bienvenida' | 'ajustes' | 'armar';

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Paneles que vuelven a donde se abrieron. */
const CON_VUELTA: Panel[] = ['cuaderno', 'plano', 'logros', 'ajustes'];
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const PUNTO = '<circle r="2.2" class="lleno"/>', ANILLO = '<circle r="8.5"/><circle r="2" class="lleno"/>', LLENO = '<circle r="9.5"/><path d="M-6.5 6.5L6.5 -6.5"/>';
const trazo = (cuerpo: string) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${cuerpo}</svg>`;
/** El botón izquierdo del mouse: hace lo mismo que la E. */
const RATON = '<svg class="raton" viewBox="0 0 14 20" aria-label="o clic" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M1 8V7a6 6 0 0 1 6-6v7z" fill="currentColor"/><rect x="1" y="1" width="12" height="18" rx="6"/><path d="M1 8h12M7 1v7"/></svg>';
/** Lo que va a pasar, dibujado: se entiende sin leer. */
const ICONOS: Partial<Record<TipoMira, string>> = {
  agarrar: trazo('<path d="M7 13.500V6.500a1.500 1.500 0 0 1 3 0V11M10 10.500v-6a1.500 1.500 0 0 1 3 0v6M13 10.500v-5a1.500 1.500 0 0 1 3 0V12M16 11V8a1.500 1.500 0 0 1 3 0v6.500c0 4-2.500 6.500-6 6.500-3 0-4.700-1.300-6.200-3.700L4 12.700c-.8-1.400 1.100-2.600 2.100-1.300z"/>'),
  sacar: trazo('<path d="M12 14V3M7.500 7.500L12 3l4.500 4.500M3.500 13v7h17v-7"/>'),
  guardar: trazo('<path d="M12 3v11M7.500 9.500L12 14l4.500-4.500M3.500 13v7h17v-7"/>'),
  cargar: trazo('<path d="M13 2v6M10.500 5.700L13 8.200l2.500-2.500M3 7h2.500l1.700 8.500h11L20 10"/><circle cx="9" cy="19.500" r="1.500"/><circle cx="16.500" cy="19.500" r="1.500"/>'),
  abrir: trazo('<path d="M4 3.500h16v6H4zM10 6.500h4M3 13.500h18v4H3zM12 17.500V22M9.500 19.800L12 22.300l2.500-2.500"/>'),
  cerrar: trazo('<path d="M4 3.500h16v6H4zM10 6.500h4M4 15.500h16v5H4zM12 15v-5M9.700 12L12 9.700l2.300 2.300"/>'),
  empujar: trazo('<path d="M3 5h2.500l2 9.500h10.500l2-6.500"/><circle cx="9" cy="18.500" r="1.500"/><circle cx="16.500" cy="18.500" r="1.500"/><path d="M10.500 9.500h5M13.500 7.500l2 2-2 2"/>'),
  estacionar: trazo('<path d="M3 5h2.500l2 9.500h10.500l2-6.500"/><circle cx="9" cy="18.500" r="1.500"/><circle cx="16.500" cy="18.500" r="1.500"/><path d="M3 22h18"/>'),
  ver: trazo('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>'),
  tocar: trazo('<path d="M10 14V5.500a1.600 1.600 0 0 1 3.200 0V11l4.300.900c1.300.300 2 1.300 1.800 2.600l-.8 4c-.3 1.500-1.300 2.500-2.800 2.500h-3.200c-1.200 0-2.100-.4-2.800-1.400L6 15.200c-.8-1.200.9-2.600 2-1.500zM6 6.500a5.500 5.500 0 0 1 1.800-3.300M17.300 6.500a5.500 5.500 0 0 0-1.800-3.300"/>'),
  firmar: trazo('<path d="M4 20l1-4.500L16 4.500l3.500 3.500-11 11zM13.500 7l3.500 3.500M13 20.500h7"/>'),
  elegir: trazo('<circle cx="12" cy="12" r="8.500"/><path d="M8 12.300l2.800 2.700 5.200-5.600"/>'),
  comprar: trazo('<path d="M3.500 12.500V4.500h8l9 9-8 8z"/><circle cx="8" cy="9" r="1.500"/>'),
  salir: trazo('<path d="M13 4H5v16h8M10 12h10M16.500 8.500L20 12l-3.500 3.500"/>'),
  lleno: trazo('<circle cx="12" cy="12" r="8.500"/><path d="M6.200 17.800L17.800 6.200"/>'),
};

/** Dibujos de línea de lo que se olvidan, sobre una caja de 64. */

export class HudDeposito {
  private raiz = document.createElement('div');
  private $ = <T extends Element = HTMLElement>(s: string) => this.raiz.querySelector(s) as unknown as T;
  private juego: HTMLElement; private capa: HTMLElement;
  private panel: Panel = '';
  private abiertoEn = 0;
  private fotos = new Map<string, string>();
  private reloj?: number; private cuenta?: number; private fundido?: () => void; private fundidoEn?: number;
  private siConfirma?: () => void;
  private def?: DefSala; private flechaYo?: SVGElement; private claves: Record<string, string> = {};
  private mapaAbierto?: () => void;

  constructor(private a: AccionesHud, private partida: PartidaDeposito, private op: OpcionesHud) {
    document.getElementById('hud')?.remove();
    this.raiz.id = 'hud';
    this.raiz.innerHTML = `
      <div class="hd-juego" hidden>
        <div class="hd-mira" data-t="nada"><svg viewBox="-16 -16 32 32" aria-hidden="true"><g class="sombra"></g><g class="luz"></g></svg>
          <div class="hd-etiqueta" hidden></div></div>
        <p class="hd-resumen"></p>
        <div class="hd-arriba"><div class="hd-avance" hidden><span></span><i><b></b></i><span></span></div><p class="hd-marcador" hidden></p></div>
        <div class="nota hd-consigna fuera"><h2></h2><p></p><footer>Marta, JTP</footer></div>
        <div class="nota hd-paso" hidden aria-live="polite"></div>
        <div class="hd-avisos" aria-live="polite"></div>
        <div class="hd-mapita" hidden></div>
        <ul class="hd-teclas"></ul>
        <p class="hd-libre" hidden><span><b>Clic</b> para seguir</span></p>
        <div class="hd-abajo"><div class="hd-carga" hidden><div class="hd-carrito" hidden><p></p><ol></ol></div><p class="hd-activa"></p><div class="hd-barra"><p class="hd-cuaderno"><kbd>Tab</kbd>${ICONO.cuaderno}<span>Cuaderno</span></p><ol class="hd-fichas" aria-label="En los brazos"></ol></div></div></div>
      </div>
      <div class="hd-cine" hidden><p></p><h2></h2><small>Clic o cualquier tecla para saltar</small></div>
      <div class="hd-capa"></div>
      <div class="hd-telon" aria-live="polite"><p></p></div>`;
    document.body.append(this.raiz);
    this.juego = this.$('.hd-juego'); this.capa = this.$('.hd-capa');
    this.dibujarMira('nada');
    this.raiz.addEventListener('click', (e) => this.clic(e));
    this.raiz.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button:not(:disabled), input[type=checkbox]')) this.a.sonar('toca'); });
    this.raiz.addEventListener('input', (e) => this.ajustar(e.target as HTMLInputElement));
    this.raiz.addEventListener('pointerover', (e) => { if ((e.target as Element).closest('button:not(:disabled)') && !(e.relatedTarget as Element | null)?.closest?.('button')) this.a.sonar('hover'); });
    addEventListener('keydown', (e) => this.tecla(e), true);
  }

  get abierto() { return this.panel !== ''; }

  // ---------- lo del juego ----------
  jugando(si: boolean) { this.juego.hidden = !si; }
  /** En la sala de ayudantes no hay piezas ni plano: arriba se ve lo que está elegido. */
  enBase(si: boolean) { this.raiz.classList.toggle('en-base', si); if (si) { this.def = undefined; this.claves = {}; this.paso(null); this.teclas([]); this.mira('nada'); } }
  resumen(turno: string, sala: string, nivel: 0 | 1 | 2 | 3, puntos: number) { this.$('.hd-resumen').innerHTML = `<b>${esc(turno)}</b><span>${esc(sala)}</span><span>${NOMBRE_NIVEL[nivel]}</span><span>${armar.puntos(puntos)}</span>`; }
  libre(si: boolean) { this.$('.hd-libre').hidden = !si; }

  private dibujarMira(t: TipoMira) {
    this.$('.hd-mira').dataset.t = t;
    for (const g of this.raiz.querySelectorAll('.hd-mira g')) g.innerHTML = t === 'nada' ? PUNTO : t === 'lleno' ? LLENO : ANILLO;
  }
  /** Qué va a pasar con E o con clic, y con qué. */
  mira(tipo: TipoMira, verbo = '', nombre = '', latin = '', detalle = '') {
    if (!this.cambio('mira', `${tipo}|${verbo}|${nombre}|${latin}|${detalle}|${this.partida.carteles}`)) return;
    const era = this.$('.hd-mira').dataset.t; this.dibujarMira(tipo); if (era !== tipo && tipo !== 'nada') this.reanimar(this.$('.hd-mira svg'), 'aparece');
    const e = this.$('.hd-etiqueta'); e.hidden = !nombre && !verbo; e.dataset.t = tipo;
    e.innerHTML = (verbo ? `<p class="hd-verbo">${ICONOS[tipo] ?? ''}<b>${esc(verbo)}</b>${tipo === 'lleno' || this.partida.carteles === 'nunca' ? '' : `<kbd>E</kbd>${RATON}`}</p>` : '') + (nombre ? `<p class="hd-que">${esc(nombre)}${latin ? `<i class="latin" lang="la">${esc(latin)}</i>` : ''}${detalle ? `<small>${esc(detalle)}</small>` : ''}</p>` : '');
  }
  /** Se hizo algo con lo que se mira: la mira lo acusa. */
  toque() { this.reanimar(this.$('.hd-mira svg'), 'golpe'); }
  /** Las teclas que hacen falta ahora, en una esquina. */
  teclas(t: Tecla[]) {
    if (this.cambio('teclas', t.map((x) => x.tecla + x.texto).join())) this.$('.hd-teclas').innerHTML = t.map((x) => `<li><kbd>${esc(x.tecla)}</kbd>${esc(x.texto)}</li>`).join('');
  }
  /** true si cambió desde la última vez: así no se toca el DOM en cada cuadro. */
  private cambio(que: string, valor: string) { if (this.claves[que] === valor) return false; this.claves[que] = valor; return true; }

  private foto(id: string) {
    let u = this.fotos.get(id);
    if (u === undefined) this.fotos.set(id, (u = this.a.foto(id)));
    return u;
  }
  /** Un casillero por lugar: los vacíos también se pueden elegir. `activa` es -1 con la mano vacía. */
  carga(manos: (EnMano | null)[], activa: number, sinNombres: boolean) {
    if (!this.cambio('carga', `${manos.map((p) => p?.id).join()}|${activa}|${sinNombres}`)) return;
    this.$('.hd-carga').hidden = false;
    const lista = this.$('.hd-fichas'), a = manos[activa];
    while (lista.children.length > manos.length) lista.lastElementChild!.remove();
    while (lista.children.length < manos.length) lista.append(document.createElement('li'));
    [...lista.children].forEach((li, i) => {
      const p = manos[i], id = p ? p.id + (sinNombres ? '?' : '') : '', e = li as HTMLElement;
      if (e.dataset.id !== id || !e.firstChild) { if (p && e.firstChild) this.reanimar(e, 'entra'); e.dataset.id = id; e.innerHTML = `<b>${(i + 1) % 10}</b>${p ? `<img src="${this.foto(p.id)}" alt="${sinNombres ? 'Pieza' : esc(p.nombre)}">` : ''}`; }
      e.classList.toggle('hueco', !p); e.classList.toggle('activa', i === activa);
    });
    const t = this.$('.hd-activa'); t.classList.toggle('vacia', !a); if (this.cambio('nombre', `${a?.id}|${activa}`)) this.reanimar(t, 'cambia');
    t.innerHTML = a ? (sinNombres ? 'Pieza en la mano' : `${esc(a.nombre)}<i class="latin" lang="la">${esc(a.latin)}</i>`) : manos.some(Boolean) ? 'Mano vacía' : '';
  }
  /** Lo que hay arriba del carrito, casillero por casillero. */
  carrito(cosas: (string | null)[], empuja: boolean) {
    if (!this.cambio('carrito', cosas.join() + empuja)) return;
    const c = this.$('.hd-carrito'), n = cosas.filter(Boolean).length, por = Math.ceil(cosas.length / 2);
    c.classList.toggle('tope', n >= cosas.length); c.querySelector('p')!.innerHTML = `${ICONO.carrito}<span>${n >= cosas.length ? 'Lleno' : `<b>${n}</b> de ${cosas.length}`}</span>`;
    const l = c.querySelector<HTMLElement>('ol')!; l.style.gridTemplateColumns = `repeat(${por}, 31px)`; l.innerHTML = cosas.map((id) => `<li>${id ? `<img src="${this.foto(id)}" alt="">` : ''}</li>`).join('');
  }
  /** No entra nada más: la barra se sacude. */
  lleno() { this.reanimar(this.$('.hd-fichas'), 'sacude'); }
  private reanimar(e: Element, clase: string) { e.classList.remove(clase); void (e as HTMLElement).offsetWidth; e.classList.add(clase); }
  /** El carrito se ve en pantalla cuando se lo mira o se lo empuja. */
  verCarrito(si: boolean) { if (this.cambio('verCarrito', String(si))) this.$('.hd-carrito').hidden = !si; }

  avance(guardadas: number, total: number, cerrados: number, lugares: number) {
    const c = this.$('.hd-avance'), [a, b] = c.querySelectorAll('span'), barra = c.querySelector('b')!;
    c.hidden = false;
    const x = `<strong>${guardadas}</strong> de ${total} piezas`, y = `<strong>${cerrados}</strong> de ${lugares} lugares`;
    for (const [e, t] of [[a, x], [b, y]] as const) if (e.innerHTML !== t) { const habia = !!e.innerHTML; e.innerHTML = t; if (habia) this.reanimar(e, 'suma'); }
    const ancho = `${total ? Math.round((guardadas / total) * 100) : 0}%`;
    if (barra.style.width !== ancho) barra.style.width = ancho;
  }

  // ---------- mapita, reloj y primeros pasos ----------
  empezar(def: DefSala, mapita: boolean) {
    this.def = def; this.claves = {};
    const m = this.$('.hd-mapita'); m.hidden = !mapita; m.innerHTML = planta(def, { yo: true }); this.flechaYo = m.querySelector<SVGElement>('.yo') ?? undefined;
    this.$('.hd-marcador').hidden = true; this.paso(null);
  }
  yo(x: number, z: number, yaw: number) {
    if (this.partida.mapita && this.cambio('yo', `${x.toFixed(1)}|${z.toFixed(1)}|${yaw.toFixed(1)}`)) this.flechaYo?.setAttribute('transform', `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${((-yaw * 180) / Math.PI).toFixed(0)}) scale(1.35)`);
  }
  /** Los muebles que ya no necesitan nada se ven apagados. */
  muebles(faltan: number[]) {
    if (this.cambio('muebles', faltan.join())) this.$('.hd-mapita').querySelectorAll('.mueble').forEach((g, i) => g.classList.toggle('listo', !faltan[i]));
  }
  marcarMueble(id: string | null) {
    if (this.cambio('marca', id ?? '')) this.$('.hd-mapita').querySelectorAll<SVGElement>('.mueble').forEach((g) => g.classList.toggle('marca', g.dataset.mueble === id));
  }
  marcador(meta: Meta, valor: number, alFinal: boolean, racha: number) {
    const e = this.$('.hd-marcador'); if (meta === 'tranquilo') return;
    const x = meta === 'tiempo' ? `<strong>${reloj(Math.ceil(valor))}</strong>` : alFinal ? 'Los puntos se cuentan al firmar' : `<strong>${miles(valor)}</strong> puntos${racha > 2 ? `<em>${racha} seguidas</em>` : ''}`;
    if (!this.cambio('marcador', x)) return;
    e.hidden = false; e.innerHTML = x; e.classList.toggle('apuro', meta === 'tiempo' && valor < 20);
  }
  /** Lo que se acaba de ganar o perder, junto al marcador. */
  suma(texto: string, mal = false) {
    const e = document.createElement('i'); e.className = 'hd-suma' + (mal ? ' mal' : ''); e.textContent = texto; this.$('.hd-arriba').append(e); setTimeout(() => e.remove(), 1100);
  }
  paso(p: { n: number; de: number; titulo: string; texto: string; teclas: string[] } | null) {
    const c = this.$('.hd-paso'); c.hidden = !p; if (!p) { this.claves.paso = ''; return; }
    this.$('.hd-consigna').classList.add('fuera');
    if (!this.cambio('paso', p.n + p.texto)) return;
    c.innerHTML = `<small>Primeros pasos, ${p.n} de ${p.de}</small><h2>${esc(p.titulo)}</h2><p>${esc(p.texto)}</p><div>${p.teclas.map((t) => `<kbd>${t}</kbd>`).join('')}<span><kbd>T</kbd>saltar</span></div>`;
  }
  /** Cartel de la presentación, o null para sacarlo. */
  cine(sala: string | null, titulo = '') {
    const c = this.$('.hd-cine'); c.hidden = !sala; if (!sala) { this.claves.cine = ''; return; }
    if (!this.cambio('cine', sala + titulo)) return;
    c.querySelector('p')!.textContent = sala; const h = c.querySelector('h2')!; h.textContent = titulo; h.style.animation = 'none'; void h.offsetWidth; h.style.animation = '';
  }

  consigna(titulo: string, texto: string) {
    const c = this.$('.hd-consigna');
    c.querySelector('h2')!.textContent = titulo; c.querySelector('p')!.textContent = texto;
    c.classList.remove('fuera');
    clearTimeout(this.reloj);
    this.reloj = window.setTimeout(() => c.classList.add('fuera'), 9000);
  }

  aviso(texto: string, tipo: 'bien' | 'mal' | 'pista', segundos = 5) {
    const c = this.$('.hd-avisos'), d = document.createElement('div');
    while (c.children.length > 2) c.firstElementChild!.remove();
    d.className = 'nota aviso ' + tipo; d.innerHTML = `${ICONO[tipo]}<span>${esc(texto)}</span>`; c.append(d);
    setTimeout(() => { d.classList.add('va'); setTimeout(() => d.remove(), 320); }, segundos * 1000);
  }

  // ---------- paneles ----------
  private mostrar(panel: Exclude<Panel, ''>, rotulo: string, html: string, repinta = false) {
    clearInterval(this.cuenta);
    this.panel = panel; this.abiertoEn = performance.now();
    this.raiz.dataset.panel = panel;
    this.capa.innerHTML = `<div class="panel velo hd-p-${panel}${repinta ? ' repinta' : ''}" role="dialog" aria-modal="true" aria-label="${rotulo}">${html}</div>`;
    this.capa.querySelector<HTMLElement>('[data-foco]')?.focus({ preventScroll: true });
  }
  cerrar() {
    clearInterval(this.cuenta);
    // se va desvaneciendo, pero ya no molesta: el juego sigue en el mismo instante
    const p = this.capa.firstElementChild; if (p && !quieto()) { const g = p.cloneNode(true) as HTMLElement; g.classList.add('se-va'); g.removeAttribute('role'); g.setAttribute('aria-hidden', 'true'); g.inert = true; this.raiz.append(g); setTimeout(() => g.remove(), 150); }
    this.panel = ''; delete this.raiz.dataset.panel; this.siConfirma = undefined;
    this.capa.innerHTML = '';
  }
  /** Cierra un panel chico y avisa que se sigue jugando (así el juego recupera el mouse). */
  private volver() { this.cerrar(); this.a.seguir(); }

  /** Hallazgos levantados en esta sesión: su truco ya se ve aunque el turno no haya terminado. */
  private vistos = new Set<string>();
  /** `visto`: se mira de nuevo en la repisa de la sala de ayudantes. */
  rastro(r: DefRastro, visto = false) {
    this.vistos.add(r.id); this.mostrar('rastro', esc(r.titulo), panelHallazgo(r, (i) => this.foto(i), visto));
    this.a.sonar('papel');
  }

  bienvenida() { this.mostrar('bienvenida', '¿Cuánta anatomía sabés?', armar.bienvenida()); }
  logros() { this.guardarVuelta(); this.mostrar('logros', 'Logros', armar.logros(this.partida)); }

  /** El plano grande: qué guarda cada mueble, cuánto le falta y dónde estás. */
  plano(faltan: number[], yo: { x: number; z: number; yaw: number }) {
    const d = this.def!; this.guardarVuelta();
    this.mostrar('plano', 'Mapa de la sala', `<div class="hoja hd-mapa-sala"><header><h2>${esc(d.nombre)}</h2><button class="boton" data-a="volver" data-foco>Volver<kbd>M</kbd></button></header>
      <div class="hd-planta">${planta(d, { numeros: true, yo: true })}<p><i class="e"></i>Tu escritorio<i class="m"></i>Maniquí<i class="y"></i>Vos</p></div>
      <ol>${d.muebles.map((m, i) => `<li class="${faltan[i] ? '' : 'listo'}"><b>${i + 1}</b><div><h4>${esc(m.cartel)}</h4><p>${donde(m)[0].toUpperCase() + donde(m).slice(1)}. ${esc([...new Set(m.lugares.map((l) => sinLado(l.rotulo)))].join(', '))}.</p></div><em>${faltan[i] ? (faltan[i] === 1 ? 'falta 1' : `faltan ${faltan[i]}`) : 'completo'}</em></li>`).join('')}</ol></div>`);
    this.capa.querySelector('.yo')?.setAttribute('transform', `translate(${yo.x} ${yo.z}) rotate(${(-yo.yaw * 180) / Math.PI})`);
  }

  resultado(r: Resultado) {
    const p = this.partida, a = r.ajustes, mal = new Map<string, { e: Resultado['errores'][number]; n: number }>();
    for (const e of r.errores) { const k = `${e.id}|${e.estaba}`, x = mal.get(k); if (x) x.n++; else mal.set(k, { e, n: 1 }); }
    const lineas = [...mal.values()].map(({ e, n }) => `<li><b>${esc(e.nombre)}${n > 1 ? ` (${n})` : ''}</b>: ${e.estaba === 'Sin guardar' ? 'quedó sin guardar' : `estaba en ${esc(e.estaba)}`}, iba en ${esc(e.iba)}</li>`).join('');
    const frase = r.seAcabo ? 'Se acabó el tiempo. El turno no cuenta como terminado, pero lo que aprendiste sí.' : r.nivel === 0 ? 'Practicado. Cuando quieras nota, probá en fácil.' : !r.errores.length && !r.pistas && !r.rechazos ? 'Impecable. ¿Seguro que no sos docente?' : r.errores.length < 4 ? 'Muy bien. Ya se puede caminar por acá.' : 'Quedó guardado, que no es lo mismo que ordenado.';
    const alcanza = MEJORAS.find((m) => p.puntos >= (m.precios[p.mejoras[m.id] ?? 0] ?? Infinity)), sello = r.seAcabo ? '' : r.nivel === 0 ? `<div class="sello practicado">${ICONO.bien}<small>PRACTICADO</small></div>` : `<div class="sello">${num(r.nota)}<small>${veredicto(r.nota).toUpperCase()}</small></div>`;
    const filas: [string, string][] = [['En su lugar', `${r.guardadas} de ${r.total}`], ['Tiempo', reloj(r.segundos)], ['Mejor racha', `${r.rachaMax} seguidas`]]; if (r.rechazos) filas.push(['Rechazadas', String(r.rechazos)]); if (a.pistas !== 'no' && r.pistas) filas.push(['Pistas', a.pistas === 'libres' ? 'gratis' : String(r.pistas)]);
    const puntos = r.meta === 'tranquilo' ? '' : `<p class="hd-puntos">${r.record ? (r.antes === null ? 'Primera marca de este turno' : `Récord. El anterior era ${miles(r.antes)}`) : r.antes === null ? 'Sin marca todavía' : `Tu récord en este turno es ${miles(r.antes)}`}</p>`;
    const cuenta = r.detalle.map((x, i) => `<tr class="${x.suma ?? ''}${x.puntos < 0 ? ' resta' : ''}" style="--i:${i}"><th scope="row">${esc(x.que)}${x.como ? `<small>${esc(x.como)}</small>` : ''}</th><td>${x.suma ? '' : x.puntos < 0 ? '−' : '+'}${miles(Math.abs(x.puntos))}</td></tr>`).join('');
    this.mostrar('resultado', 'Resultado del turno', `<div class="hoja hd-planilla">${sello}
      <section><p class="hd-cab">Planilla de ayudantía, ${NOMBRE_NIVEL[r.nivel].toLowerCase()}</p><h2>${esc(r.turno.titulo)}</h2><p>${frase}</p>
        ${cuenta ? `<table class="hd-cuenta" aria-label="De dónde salieron los puntos"><tbody>${cuenta}</tbody></table>` : ''}
        <p class="hd-ganadas" aria-label="Ganaste ${armar.puntos(r.ganados)}">+<b>0</b><span>puntos<br>Tenés ${miles(p.puntos)} para canjear</span></p>${puntos}
        ${r.subio ? `<p class="hd-subio">Subiste a <b>${r.subio}</b></p>` : ''}
        ${alcanza ? `<p class="hd-alcanza">Ya te alcanza para «${esc(alcanza.nombre)}», en la sala de ayudantes.</p>` : ''}</section>
      <section><ul class="hd-cifras">${filas.map(([k, v]) => `<li><b>${v}</b>${k}</li>`).join('')}</ul>${r.logros.length ? `<h4>${r.logros.length > 1 ? 'Logros nuevos' : 'Logro nuevo'}</h4><ul class="hd-nuevos">${r.logros.map((i) => LOGRO.get(i)!).map((l) => `<li class="${l.dificil ? 'dificil' : ''}">${ICONO.bien}<span><b>${esc(l.nombre)}</b>${esc(l.texto)}</span></li>`).join('')}</ul>` : ''}
        <h4>Para repasar</h4>${lineas ? `<ul class="hd-errores" tabindex="0">${lineas}</ul>` : `<p class="hd-nada">${ICONO.bien}Nada fuera de lugar.</p>`}
        ${r.rastros.length ? `<h4>Encontraste</h4><ul class="hd-hallazgos">${r.rastros.map((x) => `<li>${dibujoHallazgo(x.tipo)}${esc(x.titulo)}</li>`).join('')}</ul>` : ''}
        ${r.abreSala ? `<p class="hd-abre">${ICONO.candado}<span>Te dieron la llave: se abrió <b>${esc(r.abreSala)}</b>.</span></p>` : ''}</section>
      <footer><button class="boton${r.seAcabo ? '' : ' fuerte'}" data-a="mapa" ${r.seAcabo ? '' : 'data-foco'}>Volver a la sala de ayudantes</button><button class="boton${r.seAcabo ? ' fuerte' : ''}" data-a="repetir" ${r.seAcabo ? 'data-foco' : ''}>Repetir el turno</button><button class="boton" data-a="logros">Logros, ${LOGROS.filter((l) => p.logros[l.id]).length} de ${LOGROS.length}</button>${armar.carrera(p.total)}</footer></div>`);
    this.contar(r.ganados); this.mapaAbierto = () => this.resultado(r);
  }
  /** Los puntos suben rápido y frenan al llegar. */
  private contar(total: number) {
    const b = this.$('.hd-ganadas b');
    if (quieto() || total <= 0) { b.textContent = miles(total); return; }
    const t0 = performance.now() + 500; let antes = 0;
    this.cuenta = window.setInterval(() => {
      const t = Math.min(1, Math.max(0, (performance.now() - t0) / 1300)), n = Math.round(total * (1 - (1 - t) ** 3)); if (n === antes) return;
      b.textContent = miles(n); if (Math.floor((n / total) * 14) !== Math.floor((antes / total) * 14)) this.a.sonar('hover'); antes = n;
      if (t >= 1) { clearInterval(this.cuenta); b.classList.add('salta'); }
    }, 33);
  }

  confirmar(texto: string, si: () => void) {
    this.siConfirma = si;
    this.mostrar('confirmar', 'Confirmar', `<div class="hoja hd-pregunta"><h2>¿Firmás así?</h2><p>${esc(texto)}</p><div class="fila"><button class="boton fuerte" data-a="seguir" data-foco>Todavía no</button><button class="boton" data-a="si">Firmar igual</button></div></div>`);
  }

  /** Antes de cruzar la puerta: qué se va a jugar. */
  entrar(r: Resumen) {
    this.mostrar('confirmar', 'Confirmar', `<div class="hoja hd-entrar"><figure><img src="./salas/${r.id}.webp" alt=""><figcaption>${esc(r.sala)}</figcaption></figure><div><h2>${esc(r.turno)}</h2><p class="como">${esc(r.como)}</p><p>${esc(r.consigna)}</p>
      <button class="boton fuerte" data-a="empezar" data-foco>Jugar</button><div class="fila"><button class="boton" data-a="armar">Cambiar la partida</button><button class="boton" data-a="seguir">Todavía no<kbd>Esc</kbd></button></div></div></div>`);
  }
  /** La planilla: todo lo que se elige en las paredes, junto. */
  armar(e: EstadoBase) {
    const repinta = this.panel === 'armar', foco = repinta ? (document.activeElement as HTMLElement | null)?.dataset : undefined, abiertas = !!this.capa.querySelector<HTMLDetailsElement>('.hd-finas')?.open, donde = ['.hd-niveles', '.hd-reglas'].map((s) => this.capa.querySelector(s)?.scrollTop ?? 0);
    this.mostrar('armar', 'Armar la partida', armar.planilla(e, abiertas), repinta); if (!repinta) return;
    ['.hd-niveles', '.hd-reglas'].forEach((s, i) => { this.$(s).scrollTop = donde[i]; });
    if (foco?.a) this.capa.querySelector<HTMLElement>(`[data-a="${foco.a}"]${foco.k ? `[data-k="${foco.k}"]` : ''}${foco.v !== undefined ? `[data-v="${CSS.escape(foco.v)}"]` : ''}`)?.focus({ preventScroll: true });
  }

  pausa() {
    if (this.panel && this.panel !== 'pausa' && this.panel !== 'ajustes') return; const enBase = this.raiz.classList.contains('en-base');
    const b = (a: string, t: string) => `<button class="boton" data-a="${a}">${t}</button>`;
    this.mostrar('pausa', 'Pausa', `<div class="hoja hd-menu"><header><h2>Pausa</h2></header>
      <div class="apilado"><button class="boton fuerte" data-a="seguir" data-foco>Seguir jugando<kbd>Esc</kbd></button>${enBase ? '' : b('mapa', 'Volver a la sala de ayudantes')}${b('salir', `${ICONO.volver}Volver al menú principal`)}</div>
      <div class="apilado">${b('cuaderno', `${ICONO.cuaderno}Abrir cuaderno`)}${b('ajustes', `${ICONO.ajustes}Ajustes`)}</div></div>`);
  }
  ajustes(repinta = false) {
    this.guardarVuelta(); const o = this.op, arriba = repinta ? this.capa.querySelector('.hoja')?.scrollTop ?? 0 : 0;
    this.mostrar('ajustes', 'Ajustes', `<div class="hoja ventana-ajustes"><header><h2>Ajustes</h2><button class="boton" data-a="volver" data-foco>Listo<kbd>Esc</kbd></button></header>
      ${comunes(o)}
      <h3>Depósito</h3>${barra('sensibilidad', 'Sensibilidad del mouse', o.sensibilidad, Math.min(0.3, o.sensibilidad), Math.max(2.5, o.sensibilidad))}
      <div class="ajuste ancho"><span>Carteles de teclas</span><div class="opta" role="radiogroup" aria-label="Carteles de teclas">${([['siempre', 'Siempre'], ['principio', 'Hasta aprenderlas'], ['nunca', 'Nunca']] as const).map(([v, t]) => `<button role="radio" aria-checked="${this.partida.carteles === v}" data-a="carteles" data-v="${v}">${t}</button>`).join('')}</div></div>
      <label class="ajuste"><span>Mapita en la esquina</span><input type="checkbox" data-o="mapita" ${this.partida.mapita ? 'checked' : ''}></label>
      ${this.vuelveA === 'pausa' ? `<div class="ajuste ancho"><span>${this.raiz.classList.contains('en-base') ? 'Recorrido de la sala' : 'Primeros pasos'}</span><button class="boton" data-a="tutorial">${this.raiz.classList.contains('en-base') ? 'Verlo de nuevo' : 'Repetirlos'}</button></div>` : ''}</div>`, repinta);
    this.capa.querySelector('.hoja')!.scrollTop = arriba;
  }

  /** Cuaderno, logros y plano se abren desde el juego o desde otro panel, y vuelven a donde estaban. */
  private guardarVuelta() { if (!['cuaderno', 'logros', 'plano', 'ajustes'].includes(this.panel)) this.vuelveA = this.panel; }
  private vuelveA: Panel = '';
  private regresar() {
    if (this.vuelveA === 'pausa') this.pausa(); else if (this.vuelveA === 'resultado') this.mapaAbierto?.(); else this.volver();
  }
  /** `buscar` deja encontrar la pieza que se tiene en la mano sin saber cuál es. */
  cuaderno(id?: string, buscar?: OpcionesCuaderno['buscar']) {
    this.guardarVuelta(); const aca = this.vuelveA === '' || this.vuelveA === 'pausa' ? this.def : undefined;
    this.mostrar('cuaderno', 'Cuaderno', `<div class="hoja con-cuaderno"><header><h2>Cuaderno</h2><p>Ya guardaste bien ${sabidas(this.op.fichas)} de ${ENTRADAS.length}</p><button class="boton" data-a="volver" data-foco>${this.vuelveA ? 'Volver<kbd>Esc</kbd>' : 'Cerrar<kbd>Tab</kbd>'}</button></header><div class="cu-aca"></div></div>`);
    montarCuaderno(this.$('.cu-aca'), { foto: (i) => this.foto(i), guardadas: this.op.fichas, id, buscar, trucos: (i) => TURNOS.flatMap((t) => t.rastros).filter((r) => (this.vistos.has(r.id) || this.partida.rastros.includes(r.id)) && r.piezas.includes(i)).map((r) => r.truco), deSala: aca && new Set(PIEZAS.filter((p) => muebleDe(aca.id, p.id)).map((p) => p.id)), sonar: () => this.a.sonar('papel'), donde: (ids) => this.dondeVa(ids, aca) });
  }
  /** En qué mueble va una pieza, con el plano de la sala. */
  private dondeVa(ids: string[], aca?: DefSala): string {
    const salas = [...SALAS].sort((a, b) => +(b.id === aca?.id) - +(a.id === aca?.id));
    for (const s of salas) {
      const m = muebleDe(s.id, ids[0]); if (!m) continue;
      const def = s.id === aca?.id ? aca : salaPara(s.id, this.partida.ajustes), q = def.muebles.find((x) => x.id === m.id)!;
      return `<div class="cu-lugar">${planta(def, { marca: m.id })}<p><b>${s.id === aca?.id ? 'En esta sala' : esc(s.nombre)}</b>Mueble «${esc(m.cartel)}», ${donde(q)}.${aca && s.id !== aca.id ? ' En la sala de ahora no hay.' : ''}</p></div>`;
    }
    return '';
  }

  telon(si: boolean, texto = ''): Promise<void> {
    const t = this.$('.hd-telon');
    this.fundido?.(); clearTimeout(this.fundidoEn);
    if (si || texto) t.querySelector('p')!.textContent = texto;
    void t.offsetWidth; t.classList.toggle('si', si);
    return new Promise((ok) => {
      this.fundido = ok;
      this.fundidoEn = window.setTimeout(ok, quieto() ? 20 : 620);
    });
  }

  // ---------- entradas ----------
  private clic(e: MouseEvent) {
    const im = (e.target as Element).closest<HTMLElement>('[data-imagen]'); if (im) { tocarImagen(this.op, im.dataset.imagen!, im.dataset.v!); this.a.sonar('toca'); this.a.opciones(); return; }
    const b = (e.target as Element).closest<HTMLElement>('[data-a]');
    // El papel encontrado se cierra con un clic en cualquier lado (salvo el mismo clic que lo abrió).
    if (this.panel === 'rastro' && b?.dataset.a !== 'ver-ficha') { if (performance.now() - this.abiertoEn > 200 || b) { this.a.sonar('papel'); this.volver(); } return; }
    // afuera de la hoja: cierra, como con Esc
    if (!b) { if ((e.target as Element).classList.contains('velo') && performance.now() - this.abiertoEn > 250 && ['pausa', 'confirmar', 'armar', ...CON_VUELTA].includes(this.panel)) { this.a.sonar('papel'); if (CON_VUELTA.includes(this.panel)) this.regresar(); else this.volver(); } return; }
    if (!['carteles', 'armar', 'turno', 'extra', 'libre', 'preset', 'ajuste'].includes(b.dataset.a!)) this.a.sonar('papel');
    this.accion(b.dataset.a!, b.dataset.v, b.dataset.k);
  }
  private accion(a: string, v?: string, k?: string) {
    const p = this.partida;
    switch (a) {
      case 'nivel-inicial': Object.assign(p.ajustes, PRESETS[v as Preset].ajustes); p.presentado = true; this.a.guardar(); this.cerrar(); this.a.base(); break;
      case 'cuaderno': this.cuaderno(); break;
      case 'ver-ficha': this.cuaderno(v); break;
      case 'ajustes': this.ajustes(); break;
      case 'logros': this.logros(); break;
      case 'volver': this.regresar(); break;
      case 'mapa': this.cerrar(); this.a.base(); break;
      case 'menu': case 'salir': this.cerrar(); this.a.salir(); break;
      case 'repetir': this.cerrar(); this.a.repetir(); break;
      case 'armar': this.a.sonar('papel'); this.a.armar(); break;
      case 'empezar': this.cerrar(); this.a.empezar(); break;
      case 'turno': case 'extra': case 'libre': case 'preset': case 'ajuste': this.a.elegir({ a, k, v: a === 'extra' || a === 'preset' ? v : JSON.parse(v!) } as AccionBase); break;
      case 'tutorial': this.volver(); this.a.tutorial(); break;
      case 'carteles': p.carteles = v as PartidaDeposito['carteles']; this.a.guardar(); this.ajustes(true); this.capa.querySelector<HTMLElement>(`[data-v="${v}"]`)?.focus(); break;
      case 'seguir': case 'dejar': this.volver(); break;
      case 'si': { const si = this.siConfirma; this.cerrar(); si?.(); break; }
    }
  }
  private ajustar(t: HTMLInputElement) {
    if (t.dataset.o === 'mapita') { this.partida.mapita = t.checked; this.$('.hd-mapita').hidden = !t.checked; this.a.guardar(); return; }
    const k = t.dataset.o as keyof OpcionesHud | undefined;
    if (!k) return;
    this.op[k as Deslizable] = +t.value; t.parentElement!.querySelector('output')!.textContent = `${Math.round(+t.value * 100)}%`;
    this.a.opciones();
  }
  private tecla(e: KeyboardEvent) {
    if (!this.raiz.isConnected) return;
    if (!this.panel) { if (!e.repeat) for (const k of this.raiz.querySelectorAll('.hd-teclas kbd')) if (k.textContent!.toLowerCase() === e.key.toLowerCase()) this.reanimar(k, 'elige'); return; }
    // las flechas pasan de una opción a la otra
    const op = (e.target as Element).closest?.('[role="radio"]'), va = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (op && va) { const g = [...op.parentElement!.querySelectorAll<HTMLElement>('[role="radio"]')], n = g[(g.indexOf(op as HTMLElement) + va + g.length) % g.length]; e.preventDefault(); e.stopImmediatePropagation(); this.a.sonar('toca'); n.click(); return; }
    const consumir = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (this.panel === 'bienvenida' && e.key === 'Escape') { consumir(); if (!e.repeat) this.accion('menu'); return; }
    if (e.key === 'Escape' || (this.panel === 'rastro' && e.code === 'KeyE')  || (this.panel === 'cuaderno' && !this.vuelveA && e.key === 'Tab' && !e.shiftKey) || (this.panel === 'plano' && e.code === 'KeyM')) {
      consumir();
      if (e.repeat) return;
      if (this.panel === 'resultado') this.accion('mapa');
      else if (['cuaderno', 'plano', 'logros', 'ajustes'].includes(this.panel)) this.regresar();
      else this.volver();
    } else if (e.key === 'Tab') {
      // El foco no se escapa del panel.
      const f = [...this.capa.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href], [tabindex]')];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement);
      consumir();
      f[(i + (e.shiftKey ? -1 : 1) + f.length + (i < 0 && e.shiftKey ? 1 : 0)) % f.length].focus();
    }
  }
}
