import * as THREE from 'three';
import { conLado, PIEZA, type DatosPieza } from '../contenido/piezas';
import { Efectos } from '../escena/efectos';
import { MODELOS } from '../escena/modelos';
import { Post } from '../escena/post';
import { azar, clamp } from '../escena/util';
import type { Partida } from '../guardado';
import type { Sonido } from '../sonido';
import { nivelDe, PUNTOS, REGALO, sanear, tiempoPara, type Ajustes, type Nivel } from './ajustes';
import { Cine, tomas } from './cine';
import { abierto, CUPO, MEJORAS, SALAS, salaPara, TURNOS, turnoLibre } from './contenido';
import { armarHub, type CosaHub, type Hub } from './hub';
import { HudDeposito, type Tecla } from './interfaz/hud';
import { Jugador } from './jugador';
import { premiar, SIN_CUENTAS } from './logros';
import { armarMueble } from './muebles';
import { crearCarrito } from './carrito';
import { crearRastro } from './rastros';
import { acepta, armar, desdeHoras, errores, lugaresDe, notaTurno, puntosFinales, puntosPieza, rango, type Armado } from './reglas';
import { construirSala } from './salas';
import { fuerzaEco, Suelta } from './suelta';
import { Ecos } from './ecos';
import { Desorden } from './desorden';
import { cargarManiqui, cargarPedazo, type Maniqui, type Mini } from './maniqui';
import { celdaCarro, entraEn, Huecos, queHace, queMueve, type Accion, type Mueve } from './manos';
import { PASOS, type IdPaso } from './tutorial';
import { ESCALA, MEDIDAS, type Caja, type DefRastro, type DefSala, type DefTurno, type IdMejora, type Lugar, type Mueble, type PartidaDeposito, type Sala, type TipoMira } from './tipos';

/** Hasta dónde llega el brazo. A un cajón o una heladera que ya se abrió se llega desde un poco más lejos. */
const ALCANCE = 2.7, ALCANCE_ABIERTO = 3.3, MANO = 0.34, MITAD = new THREE.Vector2(0, 0), PUNTO = new THREE.Vector2(), AL_LADO = [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]];
type Blanco = { que: 'pieza'; p: Suelta } | { que: 'lugar'; l: Lugar } | { que: 'carrito' } | { que: 'rastro'; r: Olvido } | { que: 'planilla' } | { que: 'puerta' } | { que: 'perdidos' } | { que: 'maniqui'; id: string; mini?: Mini } | { que: 'hub'; q: CosaHub };
/** Lo que haría la E ahora mismo y con qué pieza, y lo que harían el clic y la F. */
interface Plan { a: Accion | null; m: Mueve | null; p: Suelta | null; l: Lugar | null }
const SIN_PLAN = (): Plan => ({ a: null, m: null, p: null, l: null });
interface Olvido { def: DefRastro; o: THREE.Object3D; caja: THREE.Box3 }
interface Dependencias { r: THREE.WebGLRenderer; lienzo: HTMLCanvasElement; son: Sonido; partida: Partida; guardar(): void; foto(id: string): string; salir(): void }
/** Completa lo guardado por versiones anteriores. */
function completar({ horas, ...p }: Partial<PartidaDeposito> & { horas?: number } = {}): PartidaDeposito {
  const canjeado = MEJORAS.reduce((a, m) => a + m.precios.slice(0, p.mejoras?.[m.id] ?? 0).reduce((x, y) => x + y, 0), 0);
  const r = { mejoras: {}, ...desdeHoras(horas ?? 0, canjeado), rastros: [], libre: false, logros: {}, presentado: false, tutorial: false, sabe: {}, carteles: 'principio' as const, mapita: true, ...p, turnos: { ...p.turnos }, cuentas: { ...SIN_CUENTAS(), ...p.cuentas }, ajustes: sanear(p.ajustes) };
  // cambiaron las teclas: los carteles vuelven a salir
  if (!r.sabe.v3) r.sabe = { v3: 1 };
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
  private dePiezas = 0; private deLugares = 0;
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
  private estado: 'fuera' | 'cine' | 'jugando' | 'cierre' = 'fuera';

  private hora = 0;
  private antes = 0;
  private agenda: { t: number; f: () => void }[] = [];
  private ray = new THREE.Raycaster();
  private blanco: Blanco | null = null;
  private apretado = false;
  private con: 'e' | 'clic' = 'clic';
  private repetir = 0;
  private racha = 0;
  private gesto: string | null = null;
  private examen: { p: Suelta; de: 'manos' | 'sala' | 'lugar' | 'carrito'; q: THREE.Quaternion } | null = null;
  private atrapado = false;
  private arrastra = false;
  private nivel = 0;
  private automatica = true;
  private altaPedida = true;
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
    this.post = new Post(d.r, this.escena, this.cam);
    this.hud = new HudDeposito({
      empezar: (i) => void this.empezar(TURNOS[i]), extra: (sala) => void this.empezar(turnoLibre(SALAS.find((s) => s.id === sala)!, 80)),
      siguiente: () => { const i = TURNOS.indexOf(this.turno) + 1; if (i < TURNOS.length) void this.empezar(TURNOS[i]); else this.mapa(); },
      repetir: () => void this.empezar(this.turno, true), seguir: () => this.atrapar(), salir: () => void this.salir(), mapa: () => { this.manosG.visible = false; this.mapa(); },
      comprar: (id) => this.comprar(id), opciones: () => { this.opciones(); this.d.guardar(); }, guardar: () => this.d.guardar(),
      tutorial: () => { this.save.tutorial = false; this.d.guardar(); this.empezarTutorial(); },
      foto: d.foto, sonar: (q) => { d.son.iniciar(); d.son[q](); }, pantalla: () => void this.pantalla(),
    }, this.save, p);
    // los efectos de la mesa están en otra escala; el polvo ambiental lo pone cada sala
    this.fx.grupo.scale.setScalar(ESCALA); this.fx.grupo.children[1].visible = this.fx.grupo.children[2].visible = false;
    // lo que se lleva se achica hacia el ojo: se ve igual, pero nunca atraviesa un mueble
    this.manosG.scale.setScalar(MANO); this.manosG.visible = false;
    this.cam.add(this.manosG); this.armarFlecha(); this.escena.add(this.cam, this.fx.grupo, this.flecha, this.ecos.puntos);
    this.jug.alPisar = (c) => { if (this.sala) this.d.son.paso(this.sala.piso, c); };
    this.escuchar();
  }

  // ---------- entrar y salir ----------
  entrar() {
    this.vivo = true; this.d.r.shadowMap.autoUpdate = false; this.opciones(); this.tamano();
    this.antes = performance.now(); this.d.r.setAnimationLoop((t) => this.cuadro(t));
    this.d.lienzo.style.cursor = 'default';
    if (!this.sala) this.montar(salaPara(TURNOS[this.proximo()].sala, this.save.ajustes));
    this.colocarInicio(); if (this.save.presentado) this.mapa(); else { this.estado = 'fuera'; this.hud.jugando(false); this.hud.bienvenida(); }
  }
  private proximo() { const i = TURNOS.findIndex((t) => !(t.id in this.save.turnos)); return i < 0 ? 0 : i; }
  private mapa() { this.estado = 'fuera'; this.soltarMouse(); this.hud.jugando(false); this.hud.mapa(this.proximo()); }
  private async salir() {
    this.soltarMouse(); await this.hud.telon(true);
    this.estado = 'fuera'; this.vivo = false; this.hud.cerrar(); this.hud.jugando(false);
    this.d.son.ruedas(0); this.d.son.ambiente(null); this.limpiar(); this.desmontar();
    this.d.r.shadowMap.autoUpdate = true;
    this.d.salir(); await this.hud.telon(false);
  }
  private opciones() {
    const p = this.d.partida; this.d.son.volumenEfectos = p.efectos; this.d.son.volumenMusica = p.musica;
    this.jug.sensibilidad = p.sensibilidad; if (p.alta !== this.altaPedida) { this.altaPedida = p.alta; this.automatica = true; this.ritmo.antes = 0; this.aplicarCalidad(p.alta ? 0 : 1); }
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
    this.carro?.removeFromParent(); this.sala = undefined; this.muebles = []; this.lugares = [];
  }
  private montar(def: DefSala, a?: Armado) {
    // la sala se reaprovecha si los muebles ocupan lo mismo; los muebles se rearman siempre, con los huecos justos
    const planta = (d: DefSala) => d.id + d.muebles.map((m) => m.columnas).join();
    if (!this.sala || planta(def) !== planta(this.def)) {
      this.desmontar(); this.sala = construirSala(def, this.d.r, this.escena); this.sala.calidad(this.post.alta);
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
    this.activa = this.fallos = this.pistas = this.segundos = this.racha = this.rachaMax = this.puntos = this.dePiezas = this.deLugares = this.resto = 0; this.seAcabo = this.usoCarro = false; this.cine = null; this.paso = null; this.eco = null; this.ofrecio = false; this.ultima = this.hora; this.blanco = null; this.examen = null; this.apretado = false; this.jug.carro = null;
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
    this.hud.cerrar(); this.limpiar(); this.montar(def, plan); this.precargar(plan);
    this.piezas = plan.sueltas.sort(() => Math.random() - 0.5).map((d) => new Suelta(d));
    const lio = new Desorden(def, this.cajas, this.sala!.rincones, t.reparto);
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
  private get enJuego() { return this.estado === 'jugando' && !this.hud.abierto; }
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
    p.lugar = null; p.hueco = -1; p.nodo.visible = true; p.cerca(false); p.resaltar(false); this.orden = this.orden.filter((x) => x !== p);
  }
  private aManos(p: Suelta): boolean {
    if (this.manos.lleno) { this.lleno(); return false; }
    this.desligar(p); p.donde = 'manos'; p.cerca(true); this.activa = this.manos.poner(p, this.activa);
    const s = this.sitioMano(this.activa, true); p.irA(this.manosG, s.p, s.q, s.s, 0.24, 0.12);
    this.d.son.agarrar(p.material); this.jug.golpe(0.5); this.sombras = true; this.ultima = this.hora; this.refrescar(); this.hizo('agarrar'); return true;
  }
  private aCarro(p: Suelta): boolean {
    if (this.enCarro.lleno) { this.hud.aviso('El carrito está lleno.', 'mal', 2); this.d.son.error(); return false; }
    const i = this.manos.de(p); this.desligar(p); p.donde = 'carrito';
    const s = this.sitioCarro(this.enCarro.poner(p), p); if (i >= 0) this.activa = this.manos.proximo(i);
    p.irA(this.carro!, s.p, s.q, s.s, 0.3, 0.22, () => { this.d.son.soltarMesa(p.material, 0.5); this.sombras = true; });
    this.d.son.agarrar(p.material); this.refrescar(); this.hizo('cargar'); return true;
  }
  private guardarEn(p: Suelta, l: Lugar): boolean {
    const usados = new Set([...this.fijas, ...this.piezas].filter((x) => x.lugar === l).map((x) => x.hueco)); let h = 0; while (usados.has(h)) h++;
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
    this.contadas.add(p); this.racha++; this.rachaMax = Math.max(this.rachaMax, this.racha); const n = puntosPieza(this.racha); this.puntos += n; this.dePiezas += n; return n;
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
    this.estado = 'cierre'; this.jug.carro = null; this.flecha.visible = false; this.d.son.ruedas(0); this.hud.mira('nada', null); this.hud.teclas([]);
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
  private fallarFinal() { this.racha = 0; this.puntos = Math.max(0, this.puntos + PUNTOS.mal); }
  private resultado() {
    const t = this.turno, p = this.save, n = this.nivelJuego, meta = this.aj.meta, malas = errores(this.piezas.map((p) => ({ pieza: p.datos, en: p.lugar?.def ?? null })), lugaresDe(this.def));
    // al cerrar, cada rechazo pesa la mitad, porque se pudo corregir
    const bien = (x: Suelta) => !!x.lugar && acepta(x.datos, x.lugar.def), total = this.piezas.filter((x) => !x.deAntes || !bien(x)).length, nota = notaTurno(total, malas.length + this.fallos * 0.5, this.pistas), previa = p.turnos[t.id], nuevas = this.hallados.filter((r) => !p.rastros.includes(r.id));
    const sobra = meta === 'tiempo' && !this.seAcabo ? this.resto : 0, puntos = puntosFinales(this.puntos + this.pistas * PUNTOS.pista, sobra, n), cual = meta === 'tiempo' ? 'tiempo' : 'puntos', antes = previa?.[cual] ?? null, record = meta !== 'tranquilo' && !t.libre && !this.seAcabo && puntos > (antes ?? 0);
    const i = TURNOS.indexOf(t), sig = t.libre ? undefined : TURNOS[i + 1], abre = !previa && !p.libre && !this.seAcabo && sig && sig.sala !== t.sala ? SALAS.find((s) => s.id === sig.sala)!.nombre : null;
    if (!t.libre && !this.seAcabo) {
      const mejor = !previa || n > (previa.nivel ?? 1) || (n === previa.nivel && nota >= previa.nota);
      p.turnos[t.id] = { ...(mejor ? { ...previa, nota, dificil: n === 3, nivel: n } : previa!), ...(record ? { [cual]: puntos } : {}) };
    }
    const base = this.dePiezas + this.deLugares, extra = nuevas.length * PUNTOS.rastro, ganados = puntos + extra, antesDe = rango(p.total).nombre;
    const detalle = ([['Piezas y rachas', this.dePiezas], ['Lugares completos', this.deLugares], ['Errores y pistas', this.puntos + this.pistas * PUNTOS.pista - base], ['Tiempo de sobra', Math.floor(sobra) * PUNTOS.segundo]] as [string, number][]).filter((x) => x[1]);
    p.puntos += ganados; p.total += ganados; for (const r of nuevas) p.rastros.push(r.id); if (extra) detalle.push(['Cosas olvidadas', extra]);
    const ahora = rango(p.total).nombre, buenas = new Set(this.piezas.filter(bien).map((x) => x.datos.id));
    for (const id of buenas) if (!this.d.partida.fichas.includes(id)) this.d.partida.fichas.push(id);
    const r = { turno: t, ajustes: this.aj, nivel: n, meta, nota, segundos: Math.round(this.segundos), guardadas: total - malas.length, total, pistas: this.pistas, rechazos: this.fallos, rachaMax: this.rachaMax, puntos, antes, record, seAcabo: this.seAcabo, errores: malas, ganados, detalle, subio: ahora === antesDe ? null : ahora, rastros: this.hallados, abreSala: abre, haySiguiente: !this.seAcabo && !!sig && abierto(p, i + 1), logros: [] as string[] };
    r.logros = premiar({ r, p, bien: buenas, usoCarro: this.usoCarro, sobra: meta === 'tiempo' ? this.resto : 0 });
    this.d.guardar(); this.estado = 'fuera'; this.soltarMouse(); this.manosG.visible = false; this.hud.jugando(false);
    this.hud.resultado(r);
  }
  private pista() {
    if (this.aj.pistas === 'no') { this.hud.aviso('En esta partida no hay pistas.', 'pista', 3); return; }
    const p = this.examen?.p ?? this.enMano ?? (this.blanco?.que === 'pieza' ? this.blanco.p : undefined);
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
  /** Lo que se puede sacar de donde se mira: lo que está justo ahí o, si no, lo más cercano al punto. */
  private sacable(en: Lugar | 'carrito'): Suelta | null {
    const b = this.blanco; if (b?.que === 'pieza') return b.p;
    const r = this.ray.ray, q = new THREE.Vector3(); let mejor: Suelta | null = null;
    // si se viene sacando de ahí, alcanza con no haber dejado de mirarlo
    let d = this.flujo?.modo === 'sacar' && this.flujo.en === en ? (en === 'carrito' ? 9 : 0.6) : en === 'carrito' ? 0.4 : 0.3;
    for (const p of en === 'carrito' ? this.enCarro.todas : [...this.piezas, ...this.fijas]) {
      if (p.viajando || (en !== 'carrito' && p.lugar !== en)) continue;
      const k = r.distanceToPoint(p.nodo.getWorldPosition(q)); if (k < d) { d = k; mejor = p; }
    }
    return mejor;
  }
  /** Decide qué harían las teclas con lo que se mira. Los carteles y las teclas usan lo mismo. */
  private planear(): Plan {
    const b = this.blanco, dentro = b?.que === 'pieza' ? b.p : null, l = b?.que === 'lugar' ? b.l : dentro?.lugar ?? null, carrito = b?.que === 'carrito' || dentro?.donde === 'carrito';
    const en = l ?? (carrito ? 'carrito' : null), empuja = !!this.jug.carro, mano = !!this.enMano, f = this.flujo, mira = l ? 'lugar' : carrito ? 'carrito' : dentro ? 'suelta' : 'nada', abierto = !!l?.abierto;
    // un toque de más después de guardar la última no la vuelve a sacar, pero al ratito ya se puede
    // venía sacando, pero se quedó mirando el hueco vacío o se fue a otro lado: la E vuelve a guardar
    if (f?.modo === 'sacar' && mano && this.hora - f.t > (en === f.en ? (this.blanco?.que === 'pieza' ? 6 : 1.4) : 3)) this.flujo = null;
    if (f?.modo === 'guardar' && (f.en !== en || (!mano && this.hora - f.t > 0.7))) this.flujo = null;
    const m = queMueve({ mira, empuja, abierto }), p = l && !abierto ? null : en ? this.sacable(en) : dentro, cabe = !this.manos.lleno || (empuja && !carrito && !this.enCarro.lleno);
    const a = queHace({ mira, mano, cabe, empuja, abierto, hay: !!p, entra: l ? this.faltanEn(l) > 0 : !this.enCarro.lleno, venia: this.flujo && this.flujo.en === en ? this.flujo.modo : null });
    return { a, m, p, l };
  }
  /** Con el carrito va directo ahí; si no, o si está lleno, a los brazos. */
  private tomar(p: Suelta) { return this.jug.carro && p.donde !== 'carrito' && !this.enCarro.lleno ? this.aCarro(p) : this.aManos(p); }
  private sacarDe(p: Suelta) { const en = p.lugar ?? 'carrito'; if (!this.tomar(p)) return false; this.flujo = { en, modo: 'sacar', t: this.hora }; this.hizo('sacar'); return true; }
  /** La E mueve piezas; el clic, muebles y carrito, y también agarra lo que está suelto. Devuelve qué hizo, para poder repetirlo si sigue apretado. */
  private actuar(repite: boolean): string | null {
    const b = this.blanco, { a, m, p, l } = this.plan, act = this.enMano, sigue = (g: string) => !repite || this.gesto === g;
    if (b && ['maniqui', 'rastro', 'hub', 'planilla', 'puerta', 'perdidos'].includes(b.que)) { if (!repite) this.usar(b); return null; }
    if (this.con === 'clic' && !(b?.que === 'pieza' && b.p.donde === 'sala')) { if (b && m && !repite) this.mover(m, l); return null; }
    switch (a) {
      case 'agarrar': if (!sigue('agarrar') || !this.tomar(p!)) return null; this.flujo = null; return 'agarrar';
      case 'sacar': return sigue('sacar') && this.sacarDe(p!) ? 'sacar' : null;
      case 'guardar': { const g = 'guardar ' + act!.datos.id; return sigue(g) && this.poner(act!, l!) ? g : null; }
      case 'cargar': return sigue('cargar') && this.poner(act!, 'carrito') ? 'cargar' : null;
    }
    if (repite) return null;
    if (a === 'lleno') { if (act && l && !this.faltanEn(l) && this.flujo?.modo !== 'sacar') { this.hud.aviso('Acá no entra nada más.', 'mal', 2); this.d.son.error(); } else if (act && !l && b?.que !== 'pieza') { this.d.son.error(); this.hud.aviso('El carrito está lleno.', 'mal', 2); } else this.lleno(); }
    // la E en un cajón cerrado no hace nada: se dice con qué se abre hasta que se aprende
    else if (b && m && (this.save.sabe.conE ?? 0) < 4) { this.save.sabe.conE = (this.save.sabe.conE ?? 0) + 1; this.d.son.hover(); this.hud.aviso(`${l ? (l.abierto ? 'Se cierra' : 'Se abre') : 'El carrito se toma'} con clic o con F.`, 'pista', 2.5); }
    return null;
  }
  private lleno() { this.d.son.error(); this.hud.lleno(); this.hud.aviso(this.usoCarro || this.enCarro.lleno ? 'No te entra nada más en la mano.' : 'No te entra nada más en la mano. Con el carrito podés llevar muchas más.', 'mal', 3); }
  private mover(m: Mueve, l: Lugar | null) { if (m === 'abrir') this.abrir(l!); else if (m === 'cerrar') this.cerrar(l!); else this.usarCarro(); }
  private poner(p: Suelta, en: Lugar | 'carrito') {
    if (!(en === 'carrito' ? this.aCarro(p) : this.guardarEn(p, en))) return false;
    this.flujo = { en, modo: 'guardar', t: this.hora }; return true;
  }
  private usar(b: Blanco) {
    if (b.que === 'maniqui') this.abrirCuaderno(b.id);
    else if (b.que === 'rastro') this.leer(b.r);
    else if (b.que === 'hub') this.usarHub(b.q);
    else if (b.que === 'planilla' || b.que === 'puerta') this.firmar();
    else if (b.que === 'perdidos') this.hud.aviso(this.hallados.length ? `Objetos perdidos: ${this.hallados.map((r) => minuscula(r.titulo)).join(', ')}.` : 'La caja de objetos perdidos está vacía.', 'pista', 4);
  }
  /** F: abre y cierra, y toma o deja el carrito, tengas lo que tengas en la mano. */
  private segunda() { this.guiar(); const { m, l } = this.plan; if (m) { this.hud.toque(); this.mover(m, l); } }
  /** Q: deja lo de la mano donde se mira. En un cajón abierto o en el carrito, adentro; si no, en el piso o la mesa. */
  private soltarAca() {
    const p = this.enMano, b = this.blanco, d = b?.que === 'pieza' ? b.p : null, l = b?.que === 'lugar' ? b.l : d?.lugar ?? null; if (!p) return;
    if (l?.abierto) this.poner(p, l); else if (b?.que === 'carrito' || d?.donde === 'carrito') this.poner(p, 'carrito'); else this.dejar();
  }
  /** R: saca aunque se tenga algo en la mano. Empujando el carrito, y sin mirar otra cosa, saca de ahí. */
  private sacar() {
    const b = this.blanco, d = b?.que === 'pieza' ? b.p : null, l = b?.que === 'lugar' ? b.l : d?.lugar ?? null, carro = b?.que === 'carrito' || d?.donde === 'carrito' || (!b && this.jug.carro);
    const p = l ? (l.abierto ? this.sacable(l) : null) : carro ? this.sacable('carrito') ?? this.enCarro.todas.at(-1) : null; if (!p) return;
    const en = l ?? 'carrito'; if (this.aManos(p)) { this.flujo = { en, modo: 'sacar', t: this.hora }; this.hizo('otra'); this.hizo('sacar'); }
  }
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
    if (L) probar(L.distance, () => ({ que: 'lugar', l: L.object.userData.lugar as Lugar }));
    if (this.carro) { const h = this.ray.intersectObject(this.carro, true).find((x) => !x.object.userData.pieza && !this.enCarro.todas.some((p) => p.nodo === x.object.parent)); if (h) probar(h.distance, () => ({ que: 'carrito' })); }
    for (const [que, o] of [['planilla', this.sala!.planilla], ['puerta', this.sala!.puerta], ['perdidos', this.sala!.perdidos]] as const) { const h = this.ray.intersectObject(o, true)[0]; if (h) probar(h.distance, () => ({ que })); }
    for (const m of this.minis) { const h = m.apuntar(this.ray); if (h) probar(h.d, () => ({ que: 'maniqui', id: h.id, mini: m })); }
    if (this.maniqui && this.maniqui.grupo.position.distanceTo(this.jug.p) < 4) { const h = this.maniqui.apuntar(this.ray); if (h) probar(h.d, () => ({ que: 'maniqui', id: h.id })); }
    { const h = this.hub?.apuntar(this.ray); if (h) probar(h.d, () => ({ que: 'hub', q: h.que })); }
    const q = new THREE.Vector3();
    for (const o of this.olvidos) if (r.intersectBox(o.caja, q)) probar(q.distanceTo(r.origin), () => ({ que: 'rastro', r: o }));
    // las piezas ganan los empates: están apoyadas sobre lo demás
    let tp = Infinity, cerca: Suelta | null = null;
    for (const grupo of [this.piezas, this.fijas]) for (const p of grupo) {
      if (p.donde === 'manos' || p.viajando || p === this.examen?.p || (p.lugar && !p.lugar.abierto)) continue;
      const w = p.nodo.getWorldPosition(q); if (w.distanceToSquared(r.origin) > (ALCANCE + 0.5) ** 2) continue;
      const d = p.alcance(r, 0.018 + 0.012 * w.distanceTo(r.origin)); if (d < tp) { tp = d; cerca = p; }
    }
    // el fondo de un cajón o de una heladera queda lejos del frente, así que ahí se da más margen; lo que no está adentro no se agarra a través del cajón
    const b = mejor as Blanco | null, dentro = cerca && ((b?.que === 'lugar' && (cerca as Suelta).lugar === b.l) || (b?.que === 'carrito' && (cerca as Suelta).donde === 'carrito'));
    if (cerca && tp < ALCANCE + (dentro ? 0.6 : 0) && tp < t + (dentro ? 0.9 : b?.que === 'lugar' && b.l.abierto ? 0.02 : 0.28)) return { que: 'pieza', p: cerca };
    return mejor ?? this.arrimar(cerca5);
  }
  /** Si no se apunta a nada, vale el lugar abierto que quede apenas al costado o un poco más lejos: guardar no pide puntería. */
  private arrimar(lugares: Lugar[]): Blanco | null {
    const B = lugares.filter((l) => l.abierto).flatMap((l) => l.blancos); if (!B.length) return null;
    let mejor: Blanco | null = null; this.ray.far = ALCANCE_ABIERTO;
    for (const [x, y] of AL_LADO) { this.ray.setFromCamera(PUNTO.set(x / this.cam.aspect, y), this.cam); const h = this.ray.intersectObjects(B, false)[0]; if (h) { mejor = { que: 'lugar', l: h.object.userData.lugar as Lugar }; break; } }
    this.ray.setFromCamera(MITAD, this.cam); return mejor;
  }
  private resaltada: Suelta | null = null;
  private mirado: Lugar | null = null;
  private guiar() {
    if (this.atrapado || !this.enJuego) this.sueltoEn = this.hora;
    this.hud.libre(this.enJuego && this.tuvoMouse && !this.atrapado && !this.arrastra && this.hora - this.sueltoEn > 1.6);
    const juega = this.enJuego && !this.examen; this.blanco = juega ? this.buscar() : null; this.plan = juega ? this.planear() : SIN_PLAN();
    const b = this.blanco, { a, m, p } = this.plan, act = this.enMano, l = b?.que === 'lugar' ? b.l : b?.que === 'pieza' ? b.p.lugar : null, carrito = b?.que === 'carrito' || (b?.que === 'pieza' && b.p.donde === 'carrito');
    // se marca justo lo que se va a agarrar
    const marca = a === 'agarrar' || a === 'sacar' ? p : null;
    if (marca !== this.resaltada) { this.resaltada?.resaltar(false); this.resaltada = marca; if (marca) this.d.son.hover(); } marca?.resaltar(true);
    const mini = b?.que === 'maniqui' ? b.mini : undefined; this.maniqui?.resaltar(b?.que === 'maniqui' && !mini ? b.id : null); for (const m of this.minis) m.resaltar(m === mini && b?.que === 'maniqui' ? b.id : null);
    this.hub?.resaltar(b?.que === 'hub' ? b.q : null);
    if (l !== this.mirado) { this.mirado?.mirar(false); this.mirado = l; l?.mirar(true); }
    this.apuntarFlecha(act); this.hud.verCarrito(juega && (!!this.jug.carro || carrito));
    if (!juega) { if (this.estado === 'jugando') { this.hud.mira('nada', null); this.hud.teclas(this.examen ? this.filtrar([['girar', 'Mouse', 'girar'], ['pista', 'H', 'pista']]) : []); } return; }
    let tipo: TipoMira = 'nada', n: string | null = null, latin = ''; const T: [string, string, string][] = [];
    const quien = (q: Suelta | null, ve: boolean) => (q && ve ? minuscula(this.nombre(q.datos)) : 'esta pieza'), enCarro = `${this.enCarro.cuantas} de ${this.enCarro.cupo}`;
    const mueve = (id: string, t: string) => T.push([id, 'Clic', t]);
    if (l) {
      const f = this.faltanEn(l), cuenta = l.abierto || this.nivelDe('lector') || l.mueble.def.tipo !== 'cajonera', donde = `${l.def.rotulo}${l.sellado ? ', completo' : cuenta ? ` (${l.cupo - f} de ${l.cupo})` : ''}`;
      n = a === 'sacar' ? `Sacar ${quien(p, this.aj.nombreMirada)}` : a === 'guardar' ? `Guardar en ${donde}` : donde;
      tipo = a === 'sacar' || a === 'guardar' ? a : m === 'abrir' ? 'abrir' : a === 'lleno' ? 'lleno' : 'cerrar';
      if (a === 'guardar') { T.push(['guardar', 'E', 'guardar']); if (p) T.push(['otra', 'R', 'sacar']); }
      else if (a === 'sacar') { T.push(['sacar', 'E', 'sacar']); if (act && f) T.push(['guardar', 'Q', 'guardar acá']); }
      else if (l.abierto && act && f) T.push(['guardar', 'Q', 'guardar acá']);
      mueve(m!, m!);
    } else if (carrito) {
      n = a === 'sacar' ? `Sacar ${quien(p, this.aj.nombreMirada)} del carrito` : a === 'cargar' ? `Poner en el carrito (${enCarro})` : `Carrito (${enCarro})`;
      tipo = a === 'cargar' ? 'guardar' : a === 'sacar' ? 'sacar' : a === 'lleno' ? 'lleno' : 'usar';
      if (a === 'cargar') { T.push(['cargar', 'E', 'al carrito']); if (p) T.push(['otra', 'R', 'sacar']); }
      else if (a === 'sacar') { T.push(['sacar', 'E', 'sacar']); if (act && !this.enCarro.lleno) T.push(['cargar', 'Q', 'al carrito']); }
      else if (a === 'lleno' && p && !this.manos.lleno) T.push(['otra', 'R', 'sacar']);
      mueve('empujar', this.jug.carro ? 'dejar el carrito' : 'empujar');
    } else if (b?.que === 'pieza') {
      if (this.aj.nombreMirada) { n = this.nombre(b.p.datos); latin = b.p.datos.latin; }
      tipo = a === 'lleno' ? 'lleno' : 'agarrar'; T.push(['agarrar', 'E', this.jug.carro && !this.enCarro.lleno ? 'al carrito' : 'agarrar'], ['cerca', 'Clic derecho', 'mirar de cerca']);
    } else if (b?.que === 'rastro') { tipo = 'usar'; n = b.r.def.titulo; T.push(['leer', 'E', 'mirar']); }
    else if (b?.que === 'planilla' || b?.que === 'puerta') { tipo = 'usar'; n = b.que === 'puerta' ? 'Terminar el turno' : 'Planilla: firmar y terminar'; }
    else if (b?.que === 'perdidos') { tipo = 'usar'; n = 'Objetos perdidos'; }
    else if (b?.que === 'maniqui') { const d = PIEZA.get(b.id)!; tipo = 'usar'; n = conLado(d); latin = d.latin; T.push(['ficha', 'E', 'ver la ficha']); }
    else if (b?.que === 'hub') { tipo = 'usar'; n = { pizarron: 'Mapa de la sala', radio: this.musicaSi ? 'Apagar la radio' : 'Prender la radio', logros: 'Tus logros', campana: 'Campanita: ver lo que está suelto' }[b.q]; if (b.q === 'campana') T.push(['campana', 'E', 'tocar']); }
    if (!b && act) { T.push(['soltar', 'Q', 'soltar']); if (this.manos.cuantas > 1) T.push(['elegir', 'Rueda', 'elegir']); }
    if (!b && this.jug.carro) { T.push(['empujar', 'F', 'dejar el carrito']); if (this.enCarro.cuantas) T.push(['otra', 'R', 'sacar algo']); }
    this.hud.mira(tipo, n, latin); this.hud.teclas(this.filtrar(T));
  }
  /** Los carteles de teclas salen solo hasta que se aprenden, salvo que se pidan siempre. */
  private filtrar(T: [string, string, string][]): Tecla[] {
    const c = this.save.carteles; if (c === 'nunca') return [];
    return T.filter(([k]) => c === 'siempre' || (this.save.sabe[k] ?? 0) < ALLA).map(([, tecla, texto]) => ({ tecla, texto }));
  }
  private get puedeBuscar() { return this.aj.pistas === 'libres' || (this.aj.pistas === 'cuestan' && this.nivelJuego < 3); }
  /** Con una pieza a la vista se abre en su página, si se le puede ver el nombre. Si no, se la puede buscar a cambio de una pista. */
  private abrirCuaderno(id?: string) {
    const act = this.enMano, p = this.blanco?.que === 'pieza' ? this.blanco.p : null;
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
    const b = this.blanco, p = b?.que === 'pieza' ? b.p : this.enMano; if (!p || p.viajando || this.examen) return;
    this.examen = { p, de: p.donde, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(1.15, 0, 0)) };
    const w = p.nodo.getWorldPosition(new THREE.Vector3()), q = p.nodo.getWorldQuaternion(new THREE.Quaternion());
    p.nodo.userData.vuelve = { padre: p.nodo.parent, p: p.nodo.position.clone(), q: p.nodo.quaternion.clone(), s: p.nodo.scale.x, w, qw: q };
    p.resaltar(false); p.cerca(true); this.sombras = true;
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
  /** En pantalla completa el navegador deja usar Control + W sin cerrar la pestaña. */
  private async pantalla() {
    try {
      if (document.fullscreenElement) { await document.exitFullscreen(); return; }
      await document.documentElement.requestFullscreen(); await (navigator as { keyboard?: { lock?(k: string[]): Promise<void> } }).keyboard?.lock?.(['KeyW', 'KeyS', 'KeyD', 'KeyA', 'KeyR', 'KeyT', 'KeyN', 'Tab']);
    } catch { /* el navegador o la página que lo contiene no lo permiten */ }
  }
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
      if (this.vivo && this.estado === 'cine') { this.jugar(); return; }
      if (!this.vivo || !this.enJuego) return;
      this.d.son.iniciar();
      if (!this.atrapado && e.isTrusted) { this.atrapar(); this.arrastra = true; }
      if (e.button === 2) { this.examinar(); return; }
      if (!e.button) this.principal('clic');
    });
    addEventListener('pointerup', (e) => { if (!this.vivo) return; this.arrastra = false; if (e.button === 2) this.dejarExamen(); else if (this.con === 'clic') this.apretado = false; });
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
    addEventListener('beforeunload', (e) => { if (this.vivo && this.estado === 'jugando' && this.jug.teclas.has('control')) e.preventDefault(); });
    addEventListener('keydown', (e) => {
      if (this.vivo && this.estado === 'cine' && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); this.jugar(); return; }
      if (!this.vivo || !this.enJuego || e.metaKey) return;
      const k = e.key.toLowerCase(); this.jug.teclas.add(k); if (e.ctrlKey || k.startsWith('arrow') || k === ' ' || k === 'tab') e.preventDefault();
      if (e.repeat) return;
      if (k === 'control' || k === 'c') { this.agacharse(); return; }
      if (k === 'e') this.principal('e'); else if (this.examen && k !== 'h') return;
      else if (k === 'q') this.soltarAca(); else if (k === 'f') this.segunda(); else if (k === 'r') this.sacar(); else if (k === 'tab') this.abrirCuaderno(); else if (k === 'm') this.abrirMapa(); else if (k === 'h') this.pista(); else if (k === 'g') this.campanaDeBolsillo();
      else if (k === 't' && this.paso !== null) this.terminarTutorial('Tutorial salteado. Se puede repetir desde la pausa.');
      else if (/^(Digit|Numpad)\d$/.test(e.code)) { const i = (+e.code.slice(-1) + 9) % 10; if (i < this.manos.cupo) this.elegir(i === this.activa ? -1 : i); }
      else if (k === 'escape' && !this.atrapado) this.hud.pausa();
    });
    addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); this.jug.teclas.delete(k); if (k === 'e' && this.con === 'e') this.apretado = false; if ((k === 'control' || k === 'c') && this.baja !== null) { if (this.hora - this.baja > 0.3) this.jug.agachado = false; this.baja = null; } });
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
    if (!this.nivelDe('campanita')) { this.hud.aviso('La campanita está en tu escritorio. En Mejoras hay una de bolsillo.', 'pista', 4); return; }
    if (this.eco) return;
    this.campana(this.jug.p);
  }
  private pasoEco() {
    if (this.enJuego && !this.ofrecio && this.hora - this.ultima > 45) {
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
  private principal(con: 'e' | 'clic') {
    if (this.examen) return;
    this.con = con; this.guiar(); this.gesto = this.actuar(false); if (this.gesto || this.blanco) this.hud.toque(); this.apretado = !!this.gesto; this.repetir = 0.32;
  }

  // ---------- bucle ----------
  private tamano() {
    const pr = Math.min(devicePixelRatio, this.nivel ? 1 : 1.75) * (this.nivel > 1 ? 0.75 : 1); this.d.r.setPixelRatio(pr); this.d.r.setSize(innerWidth, innerHeight, false); this.post.tam(innerWidth, innerHeight, pr);
    this.cam.aspect = innerWidth / innerHeight; this.cam.fov = this.cam.aspect < 1.5 ? 74 : 68; this.cam.updateProjectionMatrix();
  }
  /** 0: todo; 1: sin efectos de pantalla ni aire; 2: además, menos resolución. */
  private aplicarCalidad(n: number) {
    this.nivel = n; const alta = n === 0; if (this.post.alta !== alta) { this.post.alta = alta; this.sala?.calidad(alta); this.sombras = true; }
    this.tamano();
  }
  /** Si la compu no llega baja un escalón, y si eso no ayudó lo deshace: el problema era otro. */
  private cuidar(real: number) {
    const v = this.ritmo;
    if (!this.enJuego || !this.automatica || document.hidden || !document.hasFocus() || real > 0.2) { v.t = -0.6; v.n = 0; return; }
    v.t += real; if (v.t <= 0) return;
    v.n++; if (v.t < 3) return;
    const medio = v.t / v.n; v.t = -0.6; v.n = 0;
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
    this.pasoEco();
    if (this.enJuego) {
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
    const c = this.cine!; c.paso(dt); this.caido += dt;
    while (this.lluvia.length && this.lluvia[0].t <= this.caido) {
      const x = this.lluvia.shift()!; x.p.nodo.visible = true; x.p.nodo.position.y += 1.5;
      x.p.irA(this.escena, x.q, giroY(x.giro), ESCALA, 0.34, 0, () => { if (this.hora - this.sono > 0.07) { this.sono = this.hora; this.d.son.soltarMesa(x.p.material, 0.45); } });
    }
    if (c.listo) this.jugar();
  }
  private caido = 0; private sono = 0;
  private pintar(dt: number) {
    if (this.cine) this.cine.poner(this.cam);
    else if (this.estado === 'fuera') {
      // de fondo del mapa, la sala se recorre sola muy despacio
      const a = Math.sin(this.hora * 0.07) * 0.5; this.cam.position.set(Math.sin(a) * 2, 2.1, this.def.fondo / 2 - 1.6); this.cam.rotation.set(-0.13, a * 0.6, 0, 'YXZ');
    } else this.jug.camara(this.cam, dt, false, this.fx.trauma, this.hora);
    this.manosG.position.set(clamp(-this.jug.v.x * 0.0012, -0.01, 0.01), -Math.abs(this.jug.v.length()) * 0.0008, 0);
    if (this.estado === 'jugando') { this.hud.yo(this.jug.p.x, this.jug.p.z, this.jug.yaw); this.hud.marcador(this.aj.meta, this.aj.meta === 'tiempo' ? this.resto : this.puntos, this.aj.revisa === 'final', this.racha); }
    if (this.sombras) { this.d.r.shadowMap.needsUpdate = true; this.sombras = false; }
    this.post.dibujar(this.hora, this.examen ? 0.7 : 0, 0);
  }
}
