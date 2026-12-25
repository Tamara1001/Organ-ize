// Las cosas apoyadas arriba del mueble del menú: el cuaderno, el maniquí, la planta, la calavera, el corazón y los huesos.
import * as THREE from 'three';
import type { Maderas } from './cajonera';
import { TAPA, juntar, lienzo, malla, pieza, pon, std } from './armario';
import { tabla } from './cajonera';
import { MODELOS, materialPieza } from './modelos';
import { Resorte, clamp, suave } from './util';

export type Objeto = 'maniqui' | 'cuaderno' | 'calavera' | 'corazon' | 'hueso' | 'planta';
/** De izquierda a derecha. */
export const OBJETOS: Objeto[] = ['maniqui', 'planta', 'calavera', 'corazon', 'hueso', 'cuaderno'];
/** x, z y giro de cada uno, y lo que ocupa: ancho, alto y fondo. */
const LUGAR: Record<Objeto, { x: number; z: number; r: number; tam: [number, number, number] }> = {
  maniqui: { x: -5.7, z: -2.75, r: 0.32, tam: [1.25, 2.85, 0.9] }, planta: { x: -3.95, z: -2.9, r: 0, tam: [1.4, 2.5, 1.4] }, calavera: { x: -1.95, z: -2.55, r: 0.2, tam: [1.35, 1.62, 1.35] },
  corazon: { x: 0.1, z: -2.5, r: 0, tam: [1.2, 1.55, 0.95] }, hueso: { x: 2.45, z: -2.35, r: 0.1, tam: [2.3, 0.75, 0.9] }, cuaderno: { x: 5.35, z: -2.55, r: -0.16, tam: [1.5, 1.62, 1.1] },
};
export const SITIO_MANIQUI = new THREE.Vector3(LUGAR.maniqui.x, TAPA, LUGAR.maniqui.z), GIRO_MANIQUI = LUGAR.maniqui.r;
/** Segundos en que la calavera cierra la boca y en que late el corazón después de tocarlos: los usa también el sonido. */
export const MORDIDAS = [0.09, 0.18, 0.27, 0.36, 0.5, 0.59, 0.68, 0.77, 0.86, 1.12], LATIDOS = [0.02, 0.62, 1.22], REBOTES = [0.62, 0.93, 1.1];

/** La calavera viene en una sola malla: se separa la mandíbula, que es la parte suelta que apoya abajo y adelante. */
function calavera(): { craneo: THREE.BufferGeometry; mandibula: THREE.BufferGeometry } {
  const g = MODELOS.get('deco_craneo')!, p = g.attributes.position, I = g.index!, padre = Int32Array.from({ length: p.count }, (_, i) => i), ya = new Map<string, number>();
  const raiz = (a: number) => { while (padre[a] !== a) a = padre[a] = padre[padre[a]]; return a; };
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, o = ya.get(k); if (o === undefined) ya.set(k, i); else padre[raiz(i)] = raiz(o); }
  for (let i = 0; i < I.count; i += 3) { padre[raiz(I.getX(i))] = raiz(I.getX(i + 1)); padre[raiz(I.getX(i + 1))] = raiz(I.getX(i + 2)); }
  const cajas = new Map<number, THREE.Box3>(), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { const r = raiz(i); if (!cajas.has(r)) cajas.set(r, new THREE.Box3()); cajas.get(r)!.expandByPoint(v.fromBufferAttribute(p, i)); }
  const de = (r: number) => { const b = cajas.get(r)!; return b.max.y < 0.3 ? 'nada' : b.min.y < 0.01 && b.max.x - b.min.x > 0.8 ? 'mandibula' : 'craneo'; }; // lo que no llega a 0,3 es el hioides, que quedaría flotando
  const l = { craneo: [] as number[], mandibula: [] as number[], nada: [] as number[] }; for (let i = 0; i < I.count; i += 3) l[de(raiz(I.getX(i)))].push(I.getX(i), I.getX(i + 1), I.getX(i + 2));
  const parte = (x: number[]) => { const q = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color']) q.setAttribute(n, g.getAttribute(n)); q.setIndex(x); return q; };
  return { craneo: parte(l.craneo), mandibula: parte(l.mandibula) };
}
/** Tapa de cuaderno: rectángulo de puntas redondeadas, con la imagen de frente. Apoya en x = 0, y = 0. */
function tapaDe(w: number, h: number, d: number, r: number) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w - r, 0); s.quadraticCurveTo(w, 0, w, r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.016, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 6 }), p = g.attributes.position, u = g.attributes.uv;
  g.translate(0, 0, 0.008); for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w, p.getY(i) / h); return g;
}

interface Parte { g: THREE.Group; sube: Resorte; toque: number }
export class ObjetosMenu {
  readonly grupo = new THREE.Group();
  private partes = {} as Record<Objeto, Parte>;
  private elegido: Objeto | null = null;
  private hora = 0;
  private abre = new Resorte(0, 90, 13);
  private tapa = new THREE.Group(); private cuaderno = new THREE.Group();
  private craneo = new THREE.Group();
  private cor = new THREE.Group();
  private hojas = new THREE.Group(); private mece = new Resorte(0, 95, 3.4); private mece2 = new Resorte(0, 130, 4);
  private femur = new THREE.Group(); private vertebra = new THREE.Group();
  /** El maniquí llega después: lo pone `VisorManiqui`. */
  constructor(m: Maderas) {
    for (const id of OBJETOS) { const g = new THREE.Group(), l = LUGAR[id]; g.position.set(l.x, TAPA, l.z); g.rotation.y = l.r; this.grupo.add(g); this.partes[id] = { g, sube: new Resorte(0, 200, 15), toque: 9 }; }
    this.armarCuaderno(m); this.armarCalavera(); this.armarCorazon(m); this.armarPlanta(); this.armarHuesos();
  }

  private armarCuaderno(m: Maderas) {
    const W = 1.24, H = 1.5, T = -0.3, p = this.partes.cuaderno.g;
    // atril de madera
    const at = new THREE.Group(), inc = new THREE.Group(); inc.rotation.x = T; at.add(inc); inc.position.set(0, 0.12, 0.12);
    inc.add(pon(tabla(W + 0.16, 0.055, 0.34, m.cajon, 0.02), 0, -0.03, 0.09), pon(tabla(W + 0.16, 0.12, 0.05, m.cajon, 0.02), 0, 0.03, 0.27)); for (const s of [-1, 0, 1]) inc.add(pon(tabla(0.13, 1.25, 0.05, m.cajon, 0.02), s * 0.42, 0.6, -0.055)); inc.add(pon(tabla(W - 0.1, 0.12, 0.05, m.cajon, 0.02), 0, 1.02, -0.1));
    const pata = tabla(0.16, 1.15, 0.05, m.cajon, 0.02); pata.rotation.x = 0.3; at.add(pon(pata, 0, 0.55, -0.52), pon(tabla(W, 0.09, 0.12, m.cajon, 0.02), 0, 0.045, 0.2)); p.add(juntar(at));
    // cuaderno: contratapa, hojas, separadores de colores, la primera hoja escrita y la tapa, cada uno con su aire
    const rojo = std('#b5202d', 0.5), oscuro = std('#8e1520', 0.6), hoja = std('#fbf6e6', 0.95), q = new THREE.Group();
    q.add(malla(tapaDe(W, H, 0.04, 0.07), oscuro, 0, 0, 0), malla(new THREE.BoxGeometry(W - 0.1, H - 0.08, 0.1), hoja, W / 2 + 0.005, H / 2, 0.1));
    for (const [y, c, z] of [[1.22, '#ffd968', 0.075], [0.96, '#8fc48a', 0.1], [0.7, '#f3a7a0', 0.125]] as const) q.add(malla(new THREE.BoxGeometry(0.2, 0.17, 0.008), std(c, 0.8), W + 0.0, y, z));
    const cuerpo = juntar(q);
    const escrita = lienzo(420, 512, (x) => {
      x.fillStyle = '#fffdf5'; x.fillRect(0, 0, 420, 512); x.strokeStyle = 'rgba(94,130,190,.35)'; x.lineWidth = 1.5; for (let y = 60; y < 500; y += 24) { x.beginPath(); x.moveTo(0, y); x.lineTo(420, y); x.stroke(); }
      x.strokeStyle = 'rgba(200,42,54,.6)'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(62, 0); x.lineTo(62, 512); x.stroke();
      x.fillStyle = '#26315c'; x.font = '44px "Patrick Hand"'; x.fillText('Fémur', 84, 50); x.strokeStyle = '#26315c'; x.lineWidth = 4; x.lineCap = x.lineJoin = 'round';
      x.fillStyle = '#f3e6c4'; x.beginPath(); x.moveTo(196, 150); x.bezierCurveTo(186, 118, 214, 96, 236, 116); x.bezierCurveTo(262, 88, 296, 118, 272, 144); x.bezierCurveTo(256, 160, 240, 168, 238, 210); x.lineTo(240, 380); x.bezierCurveTo(244, 408, 276, 418, 264, 446); x.bezierCurveTo(250, 466, 232, 452, 224, 440); x.bezierCurveTo(212, 456, 188, 462, 180, 440); x.bezierCurveTo(174, 414, 202, 408, 206, 380); x.lineTo(206, 210); x.closePath(); x.fill(); x.stroke();
      x.lineWidth = 2; for (const [y, a, b] of [[122, 288, 388], [290, 246, 376], [438, 274, 392]]) { x.beginPath(); x.moveTo(a, y); x.lineTo(b - 58, y - 8); x.stroke(); x.beginPath(); for (let u = b - 52; u < b + 20; u += 6) x.lineTo(u, y - 8 + Math.sin(u * 1.9) * 4); x.stroke(); }
    }).t;
    const primera = malla(new THREE.BoxGeometry(W - 0.14, H - 0.12, 0.006), [hoja, hoja, hoja, hoja, std('#ffffff', 0.95, { map: escrita }), hoja], W / 2 + 0.02, H / 2, 0.168);
    const cara = lienzo(496, 600, (x) => {
      x.fillStyle = '#b5202d'; x.fillRect(0, 0, 496, 600); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,190,180' : '70,0,8'},.05)`; x.fillRect(Math.random() * 496, Math.random() * 600, 3, 3); }
      x.fillStyle = 'rgba(70,6,14,.42)'; x.fillRect(0, 0, 58, 600); x.fillStyle = 'rgba(30,4,8,.85)'; for (let i = 0; i < 11; i++) { x.beginPath(); x.arc(24, 600 - ((0.13 + i * 0.124) / H) * 600, 6.5, 0, 7); x.fill(); }
      x.fillStyle = '#fdf8e8'; x.beginPath(); x.roundRect(102, 104, 340, 208, 10); x.fill(); x.strokeStyle = '#8e1520'; x.lineWidth = 4; x.beginPath(); x.roundRect(114, 116, 316, 184, 6); x.stroke();
      x.fillStyle = '#1c2442'; x.textAlign = 'center'; x.font = '700 56px Manuale, serif'; x.fillText('Cuaderno', 272, 186); x.font = '500 34px Manuale, serif'; x.fillText('de anatomía', 272, 226); x.fillStyle = '#b9c4dc'; for (const y of [250, 274]) x.fillRect(150, y, 244, 3);
    }).t;
    const frente = malla(tapaDe(W, H, 0.045, 0.07), [std('#efdcdc', 0.55, { map: cara }), rojo], 0.0, 0, 0.09), forro = malla(new THREE.PlaneGeometry(W - 0.1, H - 0.1).rotateY(Math.PI), std('#f3dcd0', 0.95), W / 2, H / 2, 0.066);
    this.tapa.add(frente, forro); this.tapa.position.z = 0.1;
    const an = new THREE.Group(), alambre = std('#d8d8d4', 0.25, { metalness: 0.9, envMapIntensity: 2.2 }); for (let i = 0; i < 11; i++) an.add(malla(new THREE.TorusGeometry(0.148, 0.013, 8, 24).rotateX(Math.PI / 2), alambre, 0, 0.13 + i * 0.124, 0.1)); 
    // los anillos pasan por los agujeros, a 6 centésimas del borde
    for (const k of [cuerpo, primera]) k.position.x -= 0.06; frente.position.x = -0.06; forro.position.x -= 0.06;
    this.cuaderno.add(cuerpo, primera, this.tapa, juntar(an)); this.cuaderno.position.set(-W / 2 + 0.06, 0.012, 0); inc.updateMatrixWorld();
    const suelto = new THREE.Group(); suelto.position.copy(inc.position); suelto.rotation.copy(inc.rotation); suelto.add(this.cuaderno); p.add(suelto);
  }
  private armarCalavera() {
    const p = this.partes.calavera.g, libros = new THREE.Group(), oro = std('#e3c27a', 0.5);
    [['#2f5f58', 1.36, 0.17, 1.12, 0.05], ['#a8483c', 1.24, 0.14, 1.04, -0.09]].reduce((y, [c, w, h, d, r]) => {
      const l = new THREE.Group(), W = w as number, A = h as number, D = d as number, t = std(c as string, 0.7);
      l.add(malla(new THREE.BoxGeometry(W, 0.028, D), t, 0, 0.014, 0), malla(new THREE.BoxGeometry(W, 0.028, D), t, 0, A - 0.014, 0), malla(new THREE.BoxGeometry(W, A, 0.03), t, 0, A / 2, D / 2 + 0.005), malla(new THREE.BoxGeometry(W - 0.06, A - 0.056, D - 0.05), std('#efe4c8', 0.95), 0, A / 2, -0.02));
      for (const s of [-1, 1]) l.add(malla(new THREE.BoxGeometry(0.05, A * 0.98, 0.012), oro, s * (W / 2 - 0.16), A / 2, D / 2 + 0.022)); l.add(malla(new THREE.BoxGeometry(W * 0.42, A * 0.34, 0.012), oro, 0, A / 2, D / 2 + 0.022));
      l.position.y = y; l.rotation.y = r as number; libros.add(l); return y + A + 0.002;
    }, 0);
    p.add(juntar(libros));
    const { craneo, mandibula } = calavera(), mat = materialPieza(false), s = 0.6, P = [0, 0.72, 0.06], c = new THREE.Group(); mat.side = THREE.DoubleSide;
    c.position.set(0, 0.312, -0.06); c.scale.setScalar(s); c.add(malla(mandibula, mat));
    const k = malla(craneo, mat, -P[0], -P[1], -P[2]); this.craneo.position.set(P[0], P[1], P[2]); this.craneo.add(k); c.add(this.craneo); p.add(c);
  }
  private armarCorazon(m: Maderas) {
    const p = this.partes.corazon.g, b = new THREE.Group();
    b.add(malla(new THREE.LatheGeometry([[0, 0], [0.46, 0], [0.47, 0.03], [0.45, 0.07], [0.38, 0.09], [0.36, 0.13], [0, 0.135]].map(([x, y]) => new THREE.Vector2(x, y)), 40), m.mueble), malla(new THREE.CylinderGeometry(0.026, 0.026, 0.34, 12), m.bronce, 0, 0.28, 0), malla(new THREE.CylinderGeometry(0.05, 0.075, 0.04, 20), m.bronce, 0, 0.15, 0), malla(new THREE.BoxGeometry(0.34, 0.075, 0.02), m.bronce, 0, 0.055, 0.46)); p.add(juntar(b));
    const c = pieza('corazon', 1.16, true); c.position.y = -0.58; this.cor.position.set(0, 0.97, 0); this.cor.add(c); p.add(this.cor);
  }
  private armarPlanta() {
    const p = this.partes.planta.g, v = (...l: [number, number][]) => l.map(([x, y]) => new THREE.Vector2(x, y)), barro = std('#c4683f', 0.85), b = new THREE.Group();
    b.add(malla(new THREE.LatheGeometry(v([0, 0], [0.44, 0], [0.5, 0.03], [0.52, 0.075], [0.485, 0.08], [0.45, 0.045], [0, 0.04]), 40), barro));
    b.add(malla(new THREE.LatheGeometry(v([0, 0.05], [0.33, 0.05], [0.345, 0.07], [0.43, 0.6], [0.49, 0.605], [0.505, 0.62], [0.505, 0.75], [0.49, 0.765], [0.44, 0.765], [0.425, 0.75], [0.41, 0.6]), 40), barro));
    const tierra = new THREE.SphereGeometry(0.418, 28, 8, 0, 7, 0, Math.PI / 2); tierra.scale(1, 0.16, 1); b.add(malla(tierra, std('#4a3021', 1), 0, 0.655, 0)); p.add(juntar(b));
    // hojas largas con nervadura: el color va en los vértices
    const verde = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide }), claro = new THREE.Color('#9cc46c'), medio = new THREE.Color('#5f9448'), hondo = new THREE.Color('#33663a'), t = new THREE.Color();
    for (let i = 0; i < 19; i++) {
      const L = [1.75, 1.45, 1.15][i % 3] * (0.92 + ((i * 7) % 5) * 0.04), A = 0.17 + (i % 3) * 0.02, cae = [0.28, 0.75, 1.25][i % 3], q = new THREE.PlaneGeometry(1, 1, 6, 14), P = q.attributes.position, C = new Float32Array(P.count * 3);
      for (let k = 0; k < P.count; k++) {
        const u = P.getX(k) * 2, s = P.getY(k) + 0.5, an = A * Math.pow(Math.sin(Math.PI * Math.min(1, 0.04 + s * 0.96) ** 0.72), 0.8) + 0.012 * (1 - s), al = 0.14 + cae * s * s * 1.1; // cada vez más volcada hacia la punta
        const r = L * (s * Math.sin(al * 0.8)), y = L * (s * Math.cos(al * 0.75)); P.setXYZ(k, u * an, y + Math.abs(u) * an * 0.35, r - Math.abs(u) * an * 0.12);
        t.copy(hondo).lerp(medio, 0.35 + s * 0.65).lerp(claro, Math.abs(u) < 0.05 ? 0.75 : Math.abs(u) > 0.9 ? 0.35 : 0); C.set([t.r, t.g, t.b], k * 3);
      }
      q.setAttribute('color', new THREE.BufferAttribute(C, 3)); q.computeVertexNormals(); const h = malla(q, verde); h.rotation.y = i * 2.4 + 0.4; h.position.set(Math.sin(i * 2.4) * 0.1, 0.68, Math.cos(i * 2.4) * 0.1); h.userData.f = i; this.hojas.add(h);
    }
    p.add(this.hojas);
  }
  private armarHuesos() {
    const p = this.partes.hueso.g, h = malla(MODELOS.get('femur_d')!, materialPieza(false)), c = new THREE.Box3().copy(MODELOS.get('femur_d')!.boundingBox!).getCenter(new THREE.Vector3()), s = 0.76;
    h.position.copy(c).multiplyScalar(-s); h.scale.setScalar(s); const e = new THREE.Group(); e.rotation.y = Math.PI / 2; e.add(h); this.femur.add(e); this.femur.position.set(-0.12, 0.135, 0.12); this.femur.rotation.y = 0.1;
    const v = malla(MODELOS.get('vertebra')!, h.material); v.scale.setScalar(0.85); v.rotation.y = -0.5; this.vertebra.add(v); this.vertebra.position.set(0.62, 0, -0.52); p.add(this.femur, this.vertebra);
  }

  /** Tarjeta doblada delante de algo, con su nombre escrito. */
  tarjeta(id: Objeto, texto: string) {
    const l = LUGAR[id], W = 1.12, H = 0.34, g = new THREE.Group(), papel = std('#fbf6e8', 0.92, { side: THREE.DoubleSide });
    const { t } = lienzo(560, 170, (x) => { x.fillStyle = '#fbf6e8'; x.fillRect(0, 0, 560, 170); x.fillStyle = '#b5202d'; x.fillRect(0, 0, 560, 14); x.fillStyle = '#1c2442'; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 104; do x.font = `720 ${s}px Manuale, serif`; while (x.measureText(texto).width > 500 && (s -= 4) > 40); x.fillText(texto, 280, 96); });
    for (const s of [-1, 1]) { const q = new THREE.PlaneGeometry(W, H); q.translate(0, -H / 2, 0); const k = malla(q, s > 0 ? std('#ffffff', 0.92, { map: t }) : papel, 0, H * 0.94, 0); k.rotation.x = -s * 0.34; g.add(k); }
    g.position.set(l.x, TAPA, -1.55); g.rotation.y = l.r * 0.5; this.grupo.add(g);
  }
  apuntar(ray: THREE.Raycaster): Objeto | undefined {
    const inv = new THREE.Matrix4(), r = new THREE.Ray(), q = new THREE.Vector3(), b = new THREE.Box3(); let mejor: Objeto | undefined, m = 1e9;
    for (const id of OBJETOS) { const [w, h, d] = LUGAR[id].tam; inv.copy(this.partes[id].g.matrixWorld).invert(); r.copy(ray.ray).applyMatrix4(inv); b.min.set(-w / 2, -0.05, -d / 2); b.max.set(w / 2, h, d / 2); if (!r.intersectBox(b, q)) continue; const t = q.distanceTo(r.origin); if (t < m) { m = t; mejor = id; } }
    return mejor;
  }
  resaltar(id: Objeto | null) { if (id && id !== this.elegido) { this.partes[id].sube.v += 0.9; if (id === 'planta') this.mece.v += 0.5; } this.elegido = id; }
  tocar(id: Objeto) { this.partes[id].toque = 0; if (id === 'planta') { this.mece.v += 3.2; this.mece2.v -= 2.4; } }
  /** Lugar donde va el maniquí cuando no se lo está mirando. */
  get lugarManiqui() { return this.partes.maniqui.g; }

  paso(dt: number) {
    this.hora += dt; const h = this.hora;
    for (const id of OBJETOS) { const p = this.partes[id]; p.toque += dt; p.sube.obj = this.elegido === id ? 1 : 0; p.sube.paso(dt); }
    const P = this.partes, s = (id: Objeto) => P[id].sube.x;
    // cuaderno: se levanta del atril y entreabre la tapa
    this.abre.obj = this.elegido === 'cuaderno' ? 1 : 0; this.abre.paso(dt); const a = Math.max(0, this.abre.x), c = Math.max(0, s('cuaderno'));
    this.tapa.rotation.y = -a * 1.02; this.cuaderno.position.y = 0.012 + c * 0.14; this.cuaderno.position.z = c * 0.2;
    // calavera: la mandíbula queda apoyada y la cabeza se echa atrás en cada mordida
    const t = P.calavera.toque; let b = 0, antes = 0; for (const f of MORDIDAS) { if (t >= antes && t < f) b = Math.sin(Math.PI * ((t - antes) / (f - antes)) ** 0.8); antes = f; }
    this.craneo.rotation.x += (-b * 0.36 - Math.max(0, s('calavera')) * 0.07 - this.craneo.rotation.x) * Math.min(1, dt * 38);
    // corazón: late siempre, y con ganas si se lo toca
    const k = P.corazon.toque, golpe = (x: number) => (x < 0 ? 0 : Math.exp(-x * 11) * Math.sin(Math.min(x * 26, Math.PI))), par = (x: number) => golpe(x) + 0.6 * golpe(x - 0.17);
    const fuerte = LATIDOS.reduce((q, l) => q + par(k - l), 0), e = 1 + par(h % 1.3) * 0.045 + fuerte * 0.24 + Math.max(0, s('corazon')) * 0.04; this.cor.scale.set(e, 1 + (e - 1) * 0.75, e);
    // planta
    this.mece.paso(dt); this.mece2.paso(dt); const br = Math.sin(h * 0.9) * 0.012;
    this.hojas.children.forEach((q, i) => { q.rotation.x = br * (1 + (i % 3)) + this.mece.x * (0.8 + (i % 4) * 0.2) * Math.cos(q.rotation.y) ; q.rotation.z = Math.sin(h * 1.1 + i) * 0.012 - this.mece.x * (0.8 + (i % 4) * 0.2) * Math.sin(q.rotation.y) + this.mece2.x * 0.35 * (i % 2 ? 1 : -1); });
    // fémur: salta, gira sobre sí mismo y rebota; la vértebra lo acompaña
    const u = P.hueso.toque, salto = (x: number) => { let i = 0; for (const f of REBOTES) { if (x < f) { const d = f - i; return (4 * 0.95 * d * d) * (((x - i) / d) * (1 - (x - i) / d)) * 2.1; } i = f; } return 0; };
    this.femur.position.y = 0.135 + (u < 1.1 ? salto(u) : 0) + Math.max(0, s('hueso')) * 0.05; this.femur.rotation.x = suave(clamp(u / REBOTES[0], 0, 1)) * Math.PI * 2; this.femur.rotation.z = u < 1.1 ? Math.sin(u * 9) * 0.07 * (1 - u / 1.1) : 0;
    const w = u - 0.12; this.vertebra.position.y = (w > 0 && w < 1.1 ? salto(w) * 0.55 : 0) + Math.max(0, s('hueso')) * 0.03; this.vertebra.rotation.y = suave(clamp(w / 0.7, 0, 1)) * Math.PI * 2;
    P.maniqui.g.position.y = TAPA + Math.max(0, s('maniqui')) * 0.06;
  }
  /** Delante de cada cosa: ahí va el botón que se enfoca con el teclado. */
  anclas() { return OBJETOS.map((id) => new THREE.Vector3(LUGAR[id].x, TAPA + 0.16, -1.5)); }
}
