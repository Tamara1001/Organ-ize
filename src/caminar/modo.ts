import * as THREE from 'three';
import { conLado, PIEZA, type DatosPieza } from '../contenido/piezas';
import { Efectos } from '../escena/efectos';
import { MODELOS } from '../escena/modelos';
import { escala, rebajada, seCuidaSola } from '../escena/imagen';
import { Post } from '../escena/post';
import { azar, clamp } from '../escena/util';
import type { Partida } from '../guardado';
import type { Sonido } from '../sonido';
import { nivelDe, PRESETS, PUNTOS, REGALO, sanear, tiempoPara, type Ajustes, type Nivel } from './ajustes';
import { Cine, tomas } from './cine';
import { armarBase, type AccionBase, type ApuntadoBase, type Base, type EstadoBase } from './base';
import { abierto, CUPO, MEJORAS, SALAS, salaPara, TURNOS, turnoLibre } from './contenido';
import { resumen } from './base/carteles';
import { armarHub, type CosaHub, type Hub } from './hub';
import { HudDeposito, type Tecla } from './interfaz/hud';
import { Jugador } from './jugador';
import { premiar, SIN_CUENTAS } from './logros';
import { armarMueble } from './muebles';
import { crearCarrito } from './carrito';
import { crearRastro } from './rastros';
import { acepta, armar, desdeHoras, errores, desglose, lugaresDe, notaTurno, puntosPieza, rango, type Armado } from './reglas';
import { construirSala } from './salas';
import { fuerzaEco, Suelta } from './suelta';
import { Ecos } from './ecos';
import { Desorden } from './desorden';
import { cargarManiqui, cargarPedazo, type Maniqui, type Mini } from './maniqui';
import { celdaCarro, entraEn, Huecos, queHace, type Accion } from './manos';
import { PASOS, type IdPaso } from './tutorial';
import { ESCALA, MEDIDAS, type Caja, type DefRastro, type DefSala, type DefTurno, type IdMejora, type IdSala, type Lugar, type Mueble, type PartidaDeposito, type Sala, type TipoMira } from './tipos';

/** Hasta dónde llega el brazo. A un cajón o una heladera que ya se abrió se llega desde un poco más lejos. */
const ALCANCE = 2.7, ALCANCE_ABIERTO = 3.3, MANO = 0.34, MITAD = new THREE.Vector2(0, 0), PUNTO = new THREE.Vector2(), AL_LADO = [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]];
type Blanco = { que: 'pieza'; p: Suelta } | { que: 'lugar'; l: Lugar; parte: 'frente' | 'adentro'; justa: Suelta | null } | { que: 'carrito'; parte: 'manija' | 'bandeja'; justa: Suelta | null } | { que: 'rastro'; r: Olvido } | { que: 'planilla' } | { que: 'puerta' } | { que: 'perdidos' } | { que: 'maniqui'; id: string; mini?: Mini } | { que: 'hub'; q: CosaHub };
/** Lo que harían la E o el clic ahora mismo, con qué pieza, dónde y en qué hueco. */
interface Plan { a: Accion | null; p: Suelta | null; l: Lugar | null; h: number }
const SIN_PLAN = (): Plan => ({ a: null, p: null, l: null, h: -1 }), RAYO = new THREE.Ray(), INVERSA = new THREE.Matrix4();
interface Olvido { def: DefRastro; o: THREE.Object3D; caja: THREE.Box3 }
interface Dependencias { r: THREE.WebGLRenderer; lienzo: HTMLCanvasElement; son: Sonido; partida: Partida; guardar(): void; foto(id: string): string; salir(): void }
/** Completa lo guardado por versiones anteriores. */
function completar({ horas, ...p }: Partial<PartidaDeposito> & { horas?: number } = {}): PartidaDeposito {
  const canjeado = MEJORAS.reduce((a, m) => a + m.precios.slice(0, p.mejoras?.[m.id] ?? 0).reduce((x, y) => x + y, 0), 0);
  const r = { mejoras: {}, ...desdeHoras(horas ?? 0, canjeado), rastros: [], libre: false, logros: {}, presentado: false, tutorial: false, sala: false, sabe: {}, carteles: 'principio' as const, mapita: true, ...p, turnos: { ...p.turnos }, cuentas: { ...SIN_CUENTAS(), ...p.cuentas }, ajustes: sanear(p.ajustes) };
  // cambiaron las teclas: los carteles vuelven a salir
  if (!r.sabe.v4) r.sabe = { v4: 1 };
  for (const h of Object.values(r.turnos)) h.nivel ??= h.dificil ? 2 : 1;
  return r;
}
const DURA_ECO = 8; // segundos que brillan las piezas sueltas
const ALLA = 3; // veces que hay que hacer algo para que su cartel deje de salir
const movimientoReducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const minuscula = (s: string) => s[0].toLowerCase() + s.slice(1);
const giroY = (a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);

/** Dónde se apoya la miniatura de un mueble y cuánto puede ocupar. */
interface Repisa { x: number; y: number; z: number; w: number; h: number; d: number }
const ALTO_COLUMNA = 0.98, geos = new Map<string, THREE.BufferGeometry>();
/** Pie de madera, o de metal en la cámara fría, para mostrar una miniatura. */
function columna(e: Sala['estilo'], fria: boolean) {
  const g = new THREE.Group(), pon = (hace: () => THREE.BufferGeometry, m: THREE.Material, y: number) => {
    const k = `${fria}${g.children.length}`; let q = geos.get(k); if (!q) { q = hace(); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(1), 3)); geos.set(k, q); }
    const o = new THREE.Mesh(q, m); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); }, H = ALTO_COLUMNA;
  if (fria) { pon(() => new THREE.CylinderGeometry(0.17, 0.19, 0.03, 28), e.metal, 0.015); pon(() => new THREE.CylinderGeometry(0.03, 0.03, H - 0.05, 16), e.metal, H / 2); pon(() => new THREE.CylinderGeometry(0.2, 0.2, 0.025, 32), e.metal, H - 0.0125); }
  else { pon(() => new THREE.BoxGeometry(0.36, 0.07, 0.36), e.mueble, 0.035); pon(() => new THREE.BoxGeometry(0.28, H - 0.1, 0.28), e.mueble, H / 2); pon(() => new THREE.BoxGeometry(0.38, 0.035, 0.38), e.mueble, H - 0.0175); }
  return g;
}

/** Modo Depósito: primera persona, una sala por vez, muchas piezas repetidas. */
export class ModoDeposito {
  private escena = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(70, 1, 0.03, 45);
  private post: Post;
  private fx = new Efectos();
  private jug = new Jugador();
  private hud: HudDeposito;
  private save: PartidaDeposito;
  private manosG = new THREE.Group();

  private turno: DefTurno = TURNOS[0];
  private def: DefSala = salaPara(SALAS[0].id, { lados: 'algunos', rotulos: 'es' });
  private aj: Ajustes = sanear(undefined);
  private nivelJuego: Nivel = 1;
  private sala?: Sala;
  private muebles: Mueble[] = [];
  private lugares: Lugar[] = [];
  private cajas: Caja[] = [];
  private carro?: THREE.Group;
  private carroCaja: Caja = { x0: 0, x1: 0, z0: 0, z1: 0, alto: 1 };
  private piezas: Suelta[] = [];
  /** Lo que ya estaba guardado al empezar y nadie sacó todavía. */
  private fijas: Suelta[] = [];
  private hub: Hub | null = null;
  private pendientes = new Set<Lugar>();
  private orden: Suelta[] = [];
  private contadas = new Set<Suelta>();
  private premiados = new Set<Lugar>();
  /** Lugares completos que ya dieron sus puntos. */
  private cobrados = new Set<Lugar>();
  private dePiezas = 0; private deLugares = 0; private cuantasBien = 0; private malFinal = 0;
  private puntos = 0; private rachaMax = 0; private resto = 0; private seAcabo = false; private usoCarro = false;
  private cine: Cine | null = null;
  private lluvia: { t: number; p: Suelta; q: THREE.Vector3; giro: number }[] = [];
  private paso: number | null = null;
  private andado = 0;
  private musicaSi = true;
  private flecha = new THREE.Group();
  private manos = new Huecos<Suelta>(CUPO.brazos);
  private enCarro = new Huecos<Suelta>(CUPO.carrito);
  /** Lo último que se hizo en un cajón o en el carrito: E sigue con eso hasta que se haga otra cosa. */
  private flujo: { en: Lugar | 'carrito'; modo: 'sacar' | 'guardar'; t: number } | null = null;
  private plan: Plan = SIN_PLAN();
  private minis: Mini[] = [];
  private olvidos: Olvido[] = [];
  private hallados: DefRastro[] = [];
  /** Casillero elegido; -1 es la mano vacía. */
  private activa = 0;
  private fallos = 0;
  private pistas = 0;
  private pistasDe = new Map<string, number>();
  private segundos = 0;
  /** `base`: en la sala de ayudantes, eligiendo el próximo turno. */
  private estado: 'fuera' | 'base' | 'cine' | 'jugando' | 'cierre' = 'fuera';
  private base: Base | null = null; private enBase: ApuntadoBase | null = null; private elegido = 0; private extra: IdSala | null = null;

  private hora = 0;
  private antes = 0;
  private agenda: { t: number; f: () => void }[] = [];
  private ray = new THREE.Raycaster();
  private blanco: Blanco | null = null;
  private apretado = false;
  private repetir = 0;
  private racha = 0;
  private gesto: string | null = null;
  private examen: { p: Suelta; de: 'manos' | 'sala' | 'lugar' | 'carrito'; q: THREE.Quaternion } | null = null;
  private atrapado = false;
  private arrastra = false;
  private nivel = 0;
  private automatica = true;
  private pedida = ''; private avisado = false;
  /** Lo que se dibuja de verdad: lo elegido en Ajustes, menos lo que hubo que bajar porque la compu no llegaba. */
  private get dibujada() { return rebajada(this.d.partida.imagen, this.nivel); }
  private ritmo = { t: -0.6, n: 0, antes: 0 };
  private sombras = true;
  private vivo = false;
  private maniqui: Maniqui | null = null;
  private trayendo: Promise<void> = Promise.resolve();
  /** El navegador dio el mouse alguna vez: si no lo da nunca, se juega arrastrando y no hace falta avisar. */
  private tuvoMouse = false;

  constructor(private d: Dependencias) {
    const p = d.partida;
    this.save = p.deposito = completar(p.deposito);
    this.post = new Post(d.r, this.escena, this.cam, 1);
    this.hud = new HudDeposito({
      repetir: () => void this.empezar(this.turno, true), seguir: () => this.atrapar(), salir: () => void this.salir(), base: () => void this.aBase(),
      opciones: () => { this.opciones(); this.d.guardar(); }, guardar: () => this.d.guardar(),
      tutorial: () => { if (this.estado === 'base') { this.recorrer(); return; } this.save.tutorial = false; this.d.guardar(); this.empezarTutorial(); },
      elegir: (x) => { this.elegirPartida(x); this.hud.armar(this.estadoBase); }, armar: () => this.hud.armar(this.estadoBase), empezar: () => this.jugarElegido(),
      foto: d.foto, sonar: (q) => { d.son.iniciar(); d.son[q](); },
    }, this.save, p);
    // los efectos de la mesa están en otra escala; el polvo ambiental lo pone cada sala
    this.fx.grupo.scale.setScalar(ESCALA); this.fx.grupo.children[1].visible = this.fx.grupo.children[2].visible = false;
    // lo que se lleva se achica hacia el ojo: se ve igual, pero nunca atraviesa un mueble
    this.manosG.scale.setScalar(MANO); this.manosG.visible = false;
    this.cam.add(this.manosG); this.armarFlecha(); this.escena.add(this.cam, this.fx.grupo, this.flecha, this.ecos.puntos);
    this.jug.alPisar = (c) => { const piso = this.sala?.piso ?? this.base?.piso; if (piso) this.d.son.paso(piso, c); };
    this.escuchar();
  }

  // ---------- entrar y salir ----------
  entrar() {
    this.vivo = true; this.d.r.shadowMap.autoUpdate = false; this.opciones(); this.tamano();
    this.antes = performance.now(); this.d.r.setAnimationLoop((t) => this.cuadro(t));
    this.d.lienzo.style.cursor = 'default';
    this.armarBase(); if (!this.save.presentado) { this.hud.bienvenida(); return; } this.atrapar(); if (!this.save.sala) this.recorrer();
  }
  private proximo() { const i = TURNOS.findIndex((t) => !(t.id in this.save.turnos)); return i < 0 ? 0 : i; }
  /** De vuelta en la sala de ayudantes, con el próximo turno ya elegido. */
  private async aBase() {
    // el mouse se pide mientras el clic todavía cuenta como gesto
    this.atrapar(); this.estado = 'fuera'; this.manosG.visible = false; this.d.son.ruedas(0); this.d.son.ambiente(null);
    await this.hud.telon(true, 'Sala de ayudantes'); this.hud.cerrar(); this.armarBase(); await this.post.compilar(); this.antes = performance.now(); if (!this.save.sala) this.recorrer(); await this.hud.telon(false);
  }
  private armarBase() {
    this.limpiar(); this.desmontar(); if (!this.extra) this.elegido = this.proximo();
    const b = (this.base ??= armarBase(this.d.r, this.escena)); b.calidad(this.dibujada); this.jug.colocar(b.inicio.x, b.inicio.z, b.inicio.yaw); this.jug.velocidad = 1; this.jug.agachado = false;
    this.estado = 'base'; this.manosG.visible = false; this.sombras = true; this.dibujarBase(); void b.listo.then(() => { this.sombras = true; });
    this.hud.enBase(true); this.hud.jugando(true); this.d.son.musica(this.musicaSi);
  }
  /** La primera visita: la cámara muestra qué hay en cada pared y termina en los ojos de quien juega. */
  private recorrer() {
    const l = this.base!.recorrido; this.cine = new Cine(movimientoReducido() ? l.map((t) => ({ ...t, de: t.a })) : l); this.estado = 'cine'; this.hud.jugando(false); this.contarToma();
  }
  private contarToma() { const x = this.cine?.toma.texto; if (x) this.hud.cine(x[0], x[1]); }
  private terminarRecorrido() {
    this.cine = null; this.hud.cine(null); this.estado = 'base'; this.hud.jugando(true); const i = this.base!.inicio; this.jug.colocar(i.x, i.z, i.yaw);
    this.save.sala = true; this.d.guardar(); this.hud.aviso('Caminá con W, A, S y D. Apuntá a lo que quieras y hacé clic.', 'pista', 8);
  }
  /** La presentación terminó, sola o porque la saltearon. */
  private saltar() { if (this.base) this.terminarRecorrido(); else this.jugar(); }
  private get estadoBase(): EstadoBase { return { partida: this.save, elegido: this.elegido, extra: this.extra, musica: this.musicaSi }; }
  private dibujarBase() {
    this.base!.dibujar(this.estadoBase); this.sombras = true;
    const t = TURNOS[this.elegido], s = SALAS.find((x) => x.id === (this.extra ?? t.sala))!; this.hud.resumen(this.extra ? 'Turno al azar' : t.titulo, s.nombre, nivelDe(this.save.ajustes), this.save.puntos);
  }
  /** Cambia algo de la partida, desde los carteles o desde la planilla. */
  private elegirPartida(x: AccionBase): boolean {
    const p = this.save, son = this.d.son;
    switch (x.a) {
      case 'turno': this.elegido = x.v; this.extra = null; son.papel(); break;
      case 'extra': this.extra = x.v; son.papel(); break;
      case 'libre': p.libre = x.v; if (!x.v) this.extra = null; if (!abierto(p, this.elegido)) this.elegido = this.proximo(); son.papel(); break;
      case 'preset': Object.assign(p.ajustes, PRESETS[x.v].ajustes); son.toca(); break;
      case 'ajuste': (p.ajustes as unknown as Record<string, unknown>)[x.k] = x.v; son.toca(); break;
      default: return false;
    }
    this.d.guardar(); this.dibujarBase(); return true;
  }
  private jugarElegido() { this.base!.toque({ a: 'empezar' }, true); void this.empezar(this.extra ? turnoLibre(SALAS.find((s) => s.id === this.extra)!, 80) : TURNOS[this.elegido]); }
  /** Hace lo que se está mirando en la sala de ayudantes. */
  private hacer(q: ApuntadoBase) {
    const x: AccionBase = q.accion, son = this.d.son, b = this.base!;
    if (!q.puede) { son.error(); b.toque(x, false); if (q.detalle) this.hud.aviso(x.a === 'comprar' ? 'No te alcanzan los puntos.' : `${q.titulo}. ${q.detalle}`, 'mal', 3.5); return; }
    if (this.elegirPartida(x)) { b.toque(x, true); return; }
    switch (x.a) {
      case 'comprar': this.comprar(x.v); this.hud.aviso(`Ahora tenés: ${minuscula(q.titulo)}.`, 'bien', 3.5); break;
      case 'hallazgo': { const r = TURNOS.flatMap((t) => t.rastros).find((r) => r.id === x.v)!; this.soltarMouse(); this.hud.rastro(r, true); return; }
      case 'ficha': this.abrirCuaderno(x.v); return;
      case 'cuaderno': this.abrirCuaderno(); return;
      case 'logros': this.soltarMouse(); son.papel(); this.hud.logros(); return;
      case 'radio': this.usarHub('radio'); break;
      case 'empezar': this.soltarMouse(); son.papel(); this.hud.entrar(resumen(this.estadoBase)); return;
      case 'armar': this.soltarMouse(); son.papel(); b.toque(x, true); this.hud.armar(this.estadoBase); return;
      case 'salir': void this.salir(); return;
    }
    b.toque(x, true); this.d.guardar(); this.dibujarBase();
  }
  private guiarBase() {
    const juega = this.enJuego; this.ray.setFromCamera(MITAD, this.cam); this.ray.far = 6; const q = (this.enBase = juega ? this.base!.apuntar(this.ray) : null);
    this.base!.resaltar(q); if (q?.objetos[0] !== this.marcado) { this.marcado = q?.objetos[0]; if (q) this.d.son.hover(); } this.contorno(q?.objetos.filter((o) => o.visible) ?? []); this.hud.teclas([]);
    if (!q) { this.hud.mira('nada'); return; }
    const [tipo, verbo] = ({ turno: ['elegir', 'Elegir'], extra: ['elegir', 'Elegir'], libre: ['elegir', 'Elegir'], preset: ['elegir', 'Elegir'], ajuste: ['elegir', 'Elegir'], comprar: ['comprar', 'Canjear'], hallazgo: ['ver', 'Mirar'], ficha: ['ver', 'Ver la ficha'], cuaderno: ['ver', 'Abrir'], logros: ['ver', 'Mirar'], radio: ['tocar', this.musicaSi ? 'Apagar' : 'Prender'], empezar: ['salir', 'Jugar'], armar: ['elegir', 'Cambiar'], salir: ['salir', 'Volver al menú'] } as Record<AccionBase['a'], [TipoMira, string]>)[q.accion.a];
    this.hud.mira(q.puede ? tipo : 'lleno', q.puede ? verbo : q.accion.a === 'comprar' ? 'No te alcanza' : 'Cerrado', q.titulo === verbo ? '' : q.titulo, '', q.accion.a === 'ficha' || q.accion.a === 'preset' ? '' : q.detalle);
  }
  private async salir() {
    this.soltarMouse(); await this.hud.telon(true);
    this.estado = 'fuera'; this.vivo = false; this.hud.cerrar(); this.hud.jugando(false);
    this.d.son.ruedas(0); this.d.son.ambiente(null); this.limpiar(); this.desmontar(); this.base?.soltar(); this.base = null; this.hud.enBase(false);
    this.d.r.shadowMap.autoUpdate = true;
    this.d.salir(); await this.hud.telon(false);
  }
  private opciones() {
    const p = this.d.partida; this.d.son.volumenEfectos = p.efectos; this.d.son.volumenMusica = p.musica;
    this.jug.sensibilidad = p.sensibilidad; const k = JSON.stringify(p.imagen); if (k !== this.pedida) { this.pedida = k; this.automatica = seCuidaSola(p.imagen); this.avisado = false; this.ritmo.antes = 0; this.aplicarCalidad(0); }
  }
  private comprar(id: IdMejora) {
    const m = MEJORAS.find((x) => x.id === id)!, n = this.save.mejoras[id] ?? 0, precio = m.precios[n];
    if (precio === undefined || this.save.puntos < precio) { this.d.son.error(); return; }
    this.save.puntos -= precio; this.save.mejoras[id] = n + 1; this.d.son.compra(); this.d.guardar();
  }
  private nivelDe(id: IdMejora) { return this.save.mejoras[id] ?? 0; }
  private get cupoManos() { return CUPO.brazos + CUPO.porBrazos * this.nivelDe('brazos'); }
  private get cupoCarro() { return CUPO.carrito + CUPO.porCarrito * this.nivelDe('carrito'); }
  private get enMano(): Suelta | undefined { return this.manos.en(this.activa); }

  // ---------- armar la sala y el turno ----------
  private desmontar() {
    this.sala?.soltar(); for (const m of this.muebles) { m.grupo.removeFromParent(); m.soltar(); }
    this.maniqui?.grupo.removeFromParent(); this.maniqui?.soltar(); this.maniqui = null; this.hub?.soltar(); this.hub = null; for (const m of this.minis) m.soltar(); this.minis = [];
    this.carro?.removeFromParent(); this.carro = undefined; this.sala = undefined; this.muebles = []; this.lugares = [];
  }
  private montar(def: DefSala, a?: Armado) {
    // la sala se reaprovecha si los muebles ocupan lo mismo; los muebles se rearman siempre, con los huecos justos
    const planta = (d: DefSala) => d.id + d.muebles.map((m) => m.columnas).join();
    if (!this.sala || planta(def) !== planta(this.def)) {
      this.desmontar(); this.sala = construirSala(def, this.d.r, this.escena); this.sala.calidad(this.dibujada);
      this.carro = crearCarrito(); this.escena.add(this.carro);
      this.hub = armarHub(def); this.escena.add(this.hub.grupo);
      const q = def.maniqui;
      // si no se pudo traer se juega igual, sin maniquí
      this.trayendo = cargarManiqui().then((m) => {
        if (this.def.id !== def.id || this.maniqui || !this.sala) { m.soltar(); return; }
        this.maniqui = m; m.grupo.position.set(q.x, 0, q.z); m.grupo.rotation.y = q.giro; this.escena.add(m.grupo); m.grupo.updateMatrixWorld(true); this.sombras = true;
      }).catch((e) => console.warn('Sin maniquí:', e));
    }
    this.def = def;
    for (const m of this.muebles) { m.grupo.removeFromParent(); m.soltar(); }
    let k = 0;
    this.muebles = def.muebles.map((m) => armarMueble(m, m.lugares.map((l) => { const i = k++; return { cupo: Math.max(1, a?.cupos[i] ?? 4), tam: this.tamPara(a ? [...a.puestas[i], ...a.sueltas.filter((p) => acepta(p, l))] : []) }; }), this.sala!.estilo));
    this.lugares = this.muebles.flatMap((m) => m.lugares);
    this.escena.add(...this.muebles.map((m) => m.grupo));
    const muebles = this.muebles; for (const m of this.minis) m.soltar(); this.minis = [];
    const bases = this.ponerColumnas();
    this.trayendo = this.trayendo.then(() => Promise.all(muebles.map(async (m) => {
      if (!m.def.pedazo) return;
      const mini = await cargarPedazo(m.def.pedazo), g = mini.grupo; if (this.muebles !== muebles) { mini.soltar(); return; }
      const q = m.grupo.userData.repisa as Repisa | undefined; if (!q) { mini.soltar(); return; }
      g.position.set(q.x, q.y, q.z); g.scale.setScalar(Math.min(q.w / mini.tam.x, q.h / mini.tam.y, q.d / mini.tam.z)); m.grupo.add(g); this.minis.push(mini); this.sombras = true;
    }))).then(() => {}).catch((e) => console.warn('Sin pedazos:', e));
    const q = def.maniqui, c = Math.abs(Math.cos(q.giro)), s = Math.abs(Math.sin(q.giro)), w = (0.66 * c + 0.48 * s) / 2, d = (0.66 * s + 0.48 * c) / 2;
    this.cajas = [...this.sala.cajas, ...this.muebles.map((m) => m.caja), ...bases, this.hub!.caja, { x0: q.x - w, x1: q.x + w, z0: q.z - d, z1: q.z + d, alto: 1.77 }];
    this.sombras = true;
  }
  /** Las heladeras y vitrinas no tienen dónde mostrar la miniatura a la altura de los ojos: va en una columna al costado, del lado que haya lugar. */
  private ponerColumnas(): Caja[] {
    const R = 0.2, choca = (x: number, z: number, r: number, c: Caja) => x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r, puestas: Caja[] = [], q = this.def.maniqui, fijo = [...this.sala!.cajas, ...this.muebles.map((m) => m.caja), this.hub!.caja, { x0: q.x - 0.4, x1: q.x + 0.4, z0: q.z - 0.4, z1: q.z + 0.4, alto: 1.8 }];
    for (const m of this.muebles) {
      if (!m.def.pedazo || m.grupo.userData.repisa) continue;
      const a = (m.def.giro * Math.PI) / 2, medio = (m.def.columnas * MEDIDAS[m.def.tipo].col) / 2, W = this.def.ancho / 2 - R, F = this.def.fondo / 2 - R;
      busca: for (const lejos of [0.28, 0.5, 0.75]) for (const lado of [-1, 1]) for (const z of [0.12, 0.35]) {
        const x = lado * (medio + lejos), wx = m.def.x + Math.cos(a) * x + Math.sin(a) * z, wz = m.def.z - Math.sin(a) * x + Math.cos(a) * z, ex = wx + Math.sin(a) * 0.75, ez = wz + Math.cos(a) * 0.75;
        if (Math.abs(wx) > W || Math.abs(wz) > F || [...fijo, ...puestas].some((c) => choca(wx, wz, R, c) || choca(ex, ez, 0.3, c))) continue;
        const c = columna(this.sala!.estilo, this.def.id === 'frio'); c.position.set(x, 0, z); m.grupo.add(c); m.grupo.userData.repisa = { x, y: ALTO_COLUMNA, z, w: 0.46, h: 0.72, d: 0.46 } satisfies Repisa;
        puestas.push({ x0: wx - R, x1: wx + R, z0: wz - R, z1: wz + R, alto: 1.7 }); break busca;
      }
    }
    return puestas;
  }
  private tamPara(piezas: DatosPieza[]) {
    const t = { w: 0.08, h: 0.06, d: 0.08 };
    for (const id of new Set(piezas.map((d) => d.id))) { const b = MODELOS.get(id)!.boundingBox!; t.w = Math.max(t.w, (b.max.x - b.min.x) * ESCALA); t.h = Math.max(t.h, (b.max.y - b.min.y) * ESCALA); t.d = Math.max(t.d, (b.max.z - b.min.z) * ESCALA); }
    return t;
  }
  /** Las que ya estaban guardadas, cada una en su hueco. */
  private precargar(a: Armado) {
    this.fijas = [];
    this.lugares.forEach((l, i) => a.puestas[i].forEach((d, h) => {
      const p = new Suelta(d), s = l.hueco(h, p.tam); p.deAntes = true; p.donde = 'lugar'; p.lugar = l; p.hueco = h; p.nodo.position.set(s.x, s.y, s.z); p.nodo.scale.setScalar(ESCALA * s.k); p.nodo.quaternion.copy(giroY(s.giro)); l.nodo.add(p.nodo); this.fijas.push(p);
    }));
    this.pendientes = new Set(this.lugares.filter((_, i) => a.sueltas.some((p) => acepta(p, this.lugares[i].def))));
    for (const l of this.lugares) { this.verDentro(l, false); if (!this.pendientes.has(l)) l.sellar(true); }
  }
  /** Lo que hay en un cajón cerrado no se dibuja. */
  private verDentro(l: Lugar, si: boolean) { if (l.mueble.def.tipo === 'cajonera') for (const p of [...this.fijas, ...this.piezas]) if (p.lugar === l && p.donde === 'lugar') p.nodo.visible = si; }
  private limpiar() {
    for (const p of [...this.piezas, ...this.fijas]) p.quitar();
    for (const o of this.olvidos) o.o.removeFromParent();
    this.piezas = []; this.fijas = []; this.orden = []; this.lluvia = []; this.contadas.clear(); this.premiados.clear(); this.cobrados.clear(); this.pendientes.clear(); this.manos = new Huecos(this.cupoManos); this.enCarro = new Huecos(this.cupoCarro); this.flujo = null; this.plan = SIN_PLAN(); this.olvidos = []; this.hallados = []; this.agenda = []; this.pistasDe.clear();
    this.activa = this.fallos = this.pistas = this.segundos = this.racha = this.rachaMax = this.puntos = this.dePiezas = this.deLugares = this.cuantasBien = this.malFinal = this.resto = 0; this.seAcabo = this.usoCarro = false; this.cine = null; this.paso = null; this.eco = null; this.ofrecio = false; this.ultima = this.hora; this.blanco = null; this.examen = null; this.apretado = false; this.jug.carro = null;
  }
  private colocarInicio() {
    this.jug.colocar(0, this.def.fondo / 2 - 1.15, 0); this.jug.carro = null;
    this.carro!.position.set(this.def.carrito.x, 0, this.def.carrito.z); this.carro!.rotation.y = 0; this.cajaCarro();
  }
  private cajaCarro() {
    const c = this.carro!, s = Math.abs(Math.sin(c.rotation.y)), k = Math.abs(Math.cos(c.rotation.y)), w = (0.62 * k + 0.95 * s) / 2, d = (0.62 * s + 0.95 * k) / 2;
    Object.assign(this.carroCaja, { x0: c.position.x - w, x1: c.position.x + w, z0: c.position.z - d, z1: c.position.z + d });
  }
  private async empezar(t: DefTurno, repite = false) {
    // el mouse se pide ahora, mientras el clic todavía cuenta como gesto
    this.atrapar(); this.estado = 'fuera';
    const a = (this.aj = { ...this.save.ajustes }), def = salaPara(t.sala, a), plan = armar(t, def, a);
    this.nivelJuego = nivelDe(a); this.turno = t;
    await this.hud.telon(true, def.nombre);
    this.hud.cerrar(); this.limpiar(); this.base?.soltar(); this.base = null; this.hud.enBase(false); this.hud.jugando(false); this.montar(def, plan); this.precargar(plan);
    this.piezas = plan.sueltas.sort(() => Math.random() - 0.5).map((d) => new Suelta(d));
    const lio = new Desorden(def, this.cajas, this.sala!.rincones, a.donde === 'mesas' ? 'mesas' : t.reparto === 'mesas' ? 'suelto' : t.reparto);
    // primero lo grande: lo chico queda arriba y a la vista
    for (const p of [...this.piezas].sort((a, b) => b.tam.x * b.tam.z - a.tam.x * a.tam.z)) {
      const q = lio.poner({ w: p.tam.x, d: p.tam.z, h: p.tam.y }); p.nodo.position.set(q.x, q.y, q.z); p.nodo.quaternion.copy(giroY(q.giro)); this.escena.add(p.nodo);
      this.lluvia.push({ t: 0, p, q: p.nodo.position.clone(), giro: q.giro });
    }
    this.olvidos = t.rastros.map((r) => {
      const o = crearRastro(r.tipo), q = lio.enPiso({ w: 0.45, d: 0.45, h: 0.3 });
      o.position.set(q.x, q.y, q.z); o.rotation.y = q.giro; this.escena.add(o); o.updateMatrixWorld(true);
      return { def: r, o, caja: new THREE.Box3().setFromObject(o).expandByScalar(0.06) };
    });
    this.jug.velocidad = 1 + 0.14 * this.nivelDe('zapatillas');
    this.resto = a.meta === 'tiempo' ? tiempoPara(this.piezas.length, this.nivelJuego) : 0;
    this.colocarInicio(); this.anotar(); this.hud.empezar(def, this.save.mapita);
    this.d.son.iniciar(); this.d.son.musica(this.musicaSi); this.d.son.ambiente(def.id);
    await this.trayendo;
    await this.post.compilar();
    this.sombras = true; this.antes = performance.now(); this.ritmo.t = -0.6; this.ritmo.n = 0;
    if (repite || movimientoReducido()) { this.lluvia = []; this.jugar(); await this.hud.telon(false); return; }
    // el desorden cae mientras la cámara recorre la sala
    const orden = [...this.lluvia].sort((a, b) => a.q.y - b.q.y); orden.forEach((x, i) => { x.t = 0.35 + (i / orden.length) * 2.9 + azar(0, 0.18); x.p.nodo.visible = false; });
    this.lluvia = orden; this.cine = new Cine(tomas(def)); this.caido = 0; this.estado = 'cine'; this.hud.cine(def.nombre, t.titulo);
    await this.hud.telon(false);
  }
  /** Termina la presentación, sola o porque la saltearon. */
  private jugar() {
    for (const x of this.lluvia) { x.p.nodo.visible = true; x.p.irA(this.escena, x.q, giroY(x.giro), ESCALA, 0.01, 0); }
    this.lluvia = []; this.cine = null; this.hud.cine(null);
    this.colocarInicio(); this.sombras = true; this.hud.jugando(true); this.manosG.visible = true; this.estado = 'jugando'; this.refrescar();
    const x = this.aj.revisa === 'final' ? ' Cuando termines, firmá la planilla junto a la puerta.' : '';
    if (this.save.tutorial) this.hud.consigna(this.turno.titulo, this.turno.consigna + x); else this.empezarTutorial();
    this.d.son.papel();
  }

  // ---------- primeros pasos ----------
  private empezarTutorial() { if (this.estado !== 'jugando') return; this.paso = 0; this.andado = 0; this.verPaso(); }
  private verPaso() {
    const k = this.paso; if (k === null) { this.hud.paso(null); return; }
    const p = PASOS[k], act = this.enMano, l = act && this.destino(act);
    this.hud.paso({ n: k + 1, de: PASOS.length, titulo: p.titulo, texto: p.texto({ mueble: l ? l.mueble.def.cartel : '' }), teclas: p.teclas });
  }
  private terminarTutorial(texto: string) { this.paso = null; this.save.tutorial = true; this.d.guardar(); this.hud.paso(null); this.hud.aviso(texto, 'bien', 6); }
  /** Anota que ya sabe hacer algo, y avanza el tutorial si era lo que se pedía. */
  private hizo(que: string) {
    this.save.sabe[que] = Math.min(9, (this.save.sabe[que] ?? 0) + 1);
    if (this.paso === null) return;
    const espera: IdPaso = PASOS[this.paso].id;
    // si se adelantó un paso, el que se salteó se da por hecho
    if (que === espera || que === PASOS[this.paso + 1]?.id) {
      this.d.son.nota(Math.min(7, this.paso)); this.paso += que === espera ? 1 : 2; if (this.paso >= PASOS.length) { this.terminarTutorial('Listo, ya sabés todo lo necesario. A ordenar.'); return; }
    }
    this.verPaso();
  }
  private luego(t: number, f: () => void) { this.agenda.push({ t: this.hora + t, f }); }
  private anotar() {
    const v = this.valen; this.sala!.anotar([this.turno.titulo, `Guardadas: ${v.filter((p) => p.donde === 'lugar').length} de ${v.length}`, this.aj.revisa === 'final' ? 'Firmar al terminar' : 'Se revisa al cerrar']);
    this.hub?.dibujar(this.faltantes());
  }
  /** Cuántas faltan en cada mueble, por orden. */
  private faltantes() { return this.muebles.map((m) => m.lugares.reduce((a, l) => a + (this.pendientes.has(l) ? this.faltanEn(l) : 0), 0)); }

  // ---------- acciones ----------
  /** Se camina y se mira: en un turno o en la sala de ayudantes. */
  private get enJuego() { return (this.estado === 'jugando' || this.estado === 'base') && !this.hud.abierto; }
  /** El lado se dice solo si en esta sala importa. */
  private nombre(d: DatosPieza) { return this.lugares.some((l) => l.def.pide.lado && acepta(d, l.def)) ? conLado(d) : d.nombre; }
  private destino(p: Suelta) { return this.lugares.find((l) => !l.sellado && acepta(p.datos, l.def)); }
  /** Las del turno, más las que ya estaban y ahora andan afuera. */
  private get valen() { return this.piezas.filter((p) => !p.deAntes || p.donde !== 'lugar'); }
  private refrescar() {
    this.hud.carga(this.manos.lista.map((p) => p && { id: p.datos.id, nombre: this.nombre(p.datos), latin: p.datos.latin }), this.activa, !this.aj.nombreMano);
    this.hud.carrito(this.enCarro.lista.map((p) => p && p.datos.id), !!this.jug.carro);
    const listos = [...this.pendientes].filter((l) => (this.aj.revisa === 'final' ? !l.abierto && !this.faltanEn(l) : l.sellado)).length;
    const v = this.valen; this.hud.avance(v.filter((p) => p.donde === 'lugar').length, v.length, listos, this.pendientes.size);
    this.hud.muebles(this.faltantes());
  }
  /** Saca la pieza de donde esté, sin moverla. Un lugar completo pierde el sello, y al reponerla lo recupera sin volver a sumar. */
  private desligar(p: Suelta) {
    const l = p.lugar, k = this.fijas.indexOf(p); if (k >= 0) { this.fijas.splice(k, 1); this.piezas.push(p); this.contadas.add(p); }
    if (l && (l.sellado || !this.pendientes.has(l))) { l.sellar(false); this.pendientes.add(l); this.premiados.add(l); this.cobrados.add(l); }
    this.manos.sacar(p); this.enCarro.sacar(p);
    p.lugar = null; p.hueco = -1; p.nodo.visible = true; p.cerca(false); this.orden = this.orden.filter((x) => x !== p);
  }
  private aManos(p: Suelta): boolean {
    if (this.manos.lleno) { this.lleno(); return false; }
    this.desligar(p); p.donde = 'manos'; p.cerca(true); this.activa = this.manos.poner(p, this.activa);
    const s = this.sitioMano(this.activa, true); p.irA(this.manosG, s.p, s.q, s.s, 0.24, 0.12);
    this.d.son.agarrar(p.material); this.jug.golpe(0.5); this.sombras = true; this.ultima = this.hora; this.refrescar(); this.hizo('agarrar'); return true;
  }
  private aCarro(p: Suelta, en = -1): boolean {
    if (this.enCarro.lleno) { this.hud.aviso('El carrito está lleno.', 'mal', 2); this.d.son.error(); return false; }
    const i = this.manos.de(p); this.desligar(p); p.donde = 'carrito';
    const s = this.sitioCarro(this.enCarro.poner(p, en), p); if (i >= 0) this.activa = this.manos.proximo(i);
    p.irA(this.carro!, s.p, s.q, s.s, 0.3, 0.22, () => { this.d.son.soltarMesa(p.material, 0.5); this.sombras = true; });
    this.d.son.agarrar(p.material); this.refrescar(); this.hizo('cargar'); return true;
  }
  private guardarEn(p: Suelta, l: Lugar, en = -1): boolean {
    const usados = this.ocupados(l); let h = 0; while (usados.has(h)) h++;
    if (en >= 0 && en < l.cupo && !usados.has(en)) h = en;
    if (h >= l.cupo) { this.hud.aviso('Acá no entra nada más.', 'mal', 2); this.d.son.error(); l.sacudir('mal'); return false; }
    const i = this.manos.de(p); this.desligar(p); p.donde = 'lugar'; p.lugar = l; p.hueco = h; this.orden.push(p);
    const s = l.hueco(h, p.tam);
    p.irA(l.nodo, new THREE.Vector3(s.x, s.y, s.z), giroY(s.giro), ESCALA * s.k, 0.26, 0.16, () => { this.d.son.encastrar(p.material); l.sacudir('bien'); this.jug.golpe(0.35); this.sombras = true; });
    // sigue con otra igual, si queda
    const otra = this.manos.lista.findIndex((x) => x?.datos.id === p.datos.id); this.activa = otra >= 0 ? otra : this.manos.proximo(i);
    this.refrescar(); this.hizo('guardar'); return true;
  }
  private dejar() {
    const p = this.enMano; if (!p) return;
    const i = this.activa, r = this.ray.ray, q = new THREE.Vector3(); let mejor = 2.3, y = 0, mesa: (typeof this.def.apoyos)[number] | null = null;
    for (const a of this.def.apoyos) {
      const t = (a.alto - r.origin.y) / r.direction.y; if (!(t > 0.3 && t < mejor)) continue;
      r.at(t, q); if (Math.abs(q.x - a.x) < a.w / 2 - 0.05 && Math.abs(q.z - a.z) < a.d / 2 - 0.05) { mejor = t; y = a.alto; mesa = a; }
    }
    r.at(mejor, q);
    if (y === 0) { const f = this.jug.frente, l = r.direction.y < -0.1 ? clamp((-r.origin.y / r.direction.y) * Math.hypot(r.direction.x, r.direction.z), 0.6, 1.8) : 1.1; q.set(this.jug.p.x + f.x * l, 0, this.jug.p.z + f.z * l); }
    q.y = y; this.despejar(p, q, mesa); this.tirar(p, q, 0.3); this.activa = this.manos.proximo(i); this.flujo = null; this.refrescar(); this.hizo('soltar');
  }
  /** Corre `q` lo justo para que la pieza no quede debajo de un mueble ni metida en otra. Si no hay lugar, cae a los pies. */
  private despejar(p: Suelta, q: THREE.Vector3, mesa: { x: number; z: number; w: number; d: number } | null) {
    const radio = (x: Suelta) => Math.max(0.05, (x.tam.x + x.tam.z) / 4), r = radio(p), W = this.def.ancho / 2 - r, F = this.def.fondo / 2 - r, cajas = [...this.cajas, this.carroCaja];
    const otras = this.piezas.filter((x) => x !== p && x.donde === 'sala' && Math.abs(x.destino.y - q.y) < 0.35 && x.destino.distanceTo(q) < 2);
    const libre = (x: number, z: number) => (mesa ? Math.abs(x - mesa.x) < mesa.w / 2 - 0.05 && Math.abs(z - mesa.z) < mesa.d / 2 - 0.05 : Math.abs(x) < W && Math.abs(z) < F && !cajas.some((c) => x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r))
      && !otras.some((o) => Math.hypot(o.destino.x - x, o.destino.z - z) < (r + radio(o)) * 0.85);
    for (const [cx, cz] of [[q.x, q.z], [this.jug.p.x, this.jug.p.z]]) {
      if (mesa && cx !== q.x) break;
      for (let d = 0; d <= 1.2; d += 0.08) for (let k = 0, n = d ? 14 : 1; k < n; k++) { const a = (k / n) * 6.283 + d * 9, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (libre(x, z)) { q.x = x; q.z = z; return; } }
    }
    if (!mesa) q.set(this.jug.p.x, q.y, this.jug.p.z);
  }
  private tirar(p: Suelta, q: THREE.Vector3, arco: number) {
    this.desligar(p); p.donde = 'sala';
    p.irA(this.escena, q, giroY(azar(0, 6.28)), ESCALA, 0.3 + arco * 0.35, arco, () => { this.d.son.soltarMesa(p.material, 0.8); this.sombras = true; });
  }
  private abrir(l: Lugar) { l.abrir(); this.verDentro(l, true); this.sonarMueble(l, true); this.sombras = true; this.hizo('abrir'); }
  private cerrar(l: Lugar) {
    if (this.flujo?.en === l) this.flujo = null;
    l.cerrar(); this.sonarMueble(l, false); this.sombras = true; this.refrescar(); this.luego(0.7, () => { if (!l.abierto) this.verDentro(l, false); });
    const dentro = this.piezas.filter((p) => p.lugar === l);
    if (this.aj.revisa === 'final') { if (!this.faltanEn(l)) this.regalar(l); this.anotar(); } else if (dentro.length) this.luego(0.42, () => this.revisar(l));
    this.hizo('cerrar');
  }
  /** Contra reloj, cada lugar completo devuelve unos segundos, una sola vez. */
  private regalar(l: Lugar) {
    if (this.aj.meta !== 'tiempo' || this.premiados.has(l) || !this.pendientes.has(l)) return;
    this.premiados.add(l); this.resto += REGALO; this.hud.suma(`+${REGALO} s`);
  }
  /** Suma una pieza bien guardada, una sola vez. */
  private contar(p: Suelta) {
    if (this.contadas.has(p)) return 0;
    this.contadas.add(p); this.racha++; this.rachaMax = Math.max(this.rachaMax, this.racha); const n = puntosPieza(this.racha); this.puntos += n; this.dePiezas += n; this.cuantasBien++; return n;
  }
  private fallar(n: number) { this.fallos += n; this.racha = 0; this.puntos = Math.max(0, this.puntos + PUNTOS.mal * n); }
  private revisar(l: Lugar) {
    if (l.abierto || l.sellado || this.estado !== 'jugando') return;
    const dentro = this.orden.filter((p) => p.lugar === l), mal = dentro.filter((p) => !acepta(p.datos, l.def));
    let suma = 0; for (const p of dentro) if (!mal.includes(p)) suma += this.contar(p);
    if (mal.length) {
      this.fallar(mal.length); l.abrir(); this.verDentro(l, true); this.sonarMueble(l, true); l.sacudir('mal'); this.d.son.error(); if (this.aj.meta === 'puntaje') this.hud.suma(String(PUNTOS.mal * mal.length), true);
      mal.forEach((p, k) => this.luego(0.22 + k * 0.13, () => { if (p.lugar !== l) return; const q = l.frente(); q.x += azar(-0.35, 0.35); q.z += azar(-0.35, 0.35); this.tirar(p, q, 0.75); this.refrescar(); }));
      const p = mal[0], quien = this.aj.nombreMano ? this.nombre(p.datos) : 'La que saltó';
      this.hud.aviso(`Acá no va. ${quien}: ${p.datos.nombre === l.def.pide.nombre && p.datos.lado ? 'es del otro lado del cuerpo.' : minuscula(p.datos.pistas[1])}`, 'mal', 7);
      return;
    }
    const n = this.faltanEn(l), nuevo = !n && !this.cobrados.has(l); if (nuevo) { this.cobrados.add(l); suma += PUNTOS.lugar; this.puntos += PUNTOS.lugar; this.deLugares += PUNTOS.lugar; }
    if (suma && this.aj.meta === 'puntaje') this.hud.suma('+' + suma);
    if (n > 0) { this.d.son.nota(1); this.hud.aviso(`Está bien. Todavía ${n === 1 ? 'falta 1' : 'faltan ' + n}.`, 'pista', 3); this.anotar(); return; }
    this.regalar(l);
    const c = this.centro(l); l.sellar(true); this.d.son.sello(); this.d.son.nota(this.selladas++ % 12); this.fx.marcar(c.clone().divideScalar(ESCALA), 'bien'); if (nuevo) { this.fx.papelitos(c.divideScalar(ESCALA), 16, 0.8); this.fx.sacudir(0.2); }
    this.sombras = true; this.refrescar(); this.anotar();
    if ([...this.pendientes].every((x) => x.sellado)) this.terminar();
  }
  private selladas = 0;
  private faltanEn(l: Lugar): number { return Math.max(0, l.cupo - [...this.fijas, ...this.piezas].filter((p) => p.lugar === l).length); }
  private centro(l: Lugar) { const c = new THREE.Vector3(); new THREE.Box3().setFromObject(l.blancos[0]).getCenter(c); return c; }
  private sonarMueble(l: Lugar, abre: boolean) {
    const s = this.d.son, t = l.mueble.def.tipo;
    if (t === 'heladera') s.heladera(abre); else if (t === 'vitrina') s.vidrio(abre); else if (abre) s.cajonDesliza(true); else { s.cajonDesliza(false); this.luego(0.2, () => s.cajonCierra()); }
  }
  private firmar() {
    const sueltas = this.piezas.filter((p) => p.donde !== 'lugar').length;
    if (this.aj.revisa === 'cerrar' && !sueltas) { this.hud.aviso('Está todo guardado. Falta cerrar los lugares que quedaron abiertos.', 'pista', 5); return; }
    this.soltarMouse();
    this.hud.confirmar(sueltas ? `${sueltas === 1 ? 'Queda 1 pieza' : `Quedan ${sueltas} piezas`} sin guardar. ¿Firmás igual?` : '¿Firmás el fin del turno? Se va a revisar todo.', () => this.terminar());
  }
  private terminar() {
    if (this.estado !== 'jugando') return;
    if (this.paso !== null) this.terminarTutorial('Lo esencial ya lo sabés. El resto está en la pausa.');
    this.estado = 'cierre'; this.jug.carro = null; this.flecha.visible = false; this.d.son.ruedas(0); this.hud.mira('nada'); this.contorno([]); this.verFantasma(undefined, null, -1); this.hud.teclas([]);
    let k = 0;
    for (const l of this.lugares) {
      const dentro = this.piezas.filter((p) => p.lugar === l); if (l.abierto) l.cerrar();
      if (this.aj.revisa === 'final' && !l.sellado && dentro.length && dentro.every((p) => acepta(p.datos, l.def))) this.luego(0.5 + k * 0.13, ((n) => () => { l.sellar(true); this.d.son.nota(n); this.sombras = true; })(k++));
    }
    if (this.aj.revisa === 'final') for (const p of this.orden) if (acepta(p.datos, p.lugar!.def)) this.contar(p); else this.fallarFinal();
    if (this.aj.revisa === 'final') this.deLugares = PUNTOS.lugar * [...this.pendientes].filter((l) => { if (this.cobrados.has(l)) return false; const d = this.piezas.filter((p) => p.lugar === l); return !this.faltanEn(l) && d.every((p) => acepta(p.datos, l.def)); }).length;
    if (this.aj.revisa === 'final') this.puntos += this.deLugares;
    if (this.seAcabo) this.luego(0.4, () => { this.d.son.error(); this.hud.aviso('Se acabó el tiempo.', 'mal', 3); });
    else this.luego(0.9 + k * 0.13, () => { this.d.son.victoria(); this.d.son.cotillon(); const f = this.jug.frente; this.fx.papelitos(this.jug.p.clone().addScaledVector(f, 1.8).setY(1.5).divideScalar(ESCALA), 70, 1); });
    this.luego(2.6 + k * 0.13, () => this.resultado());
  }
  /** En la revisión final los errores ya bajan la nota: acá solo cortan la racha y restan puntos. */
  private fallarFinal() { this.racha = 0; this.malFinal++; this.puntos = Math.max(0, this.puntos + PUNTOS.mal); }
  private resultado() {
    const t = this.turno, p = this.save, n = this.nivelJuego, meta = this.aj.meta, malas = errores(this.piezas.map((p) => ({ pieza: p.datos, en: p.lugar?.def ?? null })), lugaresDe(this.def));
    // al cerrar, cada rechazo pesa la mitad, porque se pudo corregir
    const bien = (x: Suelta) => !!x.lugar && acepta(x.datos, x.lugar.def), total = this.piezas.filter((x) => !x.deAntes || !bien(x)).length, nota = notaTurno(total, malas.length + this.fallos * 0.5, this.pistas), previa = p.turnos[t.id], nuevas = this.hallados.filter((r) => !p.rastros.includes(r.id));
    const sobra = meta === 'tiempo' && !this.seAcabo ? this.resto : 0, cuenta = desglose({ piezas: this.cuantasBien, dePiezas: this.dePiezas, rachaMax: this.rachaMax, lugares: this.deLugares / PUNTOS.lugar, errores: this.fallos + this.malFinal, puntos: this.puntos, pistas: this.pistas, sobra, nivel: n, hallazgos: nuevas.length }), puntos = cuenta.turno, cual = meta === 'tiempo' ? 'tiempo' : 'puntos', antes = previa?.[cual] ?? null, record = meta !== 'tranquilo' && !t.libre && !this.seAcabo && puntos > (antes ?? 0);
    const i = TURNOS.indexOf(t), sig = t.libre ? undefined : TURNOS[i + 1], abre = !previa && !p.libre && !this.seAcabo && sig && sig.sala !== t.sala ? SALAS.find((s) => s.id === sig.sala)!.nombre : null;
    if (!t.libre && !this.seAcabo) {
      const mejor = !previa || n > (previa.nivel ?? 1) || (n === previa.nivel && nota >= previa.nota);
      p.turnos[t.id] = { ...(mejor ? { ...previa, nota, dificil: n === 3, nivel: n } : previa!), ...(record ? { [cual]: puntos } : {}) };
    }
    const ganados = cuenta.total, detalle = cuenta.renglones, antesDe = rango(p.total).nombre;
    p.puntos += ganados; p.total += ganados; for (const r of nuevas) p.rastros.push(r.id);
    const ahora = rango(p.total).nombre, buenas = new Set(this.piezas.filter(bien).map((x) => x.datos.id));
    for (const id of buenas) if (!this.d.partida.fichas.includes(id)) this.d.partida.fichas.push(id);
    const r = { turno: t, ajustes: this.aj, nivel: n, meta, nota, segundos: Math.round(this.segundos), guardadas: total - malas.length, total, pistas: this.pistas, rechazos: this.fallos, rachaMax: this.rachaMax, puntos, antes, record, seAcabo: this.seAcabo, errores: malas, ganados, detalle, subio: ahora === antesDe ? null : ahora, rastros: this.hallados, abreSala: abre, haySiguiente: !this.seAcabo && !!sig && abierto(p, i + 1), logros: [] as string[] };
    r.logros = premiar({ r, p, bien: buenas, usoCarro: this.usoCarro, sobra: meta === 'tiempo' ? this.resto : 0 });
    this.d.guardar(); this.estado = 'fuera'; this.soltarMouse(); this.manosG.visible = false; this.hud.jugando(false);
    this.hud.resultado(r);
  }
  private pista() {
    if (this.aj.pistas === 'no') { this.hud.aviso('En esta partida no hay pistas.', 'pista', 3); return; }
    const p = this.examen?.p ?? this.enMano ?? this.mirada;
    if (!p) { this.hud.aviso('Agarrá o mirá una pieza y pedí la pista de nuevo.', 'pista', 3); return; }
    const id = p.datos.id, k = this.pistasDe.get(id) ?? 0, n = this.aj.nombreMano ? p.datos.nombre : 'Esta';
    this.pistasDe.set(id, k + 1); if (k < 3) this.cobrarPista(); this.d.son.pista();
    const l = this.lugares.find((x) => acepta(p.datos, x.def))!;
    this.hud.aviso(k < 2 ? `${n}: ${minuscula(p.datos.pistas[k])}` : `${n} va en «${l.def.rotulo}», en el mueble ${l.mueble.def.cartel}.`, 'pista', 8); this.hizo('pista');
  }
  private cobrarPista() { if (this.aj.pistas === 'cuestan') this.pistas++; }
  private usarCarro() {
    if (this.jug.carro) { this.jug.carro = null; this.d.son.ruedas(0); this.cajaCarro(); this.d.son.soltarMesa('hueso', 0.7); this.sombras = true; }
    else { const g = this.carro!, a = Math.atan2(this.jug.p.x - g.position.x, this.jug.p.z - g.position.z); g.rotation.y = a; this.jug.carro = { grupo: g, yaw: a, v: 0 }; this.usoCarro = true; this.jug.yaw = Math.round((this.jug.yaw - a) / (Math.PI * 2)) * Math.PI * 2 + a; this.d.son.cajonDesliza(true); this.hizo('empujar'); }
    this.flujo = null; this.refrescar();
  }
  private leer(o: Olvido) {
    this.olvidos = this.olvidos.filter((x) => x !== o); this.hallados.push(o.def); o.o.removeFromParent(); this.sombras = true;
    this.d.son.papel(); this.soltarMouse(); this.hud.rastro(o.def);
  }
  private ocupados(l: Lugar) { return new Set([...this.fijas, ...this.piezas].filter((x) => x.lugar === l).map((x) => x.hueco)); }
  private dentroDe(en: Lugar | 'carrito') { return en === 'carrito' ? this.enCarro.todas : [...this.piezas, ...this.fijas].filter((p) => p.lugar === en); }
  /** La pieza que el punto toca de verdad, no la de al lado. */
  private justa(lista: Suelta[]): Suelta | null {
    this.ray.far = ALCANCE + 0.7; let mejor: Suelta | null = null, d = Infinity;
    for (const p of lista) { if (p.viajando) continue; const h = this.ray.intersectObject(p.malla, false)[0]; if (h && h.distance < d) { d = h.distance; mejor = p; } }
    return mejor;
  }
  /** La más cercana al punto, para no exigir tanta puntería con la mano vacía. */
  private cercana(lista: Suelta[], tope: number): Suelta | null {
    const r = this.ray.ray, q = new THREE.Vector3(); let mejor: Suelta | null = null, d = tope;
    for (const p of lista) { if (p.viajando) continue; const k = r.distanceToPoint(p.nodo.getWorldPosition(q)); if (k < d) { d = k; mejor = p; } }
    return mejor;
  }
  /** El hueco libre más cercano al punto: ahí va lo que se guarde. */
  private huecoLibre(en: Lugar | 'carrito'): number {
    const r = this.ray.ray, q = new THREE.Vector3(), usados = en === 'carrito' ? null : this.ocupados(en); let mejor = -1, d = Infinity;
    const probar = (i: number, base: THREE.Object3D) => { const k = r.distanceToPoint(base.localToWorld(q)) + q.distanceTo(r.origin) * 0.12; if (k < d) { d = k; mejor = i; } };
    if (en === 'carrito') for (let i = 0; i < this.enCarro.cupo; i++) { if (this.enCarro.en(i)) continue; const c = celdaCarro(i, this.enCarro.cupo); q.set(c.x, c.y + 0.02, c.z); probar(i, this.carro!); }
    else for (let i = 0; i < en.cupo; i++) { if (usados!.has(i)) continue; const h = en.hueco(i); q.set(h.x, h.y + 0.03, h.z); probar(i, en.nodo); }
    return mejor;
  }
  /** Lo que está guardado y se está mirando, o la pieza suelta. */
  private get mirada(): Suelta | undefined { const b = this.blanco; return b?.que === 'pieza' ? b.p : b?.que === 'lugar' || b?.que === 'carrito' ? b.justa ?? undefined : undefined; }
  /** Decide qué harían la E y el clic con lo que se mira. Los carteles, el contorno y las teclas usan lo mismo. */
  private planear(): Plan {
    const b = this.blanco, act = this.enMano, empuja = !!this.jug.carro, l = b?.que === 'lugar' ? b.l : null, abierto = !!l?.abierto;
    const mira = b?.que === 'pieza' ? 'suelta' : l ? (abierto && b?.que === 'lugar' && b.parte === 'adentro' ? 'adentro' : 'frente') : b?.que === 'carrito' ? b.parte : 'nada';
    const en = mira === 'adentro' ? l : mira === 'bandeja' ? 'carrito' : null, f = this.flujo;
    // se sigue con lo que se venía haciendo solo un ratito, y solo ahí mismo
    if (f && (f.en !== en || this.hora - f.t > (f.modo === 'sacar' ? 1.2 : act ? 1.6 : 0.5))) this.flujo = null;
    const venia = this.flujo?.modo ?? null, p = b?.que === 'pieza' ? b.p : en && b && 'justa' in b ? b.justa ?? (!act || venia === 'sacar' ? this.cercana(this.dentroDe(en), en === 'carrito' ? 0.2 : 0.3) : null) : null;
    const cabe = !this.manos.lleno || (empuja && mira !== 'bandeja' && !this.enCarro.lleno), h = en && act ? this.huecoLibre(en) : -1;
    const a = queHace({ mira, mano: !!act, cabe, empuja, abierto, pieza: p ? (act && act.datos.id === p.datos.id ? 'igual' : 'otra') : null, entra: h >= 0, venia });
    return { a, p, l, h };
  }
  /** Con el carrito va directo ahí; si no, o si está lleno, a los brazos. */
  private tomar(p: Suelta) { return this.jug.carro && p.donde !== 'carrito' && !this.enCarro.lleno ? this.aCarro(p) : this.aManos(p); }
  private sacarDe(p: Suelta) { const en = p.lugar ?? 'carrito'; if (!this.tomar(p)) return false; this.flujo = { en, modo: 'sacar', t: this.hora }; this.hizo('sacar'); return true; }
  /** E o clic. Devuelve qué hizo, para poder repetirlo si sigue apretado. */
  private actuar(repite: boolean): string | null {
    const b = this.blanco, { a, p, l, h } = this.plan, act = this.enMano, sigue = (g: string) => !repite || this.gesto === g;
    if (b && ['maniqui', 'rastro', 'hub', 'planilla', 'puerta', 'perdidos'].includes(b.que)) { if (!repite) this.usar(b); return null; }
    switch (a) {
      case 'agarrar': if (!sigue('agarrar') || !this.tomar(p!)) return null; this.flujo = null; return 'agarrar';
      case 'sacar': return sigue('sacar') && this.sacarDe(p!) ? 'sacar' : null;
      case 'guardar': { const g = 'guardar ' + act!.datos.id; return sigue(g) && this.poner(act!, l!, h) ? g : null; }
      case 'cargar': return sigue('cargar') && this.poner(act!, 'carrito', h) ? 'cargar' : null;
    }
    if (repite) return null;
    if (a === 'abrir') this.abrir(l!); else if (a === 'cerrar') this.cerrar(l!); else if (a === 'empujar' || a === 'estacionar') this.usarCarro();
    else if (a === 'lleno') { if (act && b?.que !== 'pieza' && h < 0) { this.hud.aviso(l ? 'Acá no entra nada más.' : 'El carrito está lleno.', 'mal', 2); this.d.son.error(); } else this.lleno(); }
    return null;
  }
  private lleno() { this.d.son.error(); this.hud.lleno(); this.hud.aviso(this.usoCarro || this.enCarro.lleno ? 'No te entra nada más en la mano.' : 'No te entra nada más en la mano. Con el carrito podés llevar muchas más.', 'mal', 3); }
  private poner(p: Suelta, en: Lugar | 'carrito', h: number) {
    if (!(en === 'carrito' ? this.aCarro(p, h) : this.guardarEn(p, en, h))) return false;
    this.flujo = { en, modo: 'guardar', t: this.hora }; return true;
  }
  private usar(b: Blanco) {
    if (b.que === 'maniqui') this.abrirCuaderno(b.id);
    else if (b.que === 'rastro') this.leer(b.r);
    else if (b.que === 'hub') this.usarHub(b.q);
    else if (b.que === 'planilla' || b.que === 'puerta') this.firmar();
    else if (b.que === 'perdidos') this.hud.aviso(this.hallados.length ? `Encontraste: ${this.hallados.map((r) => minuscula(r.titulo)).join(', ')}.` : 'Acá se guarda lo que otros se olvidaron. Está vacía.', 'pista', 4);
  }
  /** Q: tira lo de la mano al piso o a la mesa. Con la mano vacía, suelta el carrito. */
  private soltarAca() { if (this.enMano) this.dejar(); else if (this.jug.carro) this.usarCarro(); }
  private usarHub(q: CosaHub) {
    if (q === 'pizarron') this.abrirMapa();
    else if (q === 'campana') { const a = this.def.apoyos.find((x) => x.hub)!; this.hub!.tocar(); this.campana(new THREE.Vector3(a.x, a.alto, a.z)); }
    else if (q === 'logros') { this.soltarMouse(); this.d.son.papel(); this.hud.logros(); }
    else { this.musicaSi = !this.musicaSi; this.d.son.musica(this.musicaSi); this.d.son.encastrar('hueso'); this.hud.aviso(this.musicaSi ? 'Radio prendida.' : 'Radio apagada.', 'pista', 2); }
  }
  private abrirMapa() { const j = this.jug.p; this.soltarMouse(); this.d.son.papel(); this.hud.plano(this.faltantes(), { x: j.x, z: j.z, yaw: this.jug.yaw }); this.hizo('mapa'); }

  // ---------- dónde se apoya lo que se lleva ----------
  private sitioMano(i: number, activa: boolean) {
    if (activa) return { p: new THREE.Vector3(0.36, -0.29, -0.8), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0.75, 0.35 + Math.sin(this.hora * 0.9) * 0.06, 0)), s: ESCALA * 0.82 };
    // no se dibujan las manos: el resto espera fuera de cuadro, y se ve en la barra de abajo
    return { p: new THREE.Vector3(-0.1 + (i % 4) * 0.07, -0.95, -0.8), q: new THREE.Quaternion(), s: ESCALA * 0.5 };
  }
  private sitioCarro(i: number, p: Suelta) {
    const c = celdaCarro(i, this.enCarro.cupo), e = entraEn(p.tam, c); return { p: new THREE.Vector3(c.x, c.y, c.z), q: giroY(e.giro), s: ESCALA * e.s };
  }

  // ---------- mirar ----------
  private buscar(): Blanco | null {
    this.cam.updateMatrixWorld(); this.ray.setFromCamera(MITAD, this.cam); this.ray.far = ALCANCE;
    const r = this.ray.ray; let mejor: Blanco | null = null, t = ALCANCE;
    const probar = (d: number, b: () => Blanco) => { if (d < t) { t = d; mejor = b(); } };
    const cerca5 = this.lugares.filter((l) => l.mueble.grupo.position.distanceTo(this.jug.p) < 6), L = this.ray.intersectObjects(cerca5.flatMap((l) => l.blancos), false)[0];
    if (L) probar(L.distance, () => ({ que: 'lugar', l: L.object.userData.lugar as Lugar, parte: L.object.userData.parte ?? 'frente', justa: null }));
    if (this.carro) { const c = this.mirarCarro(); if (c) probar(c.d, () => ({ que: 'carrito', parte: c.parte, justa: null })); }
    for (const [que, o] of [['planilla', this.sala!.planilla], ['puerta', this.sala!.puerta], ['perdidos', this.sala!.perdidos]] as const) { const h = this.ray.intersectObject(o, true)[0]; if (h) probar(h.distance, () => ({ que })); }
    for (const m of this.minis) { const h = m.apuntar(this.ray); if (h) probar(h.d, () => ({ que: 'maniqui', id: h.id, mini: m })); }
    if (this.maniqui && this.maniqui.grupo.position.distanceTo(this.jug.p) < 4) { const h = this.maniqui.apuntar(this.ray); if (h) probar(h.d, () => ({ que: 'maniqui', id: h.id })); }
    { const h = this.hub?.apuntar(this.ray); if (h) probar(h.d, () => ({ que: 'hub', q: h.que })); }
    const q = new THREE.Vector3();
    for (const o of this.olvidos) if (r.intersectBox(o.caja, q)) probar(q.distanceTo(r.origin), () => ({ que: 'rastro', r: o }));
    // las piezas ganan los empates: están apoyadas sobre lo demás. Primero la que el punto toca de verdad; si no, la que quede más cerca
    const pos = new THREE.Vector3(), candidatas: { p: Suelta; d: number; k: number }[] = [];
    for (const p of this.piezas) {
      if (p.donde !== 'sala' || p.viajando || p === this.examen?.p) continue;
      const w = p.nodo.getWorldPosition(pos); if (w.distanceToSquared(r.origin) > (ALCANCE + 0.5) ** 2) continue;
      const d = p.alcance(r, 0.018 + 0.014 * w.distanceTo(r.origin)); if (d < ALCANCE && d < t + 0.28) candidatas.push({ p, d, k: r.distanceToPoint(w) / Math.max(0.03, (p.tam.x + p.tam.z) / 4) });
    }
    const suelta = candidatas.length ? this.justa(candidatas.map((x) => x.p)) ?? candidatas.reduce((a, x) => (x.k < a.k ? x : a)).p : null, b = mejor as Blanco | null;
    this.ray.far = ALCANCE;
    if (suelta && !(b?.que === 'lugar' && b.l.abierto && candidatas.find((x) => x.p === suelta)!.d > t + 0.02)) return { que: 'pieza', p: suelta };
    const fin = b ?? this.arrimar(cerca5);
    if (fin?.que === 'lugar' && fin.l.abierto && fin.parte === 'adentro') fin.justa = this.justa(this.dentroDe(fin.l)); else if (fin?.que === 'carrito' && fin.parte === 'bandeja') fin.justa = this.justa(this.enCarro.todas);
    return fin;
  }
  /** La manija se toma con margen; las bandejas son las dos superficies y lo que tienen encima. El resto del carrito vale según haya algo en la mano. */
  private mirarCarro(): { parte: 'manija' | 'bandeja'; d: number } | null {
    const c = this.carro!, r = this.ray.ray; if (c.position.distanceTo(this.jug.p) > ALCANCE + 0.8) return null;
    c.updateMatrixWorld(); const a = c.localToWorld(new THREE.Vector3(-0.2, 1, 0.458)), z = c.localToWorld(new THREE.Vector3(0.2, 1, 0.458)), q = new THREE.Vector3();
    const lejos = Math.sqrt(r.distanceSqToSegment(a, z, q)), d = q.distanceTo(r.origin), margen = 0.055 + 0.022 * d;
    const local = RAYO.copy(r).applyMatrix4(INVERSA.copy(c.matrixWorld).invert());
    let bandeja = -1; for (const y of [0.34, 0.8]) { const t = (y - local.origin.y) / local.direction.y; if (!(t > 0 && t < ALCANCE)) continue; local.at(t, q); if (Math.abs(q.x) < 0.31 && Math.abs(q.z) < 0.455) bandeja = t - 0.12; }
    // con algo en la mano, la manija no tapa la bandeja que se ve detrás; y menos si ya se venía cargando
    const sigue = this.flujo?.en === 'carrito' && this.hora - this.flujo.t < 1.6;
    if (d < ALCANCE && !(sigue && bandeja > 0) && lejos < (this.enMano && bandeja > 0 ? 0.03 : margen)) return { parte: 'manija', d };
    if (bandeja > 0) return { parte: 'bandeja', d: bandeja };
    const h = this.ray.intersectObject(c, true)[0]; return h ? { parte: this.enMano || h.object.parent !== c && this.enCarro.todas.some((p) => p.malla === h.object) ? 'bandeja' : 'manija', d: h.distance } : null;
  }
  /** Si no se apunta a nada, vale el lugar abierto que quede apenas al costado o un poco más lejos: ni guardar ni cerrar piden puntería. */
  private arrimar(lugares: Lugar[]): Blanco | null {
    const B = lugares.filter((l) => l.abierto).flatMap((l) => l.blancos); if (!B.length) return null;
    let mejor: Blanco | null = null; this.ray.far = ALCANCE_ABIERTO;
    for (const [x, y] of AL_LADO) { this.ray.setFromCamera(PUNTO.set(x / this.cam.aspect, y), this.cam); const h = this.ray.intersectObjects(B, false)[0]; if (h) { mejor = { que: 'lugar', l: h.object.userData.lugar as Lugar, parte: h.object.userData.parte, justa: null }; break; } }
    this.ray.setFromCamera(MITAD, this.cam); return mejor;
  }
  /** Muestra, transparente, dónde va a quedar lo que se está por guardar. */
  private fantasma = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#c8a86a', emissiveIntensity: 0.35, roughness: 0.7, transparent: true, opacity: 0.5, depthWrite: false }));
  private verFantasma(p: Suelta | undefined, l: Lugar | null, h: number) {
    const f = this.fantasma; f.visible = !!p && h >= 0; if (!f.visible) return;
    const padre = l ? l.nodo : this.carro!; if (f.parent !== padre) padre.add(f); f.geometry = p!.malla.geometry;
    if (l) { const s = l.hueco(h, p!.tam); f.position.set(s.x, s.y + 0.002, s.z); f.quaternion.copy(giroY(s.giro)); f.scale.setScalar(ESCALA * s.k); }
    else { const s = this.sitioCarro(h, p!); f.position.copy(s.p); f.quaternion.copy(s.q); f.scale.setScalar(s.s); }
  }
  private marcado?: THREE.Object3D;
  private contorno(q: THREE.Object3D[], accion = false) { this.post.contorno(q, accion ? 'accion' : 'normal'); }
  private mirado: Lugar | null = null;
  private guiar() {
    if (this.atrapado || !this.enJuego) this.sueltoEn = this.hora;
    this.hud.libre(this.enJuego && this.tuvoMouse && !this.atrapado && !this.arrastra && this.hora - this.sueltoEn > 1.6);
    if (this.estado === 'base') { this.guiarBase(); return; }
    const juega = this.enJuego && !this.examen; this.blanco = juega ? this.buscar() : null; this.plan = juega ? this.planear() : SIN_PLAN();
    const b = this.blanco, { a, p, l, h } = this.plan, act = this.enMano, mini = b?.que === 'maniqui' ? b.mini : undefined;
    // el contorno marca justo lo que se va a tocar
    const guarda = a === 'guardar' || a === 'cargar'; this.verFantasma(guarda ? act : undefined, l, h);
    const marca: THREE.Object3D[] = guarda ? [this.fantasma] : a === 'agarrar' || a === 'sacar' || (a === 'lleno' && p) ? [p!.malla] : a === 'abrir' || a === 'cerrar' ? l!.contorno ?? [] : a === 'empujar' || a === 'estacionar' ? [this.carro!.userData.manija as THREE.Object3D]
      : b?.que === 'rastro' ? [b.r.o] : b?.que === 'planilla' || b?.que === 'puerta' || b?.que === 'perdidos' ? [this.sala![b.que]] : b?.que === 'hub' ? [this.hub!.partes[b.q]] : [];
    if (marca[0] !== this.marcado) { this.marcado = marca[0]; if (marca.length) this.d.son.hover(); } this.contorno(marca, guarda);
    this.maniqui?.resaltar(b?.que === 'maniqui' && !mini ? b.id : null); for (const m of this.minis) m.resaltar(m === mini && b?.que === 'maniqui' ? b.id : null);
    this.hub?.resaltar(b?.que === 'hub' ? b.q : null);
    if (l !== this.mirado) { this.mirado?.mirar(false); this.mirado = l; l?.mirar(true); }
    this.apuntarFlecha(act); this.hud.verCarrito(juega && (!!this.jug.carro || b?.que === 'carrito'));
    if (!juega) { if (this.estado === 'jugando') { this.hud.mira('nada'); this.hud.teclas(this.examen ? this.filtrar([['girar', 'Mouse', 'girar'], ['pista', 'H', 'pista']]) : []); } return; }
    let tipo: TipoMira = a ?? 'nada', verbo = '', n = '', latin = ''; const T: [string, string, string][] = [], ve = this.aj.nombreMirada, cual = (q: Suelta | null | undefined) => (q && ve ? this.nombre(q.datos) : '');
    if (p) { n = cual(p); latin = ve ? p.datos.latin : ''; }
    if (l && !p) { const f = this.faltanEn(l), cuenta = l.abierto || this.nivelDe('lector') || l.mueble.def.tipo !== 'cajonera'; n = `${l.def.rotulo}${l.sellado ? ', completo' : cuenta ? ` (${l.cupo - f} de ${l.cupo})` : ''}`; }
    else if (b?.que === 'carrito' && !p) n = `Carrito (${this.enCarro.cuantas} de ${this.enCarro.cupo})`;
    switch (a) {
      case 'agarrar': verbo = this.jug.carro && !this.enCarro.lleno ? 'Al carrito' : 'Agarrar'; T.push(['cerca', 'Clic derecho', 'mirar de cerca']); break;
      case 'sacar': verbo = 'Sacar'; T.push(['cerca', 'Clic derecho', 'mirar de cerca']); break;
      case 'guardar': verbo = 'Guardar acá'; break;
      case 'cargar': verbo = 'Poner en el carrito'; break;
      case 'abrir': verbo = 'Abrir'; break;
      case 'cerrar': verbo = 'Cerrar'; break;
      case 'empujar': verbo = 'Llevar el carrito'; break;
      case 'estacionar': verbo = 'Dejar el carrito'; break;
      case 'lleno': verbo = this.manos.lleno && (p || !act) ? 'Manos llenas' : 'No entra más'; break;
    }
    if (b?.que === 'rastro') { tipo = 'ver'; verbo = 'Mirar'; n = b.r.def.titulo; }
    else if (b?.que === 'planilla' || b?.que === 'puerta') { tipo = 'firmar'; verbo = 'Terminar el turno'; }
    else if (b?.que === 'perdidos') { tipo = 'ver'; verbo = 'Mirar'; n = 'Caja de cosas olvidadas'; }
    else if (b?.que === 'maniqui') { const d = PIEZA.get(b.id)!; tipo = 'ver'; verbo = 'Ver la ficha'; n = conLado(d); latin = d.latin; }
    else if (b?.que === 'hub') { tipo = b.q === 'campana' || b.q === 'radio' ? 'tocar' : 'ver'; [verbo, n] = { pizarron: ['Mirar', 'Mapa de la sala'], radio: [this.musicaSi ? 'Apagar' : 'Prender', 'Radio'], logros: ['Mirar', 'Tus logros'], campana: ['Tocar', 'Campanita: muestra lo que está suelto'] }[b.q]; }
    if (act) { T.push(['soltar', 'Q', 'tirar al piso']); if (this.manos.cuantas > 1) T.push(['elegir', 'Rueda', 'elegir']); } else if (this.jug.carro) T.push(['soltar', 'Q', 'soltar el carrito']);
    this.hud.mira(tipo, verbo, n, latin); this.hud.teclas(this.filtrar(T));
  }
  /** Los carteles de teclas salen solo hasta que se aprenden, salvo que se pidan siempre. */
  private filtrar(T: [string, string, string][]): Tecla[] {
    const c = this.save.carteles; if (c === 'nunca') return [];
    return T.filter(([k]) => c === 'siempre' || (this.save.sabe[k] ?? 0) < ALLA).map(([, tecla, texto]) => ({ tecla, texto }));
  }
  private get puedeBuscar() { return this.aj.pistas === 'libres' || (this.aj.pistas === 'cuestan' && this.nivelJuego < 3); }
  /** Con una pieza a la vista se abre en su página, si se le puede ver el nombre. Si no, se la puede buscar a cambio de una pista. */
  private abrirCuaderno(id?: string) {
    const act = this.enMano, p = this.mirada;
    id ??= p && this.aj.nombreMirada ? p.datos.id : act && this.aj.nombreMano ? act.datos.id : undefined;
    const buscar = !id && act && this.puedeBuscar ? { cuesta: this.aj.pistas === 'cuestan', cual: () => { this.cobrarPista(); return act.datos.id; } } : undefined;
    this.soltarMouse(); this.d.son.papel(); this.hud.cuaderno(id, buscar); this.hizo('cuaderno');
  }

  // ---------- la flecha de ayuda ----------
  private armarFlecha() {
    const m = new THREE.MeshBasicMaterial({ color: '#d8323f', depthTest: false, transparent: true, opacity: 0.92, toneMapped: false }), b = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, toneMapped: false });
    for (const [k, mat] of [[1.22, b], [1, m]] as const) {
      const punta = new THREE.Mesh(new THREE.ConeGeometry(0.075 * k, 0.12 * k, 20), mat), palo = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * (k * 1.25 - 0.25), 0.03 * (k * 1.25 - 0.25), 0.13 * k, 14), mat);
      punta.position.y = 0.06; palo.position.y = 0.18; punta.rotation.x = Math.PI; for (const o of [punta, palo]) { o.renderOrder = k > 1 ? 20 : 21; this.flecha.add(o); }
    }
    this.flecha.visible = false;
  }
  private apuntarFlecha(act?: Suelta) {
    const pide = this.paso !== null && ['abrir', 'guardar'].includes(PASOS[this.paso].id), l = this.enJuego && act && (this.aj.guia || pide) ? this.destino(act) : undefined;
    this.hud.marcarMueble(l ? l.mueble.def.id : null); this.flecha.visible = !!l; if (!l) return;
    const c = this.centro(l), g = (l.mueble.def.giro * Math.PI) / 2; c.x += Math.sin(g) * 0.16; c.z += Math.cos(g) * 0.16;
    this.flecha.position.copy(c); this.flecha.position.y += 0.1 + Math.abs(Math.sin(this.hora * 3.4)) * 0.07;
  }
  private examinar() {
    const p = this.mirada ?? this.enMano; if (!p || p.viajando || this.examen) return;
    this.examen = { p, de: p.donde, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(1.15, 0, 0)) };
    const w = p.nodo.getWorldPosition(new THREE.Vector3()), q = p.nodo.getWorldQuaternion(new THREE.Quaternion());
    p.nodo.userData.vuelve = { padre: p.nodo.parent, p: p.nodo.position.clone(), q: p.nodo.quaternion.clone(), s: p.nodo.scale.x, w, qw: q };
    p.cerca(true); this.sombras = true;
    const m = Math.max(p.tam.x, p.tam.y, p.tam.z); p.irA(this.manosG, new THREE.Vector3(0, -0.02, -0.95), this.examen.q, (ESCALA * 0.5) / m, 0.22, 0.05);
    this.d.son.girar(); this.hizo('cerca'); if (this.aj.nombreMano || this.aj.nombreMirada) this.hud.aviso(`${this.nombre(p.datos)}, ${p.datos.latin}. ${p.datos.dato}`, 'pista', 6);
  }
  private dejarExamen() {
    const e = this.examen; if (!e) return; this.examen = null;
    const v = e.p.nodo.userData.vuelve as { padre: THREE.Object3D; p: THREE.Vector3; q: THREE.Quaternion; s: number };
    if (e.de !== 'manos') e.p.cerca(false);
    e.p.irA(v.padre, v.p, v.q, v.s, 0.24, 0.05, () => { this.sombras = true; }); this.d.son.agarrar(e.p.material);
  }

  // ---------- entrada ----------
  /** Pide el mouse. Después de un Esc el navegador lo niega por un segundo: se insiste un rato, mientras el gesto todavía cuenta. */
  private atrapar(veces = 7) {
    const otra = () => { if (veces > 0) setTimeout(() => { if (this.vivo && !this.atrapado && this.tuvoMouse && this.enJuego) this.atrapar(veces - 1); }, 260); };
    try { void Promise.resolve(this.d.lienzo.requestPointerLock()).catch(otra); } catch { /* sin captura se mira arrastrando */ }
  }
  private sueltoEn = 0;
  private soltarMouse() { this.apretado = false; this.jug.teclas.clear(); if (document.pointerLockElement) document.exitPointerLock(); }
  private escuchar() {
    const l = this.d.lienzo;
    addEventListener('resize', () => { if (this.vivo) this.tamano(); });
    document.addEventListener('pointerlockchange', () => {
      const si = document.pointerLockElement === l, tenia = this.atrapado; this.atrapado = si; if (si) this.tuvoMouse = true;
      // el navegador se queda con el Esc que suelta el mouse: si nadie más lo soltó, es que se pidió el menú
      if (this.vivo && tenia && !si && this.enJuego) { this.dejarExamen(); this.jug.teclas.clear(); this.apretado = false; this.hud.pausa(); }
    });
    addEventListener('blur', () => { this.jug.teclas.clear(); this.apretado = false; });
    l.addEventListener('pointerdown', (e) => {
      if (this.vivo && this.estado === 'cine') { if (!this.atrapado && this.base && e.isTrusted) this.atrapar(); this.saltar(); return; }
      if (!this.vivo || !this.enJuego) return;
      this.d.son.iniciar();
      if (!this.atrapado && e.isTrusted) { this.atrapar(); this.arrastra = true; }
      if (e.button === 2) { if (this.estado === 'jugando') this.examinar(); return; }
      if (!e.button) this.principal();
    });
    addEventListener('pointerup', (e) => { if (!this.vivo) return; this.arrastra = false; if (e.button === 2) this.dejarExamen(); else if (!e.button) this.apretado = false; });
    addEventListener('mousemove', (e) => {
      if (!this.vivo || !this.enJuego || !(this.atrapado || this.arrastra)) return;
      // algunos navegadores mandan saltos enormes al recuperar el mouse
      const dx = clamp(e.movementX, -250, 250), dy = clamp(e.movementY, -250, 250);
      if (this.examen) this.examen.q.premultiply(giroY(dx * 0.008)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy * 0.008)); else this.jug.mirar(dx, dy);
    });
    l.addEventListener('wheel', (e) => {
      if (this.vivo && e.ctrlKey) e.preventDefault(); // agachado con Control, la rueda no agranda la página
      if (!this.vivo || !this.enJuego || this.examen || !this.manos.cuantas) return;
      this.elegir(this.manos.rodar(this.activa, e.deltaY > 0 ? 1 : -1));
    }, { passive: false });
    // agachado con Control, avanzar con la W le pide al navegador cerrar la pestaña: que al menos pregunte
    addEventListener('beforeunload', (e) => { if (this.vivo && this.estado !== 'fuera' && this.jug.teclas.has('control')) e.preventDefault(); });
    addEventListener('keydown', (e) => {
      if (this.vivo && this.estado === 'cine' && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); this.saltar(); return; }
      if (!this.vivo || !this.enJuego || e.metaKey) return;
      const k = e.key.toLowerCase(); this.jug.teclas.add(k); if (e.ctrlKey || k.startsWith('arrow') || k === ' ' || k === 'tab') e.preventDefault();
      if (e.repeat) return;
      if (k === 'control' || k === 'c') { this.agacharse(); return; }
      if (k === 'e') this.principal(); else if (this.examen && k !== 'h') return;
      else if (k === 'tab') this.abrirCuaderno(); else if (k === 'escape' && !this.atrapado) this.hud.pausa(); else if (this.estado === 'base') return;
      else if (k === 'q') this.soltarAca(); else if (k === 'm') this.abrirMapa(); else if (k === 'h') this.pista(); else if (k === 'g') this.campanaDeBolsillo();
      else if (k === 't' && this.paso !== null) this.terminarTutorial('Tutorial salteado. Se puede repetir desde la pausa.');
      else if (/^(Digit|Numpad)\d$/.test(e.code)) { const i = (+e.code.slice(-1) + 9) % 10; if (i < this.manos.cupo) this.elegir(i === this.activa ? -1 : i); }
    });
    addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); this.jug.teclas.delete(k); if (k === 'e') this.apretado = false; if ((k === 'control' || k === 'c') && this.baja !== null) { if (this.hora - this.baja > 0.3) this.jug.agachado = false; this.baja = null; } });
  }
  /** Un toque agacha y otro levanta; si se deja apretado, dura lo que dure. */
  /** Suena una campanita y brillan las piezas sueltas, de las más cercanas a las más lejanas. */
  private campana(desde: THREE.Vector3) {
    const n = this.piezas.filter((p) => p.donde === 'sala').length;
    this.d.son.campana(); this.eco = { t: this.hora, desde: desde.clone() }; this.ultima = this.hora; this.hizo('campana');
    this.hud.aviso(!n ? 'No queda ninguna pieza suelta por la sala.' : n === 1 ? 'Queda 1 pieza suelta. Mirá dónde brilla.' : `Quedan ${n} piezas sueltas. Mirá dónde brillan.`, 'pista', 4);
  }
  private eco: { t: number; desde: THREE.Vector3 } | null = null;
  private ecos = new Ecos(movimientoReducido());
  /** La última vez que se agarró algo, para ofrecer ayuda si pasa mucho. */
  private ultima = 0; private ofrecio = false;
  private campanaDeBolsillo() {
    if (!this.nivelDe('campanita')) { this.hud.aviso('La campanita está en tu escritorio. En la sala de ayudantes se consigue una de bolsillo.', 'pista', 4); return; }
    if (this.eco) return;
    this.campana(this.jug.p);
  }
  private pasoEco() {
    if (this.estado === 'jugando' && this.enJuego && !this.ofrecio && this.hora - this.ultima > 45) {
      const n = this.piezas.filter((p) => p.donde === 'sala').length;
      if (n && n <= 12 && !this.manos.cuantas) { this.ofrecio = true; this.hud.aviso(`¿No aparecen las que faltan? ${this.nivelDe('campanita') ? 'Con la G hacés sonar la campanita' : 'Tocá la campanita de tu escritorio'} y brillan.`, 'pista', 8); }
    }
    const e = this.eco; if (!e) { this.ecos.apagar(); return; }
    const t = this.hora - e.t; if (t > DURA_ECO) { this.eco = null; for (const p of this.piezas) p.destellar(false); return; }
    const f = Math.min(1, (DURA_ECO - t) / 1.2), quieto = movimientoReducido(); fuerzaEco(f * (quieto ? 0.85 : 0.72 + 0.28 * Math.sin(t * 5.2)), quieto ? 0.3 : t);
    for (const p of this.piezas) p.destellar(p.donde === 'sala' && p.nodo.position.distanceTo(e.desde) < t * 9);
    this.ecos.paso(this.piezas, t, f, e.desde, 9, this.cam, innerHeight * this.d.r.getPixelRatio());
  }
  private agacharse() { const j = this.jug; j.agachado = !j.agachado; this.baja = j.agachado ? this.hora : null; j.golpe(0.4); this.hizo('agacharse'); }
  private baja: number | null = null;
  /** Cambia de casillero. Uno vacío, o el mismo número de nuevo, deja la mano libre. */
  private elegir(i: number) { this.activa = i; this.flujo = null; this.d.son.hover(); this.refrescar(); this.hizo('elegir'); }
  private principal() {
    if (this.examen) return;
    if (this.estado === 'base') { this.guiarBase(); if (this.enBase) { this.hud.toque(); this.hacer(this.enBase); } return; }
    this.guiar(); this.gesto = this.actuar(false); if (this.gesto || this.blanco) this.hud.toque(); this.apretado = !!this.gesto; this.repetir = 0.32;
  }

  // ---------- bucle ----------
  private tamano() {
    const pr = escala(this.dibujada, 1.75); this.d.r.setPixelRatio(pr); this.d.r.setSize(innerWidth, innerHeight, false); this.post.tam(innerWidth, innerHeight, pr);
    this.cam.aspect = innerWidth / innerHeight; this.cam.fov = this.cam.aspect < 1.5 ? 74 : 68; this.cam.updateProjectionMatrix();
  }
  /** 0: lo elegido en Ajustes; 1: sin efectos de pantalla ni aire; 2: además, menos resolución. */
  private aplicarCalidad(n: number) {
    this.nivel = n; const o = this.dibujada; this.sala?.calidad(o); this.base?.calidad(o); this.sombras = true;
    // cambiar el tamaño borra el lienzo: se espera a que se pueda volver a dibujar
    void this.post.configurar(o).then(() => { this.sombras = true; if (this.vivo) this.tamano(); });
  }
  /** Si la compu no llega baja un escalón, y si eso no ayudó lo deshace: el problema era otro. */
  private cuidar(real: number) {
    const v = this.ritmo;
    const elegida = !seCuidaSola(this.d.partida.imagen);
    if (!this.enJuego || (elegida ? this.avisado : !this.automatica) || document.hidden || !document.hasFocus() || real > 0.2) { v.t = -0.6; v.n = 0; return; }
    v.t += real; if (v.t <= 0) return;
    v.n++; if (v.t < 3) return;
    const medio = v.t / v.n; v.t = -0.6; v.n = 0;
    if (elegida) { if (medio > 1 / 30) { this.avisado = true; this.hud.aviso('Con esta calidad de imagen el juego va lento. Se puede bajar en Ajustes.', 'pista', 8); } return; }
    if (v.antes) { if (medio > v.antes * 0.87) { this.aplicarCalidad(this.nivel - 1); this.automatica = false; } v.antes = 0; }
    else if (medio > 1 / 40 && this.nivel < 2) { v.antes = medio; this.aplicarCalidad(this.nivel + 1); }
  }
  private cuadro(t: number) {
    const real = Math.min(0.25, (t - this.antes) / 1000); this.antes = t; if (real <= 0) return;
    this.cuidar(real);
    const dt = Math.min(real, 1 / 15), n = Math.ceil(dt / (1 / 60)); for (let i = 0; i < n; i++) this.avanzar(dt / n);
    this.guiar(); this.pintar(dt);
  }
  private avanzar(dt: number) {
    this.hora += dt;
    if (this.agenda.length) { const ya = this.agenda.filter((a) => a.t <= this.hora); this.agenda = this.agenda.filter((a) => a.t > this.hora); for (const a of ya) a.f(); }
    if (this.estado === 'cine') this.presentar(dt);
    this.pasoEco(); this.base?.paso(dt, this.hora);
    if (this.estado === 'base') { if (this.enJuego) this.jug.avanzar(dt, this.base!.cajas, true); }
    else if (this.enJuego) {
      this.segundos += dt; const x = this.jug.p.x, z = this.jug.p.z;
      if (this.aj.meta === 'tiempo') { const a = Math.ceil(this.resto); this.resto = Math.max(0, this.resto - dt); if (this.resto < 10 && Math.ceil(this.resto) < a) this.d.son.hover(); if (!this.resto) { this.seAcabo = true; this.terminar(); return; } }
      this.jug.avanzar(dt, this.jug.carro ? this.cajas : [...this.cajas, this.carroCaja], !this.examen);
      if (this.paso === 0 && (this.andado += Math.hypot(this.jug.p.x - x, this.jug.p.z - z)) > 3) this.hizo('caminar');
      if (this.apretado) { this.repetir -= dt; if (this.repetir <= 0) { this.repetir = 0.15; this.guiar(); if (!this.actuar(true) && this.gesto !== 'agarrar' && this.gesto !== 'sacar') this.apretado = false; } }
    }
    const c = this.jug.carro; if (c) { this.cajaCarro(); if (c.v > 0.05) this.sombras = true; this.d.son.ruedas(this.enJuego ? Math.min(1, c.v / 3) : 0); }
    for (const p of this.piezas) if (p.paso(dt) && p.donde !== 'manos') this.sombras = true;
    for (const m of this.muebles) m.paso(dt, this.hora);
    this.manos.lista.forEach((p, i) => { if (!p || p === this.examen?.p) return; const s = this.sitioMano(i, i === this.activa); p.ajustar(s.p, s.q, s.s, dt); });
    if (this.examen && !this.examen.p.viajando) this.examen.p.nodo.quaternion.copy(this.examen.q);
    this.sala?.paso(dt, this.hora); this.hub?.paso(dt, this.hora, this.musicaSi && this.vivo); this.fx.paso(dt, this.hora);
  }
  /** La cámara recorre la sala y el desorden cae de a poco. */
  private presentar(dt: number) {
    const c = this.cine!; c.paso(dt); this.caido += dt; if (this.base && !c.listo) this.contarToma();
    while (this.lluvia.length && this.lluvia[0].t <= this.caido) {
      const x = this.lluvia.shift()!; x.p.nodo.visible = true; x.p.nodo.position.y += 1.5;
      x.p.irA(this.escena, x.q, giroY(x.giro), ESCALA, 0.34, 0, () => { if (this.hora - this.sono > 0.07) { this.sono = this.hora; this.d.son.soltarMesa(x.p.material, 0.45); } });
    }
    if (c.listo) this.saltar();
  }
  private caido = 0; private sono = 0;
  private pintar(dt: number) {
    if (this.cine) this.cine.poner(this.cam);
    else if (this.estado === 'fuera' && this.sala) {
      // de fondo del resultado, la sala se recorre sola muy despacio
      const a = Math.sin(this.hora * 0.07) * 0.5; this.cam.position.set(Math.sin(a) * 2, 2.1, this.def.fondo / 2 - 1.6); this.cam.rotation.set(-0.13, a * 0.6, 0, 'YXZ');
    } else this.jug.camara(this.cam, dt, false, this.fx.trauma, this.hora);
    this.manosG.position.set(clamp(-this.jug.v.x * 0.0012, -0.01, 0.01), -Math.abs(this.jug.v.length()) * 0.0008, 0);
    if (this.estado === 'jugando') { this.hud.yo(this.jug.p.x, this.jug.p.z, this.jug.yaw); this.hud.marcador(this.aj.meta, this.aj.meta === 'tiempo' ? this.resto : this.puntos, this.aj.revisa === 'final', this.racha); }
    if (this.sombras) { this.d.r.shadowMap.needsUpdate = true; this.sombras = false; }
    this.post.dibujar(this.hora, this.examen ? 0.7 : 0, 0);
  }
}
