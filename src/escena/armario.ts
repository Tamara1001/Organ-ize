// El mueble del menú: dos filas de cajones vistas casi de frente. Al jugar en la mesa se hunde y deja a la vista la cajonera baja, que está adentro.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MASCOTA } from '../interfaz/logo';
import { FRENTE, PROF, tabla, tirador, type Maderas } from './cajonera';
import { MODELOS, materialPieza } from './modelos';
import { aTextura } from './texturas';
import { Resorte, clamp, suave } from './util';

export type Modo = 'ajustes' | 'historia' | 'creditos' | 'quiz' | 'categorizar';
const ANCHO = 13.9, FONDO = FRENTE - PROF - 0.26, CARA = -1.33, LADO = 0.18;
/** Alto de cada fila y dónde empieza, de abajo hacia arriba. */
const BAJA = { y: 0.36, h: 1.42 }, ALTA = { y: 1.9, h: 2.06 }, CHICO = 2.95, DIV = 0.12;
/** Altura de la tapa, donde se apoyan las cosas. */
export const TAPA = 4.36;
/** Todos los cajones: fila, centro y ancho. */
const util = ANCHO - LADO * 2, medio = util - 2 * (CHICO + DIV), mitad = (util - DIV) / 2;
const CAJONES: { id: Modo; f: typeof ALTA; x: number; w: number }[] = [
  { id: 'ajustes', f: ALTA, x: -(medio + CHICO) / 2 - DIV, w: CHICO }, { id: 'historia', f: ALTA, x: 0, w: medio }, { id: 'creditos', f: ALTA, x: (medio + CHICO) / 2 + DIV, w: CHICO },
  { id: 'quiz', f: BAJA, x: -(mitad + DIV) / 2, w: mitad }, { id: 'categorizar', f: BAJA, x: (mitad + DIV) / 2, w: mitad },
];
export const MODOS = CAJONES.map((c) => c.id);

export const std = (color: string, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
export function lienzo(w: number, h: number, dibuja: (x: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; dibuja(c.getContext('2d')!); const t = aTextura(c); return { c, t }; }
export function pon<T extends THREE.Object3D>(k: T, x: number, y: number, z: number): T { k.position.set(x, y, z); return k; }
export const malla = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => { const k = pon(new THREE.Mesh(g, m), x, y, z); k.castShadow = k.receiveShadow = true; return k; };

/** Une en una sola malla por material todo lo quieto de un grupo. Lo que se mueve va en otro grupo, y se agrega después. */
export function juntar(de: THREE.Object3D): THREE.Group {
  const r = new THREE.Group(), por = new Map<THREE.Material, THREE.BufferGeometry[]>(); de.updateMatrixWorld(true);
  const inv = de.matrixWorld.clone().invert();
  de.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (Array.isArray(o.material) || !o.geometry.attributes.uv) { const k = o.clone(false); k.matrixAutoUpdate = true; o.matrixWorld.clone().premultiply(inv).decompose(k.position, k.quaternion, k.scale); r.add(k); return; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    g.applyMatrix4(o.matrixWorld.clone().premultiply(inv)); const l = por.get(o.material); if (l) l.push(g); else por.set(o.material, [g]);
  });
  for (const [m, l] of por) { r.add(malla(mergeGeometries(l), m)); for (const g of l) g.dispose(); }
  return r;
}
/** Pieza del juego parada, mostrando la cara que se ve en la mesa. `y` es donde apoya. */
const mats: { hueso?: THREE.Material; organo?: THREE.Material } = {};
export function pieza(id: string, alto: number, organo = false): THREE.Group {
  const g = MODELOS.get(id)!, b = g.boundingBox!, s = alto / (b.max.z - b.min.z), k = malla(g, (mats[organo ? 'organo' : 'hueso'] ??= materialPieza(organo)));
  k.scale.setScalar(s); k.rotation.x = Math.PI / 2; k.position.y = b.max.z * s; k.position.z = -((b.max.y + b.min.y) / 2) * s;
  const r = new THREE.Group(); r.add(k); return r;
}

/** Papelito pegado: el borde de arriba toca la madera y abajo se despega un poco. */
function papelito(color: string, lado: number, dibuja: (x: CanvasRenderingContext2D) => void): THREE.Mesh {
  const g = new THREE.PlaneGeometry(lado, lado, 6, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = 0.5 - p.getY(i) / lado, u = p.getX(i) / lado; p.setZ(i, 0.012 + Math.max(0, v - 0.25) ** 2 * (0.26 + u * 0.1) * lado); }
  g.computeVertexNormals();
  return malla(g, std('#ffffff', 0.92, { side: THREE.DoubleSide, map: lienzo(320, 320, (x) => {
    x.fillStyle = color; x.fillRect(0, 0, 320, 320);
    const d = x.createLinearGradient(0, 0, 0, 320); d.addColorStop(0, 'rgba(90,60,0,.13)'); d.addColorStop(0.2, 'rgba(90,60,0,0)'); d.addColorStop(0.75, 'rgba(255,255,255,0)'); d.addColorStop(1, 'rgba(255,255,255,.28)'); x.fillStyle = d; x.fillRect(0, 0, 320, 320);
    x.lineCap = x.lineJoin = 'round'; dibuja(x);
  }).t }));
}
/** Tres perillas de consola, a birome. */
const perillas = (x: CanvasRenderingContext2D) => {
  x.strokeStyle = '#2b3a67'; x.lineWidth = 9;
  [[84, 118], [160, 206], [236, 150]].forEach(([a, y]) => {
    x.beginPath(); x.moveTo(a - 2, 62); x.quadraticCurveTo(a + 4, 160, a, 258); x.stroke();
    x.fillStyle = '#c8303c'; x.beginPath(); x.ellipse(a, y, 28, 20, -0.08, 0, 7); x.fill(); x.stroke();
  });
};
const corazoncito = (x: CanvasRenderingContext2D) => {
  x.beginPath(); x.moveTo(162, 254); x.bezierCurveTo(70, 190, 46, 138, 62, 104); x.bezierCurveTo(82, 62, 142, 66, 160, 118); x.bezierCurveTo(178, 62, 246, 60, 260, 106); x.bezierCurveTo(272, 148, 232, 200, 158, 256);
  x.fillStyle = 'rgba(214,40,56,.9)'; x.fill(); x.strokeStyle = '#8e1520'; x.lineWidth = 9; x.stroke();
  x.strokeStyle = 'rgba(255,235,235,.9)'; x.lineWidth = 10; x.beginPath(); x.moveTo(90, 142); x.quadraticCurveTo(86, 112, 110, 102); x.stroke();
};

/** Lo que dice el papel de un cajón. */
export interface Rotulo { titulo: string; que: string; va: string }
const PUNTOS = 250, CLARO = new THREE.Color('#ffffff'), TENUE = new THREE.Color('#ddd2ba');
class CajonMenu {
  private papel = std('#ffffff', 0.9); private hoja: { c: HTMLCanvasElement; t: THREE.CanvasTexture };
  readonly grupo = new THREE.Group();
  readonly apertura = new Resorte(0, 95, 16);
  /** Lo que hay adentro: se asoma cuando el cajón ya salió. */
  readonly dentro = new THREE.Group();
  private tiradores = new THREE.Group();
  private aire = 0;
  readonly w: number; readonly h: number;
  /** Medio ancho y medio alto del cartel, y dónde está su centro. */
  readonly cartel: { a: number; b: number; y: number };
  constructor(readonly id: Modo, readonly x: number, readonly y: number, w: number, h: number, m: Maderas, fieltro: string, postit?: THREE.Mesh) {
    const g = new THREE.Group(), W = (this.w = w - 0.07), H = (this.h = h - 0.07), chico = !!postit, P = 2.3, pared = H * 0.66, suelo = -H / 2 + 0.07;
    // cajón
    const piso = tabla(W - 0.16, 0.06, P, std(fieltro, 1), 0); g.add(pon(piso, 0, suelo, -P / 2 - 0.06));
    for (const s of [-1, 1]) g.add(pon(tabla(0.09, pared, P, m.cajon, 0.02), s * (W / 2 - 0.1), suelo + pared / 2 - 0.03, -P / 2 - 0.06));
    g.add(pon(tabla(W - 0.3, pared, 0.09, m.cajon, 0.02), 0, suelo + pared / 2 - 0.03, -P + 0.02));
    // frente: tabla con un panel en relieve
    g.add(pon(tabla(W, H, 0.17, m.cajon, 0.05), 0, 0, 0), pon(tabla(W - 0.3, H - 0.3, 0.09, m.cajon, 0.035), 0, 0, 0.09));
    const Z = 0.135;
    // cartel en un marco de bronce
    const c = (this.cartel = chico ? { a: 1.13, b: 0.27, y: -0.33 } : id === 'historia' ? { a: 2.72, b: 0.66, y: 0 } : { a: 2.35, b: 0.46, y: 0 }), f = 0.075;
    for (const s of [-1, 1]) { g.add(pon(tabla(c.a * 2 + f * 2, f, 0.07, m.bronce, 0.02), 0, c.y + s * (c.b + f / 2 - 0.01), Z + 0.025), pon(tabla(f, c.b * 2, 0.07, m.bronce, 0.02), s * (c.a + f / 2 - 0.01), c.y, Z + 0.025)); }
    this.hoja = lienzo(Math.round(c.a * 2 * PUNTOS), Math.round(c.b * 2 * PUNTOS), () => {}); this.papel.map = this.hoja.t; const pa = pon(new THREE.Mesh(new THREE.PlaneGeometry(c.a * 2, c.b * 2), this.papel), 0, c.y, Z + 0.036); pa.receiveShadow = true;
    // tiradores: uno abajo en los chicos, dos a los costados en los demás
    const r = id === 'historia' ? 0.22 : 0.18, xs = chico ? [0] : [-1, 1].map((s) => s * (W / 2 - (W / 2 - 0.15 - c.a) / 2 - 0.02)), y0 = chico ? -0.71 : 0.09;
    for (const a of xs) {
      const t = tirador(m.bronce, r); for (const q of t.fijo) { q.position.x += a; q.position.y += y0; q.position.z += Z; g.add(q); } t.asa.position.x = a; this.tiradores.add(t.asa);
    }
    this.tiradores.position.set(0, y0, Z + r * 0.42);
    const q = juntar(g); this.grupo.add(q, pa, this.tiradores, this.dentro);
    if (postit) { postit.position.set(-0.05, 0.5, Z + 0.004); this.grupo.add(postit); }
    this.grupo.position.set(x, y, CARA); this.dentro.position.set(0, suelo + 0.04, -0.12); this.dentro.visible = false;
  }
  /** Escribe el papel. Va adentro del marco, así que sale y entra con el cajón. */
  rotular(r: Rotulo) {
    const { c, t } = this.hoja, x = c.getContext('2d')!, W = c.width, H = c.height, chico = !r.que, M = H * 0.17;
    x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(110,75,30,.20)'); g.addColorStop(0.14, 'rgba(110,75,30,0)'); g.addColorStop(1, 'rgba(110,75,30,.08)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const pone = (s: string, a: number, y: number, tam: number, peso: number, letra: string, color: string, max: number, al: CanvasTextAlign = 'left') => { x.font = `${peso} ${tam}px ${letra}`; const w = x.measureText(s).width; if (w > max) x.font = `${peso} ${(tam * max) / w}px ${letra}`; x.fillStyle = color; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, a, y); };
    const T = 'Manuale, serif', L = 'Archivo, sans-serif', AZUL = '#1c2442', ROJO = '#b5202d';
    if (chico) pone(r.titulo, W / 2, H * 0.53, H * 0.62, 720, T, AZUL, W - M * 2, 'center');
    else if (this.id === 'historia') { pone(r.titulo, M, H * (r.va ? 0.29 : 0.38), H * 0.4, 720, T, AZUL, W - M * 2); pone(r.que, M, H * (r.va ? 0.6 : 0.71), H * 0.185, 560, L, '#3d4666', W - M * 2); if (r.va) pone(r.va, M, H * 0.83, H * 0.165, 700, L, ROJO, W - M * 2); }
    else { pone(r.titulo, M, H * 0.35, H * 0.44, 720, T, AZUL, W * (r.va ? 0.5 : 1) - M * 2); pone(r.que, M, H * 0.745, H * 0.225, 560, L, '#3d4666', W - M * 2); if (r.va) pone(r.va, W - M, H * 0.37, H * 0.21, 700, L, ROJO, W * 0.46, 'right'); }
    t.needsUpdate = true;
  }
  /** Agrega algo adentro; `alto` es lo que tiene abajo, que no se ve: el cajón está lleno. */
  mete(o: THREE.Object3D, x: number, z = -0.42, giro = 0, vuelco = 0, alto = 0) { const g = new THREE.Group(); g.add(o); g.position.set(x, alto, z); g.rotation.set(0, giro, vuelco); this.dentro.add(g); }
  paso(dt: number, tocado: boolean) {
    this.apertura.paso(dt); if (this.apertura.x < 0) { this.apertura.x = 0; this.apertura.v *= -0.2; }
    const a = this.apertura.x, z = a * 1.95; this.grupo.position.z = CARA + z;
    this.dentro.visible = a > 0.03; this.aire = suave(clamp((a - 0.3) / 0.22, 0, 1));
    this.dentro.position.y = -this.h / 2 + 0.11 + this.aire * this.h * (this.y > 2 ? 0.42 : 0.3);
    this.papel.color.lerp(tocado ? CLARO : TENUE, Math.min(1, dt * 12));
    this.tiradores.rotation.x += ((tocado ? -0.55 : 0) - this.tiradores.rotation.x) * Math.min(1, dt * 14);
  }
}

export class Armario {
  readonly grupo = new THREE.Group();
  readonly cajones: CajonMenu[];
  private sube = new Resorte(1, 60, 14);
  private elegido = -1;
  constructor(m: Maderas) {
    const c = new THREE.Group(), d = CARA - 0.1 - FONDO, zc = (CARA - 0.1 + FONDO) / 2, alto = ALTA.y + ALTA.h;
    // cuerpo: laterales, travesaños, divisiones, zócalo y cornisa
    for (const s of [-1, 1]) c.add(pon(tabla(LADO, alto + 0.05, d + 0.1, m.mueble, 0.03), s * (ANCHO / 2 - LADO / 2), (alto + 0.05) / 2, zc + 0.05));
    for (const [y, h] of [[BAJA.y / 2 + 0.04, BAJA.y - 0.08], [(BAJA.y + BAJA.h + ALTA.y) / 2, ALTA.y - BAJA.y - BAJA.h], [alto + 0.05, 0.1]]) c.add(pon(tabla(util + 0.02, h, d + 0.08, m.mueble, 0.015), 0, y, zc + 0.04));
    for (const [f, x] of [[ALTA, medio / 2 + DIV / 2], [ALTA, -medio / 2 - DIV / 2], [BAJA, 0]] as const) c.add(pon(tabla(DIV, f.h + 0.02, d + 0.06, m.mueble, 0.012), x, f.y + f.h / 2, zc + 0.03));
    c.add(pon(tabla(ANCHO + 0.16, 0.2, d + 0.24, m.mueble, 0.04), 0, 0.1, zc + 0.1));
    c.add(pon(tabla(ANCHO + 0.14, 0.09, d + 0.24, m.mueble, 0.03), 0, alto + 0.13, zc + 0.1), pon(tabla(ANCHO + 0.36, 0.23, d + 0.44, m.mueble, 0.06), 0, TAPA - 0.115, zc + 0.12));
    c.add(pon(new THREE.Mesh(new THREE.PlaneGeometry(ANCHO - 0.1, alto), std('#1c120c', 1)), 0, alto / 2, FONDO + 0.4));
    this.grupo.add(juntar(c));

    const fieltros = { ajustes: '#4a6a94', historia: '#8f2a2c', creditos: '#865580', quiz: '#c08a35', categorizar: '#4f7d63' };
    const notas: Partial<Record<Modo, THREE.Mesh>> = { ajustes: papelito('#ffd968', 0.94, perillas), creditos: papelito('#ffc4ba', 0.94, corazoncito) };
    notas.ajustes!.rotation.z = 0.07; notas.creditos!.rotation.z = -0.055;
    this.cajones = CAJONES.map(({ id, f, x, w }) => new CajonMenu(id, x, f.y + f.h / 2, w, f.h, m, fieltros[id], notas[id]));
    for (const k of this.cajones) this.grupo.add(k.grupo);
    this.llenar(m);
  }
  private llenar(m: Maderas) {
    const de = (id: Modo) => this.cajones[MODOS.indexOf(id)], h = de('historia'), q = de('quiz'), c = de('categorizar');
    // modo historia: un amontonamiento
    ([['escapula_d', 1.3, 0, -2.95, 0.25, 0.1], ['humero_d', 1.75, 0, -2.25, -0.3, -0.13], ['pulmon_d', 1.25, 1, -1.5, 0.2, 0.06], ['costilla', 0.95, 0, -0.75, 0, 0.35], ['femur_d', 1.8, 0, 0.05, 0.4, 0.1], ['encefalo', 0.95, 1, 0.85, 0, -0.05], ['coxal_d', 1.25, 0, 1.75, -0.35, 0.05], ['tibia', 1.76, 0, 2.4, 0, -0.1], ['rinon_d', 0.95, 1, 2.98, -0.3, 0]] as [string, number, number, number, number, number][])
      .forEach(([id, a, o, x, g, v], i) => h.mete(pieza(id, a, !!o), x, i % 2 ? -0.62 : -0.36, g, v, 1.76 - a));
    // quiz: cronómetro, tarjetas con la pregunta y dos piezas
    const cr = new THREE.Group(), cara = lienzo(256, 256, (x) => { x.fillStyle = '#fffdf4'; x.fillRect(0, 0, 256, 256); x.translate(128, 128); for (let i = 0; i < 60; i++) { x.fillStyle = i % 5 ? '#8b93a8' : '#1c2442'; x.fillRect(-1.5, -112, i % 5 ? 3 : 6, i % 5 ? 10 : 20); x.rotate(Math.PI / 30); } x.fillStyle = 'rgba(200,48,60,.85)'; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 80, -Math.PI / 2, 0); x.fill(); }).t;
    cr.add(malla(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 40).rotateX(Math.PI / 2), m.bronce), malla(new THREE.CircleGeometry(0.44, 40), std('#ffffff', 0.5, { map: cara }), 0, 0, 0.115), malla(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 18), m.bronce, 0, 0.56, 0), malla(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 18), std('#b5202d', 0.4), 0, 0.67, 0), malla(new THREE.BoxGeometry(0.03, 0.36, 0.02), std('#1c2442'), 0, 0.16, 0.14), malla(new THREE.SphereGeometry(0.04, 12, 8), std('#1c2442'), 0, 0, 0.14));
    cr.position.y = 0.55; const cu = new THREE.Group(); cu.add(juntar(cr)); q.mete(cu, 0.1, -0.36, 0, 0.09); cu.children[0].position.copy(cr.position);
    const tarjeta = std('#ffffff', 0.9, { map: lienzo(256, 320, (x) => { x.fillStyle = '#fdfaf0'; x.fillRect(0, 0, 256, 320); x.strokeStyle = '#b5202d'; x.lineWidth = 8; x.strokeRect(16, 16, 224, 288); x.fillStyle = '#b5202d'; x.font = '700 200px Manuale, serif'; x.textAlign = 'center'; x.fillText('?', 128, 228); }).t });
    for (const [x, z, g, v] of [[-1.05, -0.34, 0.12, 0.12], [1.35, -0.4, -0.1, -0.1]]) q.mete(malla(new THREE.BoxGeometry(0.78, 0.98, 0.03), tarjeta, 0, 0.49, 0), x, z, g, v);
    q.mete(pieza('higado', 0.8, true), -2.35, -0.4, 0.2, 0.1, 0.33); q.mete(pieza('vertebra', 0.85), 2.5, -0.4, -0.2, -0.05, 0.28);
    // categorizar: huesos, un separador y órganos
    ([['sacro', 1.0, 0, -2.6, 0.2, 0.04], ['rotula', 0.6, 0, -1.75, 0, 0], ['esternon', 1.15, 0, -0.95, 0, -0.1], ['corazon', 0.95, 1, 0.8, 0, 0.05], ['estomago', 0.95, 1, 1.8, 0, 0], ['rinon_i', 0.85, 1, 2.65, 0, -0.08]] as [string, number, number, number, number, number][])
      .forEach(([id, a, o, x, g, v]) => c.mete(pieza(id, a, !!o), x, -0.42, g, v, 1.15 - a));
    c.mete(tabla(0.07, 1.1, 0.85, m.cajon, 0.02).translateY(0.55), 0, -0.45);
    // ajustes: una consola con tres perillas que corren
    const con = new THREE.Group(); con.add(pon(tabla(1.6, 1.25, 0.24, m.cajon, 0.06), 0, 0, 0), pon(tabla(1.4, 1.05, 0.05, std('#24304a', 0.55), 0.02), 0, 0, 0.12));
    [[-0.42, 0.2, '#e0a83c'], [0, -0.16, '#c8402f'], [0.42, 0.05, '#4f9f90']].forEach(([x, y, k]) => {
      con.add(pon(malla(new THREE.BoxGeometry(0.055, 0.82, 0.02), std('#0c1222', 0.9)), x as number, 0, 0.15)); for (let i = -2; i <= 2; i++) con.add(pon(malla(new THREE.BoxGeometry(0.17, 0.014, 0.02), std('#aab6d0', 0.9)), x as number, i * 0.17, 0.142));
      con.add(pon(tabla(0.26, 0.15, 0.15, std(k as string, 0.35), 0.04), x as number, y as number, 0.22));
    });
    const cg = new THREE.Group(); con.rotation.x = -0.14; con.position.y = 0.68; cg.add(con); const cj = juntar(cg); de('ajustes').mete(cj, 0, -0.42, 0.1);
    // créditos: el portarretrato con la mascota
    const foto = lienzo(420, 420, (x) => { const g = x.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, '#ffe7c2'); g.addColorStop(1, '#f4b9a0'); x.fillStyle = g; x.fillRect(0, 0, 420, 420); });
    const img = new Image(); img.onload = () => { const x = foto.c.getContext('2d')!, a = 330, w = (a * 188) / 232; x.drawImage(img, (420 - w) / 2, 46, w, a); foto.t.needsUpdate = true; }; img.src = 'data:image/svg+xml,' + encodeURIComponent(MASCOTA.replace('<svg ', '<svg width="752" height="928" '));
    const marco = new THREE.Group(), L = 1.3; for (const [w, a, x, y] of [[L, 0.14, 0, L / 2 - 0.07], [L, 0.14, 0, -L / 2 + 0.07], [0.14, L - 0.26, -L / 2 + 0.07, 0], [0.14, L - 0.26, L / 2 - 0.07, 0]]) marco.add(pon(tabla(w, a, 0.12, m.bronce, 0.03), x, y, 0));
    marco.add(malla(new THREE.BoxGeometry(L - 0.2, L - 0.2, 0.03), std('#ffffff', 0.6, { map: foto.t }), 0, 0, 0)); marco.rotation.x = -0.12; marco.position.y = 0.68; const mg = new THREE.Group(); mg.add(marco); de('creditos').mete(juntar(mg), 0, -0.42, -0.1);
  }
  rotular(l: Partial<Record<Modo, Rotulo>>) { for (const c of this.cajones) if (l[c.id]) c.rotular(l[c.id]!); }
  /** 1 arriba, 0 hundido en la mesa. */
  get arriba() { return this.sube.x; }
  levantar(si: boolean, ya = false) { this.sube.obj = si ? 1 : 0; if (ya) this.sube.fijar(this.sube.obj); }
  /** Entreabre uno y cierra los demás. Avisa si alguno se abrió más que antes. */
  marcar(id: Modo | null, abrir = false): boolean {
    let salio = false; this.elegido = id ? MODOS.indexOf(id) : -1;
    this.cajones.forEach((c) => { const o = c.id === id ? (abrir ? 1 : 0.52) : 0; if (o > c.apertura.obj) salio = true; c.apertura.obj = o; });
    return salio;
  }
  apuntar(ray: THREE.Raycaster): Modo | undefined {
    const { origin: o, direction: d } = ray.ray; let mejor: Modo | undefined, m = 1e9;
    for (const c of this.cajones) { const t = (c.grupo.position.z + 0.1 - o.z) / d.z, x = o.x + d.x * t, y = o.y + d.y * t; if (t > 0 && t < m && Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2) { m = t; mejor = c.id; } }
    return mejor;
  }
  paso(dt: number) {
    const s = this.sube, abajo = s.obj === 0; s.k = abajo ? 34 : 70; s.d = abajo ? 9 : 15.5; s.paso(dt); if (abajo && s.x < 0.004) s.fijar(0);
    this.grupo.visible = s.x > 0.01; this.grupo.position.y = (Math.min(1, s.x) - 1) * 8.2;
    if (this.grupo.visible) this.cajones.forEach((c, i) => c.paso(dt, i === this.elegido));
  }
  /** Las esquinas del cartel de cada cajón, para poner encima el botón que se enfoca con el teclado. */
  carteles() { return this.cajones.map((c) => { const z = c.grupo.position.z + 0.184; return [new THREE.Vector3(c.x - c.cartel.a, c.y + c.cartel.y + c.cartel.b, z), new THREE.Vector3(c.x + c.cartel.a, c.y + c.cartel.y - c.cartel.b, z)] as const; }); }
}
