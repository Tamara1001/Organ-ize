import * as THREE from 'three';
import { NIVELES, type Nivel, type Premio } from './contenido/niveles';
import { PIEZA, conLado, type DatosPieza } from './contenido/piezas';
import { Armario, type Modo } from './escena/armario';
import { armarCajones, armarMueble, PROF, type Cajon } from './escena/cajonera';
import { Deposito } from './escena/deposito';
import { LATIDOS, MORDIDAS, ObjetosMenu, REBOTES, type Objeto } from './escena/objetos';
import { castaneteo, hojas, huesazo, latido } from './escena/sonidos';
import { VisorManiqui } from './escena/visor';
import { Efectos } from './escena/efectos';
import { MODELOS, materialPieza } from './escena/modelos';
import { MESA, Pieza, separar } from './escena/pieza';
import { ajustarLuces, escala, rebajada, seCuidaSola, type OpcionesImagen } from './escena/imagen';
import { Post } from './escena/post';
import { azar, clamp, mezcla } from './escena/util';
import { guardar, leer } from './guardado';
import { UI } from './interfaz/ui';
import { PantallaQuiz } from './interfaz/quiz';
import { iniciarVista } from './interfaz/tema';
import { acepta, guardia, nota, revisar } from './reglas/clasificar';
import { Sonido } from './sonido';
import type { ModoDeposito } from './caminar/modo';

type Vista = 'menu' | 'mesa' | 'fin';
const VISTAS: Record<Vista, [THREE.Vector3, THREE.Vector3]> = {
  menu: [new THREE.Vector3(0, 6.7, 13.1), new THREE.Vector3(0, 4.22, -1.3)],
  mesa: [new THREE.Vector3(0, 9.1, 10.9), new THREE.Vector3(0, 0, 0.35)],
  fin: [new THREE.Vector3(2.5, 8.2, 13.2), new THREE.Vector3(2.5, 0.5, -1.1)],
};
const ALTURA_MANO = 1.1;
const minuscula = (s: string) => s[0].toLowerCase() + s.slice(1);
const AL_FALLAR = ['Mmm, no.', 'Casi.', 'Este se coló.', 'Acá no vive.'];

export class Juego {
  private r: THREE.WebGLRenderer;
  private escena = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(38, 1, 1, 60);
  private post: Post;
  private fx = new Efectos();
  private dep: Deposito;
  /** El mueble del menú, las cosas que tiene arriba y el maniquí, que se puede traer adelante. */
  private armario: Armario;
  private cosas: ObjetosMenu;
  private visor: VisorManiqui;
  private son = new Sonido();
  private partida = leer();
  private ui: UI;

  private nivel: Nivel = NIVELES[0];
  private estado: 'menu' | 'jugando' | 'fin' | 'quiz' | 'maniqui' = 'menu';
  private piezas: Pieza[] = [];
  private cajones: Cajon[] = [];
  private mueble?: THREE.Group;
  private errores = 0;
  private pistas = 0;
  private pistasDe = new Map<string, number>();
  private fotos: [string, string] = ['', ''];
  private guardadas = 0;

  private hora = 0;
  private agenda: { t: number; f: () => void }[] = [];
  private pausa = 0;
  private antes = 0;
  private vista: Vista = 'menu';
  private camP = VISTAS.menu[0].clone();
  private camM = VISTAS.menu[1].clone();
  private foco = 0;
  private lentos = 0;
  private enLienzo = false;
  private pr = 1;
  private capturar?: (u: string) => void;

  private ray = new THREE.Raycaster();
  private raton = new THREE.Vector2(0, 0);
  private px = { x: 0, y: 0 };
  private mano?: Pieza;
  private pegada = false;
  private bajada = { t: 0, x: 0, y: 0 };
  private encima?: Pieza;
  private examinada?: Pieza;
  private vuelveA?: { x: number; z: number; cajon: number };
  private girando = false;
  private ultima?: Pieza;

  constructor(private lienzo: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
    // revisar cada sombreador frena el armado de las salas; para depurar: ?revisar en la dirección
    this.r.debug.checkShaderErrors = location.search.includes('revisar');
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 0.98;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.dep = new Deposito(this.r, this.escena);
    this.armario = new Armario(this.dep.maderas); this.cosas = new ObjetosMenu(this.dep.maderas); this.armario.grupo.add(this.cosas.grupo); this.cosas.tarjeta('maniqui', 'Maniquí'); this.cosas.tarjeta('cuaderno', 'Cuaderno');
    this.visor = new VisorManiqui(this.cosas.lugarManiqui, this.escena);
    this.escena.add(this.fx.grupo, this.cam, this.armario.grupo); this.cam.add(this.telon);
    this.telon.position.z = -7.5; this.telon.visible = false;
    this.post = new Post(this.r, this.escena, this.cam);
    iniciarVista(this.partida, () => guardar(this.partida));
    this.ui = new UI({
      deposito: () => void this.alDeposito(), quiz: () => this.abrirQuiz(), cajon: (id, abrir, callado) => this.cajonMenu(id, abrir, callado), rotular: (l) => this.armario.rotular(l), objeto: (id) => this.cosas.resaltar(id), tocar: (id) => this.tocarCosa(id),
      maniqui: (q) => { if (q === 'salir') this.dejarManiqui(); else if (q === 'leer') this.leerPieza(); else this.pasarPieza(q === 'sigue' ? 1 : -1); }, jugar: (n) => this.jugar(n), guardia: (o) => this.jugar(guardia(Math.random, o)), menu: () => this.menu(), pista: () => this.pista(),
      reiniciar: () => this.jugar(this.nivel),
      siguiente: () => this.siguiente(), opciones: () => this.aplicarOpciones(), foto: (id) => this.miniatura(id),
      sonar: (q) => { this.son.iniciar(); this.son[q](); }, borrar: () => { localStorage.removeItem('organ-ize-1'); location.reload(); },
    }, this.partida);
    this.aplicarOpciones();
    for (const n of NIVELES) if (n.premio && this.partida.notas[n.id] > 0) this.dep.mostrar(n.premio, false);
    this.escuchar();
    this.armarMenu();
    this.ui.inicio();
  }
  async preparar() {
    this.tamano();
    // el maniquí se espera un poco, para que el menú aparezca completo; si tarda, llega después
    const llega = this.visor.cargar().catch((e) => console.error(e)); await Promise.race([llega, new Promise((ok) => setTimeout(ok, 3500))]);
    await this.post.compilar();
    this.antes = performance.now();
    this.lentos = -4;
    this.r.setAnimationLoop((t) => this.cuadro(t));
  }
  /** Mientras se camina por el depósito, la mesa no dibuja ni escucha. */
  private dormido = false;
  private caminar?: ModoDeposito;
  private async alDeposito() {
    if (this.dormido) return;
    this.dormido = true; this.son.iniciar();
    const c = document.createElement('div'); c.id = 'carga'; c.innerHTML = '<p>Bajando al depósito</p>'; document.body.append(c);
    // dos cuadros, para que el cartel llegue a verse antes de armar la sala
    await new Promise((ok) => { requestAnimationFrame(() => requestAnimationFrame(ok)); setTimeout(ok, 300); });
    try {
      const { ModoDeposito } = await import('./caminar/modo');
      this.caminar ??= new ModoDeposito({ r: this.r, lienzo: this.lienzo, son: this.son, partida: this.partida, guardar: () => guardar(this.partida), foto: (id) => this.miniatura(id), salir: () => this.volver() });
      this.ui.ocultar(true); this.caminar.entrar();
      c.style.opacity = '0'; setTimeout(() => c.remove(), 750);
    } catch (e) { c.remove(); console.error(e); this.volver(); this.ui.aviso('No se pudo abrir el depósito.', 'mal'); }
  }
  private volver() {
    this.dormido = false; this.ui.ocultar(false); this.aplicarOpciones(); this.menu(); this.tamano();
    this.antes = performance.now(); this.lentos = -4; this.r.setAnimationLoop((t) => this.cuadro(t));
  }
  private aplicarOpciones() {
    this.son.volumenEfectos = this.partida.efectos; this.son.volumenMusica = this.partida.musica;
    const k = JSON.stringify(this.partida.imagen); if (k !== this.pedida) { this.pedida = k; this.prueba = undefined; this.autoCalidad = true; void this.imagen(this.partida.imagen).then(this.tamano); }
    guardar(this.partida);
  }
  private pedida = '';
  /** Las lámparas con sombra son del depósito: acá alcanza con la luz de la ventana. */
  private imagen(o: OpcionesImagen) { ajustarLuces(this.escena, { ...o, lamparas: 0 }, this.r); return this.post.configurar(o); }
  private tamano = () => {
    if (this.dormido) return;
    const w = innerWidth, h = innerHeight, a = w / h;
    const o = this.partida.imagen; this.pr = o.resolucion > 2 ? escala(o, 2) : Math.min(escala(o, 2), Math.max(1, 2560 / w));
    this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.post.tam(w, h, this.pr);
    this.cam.aspect = a;
    this.cam.fov = (2 * Math.atan(Math.max(Math.tan((17.4 * Math.PI) / 180), Math.tan((29 * Math.PI) / 180) / a)) * 180) / Math.PI;
    this.cam.updateProjectionMatrix();
  };
  private luego(seg: number, f: () => void) { this.agenda.push({ t: this.hora + seg, f }); }

  // ---------- niveles ----------
  private limpiar() {
    for (const p of this.piezas) p.soltarRecursos();
    for (const c of this.cajones) c.soltarRecursos();
    if (this.mueble) { this.mueble.removeFromParent(); this.mueble.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
    this.piezas = []; this.cajones = []; this.agenda = [];
    this.mano = this.encima = this.examinada = this.ultima = undefined; this.vuelveA = undefined;
    this.errores = this.pistas = this.guardadas = 0; this.pistasDe.clear();
    this.ui.examen(null);
  }
  private armar(n: Nivel) {
    this.limpiar();
    this.nivel = n;
    const datos = n.piezas.map((id) => PIEZA.get(id)!);
    this.poner(n.cajones, n.cajones.map((c) => datos.filter((d) => acepta(d, c)).length));
  }
  private jugar(n: Nivel) {
    this.son.iniciar(); this.son.musica(true);
    const desdeMenu = this.estado === 'menu';
    this.armar(n); this.bajarArmario();
    this.estado = 'jugando'; this.vista = 'mesa';
    this.ui.cerrar(); this.ui.juego(true); this.ui.esconderConsigna();
    const t0 = desdeMenu ? 0.55 : 0.2;
    this.cajones.forEach((c, i) => this.luego(t0 + i * 0.09, () => { c.apertura.obj = 1; this.son.cajonDesliza(true); }));
    // lugares repartidos en grilla con desorden, para que caigan esparcidas
    const N = n.piezas.length, col = Math.ceil(N / 2), lug = Array.from({ length: N }, (_, i) => [mezcla(-MESA.x + 0.7, MESA.x - 0.7, ((i % col) + 0.5) / col) + azar(-0.25, 0.25), i < col ? 2.35 : 3.75]);
    lug.sort(() => Math.random() - 0.5);
    this.piezas = n.piezas.map((id) => new Pieza(PIEZA.get(id)!));
    this.piezas.forEach((p, i) => {
      this.escena.add(p.raiz);
      p.alGolpear = (f) => { this.son.soltarMesa(p.material, f); if (f > 0.3) this.fx.polvo(p.p, 7, f * 1.1); if (f > 0.7) this.fx.sacudir(0.1); };
      this.luego(t0 + 0.4 + i * 0.1, () => {
        p.estado = 'mesa'; p.p.set(lug[i][0], azar(7, 8.5), lug[i][1] + azar(-0.2, 0.2)); p.v.set(azar(-0.8, 0.8), -6, azar(-0.4, 0.4));
        p.giro.fijar(p.ejeX ? azar(-0.7, 0.7) : azar(0.6, 2.5) * (Math.random() < 0.5 ? 1 : -1)); p.inclX.x = azar(-0.9, 0.9); p.inclZ.x = azar(-0.9, 0.9);
      });
    });
    this.luego(t0 + 0.7, () => { this.ui.consigna(n); this.son.papel(); });
    this.luego(t0 + 2 + N * 0.1, () => { this.capturar = (u) => { this.fotos[0] = u; }; });
  }
  private siguiente() {
    const i = NIVELES.indexOf(this.nivel);
    if (i >= 0 && i < NIVELES.length - 1) this.jugar(NIVELES[i + 1]); else this.jugar(guardia(Math.random, this.partida.azar));
  }
  private menu() {
    this.quiz?.cerrar(); this.armarMenu();
    this.estado = 'menu'; this.vista = 'menu'; this.ui.inicio();
  }
  private poner(defs: Nivel['cajones'], esperadas: number[]) {
    this.cajones = armarCajones(defs, esperadas, this.dep.maderas); this.mueble = armarMueble(this.cajones, this.dep.maderas);
    this.escena.add(this.mueble, ...this.cajones.map((c) => c.grupo));
  }
  /** El mueble sube desde la mesa y tapa la cajonera, que recién entonces se desarma. */
  private armarMenu() {
    const bajo = this.armario.arriba < 0.5, m = this.mueble; this.mueble = undefined; this.limpiar();
    if (m && bajo) { this.mueble = m; this.luego(0.55, () => { if (this.estado === 'menu') this.limpiar(); }); this.son.cajonDesliza(false); } else m?.removeFromParent();
    this.armario.levantar(true);
  }
  /** Se hunde y deja a la vista la cajonera, que está en el mismo lugar. */
  private bajarArmario() { if (this.armario.arriba > 0.5) this.fx.sacudir(0.12); this.armario.marcar(null); this.cosas.resaltar(null); this.armario.levantar(false); }
  private cajonMenu(id: Modo | null, abrir: boolean, callado = false) {
    if (this.estado === 'menu' && this.armario.marcar(id, abrir) && !callado) this.son.cajonDesliza(true);
  }
  private tocarCosa(id: Objeto) {
    this.son.iniciar(); if (id === 'cuaderno') return;
    if (id === 'maniqui') { this.verManiqui(); return; }
    this.cosas.tocar(id);
    if (id === 'calavera') castaneteo(this.son, MORDIDAS); else if (id === 'corazon') latido(this.son, LATIDOS); else if (id === 'hueso') huesazo(this.son, REBOTES); else hojas(this.son);
  }

  // ---------- el maniquí de cerca ----------
  /** La pieza elegida con las flechas, y la que está debajo del mouse. */
  private fija: string | null = null;
  private sobre: string | null = null;
  private tira?: { x: number; y: number; movio: boolean };
  /** Dónde estaba el mouse al pasar de pieza: hasta que se mueva, lo que le quede debajo no cuenta. */
  private clavado?: { x: number; y: number };
  private verManiqui() {
    if (!this.visor.listo || this.estado !== 'menu') return;
    this.estado = 'maniqui'; this.fija = this.sobre = null; this.armario.marcar(null); this.cosas.resaltar(null); this.visor.entrar(); this.son.girar(); this.ui.maniqui(null, this.visor.piezas.length);
  }
  private dejarManiqui() {
    if (this.estado !== 'maniqui') return;
    this.estado = 'menu'; this.tira = undefined; this.visor.salir(); this.son.girar(); this.ui.inicio();
  }
  /** Con el lado solo si en el maniquí están las dos por separado: los húmeros, por ejemplo, son una misma pieza. */
  private nombreEnManiqui(id: string) { const d = PIEZA.get(id)!, par = id.replace(/_[di]$/, ''); return this.visor.piezas.filter((p) => p.id.replace(/_[di]$/, '') === par).length > 1 ? conLado(d) : d.nombre; }
  private fichaManiqui() { const id = this.sobre ?? this.fija; this.visor.resaltar(id); this.ui.maniqui(id ? { nombre: this.nombreEnManiqui(id), latin: PIEZA.get(id)!.latin } : null, this.visor.piezas.length); }
  private pasarPieza(d: number) {
    const l = this.visor.piezas, i = l.findIndex((p) => p.id === (this.fija ?? this.sobre)); this.sobre = null; this.clavado = this.px;
    this.fija = l[i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length].id; this.visor.enfocar(this.fija); this.son.agarrar(PIEZA.get(this.fija)!.tipo); this.fichaManiqui();
  }
  private leerPieza(id = this.sobre ?? this.fija) { if (id) { this.fija = id; this.son.papel(); this.ui.cuaderno(id); } }

  // ---------- quiz ----------
  private quiz?: PantallaQuiz;
  private corrida = 0;
  /** Oscurece el fondo detrás de la pieza, para que se vean los detalles y no distraigan los rótulos. */
  private telon = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({ color: '#14302b', transparent: true, opacity: 0, depthWrite: false }));
  private acerca = 1;
  private quieta = 0;
  private abrirQuiz() {
    this.son.iniciar(); this.son.musica(true);
    this.armar(NIVELES[2]); this.bajarArmario(); this.estado = 'quiz'; this.vista = 'mesa';
    this.quiz ??= new PantallaQuiz(this.ui.marcoQuiz, {
      mostrar: (id) => this.mostrarQuiz(id), quitar: () => this.sacarQuiz(), correr: (px) => { this.corrida = px; },
      efecto: (q, racha) => this.efectoQuiz(q, racha), sonar: (q) => this.son[q](), foto: (id) => this.miniatura(id), guardar: () => guardar(this.partida), salir: () => this.menu(),
    }, this.partida);
    this.quiz.abrir();
  }
  private sacarQuiz() { this.piezas.forEach((p) => p.soltarRecursos()); this.piezas = []; this.examinada = undefined; this.girando = false; }
  private mostrarQuiz(id: string) {
    this.sacarQuiz();
    const p = new Pieza(PIEZA.get(id)!), d = VISTAS.mesa[1].clone().sub(VISTAS.mesa[0]).normalize(), der = new THREE.Vector3(1, 0, 0), arr = new THREE.Vector3().crossVectors(der, d);
    p.estado = 'examen'; p.examen = 1; p.p.copy(VISTAS.mesa[0]).addScaledVector(d, 5.5).addScaledVector(arr, 3.4);
    p.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(der, d.clone().negate(), arr.clone().negate())).premultiply(new THREE.Quaternion().setFromAxisAngle(arr, -1.2));
    p.escala.fijar(0.3); this.acerca = 1; this.quieta = 0;
    this.piezas = [p]; this.examinada = p; this.escena.add(p.raiz); this.son.agarrar(p.material);
  }
  private efectoQuiz(q: 'bien' | 'mal' | 'perdida' | 'fin', racha: number) {
    const p = this.examinada, frente = this.camP.clone().lerp(this.camM, 0.4);
    if (q === 'bien') { this.son.nota(Math.min(racha, 9)); this.son.cotillon(); p?.golpe(5); this.fx.papelitos(p ? p.p.clone() : frente, 16 + racha * 3, 0.7); }
    else if (q === 'fin') { this.son.victoria(); this.luego(0.6, () => this.son.sello()); this.fx.papelitos(frente, 40, 1); }
    else { this.son.error(); p?.golpe(-5); if (q === 'mal') this.fx.sacudir(0.14); }
  }

  // ---------- cerrar y revisar ----------
  /** Todavía están cayendo piezas a la mesa. */
  private get cayendo() { return this.piezas.some((p) => p.estado === 'espera' && p.cajon < 0); }
  private cerrar(c: Cajon) {
    if (c.estado !== 'abierto' || this.estado !== 'jugando' || this.cayendo) return;
    if (!c.piezas.length) { c.brincoY.v = 1.6; this.son.error(); this.ui.aviso('Este cajón está vacío.', 'pista', 2.5); return; }
    c.estado = 'revisando';
    this.son.girar();
    const dentro = [...c.piezas].sort((a, b) => a.meta.x - b.meta.x || a.meta.z - b.meta.z);
    const sueltas = this.piezas.filter((p) => !c.piezas.includes(p) && !(p.cajon >= 0 && this.cajones[p.cajon].estado === 'cerrado')).map((p) => p.datos);
    const rev = revisar(c.i, dentro.map((p) => p.datos), sueltas, this.nivel.cajones);
    dentro.forEach((p) => { p.bloqueada = true; });
    let paso = 0;
    const ritmo = Math.max(0.12, 0.2 - dentro.length * 0.006);
    dentro.forEach((p, k) => {
      const bien = rev.bien.includes(p.datos.id), n = bien ? paso++ : 0;
      this.luego(0.12 + k * ritmo, () => {
        const arriba = p.p.clone(); arriba.y += 0.75;
        this.fx.marcar(arriba, bien ? 'bien' : 'mal');
        p.v.y = 5.2; p.golpe(bien ? 5 : -5);
        if (bien) this.son.nota(n); else { this.son.error(); this.fx.sacudir(0.16); }
      });
    });
    this.luego(0.12 + dentro.length * ritmo + 0.3, () => this.resolver(c, rev.mal, rev.falta));
  }
  private resolver(c: Cajon, mal: string[], falta: boolean) {
    const malas = c.piezas.filter((p) => mal.includes(p.datos.id));
    c.piezas.forEach((p) => { p.bloqueada = false; });
    malas.forEach((p, i) => {
      this.luego(i * 0.12, () => {
        c.piezas = c.piezas.filter((q) => q !== p); p.cajon = -1;
        this.lanzar(p, clamp(c.x + azar(-2, 2), -MESA.x + 0.6, MESA.x - 0.6), azar(2.5, 3.8), 0.62);
        this.son.agarrar(p.material); this.fx.polvo(p.p, 6);
        c.brincoY.v = 2; c.acomodar();
      });
    });
    if (malas.length) {
      this.errores += malas.length; c.errores += malas.length;
      malas.slice(0, 2).forEach((p, i) => this.luego(0.25 + i * 0.35, () => {
        const nivelPista = c.errores > 2 ? 1 : 0;
        this.ui.aviso(`${AL_FALLAR[Math.floor(Math.random() * AL_FALLAR.length)]} ${this.nivel.sinNombres ? 'La que saltó' : p.datos.nombre}: ${'tipo' in c.def.pide && !('cavidad' in c.def.pide) ? (p.datos.tipo === 'hueso' ? 'eso es un hueso.' : 'eso es un órgano.') : minuscula(p.datos.pistas[nivelPista])}`, 'mal', 7); this.son.papel();
      }));
      if (malas.length > 2) this.luego(1, () => this.ui.aviso(`Y ${malas.length - 2} más que tampoco van acá.`, 'mal', 5));
      this.luego(0.4, () => { c.estado = 'abierto'; });
      return;
    }
    if (falta) { this.ui.aviso('Lo que hay está bien, pero falta algo más en este cajón.', 'pista'); this.son.papel(); c.estado = 'abierto'; return; }
    c.apertura.obj = 0; c.apertura.v = -1.5; this.son.cajonDesliza(false);
    const golpe = () => {
      if (c.apertura.x > 0.04) { this.luego(0.01, golpe); return; }
      c.estado = 'cerrado';
      c.apertura.v = Math.max(c.apertura.v, 0);
      this.son.cajonCierra(); this.fx.sacudir(0.42); this.pausa = 0.05;
      const f = new THREE.Vector3(c.x, 0.5, c.z + PROF / 2 + 0.2);
      this.fx.polvo(f, 16, 1.5);
      for (const a of this.dep.adornos.values()) if (a.grupo.visible) a.toque.v += azar(0.7, 1.3);
      for (const p of this.piezas) if (p.estado === 'mesa' && p.apoyada) { p.v.y = azar(1, 1.9); }
      this.luego(0.16, () => { c.sellar(); this.son.sello(); if (!c.errores) { this.fx.papelitos(f, 14, 0.75); this.son.cotillon(); } });
      for (const p of c.piezas) { p.raiz.visible = false; p.estado = 'espera'; if (!this.partida.fichas.includes(p.datos.id)) this.partida.fichas.push(p.datos.id); }
      guardar(this.partida);
      if (this.cajones.every((d) => d.estado === 'cerrado')) this.luego(0.75, () => this.ganar());
    };
    golpe();
  }
  private ganar() {
    this.estado = 'fin';
    const n = this.nivel, puntos = nota(this.errores, this.pistas), previa = this.partida.notas[n.id] ?? 0, nuevo = !(previa > 0);
    if (n.id !== 'guardia') this.partida.notas[n.id] = Math.max(previa, puntos); else this.partida.guardias++;
    guardar(this.partida);
    this.son.victoria(); this.son.cotillon();
    for (let i = 0; i < 5; i++) this.luego(i * 0.13, () => { this.fx.papelitos(new THREE.Vector3(-5 + i * 2.5, 0.9, -1.4), 34, 1.05); });
    // se abren todos para mostrar cómo quedó
    this.cajones.forEach((c, i) => this.luego(0.25 + i * 0.09, () => {
      c.apertura.obj = 1; c.brincoY.v = 1.4; this.son.cajonDesliza(true);
      for (const p of c.piezas) { p.estado = 'cajon'; p.v.set(0, 3.5, 0); p.golpe(4); }
    }));
    this.ui.ayuda('');
    this.ui.juego(true);
    if (nuevo && n.premio) this.luego(0.9, () => { this.dep.mostrar(n.premio as Premio, true); this.son.encastrar('organo'); const a = this.dep.adornos.get(n.premio as Premio)!.grupo.position; this.fx.papelitos(a.clone(), 20, 0.7); this.fx.polvo(a.clone(), 14); });
    this.luego(2, () => { this.capturar = (u) => { this.fotos[1] = u; this.ui.juego(false); this.ui.fin(n, puntos, this.errores, this.pistas, this.fotos, nuevo, n.id !== 'guardia' && NIVELES.indexOf(n) < NIVELES.length - 1); this.vista = 'fin'; this.luego(0.95, () => this.son.sello()); }; });
  }
  private pista() {
    if (this.estado !== 'jugando' || this.cayendo) return;
    const pend = this.piezas.filter((p) => p.estado === 'mesa' || p.estado === 'mano' || p.estado === 'examen');
    const enMal = this.piezas.filter((p) => p.cajon >= 0 && this.cajones[p.cajon].estado === 'abierto' && !acepta(p.datos, this.cajones[p.cajon].def));
    const p = this.examinada ?? this.mano ?? (this.ultima && pend.includes(this.ultima) ? this.ultima : undefined) ?? pend[0] ?? enMal[0];
    if (!p) { this.ui.aviso('Ya está todo guardado. Cerrá los cajones para revisar.', 'pista'); return; }
    const k = this.pistasDe.get(p.datos.id) ?? 0, nom = this.nivel.sinNombres ? 'Esta pieza' : p.datos.nombre;
    this.pistasDe.set(p.datos.id, k + 1); this.pistas++; this.ultima = p;
    this.son.pista(); p.golpe(4);
    if (p.estado === 'mesa') p.v.y = 5;
    if (k < 2) this.ui.aviso(`${nom}: ${minuscula(p.datos.pistas[k])}`, 'pista', 8);
    else { const c = this.cajones.find((q) => q.estado === 'abierto' && acepta(p.datos, q.def)); if (c) { c.resalte = 4; this.ui.aviso(`${nom} va en "${c.def.rotulo}".`, 'pista', 6); } }
  }

  // ---------- manos ----------
  private lanzar(p: Pieza, x: number, z: number, t: number) {
    p.estado = 'mesa'; p.apoyada = false; p.escala.obj = 1;
    p.p.y = Math.max(p.p.y, 0.05);
    p.v.set((x - p.p.x) / t, (-p.p.y + 17 * t * t) / t, (z - p.p.z) / t);
    p.girarHacia(p.giro.x + azar(-1, 1));
  }
  private enPlano(y: number): THREE.Vector3 {
    const { origin: o, direction: d } = this.ray.ray, t = (y - o.y) / d.y;
    return new THREE.Vector3(o.x + d.x * t, y, o.z + d.z * t);
  }
  private buscarPieza(): Pieza | undefined {
    let mejor: Pieza | undefined, m = 0.13;
    for (const p of this.piezas) {
      if (p.bloqueada || (p.estado !== 'mesa' && p.estado !== 'cajon')) continue;
      const e = p.escala.x, q = this.enPlano(p.p.y + p.tam.y * 0.45 * e), d = p.distancia(q.x, q.z);
      if (d < m) { m = d; mejor = p; }
    }
    return mejor;
  }
  private buscarFrente(): Cajon | undefined {
    const { origin: o, direction: d } = this.ray.ray;
    return this.cajones.find((c) => { if (c.estado !== 'abierto') return false; const z = c.z + PROF / 2 + 0.13, t = (z - o.z) / d.z, x = o.x + d.x * t, y = o.y + d.y * t; return t > 0 && Math.abs(x - c.x) < c.ancho / 2 && y > -0.02 && y < 0.9; });
  }
  private buscarAdorno(): Premio | undefined {
    const v = [...this.dep.adornos.values()].filter((a) => a.grupo.visible).map((a) => a.grupo), h = this.ray.intersectObjects(v, true).find((x) => !(x.object instanceof THREE.Sprite));
    return h?.object.userData.adorno;
  }
  private agarrar(p: Pieza) {
    if (p.cajon >= 0) { const c = this.cajones[p.cajon]; c.piezas = c.piezas.filter((q) => q !== p); p.cajon = -1; c.acomodar(); }
    this.mano = this.ultima = p; p.estado = 'mano'; p.resaltada = false; p.escala.obj = 1.08; p.golpe(3.2);
    p.giroMano = p.giro.obj;
    this.son.agarrar(p.material);
  }
  private soltar() {
    const p = this.mano; if (!p) return;
    this.mano = undefined; this.pegada = false;
    const c = this.cajonBajo();
    for (const d of this.cajones) { d.encima = false; if (d !== c) d.acomodar(); }
    if (c) {
      p.estado = 'cajon'; p.cajon = c.i; c.piezas.push(p); c.acomodar(); p.girarHacia(0);
      this.guardadas++;
      p.v.y = -7;
      this.luego(0.09, () => { if (p.cajon !== c.i) return; this.son.encastrar(p.material); p.golpe(p.material === 'organo' ? -7 : -3.5); c.brincoY.v = -1.5; this.fx.polvo(new THREE.Vector3(p.meta.x, 0.5, p.meta.z), 9, 0.8); this.fx.sacudir(0.09); for (const q of c.piezas) if (q !== p) q.v.y += 1.5; });
      return;
    }
    const q = this.enPlano(0.1);
    if (q.z < MESA.z0 - 0.15 || Math.abs(q.x) > MESA.x) { this.lanzar(p, clamp(q.x, -MESA.x + 0.3, MESA.x - 0.3), MESA.z0 + azar(0.5, 1), 0.42); return; }
    p.estado = 'mesa'; p.apoyada = false; p.escala.obj = 1;
    p.v.x = clamp(p.v.x, -9, 9) * 0.6; p.v.z = clamp(p.v.z, -9, 9) * 0.6 + (q.z - p.p.z) * 3; p.v.y = Math.min(p.v.y, 0);
  }
  private cajonBajo(): Cajon | undefined {
    const q = this.enPlano(0.55);
    return this.cajones.find((c) => c.estado === 'abierto' && c.contiene(q.x, q.z));
  }
  private examinar(p: Pieza) {
    if (this.examinada) return;
    if (this.mano === p) { this.mano = undefined; this.pegada = false; for (const d of this.cajones) { d.encima = false; d.acomodar(); } }
    this.vuelveA = { x: clamp(p.p.x, -MESA.x, MESA.x), z: clamp(p.p.z, MESA.z0 + 0.2, MESA.z1), cajon: p.cajon };
    this.examinada = this.ultima = p; p.estado = 'examen'; p.resaltada = false;
    p.escala.obj = 2 / Math.max(p.tam.x, p.tam.y, p.tam.z);
    const d = this.cam.getWorldDirection(new THREE.Vector3()), der = new THREE.Vector3().crossVectors(d, this.cam.up).normalize(), arr = new THREE.Vector3().crossVectors(der, d);
    p.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(der, d.clone().negate(), arr.negate()));
    this.son.girar(); this.ui.examen(p.datos, this.nivel.sinNombres); this.ui.nombre(null);
  }
  private dejarExamen() {
    const p = this.examinada, v = this.vuelveA; if (!p || !v) return;
    this.examinada = this.vuelveA = undefined; this.girando = false; this.ui.examen(null);
    if (v.cajon >= 0) { p.estado = 'cajon'; this.cajones[v.cajon].acomodar(); } else this.lanzar(p, v.x, v.z, 0.45);
    this.son.agarrar(p.material);
  }

  // ---------- entrada ----------
  private apuntar(e: PointerEvent) { this.px = { x: e.clientX, y: e.clientY }; this.raton.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); this.cam.updateMatrixWorld(); this.ray.setFromCamera(this.raton, this.cam); }
  private escuchar() {
    const l = this.lienzo;
    addEventListener('resize', this.tamano);
    // el cursor se sigue también sobre la interfaz, para no dejar cosas resaltadas donde ya no está
    addEventListener('pointermove', (e) => { if (this.dormido) return; this.enLienzo = e.target === l; if (!this.enLienzo) this.apuntar(e); });
    document.addEventListener('pointerleave', () => { this.enLienzo = false; });
    l.addEventListener('contextmenu', (e) => e.preventDefault());
    l.addEventListener('pointerdown', (e) => {
      if (this.dormido) return;
      this.son.iniciar(); this.apuntar(e);
      try { l.setPointerCapture(e.pointerId); } catch { /* puntero sintético */ }
      if (this.estado === 'quiz') { this.girando = !!this.examinada; this.quieta = -1; return; }
      if (this.estado === 'maniqui') { this.tira = { x: e.clientX, y: e.clientY, movio: false }; return; }
      if (this.examinada) {
        const q = this.ray.ray.distanceToPoint(this.examinada.p);
        if (e.button === 0 && q < 1.25) this.girando = true; else this.dejarExamen();
        return;
      }
      if (this.estado === 'jugando') {
        if (this.mano) { if (e.button === 2) this.examinar(this.mano); else this.soltar(); return; }
        const p = this.buscarPieza();
        if (p && e.button === 2) { this.examinar(p); return; }
        const f = p ? undefined : this.buscarFrente();
        if (p) { this.agarrar(p); this.bajada = { t: performance.now(), x: e.clientX, y: e.clientY }; return; }
        if (f) { this.cerrar(f); return; }
      }
      if (this.estado === 'menu' && this.ui.menuALaVista) { const f = this.armario.apuntar(this.ray), q = f ? undefined : this.cosas.apuntar(this.ray); if (q) { this.ui.tocarCosa(q); return; } if (f) { this.ui.entrar(f); return; } }
      const a = this.buscarAdorno(); if (a) this.tocar(a);
    });
    l.addEventListener('pointermove', (e) => {
      if (this.dormido) return;
      const t = this.tira; if (t) { if (!t.movio && Math.hypot(e.clientX - t.x, e.clientY - t.y) > 5) t.movio = true; if (t.movio) this.visor.arrastrar(e.clientX - this.px.x, e.clientY - this.px.y, innerHeight); }
      if (this.examinada && this.girando) {
        const d = this.cam.getWorldDirection(new THREE.Vector3()), der = new THREE.Vector3().crossVectors(d, this.cam.up).normalize(), arr = new THREE.Vector3().crossVectors(der, d);
        const dx = e.clientX - this.px.x, dy = e.clientY - this.px.y;
        this.examinada.q.premultiply(new THREE.Quaternion().setFromAxisAngle(arr, dx * 0.009)).premultiply(new THREE.Quaternion().setFromAxisAngle(der, dy * 0.009));
      }
      this.apuntar(e);
    });
    const arriba = (e: PointerEvent) => {
      if (this.dormido) return;
      this.apuntar(e); this.girando = false;
      if (this.tira) { const t = this.tira; this.tira = undefined; if (!t.movio && e.type === 'pointerup' && this.estado === 'maniqui') { const id = this.visor.apuntar(this.ray); if (id) { this.sobre = id; this.leerPieza(id); } } return; }
      if (this.estado === 'quiz') { this.quiz!.enfocar(); return; }
      if (!this.mano || this.pegada) return;
      // un clic corto deja la pieza en la mano; el siguiente clic la suelta
      if (performance.now() - this.bajada.t < 220 && Math.hypot(e.clientX - this.bajada.x, e.clientY - this.bajada.y) < 7) this.pegada = true; else this.soltar();
    };
    l.addEventListener('pointerup', arriba); l.addEventListener('pointercancel', arriba);
    l.addEventListener('wheel', (e) => { e.preventDefault(); if (!this.dormido) this.rotar(Math.sign(e.deltaY)); }, { passive: false });
    addEventListener('keydown', (e) => {
      if (this.dormido || this.estado === 'quiz') return;
      const k = e.key.toLowerCase();
      if (this.ui.teclaMenu(k)) { e.preventDefault(); return; }
      if (this.ui.abierta) { if (k === 'escape' || (k === 'tab' && !e.shiftKey && this.ui.enCuaderno)) { e.preventDefault(); this.ui.volver(); } return; }
      if (this.estado === 'maniqui') {
        if (k === 'escape') this.dejarManiqui(); else if (k === 'arrowleft' || k === 'arrowright') this.pasarPieza(k === 'arrowright' ? 1 : -1); else if (k === 'arrowup' || k === 'arrowdown') this.visor.subir(k === 'arrowup' ? 1 : -1);
        else if (k === '+' || k === '-') this.visor.acercar(k === '+' ? -1 : 1); else if (k === 'enter' && !(document.activeElement instanceof HTMLButtonElement)) this.leerPieza(); else return;
        e.preventDefault(); return;
      }
      if (k === 'tab' && this.estado === 'jugando') { e.preventDefault(); this.son.papel(); this.ui.cuaderno(); return; }
      if (k === 'q' || k === 'e') this.rotar(k === 'q' ? 1 : -1);
      else if (k === 'h') this.pista();
      else if (k === 'escape') { if (this.examinada) this.dejarExamen(); else if (this.estado === 'jugando') this.ui.pausa(); }
      else if (k === ' ' && this.estado === 'jugando' && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); if (this.examinada) this.dejarExamen(); else { const p = this.mano ?? this.encima; if (p) this.examinar(p); } }
      else if (/^[1-9]$/.test(k)) { const c = this.cajones[+k - 1]; if (c) this.cerrar(c); }
    });
  }
  private rotar(s: number) {
    if (this.estado === 'maniqui') { this.visor.acercar(s); return; }
    if (this.estado === 'quiz') { this.acerca = clamp(this.acerca * (s > 0 ? 0.9 : 1.1), 0.7, 2.2); return; }
    if (this.examinada) { const d = this.cam.getWorldDirection(new THREE.Vector3()); this.examinada.q.premultiply(new THREE.Quaternion().setFromAxisAngle(d, s * 0.26)); return; }
    const p = this.mano ?? this.encima; if (!p || p.estado === 'cajon') return;
    p.giroMano += s * (Math.PI / 8); p.giro.obj += s * (Math.PI / 8); this.son.girar();
  }
  private musicaSi = true;
  private tocar(a: Premio) {
    this.dep.tocar(a); this.son.hover();
    if (a === 'gato') this.son.maullido();
    else if (a === 'radio') { this.musicaSi = !this.musicaSi; this.son.musica(this.musicaSi); this.son.encastrar('hueso'); }
    else if (a === 'lampara') { const g = this.dep.adornos.get(a)!.grupo; g.userData.prendida = !g.userData.prendida; this.son.encastrar('hueso'); }
    else if (a === 'esqueleto' || a === 'craneo') { for (let i = 0; i < 5; i++) this.luego(i * 0.09, () => this.son.agarrar('hueso')); }
    else if (a === 'mate') this.son.encastrar('organo'); else this.son.papel();
  }

  // ---------- cuadro ----------
  private cuadro(ahora: number) {
    let dt = Math.min(0.1, (ahora - this.antes) / 1000); this.antes = ahora;
    this.calidad(dt); dt = Math.min(dt, 1 / 15); this.avanzar(dt); this.pintar(dt);
  }
  /** Avanza la simulación. Separado del dibujo para poder probarlo. */
  avanzar(dt: number) {
    if (this.pausa > 0) { this.pausa -= dt; return; }
    this.hora += dt; if (this.estado === 'quiz') this.pasoQuiz(dt);
    const listos = this.agenda.filter((a) => a.t <= this.hora); this.agenda = this.agenda.filter((a) => a.t > this.hora);
    listos.sort((a, b) => a.t - b.t).forEach((a) => a.f());
    this.guiar();
    const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (let i = 0; i < n; i++) {
      for (const c of this.cajones) c.paso(h);
      for (const p of this.piezas) p.paso(h);
      separar(this.piezas, h);
    }
    for (const c of this.cajones) if (c.estado !== 'cerrado' && !c.encima) c.acomodar();
    this.fx.paso(dt, this.hora); this.dep.paso(dt, this.hora);
    this.armario.paso(dt); if (this.armario.grupo.visible) this.cosas.paso(dt); this.dep.guardarPremios(this.armario.arriba);
    if (this.estado === 'jugando') this.ui.progreso(this.cajones.reduce((n, c) => n + (c.estado === 'cerrado' ? c.piezas.length : 0), 0), this.nivel.piezas.length);
  }
  private pasoQuiz(dt: number) {
    this.quiz!.paso(dt);
    const p = this.examinada; if (!p) return;
    p.escala.obj = (1.85 / Math.max(p.tam.x, p.tam.y, p.tam.z)) * this.acerca * (this.corrida ? 0.86 : 1);
    // se presenta girando y después se hamaca apenas, hasta que alguien la agarra
    const arr = new THREE.Vector3(0, 1, 0).applyQuaternion(this.cam.quaternion), antes = this.quieta;
    if (antes < 0) return;
    this.quieta += dt; const g = (t: number) => (t < 0.7 ? 1.2 * (1 - (1 - t / 0.7) ** 3) : 1.2 + 0.3 * Math.sin((t - 0.7) * 0.7));
    p.q.premultiply(new THREE.Quaternion().setFromAxisAngle(arr, g(this.quieta) - g(antes)));
  }
  private guiar() {
    this.cam.updateMatrixWorld(); this.ray.setFromCamera(this.raton, this.cam);
    const jugando = this.estado === 'jugando' && !this.ui.abierta && this.enLienzo;
    let cursor = 'default', nombre: string | null = null;
    const mostrar = (d: DatosPieza) => (this.nivel.sinNombres ? '¿Cuál es?' : d.nombre);
    for (const c of this.cajones) c.frenteEncima = false;
    if (this.examinada) {
      const d = this.cam.getWorldDirection(new THREE.Vector3()), arr = new THREE.Vector3(0, 1, 0).applyQuaternion(this.cam.quaternion);
      const porPx = (2 * 4.6 * Math.tan((this.cam.fov * Math.PI) / 360)) / innerHeight;
      this.examinada.meta.copy(this.cam.position).addScaledVector(d, 4.6).addScaledVector(arr, this.estado === 'quiz' && this.corrida ? 0.05 : 0.32);
      if (this.estado === 'quiz') this.examinada.meta.addScaledVector(new THREE.Vector3().crossVectors(d, arr), (-this.corrida / 2) * porPx);
      cursor = this.girando ? 'grabbing' : 'grab';
      this.ui.ayuda('');
    } else if (this.mano) {
      const p = this.mano, q = this.enPlano(ALTURA_MANO), c = this.cajonBajo();
      for (const d of this.cajones) { if (d.encima && d !== c) { d.encima = false; } if (d === c && !d.encima) { d.encima = true; this.son.hover(); } }
      if (c) { const s = c.acomodar(p); p.meta.set(mezcla(q.x, p.meta.x, 0.6), ALTURA_MANO, mezcla(q.z, p.meta.z, 0.6)); p.escala.obj = mezcla(1.04, s, 0.7); p.girarHacia(0); }
      else { p.meta.copy(q); p.meta.x = clamp(q.x, -8, 8); p.meta.z = clamp(q.z, -3.6, 4.7); if (q.z < -1.6) p.meta.y = 1.6; p.escala.obj = 1.08; p.girarHacia(p.giroMano); }
      cursor = 'grabbing'; nombre = mostrar(p.datos);
      this.ui.ayuda(this.pegada ? 'Clic para soltar. <b>Rueda</b> para girar' : '<b>Rueda</b> o <b>Q/E</b> para girar, <b>clic derecho</b> para mirar de cerca');
    } else if (jugando) {
      const p = this.buscarPieza();
      if (p !== this.encima) { if (this.encima) this.encima.resaltada = false; this.encima = p; if (p) { p.resaltada = true; this.son.hover(); } }
      if (p) { cursor = 'grab'; nombre = mostrar(p.datos); }
      const f = p ? undefined : this.buscarFrente();
      if (f) { f.frenteEncima = true; cursor = 'pointer'; nombre = f.piezas.length ? 'Cerrar y revisar' : 'Vacío'; }
      if (!p && !f && this.buscarAdorno()) cursor = 'pointer';
      const libres = this.piezas.some((x) => x.estado === 'mesa' || x.estado === 'espera' && x.cajon < 0);
      this.ui.ayuda(!libres ? 'Tocá el <b>frente de un cajón</b> para cerrarlo y revisar' : this.nivel.id === 'n1' && this.guardadas < 2 ? '<b>Arrastrá</b> una pieza hasta un cajón' : this.nivel.id === 'n1' ? 'Cuando un cajón esté listo, <b>tocá su frente</b> para cerrarlo' : '<b>Clic derecho</b> para mirar una pieza de cerca');
    } else {
      if (this.encima) { this.encima.resaltada = false; this.encima = undefined; }
      const menu = this.estado === 'menu' && this.enLienzo && this.ui.menuALaVista, f = menu ? this.armario.apuntar(this.ray) : undefined, q = menu && !f ? this.cosas.apuntar(this.ray) : undefined;
      if (menu) this.ui.senalar(q ?? null);
      if (f) this.ui.marcar(f);
      if (q || f || (!this.ui.abierta && this.enLienzo && this.estado !== 'maniqui' && this.buscarAdorno())) cursor = 'pointer';
      if (this.estado === 'maniqui' && !this.ui.abierta) {
        if (this.clavado && Math.hypot(this.px.x - this.clavado.x, this.px.y - this.clavado.y) > 4) this.clavado = undefined;
        const id = this.enLienzo && !this.tira?.movio && !this.clavado ? this.visor.apuntar(this.ray) : null; cursor = this.tira?.movio ? 'grabbing' : id ? 'pointer' : 'grab';
        if (id !== this.sobre && !this.tira?.movio) { this.sobre = id; if (id) this.son.hover(); this.fichaManiqui(); }
        if (id) nombre = this.nombreEnManiqui(id);
      }
    }
    if (this.lienzo.style.cursor !== cursor) this.lienzo.style.cursor = cursor;
    this.ui.nombre(this.ui.abierta ? null : nombre, this.px.x, this.px.y, this.estado === 'maniqui' && this.sobre ? PIEZA.get(this.sobre)!.latin : '');
  }
  private enPantalla(v: THREE.Vector3) { v.project(this.cam); return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight }; }
  private pintar(dt: number) {
    const k = 1 - Math.exp(-dt * (this.vista === 'fin' ? 2.2 : 3.4)), [P, M] = VISTAS[this.vista];
    this.dep.gatoEnMesa(this.vista !== 'menu');
    const am = this.vista === 'menu' ? 0.42 : 0.22;
    this.camP.lerp(P, k); this.camM.lerp(M, k);
    const s = this.fx.trauma ** 2 * 0.16, t = this.hora * 38;
    this.cam.position.set(this.camP.x + this.raton.x * am + Math.sin(t) * s, this.camP.y + this.raton.y * am * 0.5 + Math.sin(t * 1.31 + 2) * s, this.camP.z + Math.sin(t * 0.83) * s * 0.4);
    this.cam.lookAt(this.camM.x + this.raton.x * am * 0.3, this.camM.y, this.camM.z);
    this.cam.updateMatrixWorld(); this.visor.paso(dt, this.cam, matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (this.estado === 'menu' && this.ui.menuALaVista) {
      const alto = this.armario.grupo.position.y; this.ui.ubicarCajones(this.armario.carteles().map(([a, b]) => { a.y += alto; b.y += alto; const i = this.enPantalla(a), d = this.enPantalla(b); return { x: i.x, y: i.y, w: d.x - i.x, h: d.y - i.y }; }));
      const p = [-1, 1].map((s) => this.enPantalla(new THREE.Vector3(s * 3.75, 6.12, -2))); this.ui.ubicarLogo(this.enPantalla(new THREE.Vector3(0, 9, -5.4)).y, p[0].y, p[1].x - p[0].x);
      this.ui.ubicarCosas(this.cosas.anclas().map((v) => { v.y += alto; return this.enPantalla(v); }));
      this.ui.llegando(this.armario.arriba < 0.9 || this.camP.distanceTo(P) > 0.6);
    }
    const tel = this.telon.material; tel.opacity += ((this.estado === 'maniqui' ? 0.88 : this.estado === 'quiz' && this.examinada ? 0.86 : 0) - tel.opacity) * (1 - Math.exp(-dt * 5)); this.telon.visible = tel.opacity > 0.01;
    this.foco += ((this.examinada ? 1 : 0) - this.foco) * (1 - Math.exp(-dt * 8));
    const libres = this.estado === 'jugando' && !this.mano && this.piezas.length > 0 && !this.piezas.some((x) => x.estado !== 'cajon' && x.cajon < 0);
    for (const p of this.piezas) p.dibujar(dt);
    for (const c of this.cajones) c.dibujar(dt, this.hora, libres && c.estado === 'abierto' && c.piezas.length > 0);
    this.post.dibujar(this.hora, this.foco, this.vista === 'mesa' ? 1 : 0.35);
    if (this.capturar) {
      const c = document.createElement('canvas'); c.width = 400; c.height = 300;
      const W = this.lienzo.width, H = this.lienzo.height, w = Math.min(W, (H * 4) / 3);
      c.getContext('2d')!.drawImage(this.lienzo, (W - w) / 2, (H - (w * 3) / 4) / 2, w, (w * 3) / 4, 0, 0, 400, 300);
      const f = this.capturar; this.capturar = undefined; f(c.toDataURL('image/jpeg', 0.86));
    }
  }
  /**
   * Si la compu va lenta, baja la calidad y mide de nuevo. Si no mejoró, el freno es otro
   * (batería, navegador limitado) y se vuelve a la calidad anterior.
   */
  private prueba?: { antes: number; t: number; n: number; volver: () => void };
  private autoCalidad = true;
  private calidad(dt: number) {
    if (document.hidden || dt >= 0.1 || !this.autoCalidad || !seCuidaSola(this.partida.imagen)) return;
    const q = this.prueba;
    if (q) {
      q.t += dt; q.n++;
      if (q.t < 2.5) return;
      if (q.t / q.n > q.antes * 0.85) { q.volver(); this.autoCalidad = false; }
      this.prueba = undefined; this.lentos = -4;
      return;
    }
    this.lentos = clamp(this.lentos + (dt > 1 / 34 ? dt : -dt * 2), -4, 4);
    if (this.lentos < 3) return;
    const escala = (pr: number) => { this.pr = pr; this.r.setPixelRatio(pr); this.r.setSize(innerWidth, innerHeight, false); this.post.tam(innerWidth, innerHeight, pr); };
    if (this.pr > 1) { const pr = this.pr; escala(1); this.prueba = { antes: dt, t: 0, n: 0, volver: () => escala(pr) }; }
    else { const o = this.partida.imagen; void this.imagen(rebajada(o, 1)); this.prueba = { antes: dt, t: 0, n: 0, volver: () => void this.imagen(o) }; }
  }

  // ---------- miniaturas del cuaderno ----------
  private mini?: { r: THREE.WebGLRenderer; e: THREE.Scene; c: THREE.PerspectiveCamera; fotos: Map<string, string> };
  private miniatura(id: string): string {
    if (!this.mini) {
      const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), e = new THREE.Scene(), c = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
      r.setSize(300, 300, false); r.toneMapping = THREE.ACESFilmicToneMapping;
      e.add(new THREE.HemisphereLight('#fff3e0', '#a58468', 2)); const l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(-3, 6, -2); e.add(l);
      this.mini = { r, e, c, fotos: new Map() };
    }
    const m = this.mini, ya = m.fotos.get(id); if (ya) return ya;
    const o = new THREE.Mesh(MODELOS.get(id)!, materialPieza(PIEZA.get(id)!.tipo === 'organo')), s = MODELOS.get(id)!.boundingSphere!;
    m.e.add(o); m.c.position.copy(s.center).add(new THREE.Vector3(0, 1, 0.42).setLength(s.radius / Math.sin((13.2 * Math.PI) / 180))); m.c.lookAt(s.center);
    m.r.render(m.e, m.c); m.e.remove(o); o.material.dispose();
    const u = m.r.domElement.toDataURL('image/png'); m.fotos.set(id, u);
    return u;
  }
}
