import { TURNOS } from '../caminar/contenido';
import './estilo.css';
import type { DatosPieza } from '../contenido/piezas';
import { NIVELES, NOMBRE_PREMIO, type Nivel } from '../contenido/niveles';
import type { Partida } from '../guardado';
import { ENTRADAS, montarCuaderno, sabidas } from './cuaderno';
import { deMemoria } from '../reglas/quiz';
import { ICONO } from './iconos';
import { LOGO, MASCOTA } from './logo';
import { selectorTexto } from './tema';
import { veredicto } from '../reglas/clasificar';

export interface Acciones {
  deposito(): void; quiz(): void;
  /** El menú marcó un cajón; `abrir` cuando se entra. */
  cajon(i: number, abrir: boolean, callado?: boolean): void;
  jugar(n: Nivel): void; guardia(): void; menu(): void; pista(): void; reiniciar(): void; saltar(): void; siguiente(): void;
  opciones(): void; foto(id: string): string; sonar(que: 'papel' | 'hover' | 'pista'): void; borrar(): void;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const VOLVER = (t: string) => `<button class="boton cerrar" data-a="volver">${t}</button>`;

export class UI {
  private raiz = document.getElementById('ui')!;
  private $ = <T extends HTMLElement>(s: string) => this.raiz.querySelector<T>(s)!;
  private etiqueta: HTMLElement;
  constructor(private a: Acciones, private p: Partida) {
    this.raiz.innerHTML = `
      <div id="consigna" class="nota fuera"><h2></h2><p></p><footer>Marta, JTP</footer></div>
      <div id="barra" hidden>
        <button class="boton" data-a="pista">Pista<kbd>H</kbd></button><button class="boton" data-a="cuaderno">Cuaderno</button><button class="boton" data-a="pausa">Pausa</button>
      </div>
      <div id="ayuda" hidden></div><div id="etiqueta"></div><div id="avisos" aria-live="polite"></div><div id="capa"></div><div id="quiz" hidden></div>`;
    document.querySelector<HTMLLinkElement>('link[rel=icon]')!.href = 'data:image/svg+xml,' + encodeURIComponent(MASCOTA);
    this.etiqueta = this.$('#etiqueta');
    this.raiz.addEventListener('click', (e) => {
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
      case 'nivel': this.cerrar(); this.a.jugar(NIVELES[+v!]); break;
      case 'guardia': this.cerrar(); this.a.guardia(); break;
      case 'siguiente': this.cerrar(); this.a.siguiente(); break;
      case 'reiniciar': this.cerrar(); this.a.reiniciar(); break;
      case 'saltar': this.cerrar(); this.a.saltar(); break;
      case 'menu': this.cerrar(); this.a.menu(); break;
      case 'opciones': this.opciones(); break;
      case 'volver': this.cerrar(); if (this.enMenu) this.inicio(); break;
      case 'borrar': if (confirm('¿Borrar todo el progreso?')) this.a.borrar(); break;
    }
  }
  private enMenu = true;
  private cajon = 0;
  /** El menú: tres cajones del mueble, cada uno con su etiqueta. El elegido se entreabre. */
  inicio() {
    this.enMenu = true; this.juego(false);
    const mesa = NIVELES.filter((n) => this.p.notas[n.id] > 0).length, i = NIVELES.findIndex((n) => !(n.id in this.p.notas)), dep = TURNOS.filter((t) => t.id in (this.p.deposito?.turnos ?? {})).length, q = this.p.quiz ? deMemoria(this.p.quiz) : 0;
    const op = [
      ['deposito', '', 'Recorrer el depósito', 'En primera persona, con piezas por todos lados.', dep ? `${dep} de ${TURNOS.length} turnos` : ''],
      ['quiz', '', 'Quiz', 'Aparece una pieza y tenés que decir cuál es.', q ? `${q} de ${ENTRADAS.length} de memoria` : ''],
      ['nivel', String(i < 0 ? 0 : i), 'Ordenar en la mesa', 'Pocas piezas, de cerca, un cajón a la vez.', mesa ? `${mesa} de ${NIVELES.length} prácticos` : ''],
    ];
    this.capa(`<div class="panel" id="inicio">${LOGO}<nav class="cajones" aria-label="Modos de juego">${op.map(([a, v, t, x, n], k) => `<button data-cajon="${k}" data-ir="${a}" data-v="${v}"><b>${t}</b><small>${x}</small>${n ? `<em>${n}</em>` : ''}</button>`).join('')}</nav><nav class="pie">
      <button data-a="cuaderno">${ICONO.cuaderno}Cuaderno</button><button data-a="niveles">Niveles de la mesa</button><button data-a="guardia">Guardia al azar</button><button data-a="opciones">Opciones</button></nav></div>`);
    const c = this.$('.cajones');
    c.addEventListener('pointerover', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-cajon]'); if (b) this.marcar(+b.dataset.cajon!); });
    c.addEventListener('focusin', (e) => this.marcar(+(e.target as HTMLElement).dataset.cajon!));
    c.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-cajon]'); if (b) this.entrar(+b.dataset.cajon!); });
    this.marcar(this.cajon, true);
  }
  get menuALaVista() { return !!this.raiz.querySelector('#inicio'); }
  marcar(k: number, callado = false) {
    if (!this.menuALaVista || this.yendo) return;
    this.cajon = k; this.raiz.querySelectorAll('[data-cajon]').forEach((b, i) => b.classList.toggle('si', i === k)); this.a.cajon(k, false, callado);
  }
  private yendo = false;
  /** El cajón termina de abrirse antes de cambiar de modo. */
  entrar(k: number) {
    const b = this.raiz.querySelector<HTMLElement>(`[data-cajon="${k}"]`); if (!b || this.yendo) return;
    this.marcar(k); this.yendo = true; this.a.cajon(k, true); this.$('#inicio').classList.add('yendo');
    setTimeout(() => { this.yendo = false; if (b.dataset.ir !== 'deposito') this.cerrar(); this.accion(b.dataset.ir!, b.dataset.v); }, 420);
  }
  /** Flechas y Enter en el menú. */
  teclaMenu(k: string): boolean {
    if (!this.menuALaVista) return false;
    if (k === 'arrowleft' || k === 'arrowright') { const n = (this.cajon + (k === 'arrowright' ? 1 : 2)) % 3; this.raiz.querySelector<HTMLElement>(`[data-cajon="${n}"]`)!.focus(); this.marcar(n); return true; }
    if (k === 'enter' && !(document.activeElement instanceof HTMLButtonElement)) { this.entrar(this.cajon); return true; }
    return false;
  }
  /** Pega cada etiqueta al frente de su cajón: centro y ancho en píxeles. */
  ubicarCajones(l: { x: number; y: number; w: number; h: number }[]) {
    const z = +document.documentElement.style.getPropertyValue('--esc') || 1;
    this.raiz.querySelectorAll<HTMLElement>('[data-cajon]').forEach((b, i) => { const c = l[i]; if (!c) return; b.style.width = c.w / z + 'px'; b.style.minHeight = c.h / z + 'px'; b.style.transform = `translate(${c.x / z}px, ${c.y / z}px) translate(-50%, -50%)`; });
  }
  juego(si: boolean) { this.$('#barra').hidden = !si; this.$('#ayuda').hidden = !si; if (si) this.enMenu = false; else { this.$('#consigna').classList.add('fuera'); this.$('#avisos').innerHTML = ''; this.nombre(null); } }
  consigna(n: Nivel) {
    this.$('#consigna h2').textContent = n.titulo; this.$('#consigna p').textContent = n.consigna;
    this.$('#consigna').classList.remove('fuera');
  }
  esconderConsigna() { this.$('#consigna').classList.add('fuera'); }
  ayuda(html: string) { const e = this.$('#ayuda'); if (e.innerHTML !== html) e.innerHTML = html; }
  nombre(t: string | null, x = 0, y = 0) {
    this.etiqueta.classList.toggle('si', !!t); const z = +document.documentElement.style.getPropertyValue('--esc') || 1;
    if (t) { if (this.etiqueta.textContent !== t) this.etiqueta.textContent = t; this.etiqueta.style.transform = `translate(${Math.min(innerWidth / z - 230, x / z + 18)}px, ${Math.max(8, y / z - 42)}px)`; }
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
  private niveles() {
    const hechos = this.p.notas, max = NIVELES.findIndex((n) => !(n.id in hechos)), hasta = max < 0 ? 99 : max;
    this.capa(`<div class="panel velo" id="niveles"><div class="hoja"><header><h2>Trabajos prácticos</h2>${VOLVER('Volver')}</header><ol>${NIVELES.map((n, i) => `<li><button data-a="nivel" data-v="${i}" ${i > hasta ? 'disabled' : ''}><b>TP ${i + 1}</b><span>${esc(n.titulo)}</span>${hechos[n.id] > 0 ? `<em class="calif">${hechos[n.id]}</em>` : i > hasta ? ICONO.candado : ''}</button></li>`).join('')}</ol></div></div>`);
  }
  private cuaderno() {
    this.capa(`<div class="panel velo" id="cuaderno"><div class="hoja con-cuaderno"><header><h2>Cuaderno</h2><p>Ya guardaste bien ${sabidas(this.p.fichas)} de ${ENTRADAS.length}</p>${VOLVER('Cerrar')}</header><div></div></div></div>`);
    montarCuaderno(this.$('.con-cuaderno > div'), { foto: (i) => this.a.foto(i), guardadas: this.p.fichas, sonar: () => this.a.sonar('papel') });
  }
  pausa() {
    this.capa(`<div class="panel velo"><div class="hoja"><header><h2>Pausa</h2></header><div class="apilado"><button class="boton fuerte" data-a="volver">Volver a la mesa</button><button class="boton" data-a="reiniciar">Desordenar de nuevo</button><button class="boton" data-a="saltar">Dejarlo así y pasar al siguiente</button><button class="boton" data-a="cuaderno">Cuaderno</button><button class="boton" data-a="opciones">Opciones</button><button class="boton" data-a="menu">Salir al menú</button></div></div></div>`);
  }
  opciones() {
    const p = this.p, barra = (k: 'efectos' | 'musica', n: string) => `<label class="ajuste"><span>${n}</span><input type="range" min="0" max="1" step=".05" value="${p[k]}" data-o="${k}"><output>${Math.round(p[k] * 100)}%</output></label>`;
    this.capa(`<div class="panel velo" id="opciones"><div class="hoja"><header><h2>Opciones</h2>${VOLVER('Listo')}</header>
      ${barra('efectos', 'Efectos')}${barra('musica', 'Música')}
      <label class="ajuste"><span>Gráficos completos</span><input type="checkbox" ${p.alta ? 'checked' : ''} data-o="alta"></label>
      <div class="ajuste ancho"><span>Texto</span>${selectorTexto()}</div>
      <p class="creditos">Modelos: BodyParts3D, © The Database Center for Life Science, licencia CC Atribución 4.0 Internacional, simplificados y coloreados. Los pulmones son una reconstrucción aproximada. Útero, trompa, ovario, parótida, amígdala, médula espinal y cóccix: HuBMAP CCF 3D Reference Object Library (Browne, Schlehlein, Herr, Quardokus, Bueckle y Börner), CC Atribución 4.0 Internacional, a partir del Visible Human de la National Library of Medicine; adaptados. Martillo, yunque y estribo: OpenEar (Sieber, Erfurt, John, Ribeiro dos Santos, Schurzig, Sørensen y Lenarz), CC Atribución 4.0 Internacional; adaptados y ampliados. Tiroides: TotalSegmentator (Jakob Wasserthal), CC Atribución 4.0 Internacional; suavizada. Fichas: texto propio, a partir de OpenStax Anatomy and Physiology 2e (CC BY 4.0) y Kenhub. Letras: Archivo y Manuale, de Omnibus-Type, y Patrick Hand.<br>Es un juego: no reemplaza a tu bibliografía.</p><button class="boton" data-a="borrar">Borrar progreso</button></div></div>`);
    this.$('#opciones').addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.dataset.o === 'alta') p.alta = t.checked; else { p[t.dataset.o as 'efectos' | 'musica'] = +t.value; t.parentElement!.querySelector('output')!.textContent = Math.round(+t.value * 100) + '%'; } this.a.opciones(); });
  }
  fin(n: Nivel, nota: number, errores: number, pistas: number, fotos: [string, string], nuevo: boolean, hayMas: boolean) {
    const frase = errores === 0 && pistas === 0 ? 'Impecable. ¿Seguro que no sos docente?' : errores < 3 ? 'Muy bien. Ya se puede caminar por acá.' : 'Quedó ordenado, que es lo que importa. Repasá las fichas.';
    this.esconderConsigna();
    this.capa(`<div class="panel" id="fin"><div class="hoja"><div class="sello">${nota}<small>${veredicto(nota).toUpperCase()}</small></div><h2>${esc(n.titulo)}</h2><p>${frase}</p>
      <div class="fotos"><figure><img src="${fotos[0]}" alt="La mesa revuelta">Antes</figure><figure><img src="${fotos[1]}" alt="La mesa ordenada">Después</figure></div>
      <p>${errores === 0 ? 'Sin errores' : errores === 1 ? '1 pieza equivocada' : `${errores} piezas equivocadas`}, ${pistas === 0 ? 'sin pistas' : pistas === 1 ? '1 pista' : `${pistas} pistas`}.</p>
      ${nuevo && n.premio ? `<p class="premio">Para el depósito: ${NOMBRE_PREMIO[n.premio]}.</p>` : ''}
      <div class="fila"><button class="boton fuerte" data-a="${hayMas ? 'siguiente' : 'guardia'}">${hayMas ? 'Siguiente' : n.id === 'guardia' ? 'Otra guardia' : 'Guardia al azar'}</button><button class="boton" data-a="reiniciar">Repetir</button><button class="boton" data-a="menu">Menú</button></div></div></div>`);
  }
}
