// Pantalla del Quiz: la pieza flota adelante, abajo se escribe y a la derecha se abre el cuaderno o la ficha.
import { PIEZA } from '../contenido/piezas';
import { valor } from '../idioma';
import type { Partida } from '../guardado';
import { clave, DE_MEMORIA, deMemoria, delTema, entradaDe, INTENTOS, PUNTOS, RONDA, Ronda, sanear, TIEMPOS, type GuardadoQuiz, type Resultado, type Tema } from '../reglas/quiz';
import { ICONO } from './iconos';

export interface EscenaQuiz {
  mostrar(id: string): void; quitar(): void;
  /** Corre la pieza a la izquierda, en píxeles, para dejarle lugar al panel. */
  correr(px: number): void;
  efecto(que: 'bien' | 'mal' | 'perdida' | 'fin', racha: number): void;
  sonar(que: 'papel' | 'pista' | 'hover' | 'sello'): void;
  foto(id: string): string; guardar(): void; salir(): void;
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const mayus = (s: string) => { const v = valor(s); return v[0].toUpperCase() + v.slice(1); };
const TEMAS: [Tema, string][] = [['todo', 'Todo'], ['hueso', 'Huesos'], ['organo', 'Órganos']];
const NO_SALIO = { tiempo: 'Se acabó el tiempo.', intentos: 'Se acabaron los intentos.', pasar: 'La dejaste pasar.' };

export class PantallaQuiz {
  private g: GuardadoQuiz;
  private ronda?: Ronda;
  private panel = false;
  private grupo = '';
  private frenada = false;
  private segundo = 0;
  private marcadas = new Set<string>();
  private $ = <T extends HTMLElement>(s: string) => this.raiz.querySelector<T>(s)!;
  constructor(private raiz: HTMLElement, private e: EscenaQuiz, p: Partida) {
    this.g = p.quiz = sanear(p.quiz);
    raiz.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest<HTMLElement>('[data-q]'); if (!b || (b as HTMLButtonElement).disabled) return;
      this.accion(b.dataset.q!, b.dataset.v ?? '');
    });
    raiz.addEventListener('submit', (ev) => { ev.preventDefault(); this.enviar(); });
    addEventListener('keydown', (ev) => { if (!raiz.hidden) this.tecla(ev); });
  }
  get activo() { return !this.raiz.hidden; }
  abrir() { this.raiz.hidden = false; this.ronda = undefined; this.preparar(); }
  cerrar() { this.raiz.hidden = true; this.raiz.innerHTML = ''; this.ronda = undefined; this.e.quitar(); }

  private accion(q: string, v: string) {
    if (q !== 'empezar') this.e.sonar('papel');
    switch (q) {
      case 'tema': this.g.tema = v as Tema; this.e.guardar(); this.preparar(); break;
      case 'seg': this.g.seg = +v; this.e.guardar(); this.preparar(); break;
      case 'fotos': this.g.fotos = v === '1'; this.e.guardar(); this.preparar(); break;
      case 'empezar': this.empezar(); break;
      case 'preparar': this.abrir(); break;
      case 'salir': this.e.salir(); break;
      case 'pista': this.pista(); break;
      case 'pasar': this.ronda!.pasar(); this.resuelta(); break;
      case 'cuaderno': this.panel ? this.cerrarPanel() : this.cuaderno(); break;
      case 'grupo': this.grupo = this.grupo === v ? '' : v; this.cuaderno(); break;
      case 'es': this.senalar(v); break;
      case 'sigue': this.sigue(); break;
      case 'pausa': this.pausar(true); break;
      case 'seguir': this.pausar(false); break;
    }
  }
  private tecla(ev: KeyboardEvent) {
    const r = this.ronda, campo = this.raiz.querySelector<HTMLInputElement>('#qz-campo');
    if (ev.key === 'Escape') { if (this.frenada) this.pausar(false); else if (!r || r.fase === 'fin') this.e.salir(); else if (this.panel && r.fase === 'pregunta') this.cerrarPanel(); else this.pausar(true); return; }
    if (this.frenada || !r) return;
    // con la ficha a la vista, Enter sigue; en la pregunta, cualquier letra va al campo
    if (r.fase === 'ficha' && ev.key === 'Enter' && !ev.repeat) { ev.preventDefault(); this.sigue(); }
    else if (r.fase === 'pregunta' && campo && document.activeElement !== campo && ev.key.length === 1 && ev.key !== ' ' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) campo.focus();
  }

  // ---------- antes de empezar ----------
  private preparar() {
    this.e.quitar();
    const { tema, seg, fotos, record } = this.g, r = record[clave(this.g)], n = deMemoria(this.g, tema), de = delTema(tema).length;
    const op = (q: string, v: string, t: string, si: boolean) => `<button role="radio" data-q="${q}" data-v="${v}" aria-checked="${si}">${t}</button>`;
    this.raiz.innerHTML = `<div class="panel velo"><div class="hoja" id="qz-antes"><header><h2>Quiz</h2><button class="boton" data-q="salir">Volver</button></header>
      <p class="qz-lema">Aparece una pieza. ¿Cuál es?</p>
      <div class="ajuste ancho"><span>Piezas</span><div class="opta" role="radiogroup" aria-label="Piezas">${TEMAS.map(([v, t]) => op('tema', v, t, v === tema)).join('')}</div></div>
      <div class="ajuste ancho"><span>Tiempo por pieza</span><div class="opta" role="radiogroup" aria-label="Tiempo por pieza">${TIEMPOS.map((t) => op('seg', String(t), t ? `${t} s` : 'Sin reloj', t === seg)).join('')}</div></div>
      <div class="ajuste ancho"><span>Fotos en el cuaderno</span><div class="opta" role="radiogroup" aria-label="Fotos en el cuaderno">${op('fotos', '1', 'Con fotos', fotos)}${op('fotos', '0', 'Solo nombres', !fotos)}</div></div>
      <dl class="qz-reglas"><div><dt>${PUNTOS.escrita}</dt><dd>Escribís el nombre. Si sabés el lado, +${PUNTOS.lado}.</dd></div><div><dt>${fotos ? PUNTOS.cuaderno : PUNTOS.cuadernoSinFotos}</dt><dd>${fotos ? 'La buscás en el cuaderno, comparando las fotos.' : 'La buscás en el cuaderno, que solo muestra los nombres.'}</dd></div>${seg ? `<div><dt>+${PUNTOS.rapidez}</dt><dd>Como mucho, por responder rápido.</dd></div>` : ''}<div><dt>−${PUNTOS.error}</dt><dd>Por cada pista o error. Hay ${INTENTOS} intentos.</dd></div></dl>
      <p class="qz-chico">Son ${Math.min(RONDA, de)} piezas. Las que no salen vuelven al final, por la mitad de los puntos.</p>
      <footer><button class="boton fuerte" data-q="empezar">Empezar</button><p>De memoria: <b>${n}</b> de ${de}${r ? `<br>Récord: <b>${r}</b> puntos` : ''}</p></footer></div></div>`;
    this.$('[data-q="empezar"]').focus({ preventScroll: true });
  }
  private empezar() {
    this.ronda = new Ronda({ tema: this.g.tema, seg: this.g.seg, fotos: this.g.fotos }, this.g, Math.random);
    this.raiz.innerHTML = `<div id="qz-arriba"><span id="qz-n"></span><span id="qz-reloj"${this.g.seg ? '' : ' hidden'}><i><b></b></i><output></output></span><span id="qz-puntos"></span></div>
      <div id="qz-botones"><button class="boton" data-q="pausa">Pausa<kbd>Esc</kbd></button></div>
      <div id="qz-aviso" aria-live="polite"></div>
      <form id="qz-abajo" autocomplete="off"><label for="qz-campo">¿Qué pieza es?</label><div class="fila"><input id="qz-campo" type="text" spellcheck="false" autocapitalize="off" autocomplete="off" maxlength="40"><button class="boton fuerte">Responder</button></div>
        <div class="fila"><button type="button" class="boton" data-q="cuaderno" aria-expanded="false">${ICONO.cuaderno}Buscar en el cuaderno</button><button type="button" class="boton" data-q="pista">${ICONO.pista}<span>Pista</span></button><button type="button" class="boton" data-q="pasar">No la sé</button></div></form>
      <aside id="qz-panel" hidden></aside>`;
    this.pregunta();
  }

  // ---------- la pregunta ----------
  private pregunta() {
    const r = this.ronda!;
    this.panel = false; this.grupo = ''; this.marcadas.clear(); this.segundo = 99;
    this.$('#qz-aviso').innerHTML = ''; this.$('#qz-panel').hidden = true; this.e.correr(0);
    this.$('#qz-abajo').hidden = false;
    const c = this.$<HTMLInputElement>('#qz-campo'); c.value = ''; c.focus({ preventScroll: true });
    this.$('label[for=qz-campo]').textContent = r.actual.repaso ? 'Esta ya pasó. ¿Qué pieza es?' : '¿Qué pieza es?';
    this.e.mostrar(r.actual.id); this.tablero();
  }
  private tablero() {
    const r = this.ronda!;
    this.$('#qz-n').innerHTML = r.actual?.repaso ? `Repaso <b>${r.i - r.total + 1}</b> de ${r.cola.length - r.total}` : `Pieza <b>${Math.min(r.i + 1, r.total)}</b> de ${r.total}`;
    this.$('#qz-puntos').innerHTML = `<b>${r.puntos}</b> puntos${r.racha > 1 ? `, racha de ${r.racha}` : ''}`;
    const p = this.$<HTMLButtonElement>('[data-q="pista"]'); p.disabled = r.pistas > 2; p.querySelector('span')!.textContent = r.pistas > 2 ? 'Sin más pistas' : r.pistas ? 'Otra pista' : 'Pista';
    this.$('[data-q="cuaderno"]').setAttribute('aria-expanded', String(this.panel));
    this.reloj();
  }
  private reloj() {
    const r = this.ronda!, s = Math.ceil(r.queda); if (!r.cfg.seg) return;
    const e = this.$('#qz-reloj'); e.querySelector('b')!.style.transform = `scaleX(${r.queda / r.cfg.seg})`;
    if (s === this.segundo) return;
    this.segundo = s; e.querySelector('output')!.textContent = `${s} s`; e.classList.toggle('poco', s <= Math.min(10, r.cfg.seg / 3));
    if (s <= Math.min(5, r.cfg.seg / 4) && s > 0 && r.fase === 'pregunta') this.e.sonar('hover');
  }
  paso(dt: number) {
    if (!this.ronda || this.frenada || this.ronda.fase !== 'pregunta') return;
    const fin = this.ronda.paso(dt); this.reloj(); if (fin) this.resuelta();
  }
  private aviso(html: string, tipo: 'mal' | 'pista') { this.$('#qz-aviso').innerHTML = `<div class="nota aviso ${tipo}">${html}</div>`; }
  private enviar() {
    const r = this.ronda, c = this.$<HTMLInputElement>('#qz-campo'); if (!r || r.fase !== 'pregunta' || this.frenada) return;
    if (!c.value.trim()) { c.focus(); return; }
    const l = r.escribir(c.value);
    if (l.que === 'bien') { this.resuelta(); return; }
    if (l.que === 'mal') { this.errada(l.otra.ids[0]); if (this.ronda!.fase !== 'pregunta') return; }
    else { this.aviso(`${ICONO.pista}<span>${l.que === 'casi' ? esc(l.texto) : 'Esa palabra no está en el cuaderno. No cuenta como error.'}</span>`, 'pista'); this.e.sonar('pista'); }
    c.select(); c.focus();
  }
  private senalar(id: string) {
    const r = this.ronda!; if (r.fase !== 'pregunta') return;
    if (r.senalar(id)) { this.resuelta(); return; }
    this.marcadas.add(id); this.errada(id);
    if (r.fase === 'pregunta') this.cuaderno();
  }
  /** Muestra la pieza que se nombró, para compararla con la que está adelante. */
  private errada(id: string) {
    const r = this.ronda!, e = entradaDe(id);
    if (r.fase !== 'pregunta') { this.resuelta(); return; }
    this.e.efecto('mal', 0);
    const q = INTENTOS - r.errores;
    this.aviso(`${r.cfg.fotos ? `<img src="${this.e.foto(id)}" alt="">` : ICONO.mal}<span><b>${esc(e.nombre)}</b> es esta otra. ${esc(e.p.pistas[1])}<small>${q === 1 ? 'Queda 1 intento' : `Quedan ${q} intentos`}</small></span>`, 'mal');
    this.tablero();
  }
  private pista() {
    const t = this.ronda!.pista(); if (!t) return;
    this.aviso(`${ICONO.pista}<span>${esc(t)}</span>`, 'pista'); this.e.sonar('pista'); this.tablero(); this.enfocar();
  }
  enfocar() { if (this.ronda?.fase === 'pregunta' && !this.frenada && !this.panel) this.$('#qz-campo')?.focus({ preventScroll: true }); }

  // ---------- el cuaderno al costado ----------
  private cuaderno() {
    const grupos = new Map<string, string[]>(), p = this.$('#qz-panel'), arriba = p.scrollTop;
    for (const e of delTema(this.ronda!.cfg.tema)) grupos.set(e.grupo, [...(grupos.get(e.grupo) ?? []), e.ids[0]]);
    p.className = 'qz-cuaderno';
    p.innerHTML = `<header><h2>Cuaderno</h2><button class="boton" data-q="cuaderno">Cerrar</button></header>${[...grupos].map(([g, ids]) => `<section><button class="qz-grupo" data-q="grupo" data-v="${esc(g)}" aria-expanded="${g === this.grupo}">${esc(mayus(g))}<span>${ids.length}</span></button>${g === this.grupo ? `<ul${this.ronda!.cfg.fotos ? '' : ' class="nombres"'}>${ids.map((id) => `<li><button data-q="es" data-v="${id}" ${this.marcadas.has(id) ? 'disabled' : ''}>${this.ronda!.cfg.fotos ? `<img src="${this.e.foto(id)}" alt="">` : ''}${esc(entradaDe(id).nombre)}</button></li>`).join('')}</ul>` : ''}</section>`).join('')}`;
    this.panel = true; this.mostrarPanel(); p.scrollTop = arriba; this.tablero();
    p.querySelector('.qz-grupo[aria-expanded="true"]')?.scrollIntoView({ block: 'nearest' });
  }
  private mostrarPanel() { const p = this.$('#qz-panel'); p.hidden = false; this.e.correr(p.getBoundingClientRect().width + 20); this.raiz.classList.add('con-panel'); }
  private cerrarPanel() { this.panel = false; this.$('#qz-panel').hidden = true; this.raiz.classList.remove('con-panel'); this.e.correr(0); this.tablero(); this.enfocar(); }

  // ---------- la respuesta ----------
  private resuelta() {
    const r = this.ronda!, x = r.ultimo, e = entradaDe(x.id), d = PIEZA.get(x.id)!, c = x.cuenta;
    this.e.guardar(); this.e.efecto(x.via ? 'bien' : 'perdida', r.racha);
    this.panel = false; this.$('#qz-aviso').innerHTML = ''; this.$('#qz-abajo').hidden = true; this.tablero();
    const lado = d.lado ? (x.lado === 'bien' ? `Y acertaste el lado: ${valor(d.lado)}.` : x.lado === 'mal' ? `El lado era el otro: esta es del lado ${valor(d.lado)}.` : e.ids.length > 1 ? `Esta es del lado ${valor(d.lado)}.` : '') : '';
    const cuenta = c ? ([['Nombre', c.base], ['Rapidez', c.rapidez], ['Racha', c.racha], ['Lado', c.lado], ['Pistas y errores', -c.resta]] as const).filter(([, v]) => v) : [];
    const p = this.$('#qz-panel'); p.className = 'qz-ficha';
    p.innerHTML = `<p class="qz-fallo ${x.via ? 'si' : 'no'}">${x.via ? ICONO.bien : ICONO.mal}${x.via === 'escrita' ? (x.corregida ? 'Bien. Fijate cómo se escribe:' : 'Bien, de memoria') : x.via ? 'Bien, la encontraste' : NO_SALIO[x.porQue!]}</p>
      <h2>${esc(e.nombre)}</h2><i class="latin" lang="la">${esc(e.f.latin)}</i>${lado ? `<p class="qz-lado">${lado}</p>` : ''}
      <h4>Cómo reconocerla</h4><p>${esc(e.f.reconocer)}</p>${e.m?.noConfundir ? `<h4>No confundir</h4><p>${esc(e.m.noConfundir)}</p>` : `<h4>Dónde está</h4><p>${esc(e.f.donde)}</p>`}
      ${c ? `<p class="qz-cuenta">${cuenta.map(([k, v]) => `<span>${k} <b>${v > 0 ? '+' : '−'}${Math.abs(v)}</b></span>`).join('')}${x.repaso ? '<span>Repaso <b>÷2</b></span>' : ''}<strong>+${c.total}</strong></p>` : x.repaso ? '' : '<p class="qz-cuenta"><span>Vuelve al final de la ronda.</span></p>'}
      <footer><button class="boton fuerte" data-q="sigue">${r.i + 1 < r.cola.length ? 'Siguiente' : 'Ver resultado'}<kbd>Enter</kbd></button><small>Arrastrá la pieza para girarla. No corre el reloj.</small></footer>`;
    p.scrollTop = 0; this.mostrarPanel(); this.$('[data-q="sigue"]').focus({ preventScroll: true });
  }
  private sigue() {
    const r = this.ronda!; r.siguiente(); this.raiz.classList.remove('con-panel');
    if (r.fase === 'fin') this.fin(); else this.pregunta();
  }
  private pausar(si: boolean) {
    this.frenada = si; this.raiz.querySelector('#qz-pausa')?.remove();
    if (!si) { this.enfocar(); return; }
    const d = document.createElement('div'); d.className = 'panel velo'; d.id = 'qz-pausa';
    d.innerHTML = `<div class="hoja"><header><h2>Pausa</h2></header><div class="apilado"><button class="boton fuerte" data-q="seguir">Seguir</button><button class="boton" data-q="preparar">Empezar otra ronda</button><button class="boton" data-q="salir">${ICONO.volver}Volver al menú principal</button></div></div>`;
    this.raiz.append(d); d.querySelector('button')!.focus();
  }

  // ---------- el resultado ----------
  private fin() {
    const r = this.ronda!, k = clave(r.cfg), antes = this.g.record[k] ?? 0, nuevo = r.puntos > antes; if (nuevo) this.g.record[k] = r.puntos;
    this.e.guardar(); this.e.quitar(); this.e.efecto('fin', r.aciertos);
    const como = (x: Resultado) => {
      const otra = r.resultados.find((y) => y.repaso && y.id === x.id);
      return x.via === 'escrita' ? 'De memoria' : x.via ? 'Del cuaderno' : otra?.via ? 'Salió en el repaso' : 'Para repasar';
    };
    const suma = (x: Resultado) => r.resultados.filter((y) => y.id === x.id).reduce((s, y) => s + (y.cuenta?.total ?? 0), 0);
    const frase = r.aciertos === r.total ? 'Todas en la primera vuelta. Impecable.' : r.aciertos >= r.total * 0.7 ? 'Muy bien. Quedan pocas flojas.' : 'Las que no salieron van a aparecer más seguido.';
    this.raiz.innerHTML = `<div class="panel velo"><div class="hoja" id="qz-fin"><div class="sello">${r.aciertos}/${r.total}<small>RECONOCIDAS</small></div>
      <h2>${r.puntos} puntos</h2><p class="qz-modo">${r.cfg.seg ? `${r.cfg.seg} segundos por pieza` : 'Sin reloj'}, ${r.cfg.fotos ? 'con fotos' : 'sin fotos'}</p><p>${nuevo && antes ? `Récord nuevo: antes era ${antes}. ` : ''}${frase}</p>
      <ol>${r.resultados.filter((x) => !x.repaso).map((x) => `<li class="${x.via ? '' : 'no'}"><img src="${this.e.foto(x.id)}" alt=""><span><b>${esc(entradaDe(x.id).nombre)}</b><small>${como(x)}</small></span><em>${suma(x)}</em></li>`).join('')}</ol>
      <footer><button class="boton fuerte" data-q="empezar">Otra ronda</button><button class="boton" data-q="preparar">Cambiar opciones</button><button class="boton" data-q="salir">Volver al menú</button><p>De memoria: <b>${deMemoria(this.g, r.cfg.tema)}</b> de ${delTema(r.cfg.tema).length}<br><small>Cuenta la que escribís bien ${DE_MEMORIA} veces sin ayuda.</small></p></footer></div></div>`;
    this.$('[data-q="empezar"]').focus({ preventScroll: true });
  }
}
