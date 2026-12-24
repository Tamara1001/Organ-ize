// Interfaz del modo Depósito: mira, brazos, avisos y paneles. Comparte estilos, cuaderno y opciones con la Mesa.
import '../../interfaz/estilo.css';
import './hud.css';
import { PIEZAS } from '../../contenido/piezas';
import { ENTRADAS, montarCuaderno, sabidas, type OpcionesCuaderno } from '../../interfaz/cuaderno';
import { ICONO } from '../../interfaz/iconos';
import { barra, comunes } from '../../interfaz/ventanas';
import { veredicto } from '../../reglas/clasificar';
import { NOMBRE_NIVEL, PRESETS, type Ajustes, type Meta, type Preset } from '../ajustes';
import { abierto, MEJORAS, muebleDe, SALAS, salaPara, TURNOS } from '../contenido';
import { LOGRO, LOGROS } from '../logros';
import type { DefRastro, DefSala, IdMejora, PartidaDeposito, Resultado, TipoMira, TipoRastro } from '../tipos';
import * as armar from './armar';
import { esc, horas, miles, num } from './armar';
import { donde, planta } from './planta';

export interface OpcionesHud { efectos: number; musica: number; alta: boolean; sensibilidad: number; fichas: string[] }
export interface Tecla { tecla: string; texto: string }
/** Lo que el juego hace cuando se toca algo en los paneles. */
export interface AccionesHud {
  empezar(turno: number): void; extra(sala: string): void; siguiente(): void; repetir(): void;
  /** Se cerró un panel chico: el juego recupera el mouse. */
  seguir(): void;
  salir(): void; mapa(): void; comprar(id: IdMejora): void; opciones(): void; guardar(): void; tutorial(): void;
  foto(id: string): string; sonar(que: 'papel' | 'hover'): void;
}
interface EnMano { id: string; nombre: string; latin: string }
type Deslizable = 'efectos' | 'musica' | 'sensibilidad';
type Panel = '' | 'rastro' | 'mapa' | 'resultado' | 'confirmar' | 'pausa' | 'cuaderno' | 'plano' | 'logros' | 'mejoras' | 'bienvenida' | 'ajustes';

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const dibujo = (caja: string, cuerpo: string, clase: string) => `<svg class="${clase}" viewBox="${caja}" aria-hidden="true">${cuerpo}</svg>`;

const MIRAS: Record<TipoMira, string> = {
  nada: '<circle r="2.2" class="lleno"/>',
  agarrar: '<circle r="9"/><circle r="2.2" class="lleno"/>',
  // una bandeja con la flecha que entra o que sale: lo que hace E se entiende sin leer
  guardar: '<path d="M0 -15V-3M-5.5 -8L0 -2.500l5.500 -5.500M-11 4v7h22v-7"/>',
  sacar: '<path d="M0 3V-13M-5.5 -8L0 -13.500l5.500 5.500M-11 4v7h22v-7"/>',
  abrir: '<path d="M-6 -7l6 -6 6 6M-6 7l6 6 6 -6"/><circle r="2.2" class="lleno"/>',
  cerrar: '<path d="M-6 -13l6 6 6 -6M-6 13l6 -6 6 6"/><circle r="2.2" class="lleno"/>',
  usar: '<path d="M0 -11L11 0 0 11 -11 0Z"/><circle r="2.2" class="lleno"/>',
  lleno: '<circle r="9.5"/><path d="M-6.5 6.5L6.5 -6.5"/>',
};

/** Dibujos de línea de lo que se olvidan, sobre una caja de 64. */
const COSAS: Record<TipoRastro, string> = {
  nota: '<path d="M14 8h28l10 10v38H14z" fill="#fffdf6"/><path d="M42 8v10h10M21 24h22M21 32h24M21 40h18M21 48h21"/>',
  mochila: '<path d="M24 16v-3a8 8 0 0 1 16 0v3" /><rect x="13" y="15" width="38" height="42" rx="13" fill="#7f9db8"/><rect x="20" y="34" width="24" height="17" rx="5" fill="#9bb5ca"/><path d="M20 27h24M32 34v6"/>',
  taza: '<path d="M14 24h30v24a9 9 0 0 1-9 9H23a9 9 0 0 1-9-9z" fill="#e8846f"/><path d="M44 29h4a7 7 0 0 1 0 15h-4M23 16c-4-4 4-5 0-10M34 16c-4-4 4-5 0-10"/>',
  paraguas: '<path d="M6 32a26 24 0 0 1 52 0c-4-5-13-5-17 0-4-5-14-5-18 0-4-5-13-5-17 0z" fill="#a9bf8a"/><path d="M32 8V5M32 30v21a5 5 0 0 1-10 0"/>',
  anteojos: '<circle cx="19" cy="36" r="11" fill="#dcecf2"/><circle cx="45" cy="36" r="11" fill="#dcecf2"/><path d="M30 34q2-4 4 0M8 34L5 24h6M56 34l3-10h-6"/>',
  auriculares: '<path d="M12 38v-6a20 20 0 0 1 40 0v6"/><rect x="8" y="36" width="12" height="19" rx="5" fill="#8a7f9e"/><rect x="44" y="36" width="12" height="19" rx="5" fill="#8a7f9e"/>',
  llaves: '<circle cx="24" cy="18" r="10"/><path d="M29 27l18 25M41 44l6-4M36 37l5-3M22 28l-3 14"/><path d="M14 43c7-4 12 1 9 7-2 3 1 4 1 8 0 5-12 3-13-4-1-5 0-9 3-11z" fill="#c96f63"/>',
  libro: '<path d="M14 10h36v44H18a4 4 0 0 1-4-4z" fill="#b8674f"/><path d="M14 50a4 4 0 0 1 4-4h32M22 10v36"/><rect x="28" y="18" width="16" height="9" fill="#fff3d6"/>',
  campera: '<path d="M23 9l9 7 9-7 11 8 6 27-9 2-3-16v27H18V30l-3 16-9-2 6-27z" fill="#8fa872"/><path d="M32 16v41M22 44h6M36 44h6"/>',
  mate: '<path d="M16 28h28c2 16-4 29-14 29S14 44 16 28z" fill="#a9713f"/><path d="M14 28h32v-6H14z" fill="#d7d2c4"/><path d="M32 22L46 6l6 1"/>',
};
const cosa = (t: TipoRastro) => dibujo('0 0 64 64', `<g fill="none" stroke="#3b2f2a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${COSAS[t]}</g>`, 'hd-cosa');

export class HudDeposito {
  private raiz = document.createElement('div');
  private $ = <T extends Element = HTMLElement>(s: string) => this.raiz.querySelector(s) as unknown as T;
  private juego: HTMLElement; private capa: HTMLElement;
  private panel: Panel = '';
  private abiertoEn = 0;
  private fotos = new Map<string, string>();
  private reloj?: number; private cuenta?: number; private fundido?: () => void; private fundidoEn?: number;
  private siConfirma?: () => void;
  private elegido = 0;
  private def?: DefSala; private flechaYo?: SVGElement; private claves: Record<string, string> = {};
  private mapaAbierto?: () => void;

  constructor(private a: AccionesHud, private partida: PartidaDeposito, private op: OpcionesHud) {
    document.getElementById('hud')?.remove();
    this.raiz.id = 'hud';
    this.raiz.innerHTML = `
      <div class="hd-juego" hidden>
        <div class="hd-mira" data-t="nada"><svg viewBox="-16 -16 32 32" aria-hidden="true"><g class="sombra"></g><g class="luz"></g></svg>
          <p class="hd-etiqueta" hidden></p></div>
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
    this.raiz.addEventListener('input', (e) => this.ajustar(e.target as HTMLInputElement));
    this.raiz.addEventListener('pointerover', (e) => { if ((e.target as Element).closest('button:not(:disabled)') && !(e.relatedTarget as Element | null)?.closest?.('button')) this.a.sonar('hover'); });
    addEventListener('keydown', (e) => this.tecla(e), true);
  }

  get abierto() { return this.panel !== ''; }

  // ---------- lo del juego ----------
  jugando(si: boolean) { this.juego.hidden = !si; }
  libre(si: boolean) { this.$('.hd-libre').hidden = !si; }

  private dibujarMira(t: TipoMira) {
    this.$('.hd-mira').dataset.t = t;
    for (const g of this.raiz.querySelectorAll('.hd-mira g')) g.innerHTML = MIRAS[t];
  }
  mira(tipo: TipoMira, nombre: string | null, latin = '') {
    if (!this.cambio('mira', `${tipo}|${nombre}|${latin}`)) return;
    this.dibujarMira(tipo);
    const e = this.$('.hd-etiqueta'); e.hidden = !nombre; e.innerHTML = esc(nombre ?? '') + (latin ? `<i class="latin" lang="la">${esc(latin)}</i>` : '');
  }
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
      if (e.dataset.id !== id || !e.firstChild) { e.dataset.id = id; e.innerHTML = `<b>${(i + 1) % 10}</b>${p ? `<img src="${this.foto(p.id)}" alt="${sinNombres ? 'Pieza' : esc(p.nombre)}">` : ''}`; }
      e.className = `${p ? '' : 'hueco'}${i === activa ? ' activa' : ''}`.trim();
    });
    const t = this.$('.hd-activa'); t.classList.toggle('vacia', !a);
    t.innerHTML = a ? (sinNombres ? 'Pieza en la mano' : `${esc(a.nombre)}<i class="latin" lang="la">${esc(a.latin)}</i>`) : manos.some(Boolean) ? 'Mano vacía' : '';
  }
  /** Lo que hay arriba del carrito, casillero por casillero. */
  carrito(cosas: (string | null)[], empuja: boolean) {
    if (!this.cambio('carrito', cosas.join() + empuja)) return;
    const c = this.$('.hd-carrito'), n = cosas.filter(Boolean).length, por = Math.ceil(cosas.length / 2);
    c.classList.toggle('tope', n >= cosas.length); c.querySelector('p')!.innerHTML = `${ICONO.carrito}<span>${n >= cosas.length ? 'Lleno' : `<b>${n}</b> de ${cosas.length}`}</span>`;
    const l = c.querySelector<HTMLElement>('ol')!; l.style.gridTemplateColumns = `repeat(${por}, 31px)`; l.innerHTML = cosas.map((id) => `<li>${id ? `<img src="${this.foto(id)}" alt="">` : ''}</li>`).join('');
  }
  /** El carrito se ve en pantalla cuando se lo mira o se lo empuja. */
  verCarrito(si: boolean) { if (this.cambio('verCarrito', String(si))) this.$('.hd-carrito').hidden = !si; }

  avance(guardadas: number, total: number, cerrados: number, lugares: number) {
    const c = this.$('.hd-avance'), [a, b] = c.querySelectorAll('span'), barra = c.querySelector('b')!;
    c.hidden = false;
    const x = `<strong>${guardadas}</strong> de ${total} piezas`, y = `<strong>${cerrados}</strong> de ${lugares} lugares`;
    if (a.innerHTML !== x) a.innerHTML = x;
    if (b.innerHTML !== y) b.innerHTML = y;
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
    const c = this.$('.hd-cine'); c.hidden = !sala; if (!sala) return;
    c.querySelector('p')!.textContent = sala; c.querySelector('h2')!.textContent = titulo;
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
    this.panel = ''; delete this.raiz.dataset.panel; this.siConfirma = undefined;
    this.capa.innerHTML = '';
  }
  /** Cierra un panel chico y avisa que se sigue jugando (así el juego recupera el mouse). */
  private volver() { this.cerrar(); this.a.seguir(); }

  rastro(r: DefRastro) {
    const papel = r.tipo === 'nota';
    this.mostrar('rastro', esc(r.titulo), `<article class="hoja ${papel ? 'hd-papel' : 'hd-objeto'}">${papel ? '' : cosa(r.tipo)}<h2>${esc(r.titulo)}</h2><p>${esc(r.texto)}</p>
      <button class="boton hd-dejar" data-a="dejar" data-foco>Llevarlo a objetos perdidos<kbd>E</kbd></button></article>`);
    this.a.sonar('papel');
  }

  // ---------- elegir turno ----------
  mapa(elegido = this.elegido, repinta = false) {
    this.elegido = abierto(this.partida, elegido) ? elegido : 0;
    this.mostrar('mapa', 'Elegir turno', armar.mapa(this.partida, this.elegido, this.finos), repinta);
  }
  /** Las ayudas una por una, a la vista. */
  private finos = false;
  /** Vuelve a dibujar el mapa sin perder el foco ni animar. */
  private repintar(foco: string) { const donde = ['.hd-salas', '.hd-armar'].map((s) => this.capa.querySelector(s)?.scrollTop ?? 0); this.mapa(this.elegido, true); ['.hd-salas', '.hd-armar'].forEach((s, i) => { this.$(s).scrollTop = donde[i]; }); this.capa.querySelector<HTMLElement>(foco)?.focus({ preventScroll: true }); }
  bienvenida() { this.mostrar('bienvenida', '¿Cuánta anatomía sabés?', armar.bienvenida()); }
  logros() { this.guardarVuelta(); this.mostrar('logros', 'Logros', armar.logros(this.partida)); }
  private mejoras(repinta = false) { this.guardarVuelta(); this.mostrar('mejoras', 'Mejoras', armar.mejoras(this.partida), repinta); }

  /** El plano grande: qué guarda cada mueble, cuánto le falta y dónde estás. */
  plano(faltan: number[], yo: { x: number; z: number; yaw: number }) {
    const d = this.def!; this.guardarVuelta();
    this.mostrar('plano', 'Mapa de la sala', `<div class="hoja hd-mapa-sala"><header><h2>${esc(d.nombre)}</h2><button class="boton" data-a="volver" data-foco>Volver<kbd>M</kbd></button></header>
      <div class="hd-planta">${planta(d, { numeros: true, yo: true })}<p><i class="e"></i>Tu escritorio<i class="m"></i>Maniquí<i class="y"></i>Vos</p></div>
      <ol>${d.muebles.map((m, i) => `<li class="${faltan[i] ? '' : 'listo'}"><b>${i + 1}</b><div><h4>${esc(m.cartel)}</h4><p>${donde(m)[0].toUpperCase() + donde(m).slice(1)}. ${esc([...new Set(m.lugares.map((l) => l.rotulo.replace(/ (derech|izquierd)[oa]$| (dexter|sinister|dextra|sinistra|dextrum|sinistrum)$/, '')))].join(', '))}.</p></div><em>${faltan[i] ? (faltan[i] === 1 ? 'falta 1' : `faltan ${faltan[i]}`) : 'completo'}</em></li>`).join('')}</ol></div>`);
    this.capa.querySelector('.yo')?.setAttribute('transform', `translate(${yo.x} ${yo.z}) rotate(${(-yo.yaw * 180) / Math.PI})`);
  }

  resultado(r: Resultado) {
    const p = this.partida, a = r.ajustes, mal = new Map<string, { e: Resultado['errores'][number]; n: number }>(); if (!r.turno.libre) this.elegido = Math.max(0, TURNOS.indexOf(r.turno));
    for (const e of r.errores) { const k = `${e.id}|${e.estaba}`, x = mal.get(k); if (x) x.n++; else mal.set(k, { e, n: 1 }); }
    const lineas = [...mal.values()].map(({ e, n }) => `<li><b>${esc(e.nombre)}${n > 1 ? ` (${n})` : ''}</b>: ${e.estaba === 'Sin guardar' ? 'quedó sin guardar' : `estaba en ${esc(e.estaba)}`}, iba en ${esc(e.iba)}</li>`).join('');
    const frase = r.seAcabo ? 'Se acabó el tiempo. El turno no cuenta como terminado, pero lo que aprendiste sí.' : r.nivel === 0 ? 'Practicado. Cuando quieras nota, probá en fácil.' : !r.errores.length && !r.pistas && !r.rechazos ? 'Impecable. ¿Seguro que no sos docente?' : r.errores.length < 4 ? 'Muy bien. Ya se puede caminar por acá.' : 'Quedó guardado, que no es lo mismo que ordenado.';
    const alcanza = MEJORAS.find((m) => p.horas >= (m.precios[p.mejoras[m.id] ?? 0] ?? Infinity)), sello = r.seAcabo ? '' : r.nivel === 0 ? `<div class="sello practicado">${ICONO.bien}<small>PRACTICADO</small></div>` : `<div class="sello">${num(r.nota)}<small>${veredicto(r.nota).toUpperCase()}</small></div>`;
    const filas: [string, string][] = [['En su lugar', `${r.guardadas} de ${r.total}`], ['Tiempo', reloj(r.segundos)], ['Mejor racha', `${r.rachaMax} seguidas`]]; if (r.rechazos) filas.push(['Rechazadas', String(r.rechazos)]); if (a.pistas !== 'no') filas.push(['Pistas', a.pistas === 'libres' ? 'gratis' : String(r.pistas)]);
    const puntos = r.meta === 'tranquilo' ? '' : `<p class="hd-puntos"><b>${miles(r.puntos)}</b><span>puntos<br>${r.record ? (r.antes === null ? 'Primera marca de este turno' : `Récord. El anterior era ${miles(r.antes)}`) : r.antes === null ? 'Sin marca todavía' : `Tu récord es ${miles(r.antes)}`}</span></p>`;
    this.mostrar('resultado', 'Resultado del turno', `<div class="hoja hd-planilla">${sello}
      <section><p class="hd-cab">Planilla de ayudantía, ${NOMBRE_NIVEL[r.nivel].toLowerCase()}</p><h2>${esc(r.turno.titulo)}</h2><p>${frase}</p>
        <dl>${filas.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>${puntos}
        <p class="hd-ganadas" aria-label="Ganaste ${horas(r.horasGanadas)} de ayudantía">+<b>0</b><span>horas de ayudantía<br>Tenés ${p.horas} en total</span></p>
        ${alcanza ? `<p class="hd-alcanza">Ya te alcanza para «${esc(alcanza.nombre)}», en Mejoras.</p>` : ''}</section>
      <section>${r.logros.length ? `<h4>${r.logros.length > 1 ? 'Logros nuevos' : 'Logro nuevo'}</h4><ul class="hd-nuevos">${r.logros.map((i) => LOGRO.get(i)!).map((l) => `<li class="${l.dificil ? 'dificil' : ''}">${ICONO.bien}<span><b>${esc(l.nombre)}</b>${esc(l.texto)}</span></li>`).join('')}</ul>` : ''}
        <h4>Para repasar</h4>${lineas ? `<ul class="hd-errores" tabindex="0">${lineas}</ul>` : `<p class="hd-nada">${ICONO.bien}Nada fuera de lugar.</p>`}
        ${r.rastros.length ? `<h4>Encontraste</h4><ul class="hd-hallazgos">${r.rastros.map((x) => `<li>${cosa(x.tipo)}${esc(x.titulo)}</li>`).join('')}</ul>` : ''}
        ${r.abreSala ? `<p class="hd-abre">${ICONO.candado}<span>Te dieron la llave: se abrió <b>${esc(r.abreSala)}</b>.</span></p>` : ''}</section>
      <footer>${r.haySiguiente ? '<button class="boton fuerte" data-a="siguiente" data-foco>Siguiente turno</button>' : ''}<button class="boton${r.seAcabo ? ' fuerte' : ''}" data-a="repetir" ${r.seAcabo ? 'data-foco' : ''}>Repetir</button><button class="boton${r.haySiguiente || r.seAcabo ? '' : ' fuerte'}" data-a="mapa" ${r.haySiguiente || r.seAcabo ? '' : 'data-foco'}>Elegir turno</button><button class="boton" data-a="logros">Logros, ${LOGROS.filter((l) => p.logros[l.id]).length} de ${LOGROS.length}</button></footer></div>`);
    this.contar(r.horasGanadas); this.mapaAbierto = () => this.resultado(r);
  }
  /** Las horas ganadas suben de a una. */
  private contar(total: number) {
    const b = this.$('.hd-ganadas b');
    if (quieto() || total <= 0) { b.textContent = String(total); return; }
    let n = 0, espera = 4;
    this.cuenta = window.setInterval(() => {
      if (espera-- > 0) return;
      b.textContent = String(++n); this.a.sonar('hover');
      b.classList.remove('salta'); void b.offsetWidth; b.classList.add('salta');
      if (n >= total) clearInterval(this.cuenta);
    }, 170);
  }

  confirmar(texto: string, si: () => void) {
    this.siConfirma = si;
    this.mostrar('confirmar', 'Confirmar', `<div class="hoja hd-pregunta"><h2>¿Firmás así?</h2><p>${esc(texto)}</p><div class="fila"><button class="boton fuerte" data-a="seguir" data-foco>Todavía no</button><button class="boton" data-a="si">Firmar igual</button></div></div>`);
  }

  pausa() {
    if (this.panel && this.panel !== 'pausa' && this.panel !== 'ajustes') return;
    const b = (a: string, t: string) => `<button class="boton" data-a="${a}">${t}</button>`;
    this.mostrar('pausa', 'Pausa', `<div class="hoja hd-menu"><header><h2>Pausa</h2></header>
      <div class="apilado"><button class="boton fuerte" data-a="seguir" data-foco>Seguir ordenando<kbd>Esc</kbd></button>${b('ajustes', `${ICONO.ajustes}Ajustes`)}${b('cuaderno', `${ICONO.cuaderno}Cuaderno`)}</div>
      <div class="apilado">${b('repetir', 'Empezar el turno de nuevo')}${b('mapa', 'Elegir otro turno')}${b('salir', `${ICONO.volver}Volver al menú principal`)}</div></div>`);
  }
  ajustes(repinta = false) {
    this.guardarVuelta(); const o = this.op, arriba = repinta ? this.capa.querySelector('.hoja')?.scrollTop ?? 0 : 0;
    this.mostrar('ajustes', 'Ajustes', `<div class="hoja ventana-ajustes"><header><h2>Ajustes</h2><button class="boton" data-a="volver" data-foco>Listo<kbd>Esc</kbd></button></header>
      ${comunes(o)}
      <h3>Depósito</h3>${barra('sensibilidad', 'Sensibilidad del mouse', o.sensibilidad, Math.min(0.3, o.sensibilidad), Math.max(2.5, o.sensibilidad))}
      <div class="ajuste ancho"><span>Carteles de teclas</span><div class="opta" role="radiogroup" aria-label="Carteles de teclas">${([['siempre', 'Siempre'], ['principio', 'Hasta aprenderlas'], ['nunca', 'Nunca']] as const).map(([v, t]) => `<button role="radio" aria-checked="${this.partida.carteles === v}" data-a="carteles" data-v="${v}">${t}</button>`).join('')}</div></div>
      <label class="ajuste"><span>Mapita en la esquina</span><input type="checkbox" data-o="mapita" ${this.partida.mapita ? 'checked' : ''}></label>
      ${this.vuelveA === 'pausa' ? '<div class="ajuste ancho"><span>Primeros pasos</span><button class="boton" data-a="tutorial">Repetirlos</button></div>' : ''}</div>`, repinta);
    this.capa.querySelector('.hoja')!.scrollTop = arriba;
  }

  /** Cuaderno, logros, mejoras y plano se abren desde el juego o desde otro panel, y vuelven a donde estaban. */
  private guardarVuelta() { if (!['cuaderno', 'logros', 'mejoras', 'plano', 'ajustes'].includes(this.panel)) this.vuelveA = this.panel; }
  private vuelveA: Panel = '';
  private regresar() {
    if (this.vuelveA === 'mapa') this.mapa(this.elegido, true); else if (this.vuelveA === 'pausa') this.pausa(); else if (this.vuelveA === 'resultado') this.mapaAbierto?.(); else this.volver();
  }
  /** `buscar` deja encontrar la pieza que se tiene en la mano sin saber cuál es. */
  cuaderno(id?: string, buscar?: OpcionesCuaderno['buscar']) {
    this.guardarVuelta(); const aca = this.vuelveA === '' || this.vuelveA === 'pausa' ? this.def : undefined;
    this.mostrar('cuaderno', 'Cuaderno', `<div class="hoja con-cuaderno"><header><h2>Cuaderno</h2><p>Ya guardaste bien ${sabidas(this.op.fichas)} de ${ENTRADAS.length}</p><button class="boton" data-a="volver" data-foco>${this.vuelveA ? 'Volver<kbd>Esc</kbd>' : 'Cerrar<kbd>Tab</kbd>'}</button></header><div class="cu-aca"></div></div>`);
    montarCuaderno(this.$('.cu-aca'), { foto: (i) => this.foto(i), guardadas: this.op.fichas, id, buscar, deSala: aca && new Set(PIEZAS.filter((p) => muebleDe(aca.id, p.id)).map((p) => p.id)), sonar: () => this.a.sonar('papel'), donde: (ids) => this.dondeVa(ids, aca) });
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
    const b = (e.target as Element).closest<HTMLElement>('[data-a]');
    // El papel encontrado se cierra con un clic en cualquier lado (salvo el mismo clic que lo abrió).
    if (this.panel === 'rastro') { if (performance.now() - this.abiertoEn > 200 || b) { this.a.sonar('papel'); this.volver(); } return; }
    if (!b) return;
    this.a.sonar('papel');
    this.accion(b.dataset.a!, b.dataset.v, b.dataset.k);
  }
  private accion(a: string, v?: string, k?: string) {
    const p = this.partida;
    switch (a) {
      case 'turno': if (this.elegido === +v!) { this.cerrar(); this.a.empezar(+v!); } else { this.elegido = +v!; this.repintar(`[data-a="turno"][data-v="${v}"]`); } break;
      case 'empezar': this.cerrar(); this.a.empezar(this.elegido); break;
      case 'libre': p.libre = v === '1'; this.a.guardar(); if (!abierto(p, this.elegido)) this.elegido = Math.max(0, TURNOS.findIndex((t, i) => abierto(p, i) && !(t.id in p.turnos))); this.repintar(`[data-a="libre"][data-v="${v}"]`); break;
      case 'preset': Object.assign(p.ajustes, PRESETS[v as Preset].ajustes); this.a.guardar(); this.repintar(`[data-a="preset"][data-v="${v}"]`); break;
      case 'ajuste': (p.ajustes as unknown as Record<string, unknown>)[k as keyof Ajustes] = JSON.parse(v!); this.a.guardar(); this.repintar(`[data-k="${k}"][aria-checked="true"]`); break;
      case 'nivel-inicial': Object.assign(p.ajustes, PRESETS[v as Preset].ajustes); p.presentado = true; this.a.guardar(); this.mapa(this.elegido); break;
      case 'comprar': this.a.comprar(v as IdMejora); this.mejoras(true); this.capa.querySelector<HTMLElement>(`[data-v="${v}"]`)?.focus(); break;
      case 'extra': this.cerrar(); this.a.extra(v!); break;
      case 'cuaderno': this.cuaderno(); break;
      case 'ajustes': this.ajustes(); break;
      case 'finos': this.finos = !this.finos; this.repintar('[data-a="finos"]'); break;
      case 'logros': this.logros(); break;
      case 'mejoras': this.mejoras(); break;
      case 'volver': this.regresar(); break;
      case 'mapa': this.cerrar(); this.a.mapa(); break;
      case 'menu': case 'salir': this.cerrar(); this.a.salir(); break;
      case 'siguiente': this.cerrar(); this.a.siguiente(); break;
      case 'repetir': this.cerrar(); this.a.repetir(); break;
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
    if (k === 'alta') this.op.alta = t.checked;
    else { this.op[k as Deslizable] = +t.value; t.parentElement!.querySelector('output')!.textContent = `${Math.round(+t.value * 100)}%`; }
    this.a.opciones();
  }
  private tecla(e: KeyboardEvent) {
    if (!this.panel || !this.raiz.isConnected) return;
    const enCampo = (e.target as Element).matches?.('input[type=search]'), consumir = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (this.panel === 'bienvenida' && e.key === 'Escape') { consumir(); if (!e.repeat) this.accion('menu'); return; }
    if (e.key === 'Escape' || (this.panel === 'rastro' && e.code === 'KeyE') || (this.panel === 'cuaderno' && !enCampo && e.code === 'KeyC') || (this.panel === 'cuaderno' && !this.vuelveA && e.key === 'Tab' && !e.shiftKey) || (this.panel === 'plano' && e.code === 'KeyM')) {
      consumir();
      if (e.repeat) return;
      if (this.panel === 'mapa') this.accion('menu');
      else if (this.panel === 'resultado') this.accion('mapa');
      else if (['cuaderno', 'plano', 'logros', 'mejoras', 'ajustes'].includes(this.panel)) this.regresar();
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
