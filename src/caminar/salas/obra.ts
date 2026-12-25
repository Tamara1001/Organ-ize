// La obra de una sala: junta materiales, luces, colisiones y utilería común, y al final entrega la `Sala`.
import { valor } from '../../idioma';
import * as THREE from 'three';
import { MODELOS } from '../../escena/modelos';
import { ajustarLuces, conPreajuste, type OpcionesImagen } from '../../escena/imagen';
import { madera } from '../../escena/texturas';
import type { Caja, DefEstanteria, DefSala, EstiloSala, Sala } from '../tipos';
import { MEDIDAS } from '../tipos';
import type { Aire } from './aire';
import { cartel, etiqueta, pintarPlanilla, postit, type ColorPostit, type OpCartel, type Pintor } from './papeles';
import { Atlas, Lote, ambientar, bulto, caja, cil, dado, en, esf, mapaPiso, piel, plano, simplificar, torno, tubo, type Ambiente, type Dado, type Foco, type Trama } from './taller';

const PI = Math.PI;
/** Paredes: n = fondo (z negativo), s = la de la puerta, o = izquierda al entrar, e = derecha. */
export type Lado = 'n' | 's' | 'o' | 'e';
export interface OpObra {
  semilla: number; maderas: [string, string, string, string]; mueble: string; acento: string; pisoTipo: 'madera' | 'baldosa';
  piso: THREE.MeshStandardMaterialParameters; trama: Trama; focos: Foco[]; pared: THREE.MeshStandardMaterialParameters; paredTrama?: Trama; techo: THREE.MeshStandardMaterialParameters; altoPapeles?: number;
}
/** Mancha cuadrada de bordes suaves: la sombra de un papel despegado. */
function borroso() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!; x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); x.filter = 'blur(5px)'; x.fillStyle = '#fff'; x.fillRect(12, 14, 40, 38); return new THREE.CanvasTexture(c); }
export interface Tapa { x: number; z: number; w: number; d: number; f: number; difusa?: number }

export class Obra {
  readonly l = new Lote();
  readonly papeles: Atlas;
  readonly d: Dado;
  readonly cajas: Caja[] = [];
  readonly rincones: { x: number; y: number; z: number }[] = [];
  readonly sombras: Tapa[] = [];
  readonly charcos: { x: number; z: number; r: number; color: string }[] = [];
  readonly cada: ((dt: number, h: number) => void)[] = [];
  readonly aire: Aire[] = [];
  readonly basura: { dispose(): void }[] = [];
  readonly grupo = new THREE.Group();
  readonly M: Record<string, THREE.Material> = {};
  readonly amb: Ambiente;
  readonly estilo: EstiloSala;
  sol: THREE.DirectionalLight | null = null;
  puerta = new THREE.Group(); planilla = new THREE.Group(); perdidos = new THREE.Group();
  private hoja = document.createElement('canvas');
  private hojaT: THREE.CanvasTexture;

  constructor(readonly def: DefSala, readonly r: THREE.WebGLRenderer, readonly escena: THREE.Scene, private op: OpObra) {
    this.d = dado(op.semilla); this.papeles = new Atlas(2048, op.altoPapeles ?? 2048);
    const a = (this.amb = { medidas: new THREE.Vector3(def.ancho / 2, def.alto, def.fondo / 2), centro: new THREE.Vector3(0, 1.7, 0), focos: op.focos, luz: null }), M = this.M;
    const tex = (t: { map: THREE.Texture; bumpMap: THREE.Texture }) => { for (const q of [t.map, t.bumpMap]) { q.repeat.set(1 / 1.7, 1 / 0.85); this.basura.push(q); } return t; };
    const cla = tex(madera(op.maderas[0], op.maderas[1], op.semilla + 2)), osc = tex(madera(op.maderas[2], op.maderas[3], op.semilla + 5));
    const std = (roughness: number, extra: THREE.MeshStandardMaterialParameters = {}) => ambientar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness, ...extra }), a);
    Object.assign(M, {
      madera: std(0.55, { ...cla, bumpScale: 0.5 }), mueble: std(0.48, { ...osc, bumpScale: 0.5 }), mate: std(0.86), brillo: std(0.24, { envMapIntensity: 1.15 }), metal: std(0.34, { metalness: 0.92, envMapIntensity: 1.7 }), tela: std(0.97, { side: THREE.DoubleSide }), hueso: std(0.6),
      pared: ambientar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, ...op.pared }), a, { trama: op.paredTrama, reflejo: !!op.paredTrama }), techo: ambientar(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, ...op.techo }), a),
      piso: ambientar(new THREE.MeshStandardMaterial({ roughness: 0.5, ...op.piso }), a, { piso: true, trama: op.trama, reflejo: true }),
      sombrita: new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.42, depthWrite: false, alphaMap: borroso() }), papel: std(0.9), luz: new THREE.MeshBasicMaterial({ vertexColors: true }), vidrio: std(0.07, { transparent: true, opacity: 0.3, depthWrite: false, envMapIntensity: 2.2 }),
    });
    M.alto = M.brillo; M.visor = new THREE.MeshBasicMaterial({ vertexColors: true });
    if (op.piso.map) this.basura.push(op.piso.map); if (op.pared.map) this.basura.push(op.pared.map); if (op.techo.map) this.basura.push(op.techo.map);
    // los que usan los muebles van sin color por vértice
    const suelto = (m: THREE.MeshStandardMaterialParameters) => { const k = ambientar(new THREE.MeshStandardMaterial(m), a); this.basura.push(k); return k; };
    this.estilo = { madera: suelto({ ...cla, bumpScale: 0.5, roughness: 0.55 }), mueble: op.mueble === 'madera' ? suelto({ ...osc, bumpScale: 0.5, roughness: 0.48 }) : suelto({ color: op.mueble, roughness: 0.36 }), metal: suelto({ color: op.semilla === 2 ? '#d5dde0' : '#c99a4a', metalness: 0.9, roughness: 0.32, envMapIntensity: 1.8 }), acento: op.acento };
    this.hoja.width = 512; this.hoja.height = 700; this.hojaT = new THREE.CanvasTexture(this.hoja); this.hojaT.colorSpace = THREE.SRGBColorSpace; this.hojaT.anisotropy = 8;
    const { ancho: A, fondo: F, alto: H } = def, g = 0.6;
    this.cajas.push({ x0: -A / 2 - g, x1: -A / 2, z0: -F / 2 - g, z1: F / 2 + g, alto: H }, { x0: A / 2, x1: A / 2 + g, z0: -F / 2 - g, z1: F / 2 + g, alto: H }, { x0: -A / 2, x1: A / 2, z0: -F / 2 - g, z1: -F / 2, alto: H }, { x0: -A / 2, x1: A / 2, z0: F / 2, z1: F / 2 + g, alto: H });
    for (const m of def.muebles) { const k = MEDIDAS[m.tipo], w = m.columnas * k.col, [x, z] = m.giro % 2 ? [k.fondo, w] : [w, k.fondo]; this.sombras.push({ x: m.x, z: m.z, w: x, d: z, f: m.tipo === 'vitrina' ? 0.6 : 0.85 }); }
    this.l.pon('piso', new THREE.PlaneGeometry(A, F), '#ffffff', 0, 0, 0, 0, -PI / 2);
    this.l.pon('techo', new THREE.PlaneGeometry(A, F), '#ffffff', 0, H, 0, 0, PI / 2);
  }

  // ---------- paredes ----------
  /** Espacio de una pared: x a la derecha mirándola de frente, y desde el piso, z hacia adentro de la sala. */
  muro(lado: Lado, f: (l: Lote) => void) { const { ancho: A, fondo: F } = this.def; this.l.dentro({ n: en(0, 0, -F / 2), s: en(0, 0, F / 2, PI), o: en(-A / 2, 0, 0, PI / 2), e: en(A / 2, 0, 0, -PI / 2) }[lado], () => f(this.l)); }
  largo(lado: Lado) { return lado === 'n' || lado === 's' ? this.def.ancho : this.def.fondo; }
  /** Pared con aberturas [x, y, ancho, alto], centradas en x y con la base en y. */
  pared(lado: Lado, huecos: [number, number, number, number][] = [], color = '#ffffff') {
    const L = this.largo(lado), H = this.def.alto, s = new THREE.Shape([[-L / 2 - 0.05, -0.05], [L / 2 + 0.05, -0.05], [L / 2 + 0.05, H + 0.05], [-L / 2 - 0.05, H + 0.05]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const [x, y, w, h] of huecos) s.holes.push(new THREE.Path([[x - w / 2, y], [x - w / 2, y + h], [x + w / 2, y + h], [x + w / 2, y]].map(([a, b]) => new THREE.Vector2(a, b))));
    this.muro(lado, (l) => l.pon('pared', new THREE.ShapeGeometry(s), color));
  }
  /** Pintura lavable hasta cierta altura, con su filete, esquivando las aberturas. */
  friso(lado: Lado, alto: number, color: string, filete: string, huecos: [number, number, number, number][] = []) {
    const L = this.largo(lado), cortes = [-L / 2, L / 2]; for (const [x, , w] of huecos) cortes.push(x - w / 2, x + w / 2); cortes.sort((a, b) => a - b);
    this.muro(lado, (l) => { for (let i = 0; i < cortes.length - 1; i++) { const a = cortes[i], b = cortes[i + 1], m = (a + b) / 2, h = huecos.find(([x, y, w]) => Math.abs(m - x) < w / 2 && y < alto), t = h ? h[1] : alto; if (b - a < 0.01 || t < 0.02) continue; l.pon('brillo', new THREE.PlaneGeometry(b - a, t), color, m, t / 2, 0.004); if (!h) l.pon('brillo', caja(b - a, 0.035, 0.012), filete, m, alto, 0.006); l.pon('mate', caja(b - a, 0.1, 0.022), filete, m, 0.05, 0.011); } });
  }
  papel(id: string, w: number, h: number, pw: number, p: Pintor) { return this.papeles.poner(id, w, h, pw, p); }
  /** Cartel pegado o enmarcado, en el espacio actual. */
  cartel(texto: string, x: number, y: number, w: number, h: number, o: OpCartel = {}, giro = 0, z = 0.012) { this.l.pon('papel', this.papel(texto, w, h, Math.round(Math.max(150, Math.min(420, w * 620))), cartel(texto, o)), '#ffffff', x, y, z, 0, 0, giro); }
  /** Un post-it: pegado arriba, con la parte de abajo despegándose. `x, y` es el centro. */
  postit(texto: string, x: number, y: number, color: ColorPostit = 'amarillo', giro = 0, lado = 0.17, z = 0.018, l = this.l, suelto = 1) {
    const g0 = this.papel('p:' + color + texto, lado, lado, lado < 0.12 ? 96 : 136, postit(texto, color, color === 'rosa' || color === 'naranja' ? '#8a1f28' : '#27396f')), g = new THREE.PlaneGeometry(lado, lado, 5, 6), a = g0.attributes.uv, u = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const s = u.getX(i), t = u.getY(i), b = 1 - t; u.setXY(i, a.getX(0) + (a.getX(1) - a.getX(0)) * s, a.getY(2) + (a.getY(0) - a.getY(2)) * t); p.setZ(i, suelto * lado * (0.1 * b * b + 0.09 * b * b * b * s)); }
    g.computeVertexNormals(); l.dentro(en(x, y, z, 0, 0, giro), () => { l.pon('sombrita', new THREE.PlaneGeometry(lado * 1.24, lado * 1.2), '#ffffff', lado * 0.05, -lado * 0.07, -0.0025); l.pon('papel', g, '#ffffff'); });
  }
  /** Una conversación en post-its: cada respuesta se pega encima de la anterior y le tapa una punta. */
  charla(notas: [string, ColorPostit?][], x: number, y: number, lado = 0.17, z = 0.018, lado2: 1 | -1 = 1, l = this.l) {
    const col: ColorPostit[] = ['amarillo', 'rosa', 'verde'];
    notas.forEach(([t, c], i) => this.postit(valor(t), x + lado2 * i * lado * 0.82, y - i * lado * 0.5, c ?? col[i % 3], [0.05, -0.08, 0.1][i % 3] * lado2, lado, z + i * lado * 0.04, l, i < notas.length - 1 ? 0.12 : 1));
  }
  cuadro(g: THREE.BufferGeometry, x: number, y: number, w: number, h: number, marco: string, mat = 'mueble', b = 0.045) {
    const l = this.l; l.pon('papel', g, '#ffffff', x, y, 0.024); for (const s of [-1, 1]) { l.pon(mat, caja(b, h + b * 2, 0.045, 0.008), marco, x + s * (w / 2 + b / 2), y, 0.022); l.pon(mat, caja(w, b, 0.045, 0.008), marco, x, y + s * (h / 2 + b / 2), 0.022); }
  }
  /** Lámina entelada colgada de un clavo, con varillas. */
  colgada(g: THREE.BufferGeometry, x: number, y: number, w: number, h: number) {
    const l = this.l; l.pon('papel', g, '#ffffff', x, y, 0.03); for (const s of [-1, 1]) { l.pon('mueble', cil(0.017, 0.017, w + 0.09, 10), '#ffffff', x, y + s * (h / 2), 0.034, 0, 0, PI / 2); for (const k of [-1, 1]) l.pon('mueble', esf(0.024, 8, 6), '#ffffff', x + k * (w / 2 + 0.05), y + s * (h / 2), 0.034); }
    l.pon('mate', tubo(0.004, 2, 4, [x - w * 0.36, y + h / 2, 0.034], [x, y + h / 2 + 0.17, 0.02], [x + w * 0.36, y + h / 2, 0.034]), '#6b5a44'); l.pon('metal', esf(0.012, 8, 6), '#ffffff', x, y + h / 2 + 0.17, 0.02);
  }

  // ---------- colisiones y sombras ----------
  solido(x: number, z: number, w: number, d: number, alto: number, f = 0.7, difusa?: number) { this.cajas.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, alto }); if (f) this.sombras.push({ x, z, w, d, f, difusa }); }

  // ---------- muebles sueltos ----------
  /** Silla de caño y terciada, la de todas las escuelas. `rincon` la ofrece para el desorden. */
  silla(x: number, z: number, giro: number, rincon = true, tapiz = '#ffffff', cano = '#5b6468') {
    this.l.dentro(en(x, 0, z, giro), () => {
      const l = this.l; for (const s of [-1, 1]) { l.pon('brillo', tubo(0.0115, 14, 6, [s * 0.185, 0.0, 0.2], [s * 0.175, 0.2, 0.185], [s * 0.17, 0.42, 0.17], [s * 0.17, 0.435, 0.05], [s * 0.17, 0.435, -0.16]), cano); l.pon('brillo', tubo(0.0115, 14, 6, [s * 0.185, 0, -0.23], [s * 0.172, 0.4, -0.18], [s * 0.168, 0.62, -0.2], [s * 0.16, 0.82, -0.235]), cano); l.pon('mate', cil(0.015, 0.016, 0.02, 7), '#2c2a28', s * 0.185, 0.01, 0.2); l.pon('mate', cil(0.015, 0.016, 0.02, 7), '#2c2a28', s * 0.185, 0.01, -0.23); }
      l.pon('brillo', cil(0.009, 0.009, 0.35, 6), cano, 0, 0.2, -0.205, 0, 0, PI / 2); l.pon('madera', caja(0.4, 0.016, 0.39, 0.007), tapiz, 0, 0.45, 0.005, 0, 0.03);
      l.pon('madera', piel(6, 2, (u, v) => { const a = u * 2 - 1; return [a * 0.2, 0.66 + v * 0.17, -0.19 - (1 - a * a) * 0.03 - v * 0.03]; }), tapiz); l.pon('madera', piel(6, 2, (u, v) => { const a = 1 - u * 2; return [a * 0.2, 0.66 + v * 0.17, -0.205 - (1 - a * a) * 0.03 - v * 0.03]; }), tapiz);
    });
    this.sombras.push({ x, z, w: 0.4, d: 0.42, f: 0.42, difusa: 0.12 }); this.cajas.push({ x0: x - 0.2, x1: x + 0.2, z0: z - 0.21, z1: z + 0.21, alto: 0.85 }); if (rincon) this.rincones.push({ x: x + Math.sin(giro) * 0.02, y: 0.462, z: z + Math.cos(giro) * 0.02 });
  }
  banqueta(x: number, z: number, alto = 0.62, rincon = true, asiento = '#ffffff', cano = '#5b6468', mat = 'madera') {
    this.l.dentro(en(x, 0, z, this.d.f() * 2), () => { const l = this.l; l.pon(mat, torno(20, [0, 0], [0.15, 0], [0.163, 0.012], [0.163, 0.026], [0.155, 0.034], [0, 0.03]), asiento, 0, alto - 0.032, 0); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; l.pon('brillo', tubo(0.011, 1, 6, [Math.cos(a) * 0.11, alto - 0.03, Math.sin(a) * 0.11], [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19]), cano); } l.pon('brillo', new THREE.TorusGeometry(0.158, 0.007, 5, 22), cano, 0, 0.2, 0, 0, PI / 2); });
    this.sombras.push({ x, z, w: 0.32, d: 0.32, f: 0.45, difusa: 0.1 }); this.cajas.push({ x0: x - 0.17, x1: x + 0.17, z0: z - 0.17, z1: z + 0.17, alto }); if (rincon) this.rincones.push({ x, y: alto, z });
  }
  /** Mesa de madera con patas torneadas o de caño. La tapa queda lisa: ahí va el desorden. */
  mesa(x: number, z: number, w: number, d: number, alto: number, patas: 'torno' | 'cano', color = '#ffffff', mat = 'madera') {
    this.l.dentro(en(x, 0, z), () => {
      const l = this.l; l.pon(mat, caja(w, 0.045, d, 0.012), color, 0, alto - 0.0225, 0);
      for (const s of [-1, 1]) { l.pon(mat, caja(w - 0.2, 0.09, 0.025), color, 0, alto - 0.09, s * (d / 2 - 0.09)); l.pon(mat, caja(0.025, 0.09, d - 0.2), color, s * (w / 2 - 0.09), alto - 0.09, 0); for (const k of [-1, 1]) { const px = s * (w / 2 - 0.1), pz = k * (d / 2 - 0.1); if (patas === 'torno') l.pon(mat, torno(12, [0.02, 0], [0.028, 0.03], [0.024, 0.08], [0.034, 0.3], [0.036, 0.5], [0.026, 0.53], [0.038, 0.56], [0.038, alto - 0.045]), color, px, 0, pz); else { l.pon('brillo', cil(0.02, 0.017, alto - 0.04, 10), '#4f5a5e', px, alto / 2 - 0.02, pz); l.pon('mate', cil(0.022, 0.024, 0.03, 10), '#2c2a28', px, 0.015, pz); } } }
      if (patas === 'cano') for (const s of [-1, 1]) l.pon('brillo', cil(0.012, 0.012, d - 0.2, 7), '#4f5a5e', s * (w / 2 - 0.1), 0.16, 0, 0, PI / 2); else l.pon(mat, caja(w - 0.2, 0.05, 0.03), color, 0, 0.17, 0);
    });
    this.cajas.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, alto }); this.sombras.push({ x, z, w: w - 0.1, d: d - 0.1, f: 0.6, difusa: 0.32 });
  }
  /** Mesada de acero con estante y pileta ausente: tapa lisa. */
  mesada(x: number, z: number, w: number, d: number, alto: number) {
    this.l.dentro(en(x, 0, z), () => {
      const l = this.l; l.pon('metal', caja(w, 0.05, d, 0.012), '#b7c4ca', 0, alto - 0.025, 0); l.pon('metal', caja(w - 0.16, 0.028, d - 0.16, 0.006), '#b9c3c7', 0, 0.3, 0); for (const s of [-1, 1]) for (const k of [-1, 1]) { l.pon('metal', caja(0.045, alto - 0.05, 0.045), '#ccd5d8', s * (w / 2 - 0.07), (alto - 0.05) / 2, k * (d / 2 - 0.07)); l.pon('mate', cil(0.03, 0.035, 0.03, 10), '#2d3336', s * (w / 2 - 0.07), 0.015, k * (d / 2 - 0.07)); }
      // abajo, cubetas apiladas
      for (let i = 0; i < Math.floor(w / 0.62); i++) { const a = -w / 2 + 0.44 + i * 0.6, n = 1 + Math.floor(this.d.f() * 3); for (let j = 0; j < n; j++) l.pon(this.d.f() < 0.5 ? 'brillo' : 'metal', caja(0.46, 0.09, 0.32, 0.02), this.d.uno(['#3f7f9c', '#d5dfe2', '#e2b04a', '#5fa396']), a, 0.36 + j * 0.1, 0, this.d.entre(-0.08, 0.08)); }
    });
    this.cajas.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, alto }); this.sombras.push({ x, z, w: w - 0.06, d: d - 0.06, f: 0.7, difusa: 0.28 });
  }
  banco(x: number, z: number, w: number, d: number, alto: number, color = '#ffffff', metalico = false) {
    this.l.dentro(en(x, 0, z), () => { const l = this.l, n = 3; for (let i = 0; i < n; i++) l.pon('madera', caja(w, 0.03, d / n - 0.012, 0.008), color, 0, alto - 0.015, (i - 1) * (d / n)); for (const s of [-1, 1]) { if (metalico) l.pon('metal', tubo(0.016, 16, 7, [s * (w / 2 - 0.2), 0, -d / 2 + 0.03], [s * (w / 2 - 0.2), alto - 0.05, -d / 2 + 0.03], [s * (w / 2 - 0.2), alto - 0.045, d / 2 - 0.03], [s * (w / 2 - 0.2), 0, d / 2 - 0.03]), '#cfd6d8'); else { l.pon('madera', caja(0.05, alto - 0.03, d - 0.06, 0.008), color, s * (w / 2 - 0.22), (alto - 0.03) / 2, 0); } } l.pon(metalico ? 'metal' : 'madera', caja(w - 0.44, 0.05, 0.028), '#ffffff', 0, 0.18, 0); });
    this.cajas.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, alto }); this.sombras.push({ x, z, w: w - 0.1, d: d - 0.04, f: 0.55, difusa: 0.14 });
  }

  // ---------- cosas de estante. Se apoyan en y = 0, con el frente a +z ----------
  modelo(id: string, mat: string, x: number, y: number, z: number, s: number, ry = 0, rx = 0, rz = 0, color = '#ffffff') { const g = this.liviano(id); if (g) this.l.pon(mat, g, color, x, y, z, ry, rx, rz, s); }
  private livianos = new Map<string, THREE.BufferGeometry>();
  /** Los adornos no se miran de cerca: van con menos triángulos. */
  private liviano(id: string) { const g = MODELOS.get(id); if (!g) return null; let k = this.livianos.get(id); if (!k) { const t = g.boundingBox!.getSize(new THREE.Vector3()); this.livianos.set(id, (k = simplificar(g, id === 'deco_esqueleto' ? (y) => (y > 14.2 ? 0.02 : 0.085) : id === 'deco_craneo' ? 0.03 : Math.max(t.x, t.y, t.z) / 15))); } return k; }
  cajaArchivo(x: number, y: number, w: number, h: number, d: number, rotulo: string | null, tono = '#c49a68') {
    const l = this.l, [texto, nota] = (rotulo ?? '').split('++'); if (nota) this.postit(nota, x + w * 0.3, y + h * 0.5, 'amarillo', -0.1, 0.1, d / 2 + 0.006); l.pon('mate', caja(w, h, d), tono, x, y + h / 2, 0); l.pon('mate', caja(w + 0.014, 0.055, d + 0.014), tono, x, y + h - 0.02, 0);
    for (const s of [-1, 1]) { l.pon('mate', new THREE.CircleGeometry(0.017, 8), '#4a3626', x, y + h * 0.66, s * (d / 2 + 0.002), s < 0 ? PI : 0); if (texto) l.pon('papel', this.papel('e:' + texto, w * 0.7, w * 0.28, 170, etiqueta(texto)), '#ffffff', x, y + h * 0.33, s * (d / 2 + 0.003), s < 0 ? PI : 0, 0, this.d.entre(-0.03, 0.03)); }
  }
  biblioratos(x0: number, y: number, n: number, d: number, cols: readonly string[]) {
    let x = x0; for (let i = 0; i < n; i++) { const w = 0.062 + this.d.f() * 0.02, h = 0.315, inc = i === n - 1 && this.d.f() < 0.5 ? -0.16 : 0, c = this.d.uno(cols), px = x + w / 2 + (inc ? 0.03 : 0); this.l.dentro(en(px, y, 0, 0, 0, inc), () => { this.l.pon('mate', caja(w - 0.003, h, d), c, 0, h / 2, 0); for (const s of [-1, 1]) { this.l.pon('mate', caja(w * 0.7, 0.12, 0.002), '#f3e9d0', 0, h * 0.66, s * (d / 2 + 0.001)); this.l.pon('mate', new THREE.CircleGeometry(0.013, 8), '#2c2622', 0, h * 0.25, s * (d / 2 + 0.0015), s < 0 ? PI : 0); } }); x += w; } return x - x0;
  }
  libros(x0: number, y: number, ancho: number, d: number, cols: readonly string[]) {
    let x = x0; while (x < x0 + ancho - 0.05) { const w = 0.022 + this.d.f() * 0.04, h = 0.2 + this.d.f() * 0.11, c = this.d.uno(cols), pr = d * this.d.entre(0.8, 1); this.l.pon('mate', caja(w - 0.002, h, pr), c, x + w / 2, y + h / 2, 0); if (this.d.f() < 0.6) this.l.pon('mate', caja(w - 0.001, 0.014, pr + 0.002), '#e2c078', x + w / 2, y + h * this.d.entre(0.68, 0.85), 0); x += w; }
  }
  papelera(x: number, z: number) { this.l.pon('metal', torno(22, [0, 0], [0.115, 0], [0.15, 0.31], [0.156, 0.314], [0.156, 0.324], [0.146, 0.324]), '#7a8488', x, 0, z); this.l.pon('mate', torno(22, [0.146, 0.324], [0.111, 0.012], [0, 0.012]), '#5c6467', x, 0, z); for (let i = 0; i < 6; i++) { const a = i * 2.4; this.l.pon('mate', new THREE.IcosahedronGeometry(0.05, 0), i % 2 ? '#f3ecd8' : '#f6d98a', x + Math.cos(a) * 0.055, 0.25 + (i % 3) * 0.03, z + Math.sin(a) * 0.055, a, a); } this.solido(x, z, 0.28, 0.28, 0.32, 0.6, 0.08); }
  frasco(x: number, y: number, z: number, r: number, h: number, liq: string, que: string | null, tapa = '#3a302a') {
    const l = this.l; l.pon('vidrio', torno(16, [0, 0.004], [r * 0.94, 0.004], [r, 0.015], [r, h * 0.86], [r * 0.82, h * 0.93], [r * 0.82, h]), liq, x, y, z); l.pon('brillo', cil(r * 0.88, r * 0.88, 0.028, 16), tapa, x, y + h + 0.006, z);
    if (que && MODELOS.has(que)) { const b = MODELOS.get(que)!.boundingBox!, t = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), s = Math.min((r * 1.74) / Math.hypot(t.x, t.y), (h * 0.72) / t.z); this.l.dentro(en(x, y + h * 0.43, z, this.d.f() * 0.8 - 0.4, 0, 0), () => l.pon('hueso', this.liviano(que)!, '#ffffff', -c.x * s, c.z * s, -c.y * s, 0, PI / 2, 0, s)); }
    else l.pon('mate', bulto(r * 1.1, h * 0.4, r * 0.9, 0.9, 12, 8, (a, b) => 1 + 0.16 * Math.sin(a * 2 + b * 3) + 0.08 * Math.sin(a * 5)), que ?? '#d9a08a', x, y + h * 0.36, z);
    for (const a of [0, PI]) l.pon('mate', new THREE.CylinderGeometry(r + 0.0015, r + 0.0015, h * 0.26, 6, 1, true, a - 0.6, 1.2), '#f3e9d0', x, y + h * 0.3, z);
  }
  pilaPapeles(x: number, y: number, z: number, n: number, w = 0.22) { for (let i = 0; i < n; i++) this.l.pon('mate', caja(w, 0.018, w * 1.4), this.d.uno(['#f4ecd6', '#efe2c0', '#f8f3e4', '#d9c49a']), x + this.d.entre(-0.012, 0.012), y + 0.009 + i * 0.018, z, this.d.entre(-0.12, 0.12)); }
  /** Estantería de dos caras, llena. `poner` recibe cada tramo libre: x inicial, y del estante, ancho, alto y fondo. */
  estanteria(e: DefEstanteria, mat: string, color: string, estantes: number, tramos: number, poner: (x: number, y: number, w: number, h: number, d: number, n: number) => void) {
    const alLo = e.d > e.w, L = alLo ? e.d : e.w, D = alLo ? e.w : e.d, l = this.l, paso = (e.alto - 0.14) / estantes; let n = 0;
    l.dentro(en(e.x, 0, e.z, alLo ? PI / 2 : 0), () => {
      for (let i = 0; i <= tramos; i++) { const x = -L / 2 + 0.02 + (i * (L - 0.04)) / tramos; if (mat === 'metal') for (const s of [-1, 1]) l.pon(mat, caja(0.035, e.alto, 0.035), color, x, e.alto / 2, s * (D / 2 - 0.018)); else l.pon(mat, caja(0.035, e.alto, D, 0.005), color, x, e.alto / 2, 0); }
      for (let j = 0; j <= estantes; j++) l.pon(mat, caja(L - 0.03, 0.026, D - 0.02), color, 0, 0.1 + j * paso, 0);
      if (mat !== 'metal') { l.pon(mat, caja(L + 0.05, 0.05, D + 0.05, 0.012), color, 0, e.alto - 0.01, 0); l.pon(mat, caja(L, 0.09, D - 0.04), color, 0, 0.045, 0); }
      for (let j = 0; j < estantes; j++) for (let i = 0; i < tramos; i++) poner(-L / 2 + 0.05 + (i * (L - 0.04)) / tramos, 0.114 + j * paso, (L - 0.04) / tramos - 0.06, paso - 0.03, D, n++);
    });
    this.solido(e.x, e.z, e.w, e.d, e.alto, 0.9);
  }
  /** Guardapolvo o abrigo colgado; el gancho queda en (x, y). */
  colgado(x: number, y: number, z: number, color: string, largo = 0.95, corto = false) {
    const l = this.l, f = this.d.f() * 6, oscuro = '#' + new THREE.Color(color).multiplyScalar(0.8).getHexString();
    l.pon('tela', piel(36, 12, (u, v) => { const a = -u * PI * 2, w = 0.07 + 0.13 * Math.min(1, v * 5.5) ** 0.6 + v * 0.045, d = 0.035 + v * 0.045, k = 1 + v * 0.2 * Math.sin(a * 6 + f) + v * 0.08 * Math.sin(a * 11 + f * 2); return [Math.cos(a) * w * k, -0.03 - v * largo - 0.05 * Math.cos(a) ** 2 * (1 - v), Math.sin(a) * d * k + d]; }), color, x, y, z);
    for (const s of [-1, 1]) l.pon('tela', tubo(0.05, 12, 9, [s * 0.15, -0.1, 0.06], [s * 0.215, -0.3, 0.075], [s * 0.225, -0.5, 0.085], [s * 0.21, corto ? -0.52 : -0.66, 0.1]), color, x, y, z);
    l.pon('tela', piel(8, 3, (u, v) => { const a = (u - 0.5) * 2; return [a * 0.085 * (1 + v * 0.5), -0.03 - Math.abs(a) * 0.03 - v * 0.07 - (1 - Math.abs(a)) * v * 0.12, 0.075 + 0.02 * v + 0.01 * (1 - a * a)]; }), oscuro, x, y, z);
    l.pon('tela', caja(0.095, 0.1, 0.006), oscuro, x + 0.085, y - largo * 0.6, z + 0.165, 0, -0.03); l.pon('metal', tubo(0.007, 10, 5, [0, 0.03, 0], [0, 0.0, 0.05], [0, -0.03, 0.07], [0, 0.0, 0.085]), '#ffffff', x, y, z);
    for (let i = 0; i < 4; i++) l.pon('brillo', cil(0.008, 0.008, 0.004, 8), '#8d7a60', x - 0.01, y - 0.28 - i * 0.14, z + 0.115 + i * 0.016, 0, PI / 2);
  }
  percha(x: number, y: number, n: number, paso: number, mat = 'mueble') { this.l.pon(mat, caja(n * paso + 0.1, 0.1, 0.024, 0.006), '#ffffff', x, y + 0.02, 0.012); }

  // ---------- los tres puntos con los que se juega ----------
  /** Tablero de la planilla. */
  tablero(titulo: string, saliente = 0) {
    const l = new Lote(), t = this.papel('tablero', 0.5, 0.1, 300, cartel(titulo, { fondo: '#a8402f', tinta: '#fff4dc', fuente: 'palo' }));
    l.pon('mueble', caja(0.66, 0.96, 0.03, 0.01), '#ffffff', 0, 0, 0.015); l.pon('mate', caja(0.58, 0.88, 0.008), '#c79a63', 0, 0, 0.032); l.pon('papel', t, '#ffffff', 0, 0.375, 0.038);
    l.pon('metal', caja(0.16, 0.035, 0.018, 0.006), '#ffffff', 0, 0.29, 0.05); l.pon('metal', cil(0.01, 0.01, 0.12, 8), '#ffffff', 0, 0.305, 0.062, 0, 0, PI / 2);
    l.pon('mate', tubo(0.002, 16, 4, [0.2, 0.28, 0.045], [0.285, 0.05, 0.05], [0.3, -0.2, 0.05], [0.27, -0.12, 0.055]), '#e8dcc0'); l.pon('brillo', cil(0.0055, 0.0055, 0.14, 8), '#2a4f8f', 0.27, -0.18, 0.055, 0, 0, 0.08); l.pon('brillo', cil(0.0062, 0.0062, 0.045, 8), '#1d3868', 0.267, -0.125, 0.055, 0, 0, 0.08);
    l.armar(this.M, ['papel'], this.planilla);
    const m = new THREE.MeshStandardMaterial({ map: this.hojaT, roughness: 0.92 }), h = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.63), m); h.position.set(-0.025, -0.045, 0.0405); h.rotation.z = 0.012; h.receiveShadow = true; this.planilla.add(h); this.basura.push(m, this.hojaT);
    this.planilla.position.set(this.def.planilla.x, 1.5, this.def.fondo / 2 - saliente); this.planilla.rotation.y = PI; this.anotar([]);
  }
  anotar(ls: string[]) { pintarPlanilla(this.hoja.getContext('2d')!, 512, 700, this.def.nombre, ls); this.hojaT.needsUpdate = true; }
  /** Caja de objetos perdidos con sus huérfanos asomando. */
  cajaPerdidos(mat: 'madera' | 'brillo', color: string, cosas: (l: Lote) => void) {
    const l = new Lote(), w = 0.78, h = 0.42, d = 0.5, { x, z } = this.def.perdidos;
    if (mat === 'madera') for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { l.pon(mat, caja(w, 0.12, 0.018, 0.004), color, 0, 0.085 + i * 0.138, s * (d / 2 - 0.009)); l.pon(mat, caja(0.018, 0.12, d - 0.04, 0.004), color, s * (w / 2 - 0.009), 0.085 + i * 0.138, 0); } for (const k of [-1, 1]) l.pon(mat, caja(0.035, h, 0.035), color, s * (w / 2 - 0.035), h / 2, k * (d / 2 - 0.035)); }
    else for (const s of [-1, 1]) { l.pon(mat, caja(w, h, 0.02, 0.006), color, 0, h / 2, s * (d / 2 - 0.01)); l.pon(mat, caja(0.02, h, d, 0.006), color, s * (w / 2 - 0.01), h / 2, 0); l.pon(mat, caja(w + 0.03, 0.03, 0.035, 0.01), color, 0, h, s * (d / 2 - 0.005)); l.pon(mat, caja(0.035, 0.03, d + 0.02, 0.01), color, s * (w / 2 - 0.005), h, 0); }
    l.pon('mate', caja(w - 0.05, 0.02, d - 0.05), '#3d2f26', 0, 0.2, 0); const t = this.papel('perdidos', 0.56, 0.2, 380, cartel('OBJETOS|PERDIDOS', { fondo: '#f6efdc', marco: '#a8332a', fuente: 'palo' }));
    l.pon('papel', t, '#ffffff', 0, 0.2, d / 2 + 0.004, 0, 0, -0.03); cosas(l); this.postit('a fin de año|se reparten', 0.27, 0.27, 'amarillo', -0.08, 0.13, d / 2 + 0.02, l);
    l.armar(this.M, ['papel', 'sombrita'], this.perdidos); this.perdidos.position.set(x, 0, z); this.perdidos.rotation.y = PI; this.solido(x, z, w, d, 0.5, 0.85, 0.1);
  }

  // ---------- luz ----------
  /** La única luz con sombras. `desde` es de dónde viene; la cámara de sombras cubre toda la sala. */
  luzPrincipal(color: string, fuerza: number, desde: THREE.Vector3, radio = 3) {
    const s = (this.sol = new THREE.DirectionalLight(color, fuerza)), { ancho: A, fondo: F, alto: H } = this.def; s.position.copy(desde).normalize().multiplyScalar(24); s.castShadow = true; this.grupo.add(s, s.target); s.updateMatrixWorld();
    // ajusta el encuadre de la sombra a la caja de la sala
    const c = s.shadow.camera, m = new THREE.Matrix4().lookAt(s.position, s.target.position, c.up).setPosition(s.position).invert(), b = new THREE.Box3(); for (const x of [-1, 1]) for (const y of [0, H]) for (const z of [-1, 1]) b.expandByPoint(new THREE.Vector3((x * A) / 2, y, (z * F) / 2).applyMatrix4(m));
    c.left = b.min.x - 0.3; c.right = b.max.x + 0.3; c.bottom = b.min.y - 0.3; c.top = b.max.y + 0.3; c.near = Math.max(0.5, -b.max.z - 1.5); c.far = -b.min.z + 1; c.updateProjectionMatrix(); s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02; s.shadow.radius = radio;
    return s;
  }
  /** En calidad baja la sombra de la sala se dibuja una vez y queda fija: sin ella el sol atraviesa las paredes, y apagarla obligaría a recompilar todos los materiales. */
  private congelar(si: boolean) {
    const { r, escena, grupo } = this, l: THREE.LightShadow[] = []; grupo.traverse((q) => { const s = (q as THREE.DirectionalLight).shadow; if (q instanceof THREE.Light && s) { if (!si) { if (q === this.sol) s.autoUpdate = true; } else if (q.castShadow && s.autoUpdate) l.push(s); } });
    r.shadowMap.needsUpdate = true; if (!l.length) return; for (const s of l) s.autoUpdate = false;
    // lo que se mueve (muebles, piezas, carrito) no entra en la sombra fija
    const otros = escena.children.filter((o) => o !== grupo && o.visible), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), antes = r.getRenderTarget();
    for (const o of otros) o.visible = false; for (const s of l) s.needsUpdate = true; r.setRenderTarget(rt); r.render(escena, new THREE.PerspectiveCamera(50, 1, 0.1, 0.2)); r.setRenderTarget(antes); rt.dispose(); for (const o of otros) o.visible = true;
  }
  /** Aplica las opciones de imagen a la sala: sombras de la luz principal y de las lámparas, y lo que flota. `true` es «Web» y `false`, «Rendimiento». */
  imagen(q: boolean | OpcionesImagen) { const o = typeof q === 'boolean' ? conPreajuste(q ? 'web' : 'rendimiento') : q; ajustarLuces(this.grupo, o, this.r); this.congelar(!o.sombras); for (const a of this.aire) a.objeto.visible = !!o.aire; }
  agregarAire(a: Aire) { this.aire.push(a); a.objeto.userData.flota = true; this.grupo.add(a.objeto); }

  terminar(fondo: string, niebla: [number, number], entorno: number, sinSombra: string[] = []): Sala {
    const { escena, grupo, def } = this; this.amb.luz = mapaPiso(def.ancho, def.fondo, this.sombras, this.charcos);
    const at = new THREE.CanvasTexture(this.papeles.lienzo); at.colorSpace = THREE.SRGBColorSpace; at.anisotropy = 8; (this.M.papel as THREE.MeshStandardMaterial).map = (this.M.visor as THREE.MeshBasicMaterial).map = at;
    this.l.armar(this.M, ['piso', 'luz', 'papel', 'sombrita', 'vidrio', 'cielo', 'visor', 'alto', ...sinSombra], grupo); this.puerta.position.set(0, 0, def.fondo / 2); this.puerta.rotation.y = PI; grupo.add(this.puerta, this.planilla, this.perdidos); grupo.name = 'sala ' + def.id; grupo.userData.lustre = this.op.pisoTipo === 'baldosa' ? 0.7 : 0.32;
    escena.add(grupo); escena.background = new THREE.Color(fondo); for (const f of this.cada) f(0, 0); grupo.updateMatrixWorld(true);
    // el entorno es una foto de la propia sala: así los brillos del piso y los metales muestran sus ventanas y lámparas
    const pm = new THREE.PMREMGenerator(this.r), aire = this.aire.map((a) => a.objeto); const vacia = new THREE.Scene(); vacia.background = new THREE.Color(fondo); aire.forEach((o) => { o.visible = false; });
    // con un entorno provisorio los materiales se compilan una sola vez, y todos a la par
    const previo = pm.fromScene(vacia, 0, 0.1, 10); escena.environment = previo.texture; escena.environmentIntensity = 0.35; escena.fog = new THREE.Fog(fondo, ...niebla);
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), antes = this.r.getRenderTarget(); this.r.setRenderTarget(rt); this.r.compile(escena, new THREE.PerspectiveCamera()); this.r.setRenderTarget(antes); rt.dispose();
    this.r.shadowMap.needsUpdate = true; // el modo apaga la actualización automática y la foto necesita las sombras
    const env = pm.fromScene(escena, 0.012, 0.1, 80, { position: this.amb.centro }); aire.forEach((o) => { o.visible = true; });
    escena.environment = env.texture; escena.environmentIntensity = entorno; previo.dispose();
    grupo.traverse((o) => { o.matrixAutoUpdate = o.userData.quieto === false; });
    return {
      grupo, cajas: this.cajas, rincones: this.rincones, estilo: this.estilo, piso: this.op.pisoTipo, puerta: this.puerta, planilla: this.planilla, perdidos: this.perdidos,
      paso: (dt, h) => { for (const a of this.aire) a.tiempo.value = h; for (const f of this.cada) f(dt, h); },
      calidad: (o: boolean | OpcionesImagen) => this.imagen(o),
      anotar: (ls) => this.anotar(ls),
      soltar: () => {
        escena.remove(grupo); escena.environment = null; escena.background = null; escena.fog = null; env.dispose(); pm.dispose(); at.dispose(); this.amb.luz?.dispose(); this.sol?.dispose();
        grupo.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.geometry.dispose(); if (o instanceof THREE.InstancedMesh) o.dispose(); });
        for (const a of this.aire) a.soltar(); (this.M.sombrita as THREE.MeshBasicMaterial).alphaMap?.dispose(); for (const m of Object.values(this.M)) m.dispose(); for (const b of this.basura) b.dispose();
      },
    };
  }
  /** Plano de cielo detrás de las ventanas. */
  cielo(t: THREE.Texture, brillo: number) { const m = new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(brillo, brillo, brillo) }); this.M.cielo = m; this.basura.push(t); }
}
export { plano };
