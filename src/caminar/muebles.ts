// Muebles del modo Depósito: cajoneras, heladeras y vitrinas con un hueco para cada pieza.
// Todo lo de un mueble se dibuja en pocos lotes (BatchedMesh), uno por material: los cajones y las puertas son instancias que se mueven.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIEZAS } from '../contenido/piezas';
import { MODELOS } from '../escena/modelos';
import { aTextura } from '../escena/texturas';
import { Resorte, clamp, mezcla } from '../escena/util';
import { acepta } from './reglas';
import { ESCALA, MEDIDAS, type Caja, type Carga, type DefLugar, type DefMueble, type EstiloSala, type FabricaMueble, type Lugar, type Mueble } from './tipos';

type G = THREE.BufferGeometry;
type Eje = 'x' | 'y' | 'z';
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------- reparto de huecos (puro, sin escena) ----------
export interface Espacio { w: number; d: number; alto: number; /** mínimo y máximo de estantes */ estantes: [number, number]; /** lo que ocupa cada estante */ grosor: number }
export interface Hueco { x: number; y: number; z: number; giro: number }
export interface Reparto { huecos: Hueco[]; estantes: number; /** Los primeros `base` apoyan en un piso; el resto va encimado. */ base: number; /** distancia al vecino más cercano de la fila */ aire: number; /** solapamiento, de 0 a 1 */ encima: number; /** Casilleros iguales que nunca se tocan, para los lugares que mezclan piezas distintas. */ celda: { w: number; d: number }; centros: { x: number; z: number }[]; ancho: number; fondo: number }

const centros = (n: number, total: number, t: number) => Array.from({ length: n }, (_, i) =>
  n === 1 ? 0 : total / n >= t ? (total * (i + 0.5)) / n - total / 2 : -total / 2 + t / 2 + (i * (total - t)) / (n - 1));

/** Prueba grillas (columnas, filas, estantes, capas, a lo largo o a lo ancho) y se queda con la que menos encima las piezas. */
export function repartir({ cupo, tam }: Carga, e: Espacio): Reparto {
  const n = Math.max(1, Math.ceil(cupo) || 1), h = Math.max(0.01, tam.h), estanteria = e.estantes[1] > 1;
  let costo = Infinity, m = { est: 1, rot: 0, filas: 1, capas: 1, cols: 1, pw: 0.1, pd: 0.1, hy: 0, encima: 0 };
  for (let est = e.estantes[0]; est <= e.estantes[1]; est++) {
    const libre = e.alto / est - e.grosor;
    if (libre < h && est > e.estantes[0]) break;
    for (let rot = 0; rot < 2; rot++) {
      const pw = Math.min(rot ? tam.d : tam.w, e.w), pd = Math.min(rot ? tam.w : tam.d, e.d);
      for (let filas = 1; filas <= 8; filas++) for (let capas = 1; capas <= 6; capas++) {
        const cols = Math.ceil(n / (est * filas * capas)), larga = Math.max(pw, pd) / Math.min(pw, pd) > 2;
        // las largas son finas en el medio: toleran encimarse, y quedan mejor apuntando a quien mira
        const ox = cols > 1 ? Math.max(0, 1 - (e.w - pw) / (cols - 1) / (pw * (larga && !rot ? 0.72 : 1))) : 0, oz = filas > 1 ? Math.max(0, 1 - (e.d - pd) / (filas - 1) / pd) : 0;
        const hy = capas > 1 ? Math.max(0, Math.min(h * 0.9, (libre - h) / (capas - 1))) : 0, oy = capas > 1 ? 1 - hy / (h * 0.9) : 0;
        const forma = Math.abs(Math.log((e.w / cols / (e.d / filas)) / (pw / pd)));
        const c = 5 * ox + 5 * oz + 5 * oy + (capas - 1) * (estanteria ? 2.2 : 0.9) + (estanteria ? (filas - 1) * 0.7 : forma * 0.25) + rot * (larga && !estanteria ? 0.7 : 0.06) + (0.3 * (est * filas * capas * cols - n)) / n;
        if (c < costo - 1e-9) { costo = c; m = { est, rot, filas, capas, cols, pw, pd, hy, encima: Math.max(ox, oz) }; }
      }
    }
  }
  const lineas = m.est * m.filas, porCapa = Math.ceil(n / m.capas), zs = centros(m.filas, e.d, m.pd).reverse();
  const aire = m.cols > 1 ? Math.max(e.w / m.cols, 0) : e.w, largas = Math.max(m.pw, m.pd) / Math.min(m.pw, m.pd) > 2 && (aire < m.pw * 1.2 || m.capas > 1);
  const huecos: Hueco[] = [], medios: { x: number; z: number }[] = [], celda = { w: e.w / m.cols, d: e.d / m.filas };
  for (let capa = 0, resta = n; resta > 0; capa++) {
    const hay = Math.min(porCapa, resta), orden: (Hueco & { k: number; l: number; cx: number; cz: number })[] = [];
    resta -= hay;
    for (let l = 0; l < lineas; l++) {
      const cant = Math.floor(hay / lineas) + (l < hay % lineas ? 1 : 0), fila = Math.floor(l / m.est), est = l % m.est, xs = centros(cant, e.w, m.pw);
      // del centro hacia afuera; adelante y arriba primero
      xs.forEach((x, i) => orden.push({ cx: (i - (cant - 1) / 2) * celda.w, cz: ((m.filas - 1) / 2 - fila) * celda.d, x, y: ((m.est - 1 - est) * e.alto) / m.est + capa * m.hy, z: zs[fila], giro: (m.rot * Math.PI) / 2 + (largas && (i + capa) % 2 ? Math.PI : 0), k: Math.abs(i - (cant - 1) / 2) + (i > (cant - 1) / 2 ? 0.1 : 0) + (estanteria ? fila * 100 : 0), l }));
    }
    orden.sort((a, b) => a.k - b.k || a.l - b.l);
    huecos.push(...orden.map(({ x, y, z, giro }) => ({ x, y, z, giro }))); medios.push(...orden.map((o) => ({ x: o.cx, z: o.cz })));
  }
  return { huecos, estantes: m.est, base: Math.min(n, porCapa), aire, encima: m.encima, celda, centros: medios, ancho: e.w, fondo: e.d };
}
/** Dónde se apoya una pieza en su casillero: al medio, corrida lo justo para no salirse del cajón. `k` la achica un poco si invade a las de al lado. */
export function enCelda(r: Reparto, i: number, tam?: { x: number; z: number }): Hueco & { k: number } {
  const h = r.huecos[i], c = r.centros[i], cruz = Math.abs(Math.sin(h.giro)) > 0.5, w0 = tam ? (cruz ? tam.z : tam.x) : 0, d0 = tam ? (cruz ? tam.x : tam.z) : 0, k = clamp(Math.min(r.celda.w / (w0 || 1e-3), r.celda.d / (d0 || 1e-3)), 0.6, 1), w = w0 * k, d = d0 * k, mx = Math.max(0, (r.ancho - w) / 2), mz = Math.max(0, (r.fondo - d) / 2);
  return { x: clamp(c.x, -mx, mx), y: h.y, z: clamp(c.z, -mz, mz), giro: h.giro, k };
}

// ---------- geometría ----------
let azarMueble = () => 0.5;
function sembrar(id: string) {
  let s = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function pintar(g: G, c: string, k = 1): G {
  const n = g.attributes.position.count, a = new Float32Array(n * 3), q = new THREE.Color(c);
  for (let i = 0; i < n; i++) { a[i * 3] = q.r * k; a[i * 3 + 1] = q.g * k; a[i * 3 + 2] = q.b * k; }
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3));
}
/** Caja con los cantos matados: 44 triángulos, y las normales de las caras la hacen ver redondeada. */
function biselada(w: number, h: number, d: number, r: number): G {
  const m = [w / 2, h / 2, d / 2], pos: number[] = [], nor: number[] = [];
  // vértice de la esquina (sx, sy, sz) sobre la cara del eje e
  const v = (s: number[], e: number) => { const p = m.map((q, i) => s[i] * (i === e ? q : q - r)); pos.push(...p); nor.push(...[0, 1, 2].map((i) => (i === e ? s[i] : 0))); };
  const tri = (q: [number[], number][]) => {
    // se ordena para que mire hacia afuera
    const [a, b, c] = q.map(([s, e]) => V(...(m.map((k, i) => s[i] * (i === e ? k : k - r)) as [number, number, number])));
    const n = b.clone().sub(a).cross(c.clone().sub(a)), o = a.clone().add(b).add(c);
    (n.dot(o) > 0 ? q : [q[0], q[2], q[1]]).forEach(([s, e]) => v(s, e));
  };
  const signo = (e: number, a: number, f: number, b: number, g?: number, c?: number) => { const s = [0, 0, 0]; s[e] = a; s[f] = b; if (g !== undefined) s[g] = c!; return s; };
  for (let e = 0; e < 3; e++) for (const a of [-1, 1]) {
    const f = (e + 1) % 3, g = (e + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [signo(e, a, f, x, g, y), e] as [number[], number]);
    tri([q[0], q[1], q[2]]); tri([q[0], q[2], q[3]]);
    for (const b of [-1, 1]) { const s0 = signo(e, a, f, b, g, -1), s1 = signo(e, a, f, b, g, 1); tri([[s0, e], [s1, e], [s1, f]]); tri([[s0, e], [s1, f], [s0, f]]); }
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) tri([[[a, b, c], 0], [[a, b, c], 1], [[a, b, c], 2]]);
  const t = new THREE.BufferGeometry();
  t.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); t.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); t.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return t;
}
/** Caja con la veta a lo largo de `eje` y UV en metros (las maderas de la sala ya traen su `repeat`). */
function caja(w: number, h: number, d: number, x: number, y: number, z: number, o: { r?: number; c?: string; eje?: Eje } = {}): G {
  // una tabla más larga que la textura se arma con dos, a tope
  if (!o.c && w > 1.6) return mergeGeometries([-1, 1].map((s) => caja(w / 2, h, d, x + (s * w) / 4, y, z, o)))!;
  const r = Math.min(o.r ?? 0.005, w / 2.01, h / 2.01, d / 2.01);
  let g: G = r > 0.0005 ? biselada(w, h, d, r) : new THREE.BoxGeometry(w, h, d);
  if (g.index) g = g.toNonIndexed();
  g.translate(x, y, z);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, e = 'xyz'.indexOf(o.eje ?? 'x'), t = [w, h, d], c0 = [x - w / 2, y - h / 2, z - d / 2], a = azarMueble(), b = azarMueble();
  // el corte cae siempre dentro de la textura (1,7 x 0,85 m), así no se ve la costura
  const veta = (k: number, v: number, largo: number, q: number) => v - c0[k] + Math.max(0, largo - t[k]) * q;
  for (let i = 0; i < p.count; i++) {
    const nn = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], q = [p.getX(i), p.getY(i), p.getZ(i)];
    const cara = nn[0] > nn[1] && nn[0] > nn[2] ? 0 : nn[1] > nn[2] ? 1 : 2, u = cara === e ? (e + 1) % 3 : e;
    uv.setXY(i, veta(u, q[u], 1.7, a), veta(3 - cara - u, q[3 - cara - u], 0.85, b));
  }
  return o.c ? pintar(g, o.c) : g;
}
const cilindro = (r0: number, r1: number, h: number, x: number, y: number, z: number, lados = 12, c?: string): G => {
  const g = new THREE.CylinderGeometry(r0, r1, h, lados).toNonIndexed().translate(x, y, z);
  return c ? pintar(g, c) : g;
};
const barra = (a: THREE.Vector3, b: THREE.Vector3, r: number, lados = 6, abierta = false): G => {
  const d = b.clone().sub(a), l = d.length();
  return new THREE.CylinderGeometry(r, r, l, lados, 1, abierta).toNonIndexed().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l))).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
};
/** Oreja triangular que tapa el hueco entre el lateral y el frente inclinado. */
function cuna(g: number, x: number): G {
  const p = [[0, 0], [0.165, 0], [0.152, -0.072]], v: number[] = [], pon = (s: number, i: number) => v.push(x + (s * g) / 2, p[i][0], p[i][1]);
  for (const s of [-1, 1]) for (const i of s > 0 ? [0, 1, 2] : [0, 2, 1]) pon(s, i);
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; pon(1, i); pon(-1, i); pon(-1, j); pon(1, i); pon(-1, j); pon(1, j); }
  const b = new THREE.BufferGeometry();
  b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.computeVertexNormals();
  b.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: v.length / 3 }, (_, i) => [v[i * 3 + 2], v[i * 3 + 1]]).flat(), 2));
  return b;
}
/** Rectángulo que mira a +z y muestra un recorte del atlas (en fracciones, con v hacia abajo). */
type Recorte = [number, number, number, number];
function lamina(w: number, h: number, x: number, y: number, z: number, [u0, v0, u1, v1]: Recorte): G {
  const g = new THREE.PlaneGeometry(w, h).toNonIndexed().translate(x, y, z), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, mezcla(u0, u1, uv.getX(i)), 1 - mezcla(v1, v0, uv.getY(i)));
  return g;
}
/** Marco de cuatro listones alrededor de un hueco de w x h, mirando a +z. */
const marco = (w: number, h: number, t: number, f: number, x: number, y: number, z: number, o: { r?: number; c?: string } = {}): G[] => [
  caja(w + t * 2, t, f, x, y + (h + t) / 2, z, o), caja(w + t * 2, t, f, x, y - (h + t) / 2, z, o),
  caja(t, h, f, x - (w + t) / 2, y, z, { ...o, eje: 'y' }), caja(t, h, f, x + (w + t) / 2, y, z, { ...o, eje: 'y' })];

// ---------- lotes ----------
type NomLote = 'mueble' | 'madera' | 'metal' | 'pintado' | 'papel' | 'pano' | 'luz' | 'siluetas' | 'vidrio';
class Taller {
  private pedidos = new Map<NomLote, { fijos: G[]; mov: G[] }>();
  readonly lotes = new Map<NomLote, THREE.BatchedMesh>();
  private de(l: NomLote) { let p = this.pedidos.get(l); if (!p) this.pedidos.set(l, (p = { fijos: [], mov: [] })); return p; }
  private juntar(l: NomLote, gs: G[]): G {
    const color = l === 'pintado' || l === 'luz';
    const limpias = gs.map((g0) => {
      const g = g0.index ? g0.toNonIndexed() : g0;
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', ...(color ? ['color'] : [])].includes(a)) g.deleteAttribute(a);
      if (color && !g.attributes.color) pintar(g, '#ffffff');
      return g;
    });
    const r = mergeGeometries(limpias)!;
    limpias.forEach((g) => g.dispose());
    return r;
  }
  fijo(l: NomLote, ...gs: G[]) { this.de(l).fijos.push(...gs); }
  /** Parte que se mueve entera. Devuelve su número dentro del lote. */
  movil(l: NomLote, ...gs: G[]): number { return this.de(l).mov.push(this.juntar(l, gs)) - 1; }
  armar(mats: Partial<Record<NomLote, THREE.Material>>, grupo: THREE.Group, esfera: THREE.Sphere) {
    for (const [l, p] of this.pedidos) {
      const gs = p.fijos.length ? [...p.mov, this.juntar(l, p.fijos)] : p.mov;
      const b = new THREE.BatchedMesh(gs.length, gs.reduce((t, g) => t + g.attributes.position.count, 0), 0, mats[l]!);
      for (const g of gs) { b.addInstance(b.addGeometry(g)); g.dispose(); }
      const claro = l === 'vidrio' || l === 'siluetas';
      b.perObjectFrustumCulled = false; b.sortObjects = l === 'vidrio';
      b.boundingSphere = esfera.clone();
      b.castShadow = l === 'mueble' || l === 'madera' || l === 'pintado'; b.receiveShadow = !claro && l !== 'luz';
      b.renderOrder = l === 'siluetas' ? 1 : l === 'vidrio' ? 3 : 0;
      b.name = l; grupo.add(b); this.lotes.set(l, b);
    }
    this.pedidos.clear();
  }
  mover(l: NomLote, i: number, m: THREE.Matrix4) { this.lotes.get(l)!.setMatrixAt(i, m); }
  tinta(l: NomLote, i: number, c: THREE.Color) { this.lotes.get(l)!.setColorAt(i, c); }
  ver(l: NomLote, i: number, si: boolean) { this.lotes.get(l)!.setVisibleAt(i, si); }
  soltar() { for (const b of this.lotes.values()) b.dispose(); }
}

// ---------- papeles: rótulos, cartel y etiquetas en un solo atlas ----------
const AW = 1536, FR = 7, AH = 256 + FR * 122 + 134, RW = 508, RH = 118; // hasta 21 rótulos por mueble
const ETIQUETAS = ['Parciales 2011', 'No tocar', 'Sueltos', 'Apuntes viejos', '¿De quién es?', 'Moldes', 'Láminas', 'Repuestos', 'Tizas', 'Actas', 'Frágil', 'Varios'];
const lienzo = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const recorte = (x: number, y: number, w: number, h: number): Recorte => [(x + 1.5) / AW, (y + 1.5) / AH, (x + w - 1.5) / AW, (y + h - 1.5) / AH];
const recRotulo = (i: number) => recorte((i % 3) * 514, 256 + Math.floor(i / 3) * 122, RW, RH);
const recCartel = recorte(0, 0, AW, 250);
const recEtiqueta = (i: number) => recorte((i % 6) * 256, AH - 132 + (Math.floor(i / 6) % 2) * 66, 250, 60);

function atlas(def: DefMueble, estilo: EstiloSala, chapa: boolean): THREE.Texture {
  const [c, x] = lienzo(AW, AH), rnd = sembrar(def.id + 'papel');
  x.textAlign = 'center'; x.textBaseline = 'middle';
  // cartel
  const fondo = chapa ? '#f3f3ea' : estilo.acento, tinta = chapa ? estilo.acento : '#f9edcf';
  x.fillStyle = fondo; x.fillRect(0, 0, AW, 250);
  const luz = x.createLinearGradient(0, 0, 0, 250); luz.addColorStop(0, 'rgba(255,255,255,.12)'); luz.addColorStop(0.5, 'rgba(255,255,255,0)'); luz.addColorStop(1, 'rgba(0,0,0,.14)');
  x.fillStyle = luz; x.fillRect(0, 0, AW, 250);
  x.strokeStyle = tinta; x.lineWidth = 7; x.strokeRect(17, 17, AW - 34, 216); x.lineWidth = 2.5; x.strokeRect(29, 29, AW - 58, 192);
  let t = 158;
  const letra = () => { x.font = `750 ${t}px Archivo, sans-serif`; x.letterSpacing = t * 0.01 + 'px'; };
  for (letra(); x.measureText(def.cartel).width > AW - 150 && t > 40; letra()) t -= 4;
  x.fillStyle = tinta; x.fillText(def.cartel, AW / 2, 133);
  x.letterSpacing = '0px';
  for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(60,40,24,${rnd() * 0.1})`; x.fillRect(rnd() * AW, rnd() * 250, 1 + rnd() * 5, 1 + rnd() * 2); }
  // rótulos impresos
  for (let i = 0; i < FR * 3; i++) {
    const texto = def.lugares[i]?.rotulo ?? '', x0 = (i % 3) * 514, y0 = 256 + Math.floor(i / 3) * 122;
    x.save(); x.beginPath(); x.rect(x0, y0, RW, RH); x.clip();
    x.fillStyle = texto ? '#f8edd1' : '#e2d3b0'; x.fillRect(x0, y0, RW, RH);
    const g = x.createLinearGradient(0, y0, 0, y0 + RH); g.addColorStop(0, 'rgba(110,72,28,.26)'); g.addColorStop(0.2, 'rgba(120,80,30,0)'); g.addColorStop(1, 'rgba(120,80,30,.1)');
    x.fillStyle = g; x.fillRect(x0, y0, RW, RH);
    x.strokeStyle = 'rgba(168,60,44,.5)'; x.lineWidth = 2.5; x.strokeRect(x0 + 9, y0 + 9, RW - 18, RH - 18);
    const mide = (l: string[]) => { let q = l.length > 1 ? 47 : 66; do { x.font = `680 ${q}px Archivo, sans-serif`; q--; } while (q > 14 && Math.max(...l.map((s) => x.measureText(s).width)) > RW - 44); return q + 1; };
    // en una línea si la letra queda grande; si no, se corta donde queden más parejas
    let lineas = [texto], q = mide(lineas);
    if (q < 52) for (let k = texto.indexOf(' '); k > 0; k = texto.indexOf(' ', k + 1)) { const dos = [texto.slice(0, k), texto.slice(k + 1)], q2 = mide(dos); if (q2 > q || (q2 === q && lineas.length > 1 && Math.abs(dos[0].length - dos[1].length) < Math.abs(lineas[0].length - lineas[1].length))) { lineas = dos; q = q2; } }
    mide(lineas); x.fillStyle = '#35261c';
    lineas.forEach((l, k) => x.fillText(l, x0 + RW / 2, y0 + RH / 2 + 5 + (k - (lineas.length - 1) / 2) * q * 0.98));
    x.restore();
  }
  // etiquetas a mano para las cajas de arriba
  for (let i = 0; i < 12; i++) {
    const x0 = (i % 6) * 256, y0 = AH - 132 + Math.floor(i / 6) * 66;
    x.fillStyle = ['#fbf6e6', '#ffe58c', '#f3ecd9'][i % 3]; x.fillRect(x0, y0, 250, 60);
    x.fillStyle = '#4a3a34'; x.font = '37px "Patrick Hand", "Segoe Print", cursive'; x.fillText(ETIQUETAS[i], x0 + 125, y0 + 32, 236);
  }
  return aTextura(c);
}

// ---------- siluetas hundidas ----------
const CEL = 256, MARGEN = 0.09, FS = 5;
/** La única pieza que acepta el lugar (o el par), si es una sola: entonces el hueco tiene su forma. */
function unica(d: DefLugar): G | null { const ids = PIEZAS.filter((p) => acepta(p, d)); return ids.length && ids.every((p) => p.nombre === ids[0].nombre) ? MODELOS.get(ids[0].id) ?? null : null; }
function atlasSiluetas(formas: (G | null)[], medidas: ({ w: number; d: number } | undefined)[]): THREE.Texture {
  const [c, x] = lienzo(CEL * 4, CEL * FS), util = CEL * (1 - 2 * MARGEN);
  formas.forEach((g, i) => {
    const [m, k] = lienzo(CEL, CEL);
    k.fillStyle = k.strokeStyle = '#000'; k.beginPath();
    if (g) {
      const b = g.boundingBox!, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
      const px = (j: number) => CEL * MARGEN + ((p.getX(j) - b.min.x) / (b.max.x - b.min.x)) * util, pz = (j: number) => CEL * MARGEN + ((p.getZ(j) - b.min.z) / (b.max.z - b.min.z)) * util;
      for (let q = 0; q < n; q += 3) {
        const [a, d, e] = [0, 1, 2].map((o) => (ix ? ix.getX(q + o) : q + o)), [ax, ay, dx, dy, ex, ey] = [px(a), pz(a), px(d), pz(d), px(e), pz(e)];
        k.moveTo(ax, ay);
        // todas con el mismo sentido, así la unión no se agujerea
        if ((dx - ax) * (ey - ay) - (dy - ay) * (ex - ax) > 0) { k.lineTo(dx, dy); k.lineTo(ex, ey); } else { k.lineTo(ex, ey); k.lineTo(dx, dy); }
        k.closePath();
      }
      k.fill(); k.lineWidth = 5; k.lineJoin = 'round'; k.stroke();
    } else {
      // acá van piezas distintas: una bandeja con divisiones parejas, que no dice cuál va en cada lado
      const { w, d } = medidas[i] ?? { w: 1, d: 1 }, r = Math.min(0.016, 0.2 * Math.min(w, d));
      k.save(); k.translate(CEL * MARGEN, CEL * MARGEN); k.scale(util / w, util / d); k.roundRect(0, 0, w, d, r); k.restore(); k.fill();
    }
    const tenir = (color: string) => { const [t, y] = lienzo(CEL, CEL); y.drawImage(m, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = color; y.fillRect(0, 0, CEL, CEL); return t; };
    const [f, y] = lienzo(CEL, CEL);
    y.drawImage(tenir('rgba(24,10,6,1)'), 0, 0);
    // sombra interior: el borde de arriba oscurece hacia adentro
    const [inv, z] = lienzo(CEL, CEL); z.fillStyle = '#000'; z.fillRect(0, 0, CEL, CEL); z.globalCompositeOperation = 'destination-out'; z.drawImage(m, 4, 7);
    y.globalCompositeOperation = 'source-in'; y.fillStyle = `rgba(24,10,6,${g ? 0.36 : 0.24})`; y.fillRect(0, 0, CEL, CEL);
    y.globalCompositeOperation = 'source-atop'; y.filter = 'blur(5px)'; y.globalAlpha = 0.62; y.drawImage(inv, 0, 0); y.filter = 'none'; y.globalAlpha = 1;
    const cx = (i % 4) * CEL, cy = Math.floor(i / 4) * CEL;
    // filo claro abajo, como el canto del paño
    const [r, u] = lienzo(CEL, CEL); u.drawImage(tenir('rgba(255,240,214,.3)'), 1.5, 3.5); u.globalCompositeOperation = 'destination-out'; u.drawImage(m, 0, 0);
    x.drawImage(r, cx, cy); x.drawImage(f, cx, cy);
  });
  return aTextura(c);
}
/** Lo que separa un casillero de otro, en metros. */
const AIRE = 0.012;
function siluetas(i: number, rep: Reparto, forma: G | null, w: number, y: number): G[] {
  const uv: Recorte = [(i % 4) / 4, Math.floor(i / 4) / FS, ((i % 4) + 1) / 4, (Math.floor(i / 4) + 1) / FS], k = 1 / (1 - 2 * MARGEN);
  const s = forma?.boundingBox?.getSize(V(0, 0, 0));
  return rep.huecos.slice(0, rep.base).map((h, j) => {
    if (!s) return lamina((rep.celda.w - AIRE) * k, (rep.celda.d - AIRE) * k, 0, 0, 0, uv).rotateX(-Math.PI / 2).translate(rep.centros[j].x, h.y + y, rep.centros[j].z);
    return lamina(Math.min(s.x * ESCALA * k, w * k), s.z * ESCALA * k, 0, 0, 0, uv).rotateX(-Math.PI / 2).rotateY(h.giro).translate(h.x, h.y + y, h.z);
  });
}

// ---------- texturas chicas ----------
function texPano(): THREE.Texture {
  const [c, x] = lienzo(128, 128), rnd = sembrar('paño');
  x.fillStyle = '#e9e9e9'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 2600; i++) { const v = rnd() > 0.5 ? 255 : 150; x.strokeStyle = `rgba(${v},${v},${v},.22)`; const a = rnd() * 128, b = rnd() * 128, g = rnd() * 6.3; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(g) * 4, b + Math.sin(g) * 4); x.stroke(); }
  const t = aTextura(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 2.5);
  return t;
}
/** Vidrio: el alfa hace de esmerilado, más cargado en los bordes. */
function texVidrio(helado: boolean): THREE.Texture {
  const S = 256, [c, x] = lienzo(S, S), rnd = sembrar('vidrio');
  x.fillStyle = helado ? 'rgba(226,240,242,.34)' : 'rgba(235,240,232,.07)'; x.fillRect(0, 0, S, S);
  if (helado) {
    for (const [x0, y0, x1, y1] of [[0, 0, 70, 0], [S, 0, S - 70, 0], [0, 0, 0, 60], [0, S, 0, S - 90]]) { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(240,249,250,.5)'); g.addColorStop(1, 'rgba(240,249,250,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S); }
    for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * 0.13})`; x.fillRect(rnd() * S, rnd() * S, 1.6, 1.6); }
  }
  x.save(); x.transform(1, 0, -0.55, 1, 60, 0);
  for (const [a, w, o] of [[60, 34, 0.13], [106, 10, 0.1], [214, 20, 0.07]]) { x.fillStyle = `rgba(255,255,255,${o})`; x.fillRect(a, 0, w, S); }
  x.restore();
  return aTextura(c);
}

// ---------- adornos de arriba ----------
const LOMOS = ['#8c3f33', '#3f5d53', '#b98a3c', '#465a78', '#d5c29a', '#6b4a5c', '#39443f', '#a5633d'], CARTON = ['#b98f5e', '#a97f50', '#c7a273', '#8f9a86'];
function frasco(T: Taller, x: number, y: number, z: number, r: number, h: number, rnd: () => number) {
  const liquido = ['#d8b45c', '#c9a24a', '#a9b98a', '#cfa777'][Math.floor(rnd() * 4)];
  T.fijo('pintado', cilindro(r * 0.86, r * 0.86, h * 0.66, x, y + h * 0.36, z, 14, liquido), cilindro(r * 0.8, r * 0.8, h * 0.13, x, y + h * 0.94, z, 14, rnd() > 0.5 ? '#3a2f2a' : '#8a6b3c'));
  T.fijo('vidrio', manga(r * 0.72, r, h * 0.1, x, y + h * 0.83, z), manga(r, r, h * 0.775, x, y + h * 0.3925, z));
  // la etiqueta sigue la curva del vidrio
  const [u0, v0, u1, v1] = recEtiqueta(Math.floor(rnd() * 12)), e = new THREE.CylinderGeometry(r + 0.0015, r + 0.0015, r * 0.62, 7, 1, true, -0.62, 1.24).toNonIndexed().translate(x, y + h * 0.42, z), uv = e.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, mezcla(u0, u1, uv.getX(i)), 1 - mezcla(v1, v0, uv.getY(i)));
  T.fijo('papel', e);
}
/** Pared de vidrio sin base ni tapa: la base caería justo sobre el estante y titilaría. */
const manga = (r0: number, r1: number, h: number, x: number, y: number, z: number): G => aVidrio(new THREE.CylinderGeometry(r0, r1, h, 14, 1, true).toNonIndexed().translate(x, y, z));
function aVidrio(g: G): G { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.86 + uv.getX(i) * 0.01, 0.5); return g; }
function cajaArchivo(T: Taller, x: number, y: number, z: number, w: number, h: number, d: number, rnd: () => number) {
  const c = CARTON[Math.floor(rnd() * CARTON.length)], g = (rnd() - 0.5) * 0.07;
  const gira = (q: G) => q.rotateY(g).translate(x, y, z);
  T.fijo('pintado', gira(caja(w, h * 0.8, d, 0, h * 0.4, 0, { c, r: 0.004 })), gira(caja(w + 0.012, h * 0.24, d + 0.012, 0, h * 0.88, 0, { c: new THREE.Color(c).multiplyScalar(0.86).getStyle(), r: 0.004 })), gira(caja(0.07, 0.022, 0.004, 0, h * 0.62, d / 2 + 0.001, { c: '#2c2019', r: 0.002 })));
  T.fijo('papel', gira(lamina(Math.min(w * 0.72, 0.2), Math.min(w * 0.72, 0.2) * 0.24, 0, h * 0.32, d / 2 + 0.003, recEtiqueta(Math.floor(rnd() * 12)))));
}
/** Llena un tramo de estante con cajas, carpetas y frascos hasta que no entra nada más. */
function llenar(T: Taller, x0: number, x1: number, y: number, z: number, alto: number, prof: number, rnd: () => number, hay = 'cajas carpetas frascos') {
  const tipos = hay.split(' ');
  let x = x0 + 0.015, ant = '';
  while (x1 - x > 0.09) {
    const libre = x1 - x, op = tipos.filter((t) => t !== ant || tipos.length === 1), t = libre < 0.27 ? (tipos.includes('carpetas') ? 'carpetas' : tipos[0]) : op[Math.floor(rnd() * op.length)];
    ant = t;
    if (t === 'cajas') {
      const w = Math.min(libre - 0.01, 0.27 + rnd() * 0.1), h = Math.min(alto * 0.86, 0.23 + rnd() * 0.06), d = Math.min(prof * 0.9, 0.3);
      cajaArchivo(T, x + w / 2, y, z, w, h, d, rnd);
      x += w + 0.022;
    } else if (t === 'carpetas') {
      const c0 = Math.floor(rnd() * LOMOS.length), n = 4 + Math.floor(rnd() * 5), alto0 = 0.23 + rnd() * 0.05;
      for (let i = 0; i < n && x1 - x > 0.05; i++) {
        const w = 0.026 + rnd() * 0.022, h = Math.min(alto * 0.92, alto0 + (rnd() - 0.5) * 0.045), d = Math.min(prof * 0.85, 0.2 + rnd() * 0.05), c = LOMOS[(c0 + (rnd() > 0.55 ? i : 0)) % LOMOS.length], inc = i === n - 1 && x1 - x > 0.14 ? 0.17 : 0;
        const pone = (g: G) => g.rotateZ(inc).translate(x + w / 2 + (inc ? h * 0.17 : 0), y + (w / 2) * Math.sin(inc), z + prof / 2 - d / 2 - 0.03);
        T.fijo('pintado', pone(caja(w, h, d, 0, h / 2, 0, { c, r: 0.004 })), pone(caja(w * 0.7, h * 0.2, 0.002, 0, h * 0.7, d / 2 + 0.001, { c: '#f1e6c8', r: 0 })));
        x += w + 0.002 + (inc ? h * 0.18 : 0);
      }
      x += 0.02;
    } else {
      const n = 1 + Math.floor(rnd() * 3);
      for (let i = 0; i < n && x1 - x > 0.13; i++) { const r = 0.042 + rnd() * 0.022, h = Math.min(alto * 0.85, 0.15 + rnd() * 0.1); frasco(T, x + r, y, z + 0.02 + (rnd() - 0.5) * 0.05, r, h, rnd); x += r * 2 + 0.02; }
      x += 0.015;
    }
  }
}
/** Cartel al centro y, a los costados, más cosas guardadas. */
function corona(o: Obra, y: number, z: number, zc: number, prof: number, lote: 'mueble' | 'pintado', hay: string, c?: string) {
  // las cajoneras de cuatro filas llegan casi a los estantes de la pared: arriba va algo más bajo
  const w = anchoCartel(o.ancho) + 0.1, libre = y > 2 && o.def.tipo === 'cajonera' ? 0.175 : 0.34;
  for (const s of [-1, 1]) { const a = s * (w / 2), b = s * (o.ancho / 2 - 0.03); llenar(o.T, Math.min(a, b), Math.max(a, b), y, zc, libre, prof, o.rnd, hay); }
  return y + cartel(o.T, o.ancho, y, z, lote, c);
}
const anchoCartel = (ancho: number) => Math.min(ancho * 0.64, 1.7);
function cartel(T: Taller, ancho: number, y: number, z: number, lote: 'mueble' | 'pintado', c?: string) {
  const w = anchoCartel(ancho), h = (w * 250) / AW, inc = (g: G) => g.rotateX(0.07).translate(0, y + h / 2 + 0.03, z);
  T.fijo(lote, ...marco(w, h, 0.024, 0.032, 0, 0, 0, { c, r: 0.007 }).map(inc), inc(caja(w, h, 0.012, 0, 0, -0.004, { c, r: 0 })));
  T.fijo('papel', inc(lamina(w, h, 0, 0, 0.007, recCartel)));
  T.fijo('metal', ...[-1, 1].flatMap((s) => [inc(barra(V(s * w * 0.4, -h / 2 - 0.06, -0.022), V(s * w * 0.4, h / 2, -0.022), 0.008))]));
  return h + 0.06;
}
function geoSello(): G[] {
  const cera = '#3f8a45', r = 0.043;
  const borde = new THREE.TorusGeometry(r * 0.92, r * 0.2, 5, 14).toNonIndexed(), p = borde.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 1 + 0.05 * Math.sin(a * 5) + 0.04 * Math.sin(a * 3 + 1); p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
  return [pintar(new THREE.CylinderGeometry(r, r, 0.01, 14).rotateX(Math.PI / 2).toNonIndexed(), cera, 1.05), pintar(borde, cera, 0.9),
    caja(0.011, 0.024, 0.006, 0, 0, 0, { c: '#fff6df', r: 0 }).rotateZ(0.8).translate(-0.013, -0.004, 0.007), caja(0.011, 0.045, 0.006, 0, 0, 0, { c: '#fff6df', r: 0 }).rotateZ(-0.66).translate(0.008, 0.004, 0.007)];
}

// ---------- lugar ----------
const FIELTROS = ['#a8483c', '#c08a35', '#4f7d63', '#4a6a94', '#865580', '#6d7a3c'], TERCIOPELO = '#7a2f38';
const invisible = { visible: false } as const;
const quieto = (r: Resorte) => Math.abs(r.x - r.obj) < 2e-4 && Math.abs(r.v) < 2e-3;
const _m = new THREE.Matrix4(), _q = new THREE.Matrix4(), _c = new THREE.Color();

class Casillero implements Lugar {
  readonly nodo = new THREE.Object3D();
  readonly blancos: THREE.Object3D[] = [];
  readonly contorno: THREE.Object3D[] = [];
  /** 0 cerrado, 1 abierto */
  readonly a: Resorte;
  readonly brinco = new Resorte(0, 520, 14);
  readonly ladeo = new Resorte(0, 1300, 11);
  /** 0: el sello está en el aire; 1: pegado */
  readonly sello = new Resorte(0, 380, 22);
  sellado = false;
  pegado = false;
  private mirado = false;
  private brillo = 0;
  private pulso = 0;
  private tono = 0;
  /** segundos desde que se abrió, para el titileo del tubo */
  reloj = 9;
  luz = 0;
  despierto = true;
  /** Junta piezas distintas: se apoyan al medio de su casillero. */
  mezcla = false;
  /** Aplica la posición actual a las instancias. */
  poner: (l: Casillero) => void = () => {};
  colorear: (l: Casillero, c: THREE.Color) => void = () => {};

  constructor(readonly def: DefLugar, readonly indice: number, readonly mueble: Mueble, readonly cupo: number, private rep: Reparto, private piso: number, private pie: THREE.Vector3, peso: number) {
    this.a = new Resorte(0, peso, Math.sqrt(peso) * 0.95);
  }
  get abierto() { return this.a.obj === 1; }
  hueco(i: number, tam?: { x: number; z: number }) { const h = this.rep.huecos, j = ((Math.floor(i) % h.length) + h.length) % h.length || 0, k = this.mezcla ? enCelda(this.rep, j, tam) : { ...h[j], k: 1 }; return { ...k, y: k.y + this.piso }; }
  frente() { this.mueble.grupo.updateWorldMatrix(true, false); return this.mueble.grupo.localToWorld(this.pie.clone()); }
  abrir() { if (this.abierto) return; this.a.obj = 1; this.reloj = 0; this.despierto = true; }
  cerrar() { if (!this.abierto) return; this.a.obj = 0; this.despierto = true; }
  sellar(si: boolean) {
    if (si === this.sellado) return;
    this.sellado = si; this.despierto = true;
    if (si) { this.a.obj = 0; this.sello.fijar(0); this.pegado = false; } else this.sello.obj = 0;
  }
  mirar(si: boolean) { if (si !== this.mirado) { this.mirado = si; this.despierto = true; } }
  sacudir(como: 'bien' | 'mal') {
    this.despierto = true; this.pulso = 1; this.tono = como === 'bien' ? 1 : -1;
    if (como === 'bien') this.brinco.v = -0.5; else this.ladeo.v = 0.85;
  }
  paso(dt: number) {
    if (!this.despierto) return;
    const n = Math.min(12, Math.max(1, Math.ceil(dt * 120))), h = Math.min(dt, 0.1) / n;
    for (let i = 0; i < n; i++) {
      const a = this.a;
      a.paso(h); this.brinco.paso(h); this.ladeo.paso(h);
      // topes: rebota corto y sacude un poco lo de adentro
      if (a.x > 1 && a.v > 0) { if (a.v > 0.6) this.brinco.v -= Math.min(0.12, a.v * 0.03); a.x = 1; a.v *= -0.3; }
      if (a.x < 0 && a.v < 0) { if (a.v < -0.6) this.brinco.v += Math.min(0.1, -a.v * 0.025); a.x = 0; a.v *= -0.22; }
      if (this.sellado && a.x < 0.02) {
        this.sello.obj = 1; this.sello.paso(h);
        if (!this.pegado && this.sello.x >= 1) { this.pegado = true; this.pulso = 1; this.tono = 1; this.brinco.v = -0.22; }
      } else if (!this.sellado) this.sello.paso(h);
    }
    this.reloj += dt;
    const t = this.reloj, prende = this.a.x > 0.04 && (t > 0.42 || (t > 0.09 && t < 0.15) || (t > 0.24 && t < 0.33));
    this.luz += ((prende ? 1 : 0) - this.luz) * Math.min(1, dt * (prende ? 40 : 14));
    this.brillo += ((this.mirado ? 1 : 0) - this.brillo) * Math.min(1, dt * 14);
    this.pulso = Math.max(0, this.pulso - dt * 2.4);
    // al terminar todo se fija y no vuelve a gastar hasta el próximo cambio
    if (quieto(this.a) && quieto(this.brinco) && quieto(this.ladeo) && quieto(this.sello) && this.pulso === 0 && Math.abs(this.brillo - +this.mirado) < 0.004 && Math.abs(this.luz - +prende) < 0.004 && t > 0.6) {
      this.despierto = false; for (const r of [this.a, this.brinco, this.ladeo, this.sello]) r.fijar(r.obj);
      this.brillo = +this.mirado; this.luz = +prende;
    }
    this.poner(this);
    const b = this.brillo, p = this.pulso * this.pulso;
    _c.setRGB(1 + b * 0.75, 1 + b * 0.62, 1 + b * 0.3);
    if (p) _c.lerp(this.tono > 0 ? BIEN : MAL, p * 0.8);
    this.colorear(this, _c);
  }
}
const BIEN = new THREE.Color(1.15, 1.9, 1.05), MAL = new THREE.Color(2, 0.62, 0.5);

// ---------- mueble ----------
interface Obra { T: Taller; def: DefMueble; cargas: Carga[]; mueble: Mueble; grupo: THREE.Group; ancho: number; rnd: () => number; lugares: Casillero[]; blanco: THREE.Material; adentro: THREE.Material; formas: (G | null)[]; celdas: Reparto['celda'][]; alListo: (() => void)[] }

function blanco(o: Obra, l: Casillero, padre: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, parte: 'frente' | 'adentro' = 'frente') {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), parte === 'adentro' ? o.adentro : o.blanco);
  m.position.set(x, y, z); m.userData.lugar = l; m.userData.parte = parte; padre.add(m); l.blancos.push(m);
  return m;
}
/** Copia sin material de una parte del frente: con ella se dibuja el contorno. */
function silueta(o: Obra, l: Casillero, padre: THREE.Object3D, ...gs: G[]) {
  const limpias = gs.map((g0) => { const g = g0.index ? g0.toNonIndexed() : g0.clone(); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); return g; }), m = new THREE.Mesh(mergeGeometries(limpias)!, o.blanco);
  limpias.forEach((g) => g.dispose()); padre.add(m); l.contorno.push(m);
}
/** Sello: llega desde el aire, grande, y se achica al pegar. En un cajón viaja con el frente; con hojas, se ve solo cerrado. */
function moverSello(T: Taller, l: Casillero, id: number, base: THREE.Matrix4, x: number, y: number, z: number, viaja = false) {
  const s = l.sello.x, junto = l.a.x < 0.02 || (viaja && l.pegado), si = junto && (l.sellado || s > 0.03);
  T.ver('pintado', id, si);
  if (!si) return;
  const k = l.sellado ? 1 + (1 - s) * 1.7 : Math.max(0.01, s);
  _q.makeRotationZ(-0.16 + (1 - s) * 0.5).scale(V(k, k, clamp(2 - k, 0.6, 1.4))).setPosition(x, y, z + (l.sellado ? Math.max(0, 1 - s) * 0.3 : 0));
  T.mover('pintado', id, _q.premultiply(base));
}

function cajonera(o: Obra): number {
  const { T, def, ancho, rnd } = o, { col, fila, fondo, zocalo } = MEDIDAS.cajonera, F = fondo / 2 - 0.022, H = def.filas * fila, tope = zocalo + H;
  // cuerpo
  T.fijo('mueble', caja(ancho - 0.05, zocalo, 0.7, 0, zocalo / 2, -0.03), caja(ancho + 0.04, 0.036, 0.83, 0, tope + 0.018, 0.008, { r: 0.01 }), caja(ancho + 0.012, 0.014, 0.8, 0, tope - 0.006, 0.004));
  for (const s of [-1, 1]) T.fijo('mueble', caja(0.028, H + 0.02, 0.775, s * (ancho / 2 - 0.014), zocalo + H / 2 - 0.01, -0.007, { eje: 'y' }));
  for (let c = 1; c < def.columnas; c++) T.fijo('mueble', caja(0.028, H, 0.76, (c - def.columnas / 2) * col, zocalo + H / 2, 0.001, { eje: 'y', r: 0.003 }));
  T.fijo('pintado', caja(ancho - 0.04, H, 0.008, 0, zocalo + H / 2, -fondo / 2 + 0.012, { c: '#1c120c', r: 0 }));
  for (let f = 0; f <= def.filas; f++) {
    const y = zocalo + f * fila;
    if (f) T.fijo('mueble', caja(ancho - 0.05, 0.048, 0.02, 0, y - 0.026, F - 0.007, { r: 0.003 }));
    T.fijo('pintado', caja(ancho - 0.05, 0.006, 0.72, 0, y, -0.02, { c: '#2a1a11', r: 0 }));
  }
  // alzada con guardado viejo
  const y0 = tope + 0.036, zA = -0.215, pA = 0.34, hA = 0.385;
  for (let c = 0; c <= def.columnas; c++) T.fijo('mueble', caja(0.024, hA * 2, pA, (c - def.columnas / 2) * (col - 0.02), y0 + hA, zA, { eje: 'y' }));
  T.fijo('mueble', caja(ancho - 0.05, hA * 2, 0.012, 0, y0 + hA, -0.382, { r: 0 }), caja(ancho, 0.028, pA + 0.05, 0, y0 + hA * 2 + 0.01, zA + 0.012, { r: 0.008 }), caja(ancho - 0.03, 0.03, 0.018, 0, y0 + hA * 2 - 0.018, zA + pA / 2 + 0.004));
  // con miniatura, la primera columna queda sin estante ni cajas: es su vitrina, a la altura de los ojos
  const nicho = def.pedazo ? 1 : 0, xA = (c: number) => (c + 0.5 - def.columnas / 2) * (col - 0.02);
  T.fijo('mueble', caja((def.columnas - nicho) * (col - 0.02), 0.02, pA - 0.01, (xA(nicho) + xA(def.columnas - 1)) / 2, y0 + hA, zA, { r: 0.003 }));
  if (nicho) o.grupo.userData.repisa = { x: xA(0), y: y0, z: -0.08, w: 0.8, h: 0.72, d: 0.54 };
  for (let c = nicho; c < def.columnas; c++) for (let f = 0; f < 2; f++) { const x = xA(c); llenar(T, x - col / 2 + 0.03, x + col / 2 - 0.03, y0 + f * (hA + 0.01), zA, hA - 0.04, pA - 0.02, rnd); }
  const yC = y0 + hA * 2 + 0.024, alto = corona(o, yC, zA + pA / 2 + 0.01, zA, pA, 'mueble', 'cajas');

  // cajones
  const w = 0.888, prof = 0.735, hf = 0.27, piso = 0.022;
  for (let i = 0; i < def.columnas * def.filas; i++) {
    const c = i % def.columnas, f = Math.floor(i / def.columnas), x = (c + 0.5 - def.columnas / 2) * col, y = zocalo + (def.filas - 1 - f) * fila, d = def.lugares[i];
    const caj = T.movil('madera', ...[-1, 1].map((s) => caja(0.014, 0.17, prof, s * (w / 2 - 0.007), 0.092, 0, { eje: 'z', r: 0.003 })), caja(w - 0.02, 0.17, 0.014, 0, 0.092, -prof / 2 + 0.007, { r: 0.003 }), caja(w - 0.02, 0.09, 0.012, 0, 0.052, prof / 2 - 0.004, { r: 0.003 }), caja(w - 0.02, 0.008, prof - 0.01, 0, 0.011, 0, { eje: 'z', r: 0 }));
    // frente: gira desde abajo y se asoma hacia quien mira
    const lw = 0.41, lh = (lw * RH) / RW, yr = 0.166;
    const fre = T.movil('madera', caja(col - 0.031, hf, 0.02, 0, hf / 2, 0.01, { r: 0.006 }), caja(col - 0.1, hf - 0.06, 0.009, 0, hf / 2, 0.021, { r: 0.004 }), ...[-1, 1].map((s) => cuna(0.008, s * (w / 2 - 0.02))));
    const asa = new THREE.SphereGeometry(0.046, 12, 4, 0, Math.PI, 0, Math.PI / 2).toNonIndexed().scale(1.15, 0.72, 0.78).translate(0, 0.045, 0.025), bulto = [caja(col - 0.031, hf, 0.024, 0, hf / 2, 0.012), asa.clone()];
    const met = T.movil('metal', ...marco(lw, lh, 0.009, 0.01, 0, yr, 0.028, { r: 0 }), asa, caja(0.118, 0.008, 0.005, 0, 0.082, 0.027, { r: 0 }));
    const pap = T.movil('papel', lamina(lw, lh, 0, yr, 0.0272, recRotulo(i)));
    const base = new THREE.Matrix4(), mf = new THREE.Matrix4(), euler = new THREE.Euler(), pone = (a: number, bx: number, by: number) => {
      base.makeRotationFromEuler(euler.set(a * 0.05, 0, 0)).setPosition(x + bx, y + by, a * 0.62);
      mf.makeRotationX(a * 0.42).setPosition(0, 0.005, F).premultiply(base);
      T.mover('madera', caj, base); T.mover('madera', fre, mf); T.mover('metal', met, mf); T.mover('papel', pap, mf);
    };
    if (!d) { o.alListo.push(() => { pone(0, 0, 0); T.tinta('papel', pap, _c.set('#d8d0c0')); }); continue; }
    const carga = o.cargas[i] ?? { cupo: 4, tam: { w: 0.2, h: 0.1, d: 0.2 } }, rep = repartir(carga, { w: w - 0.034, d: prof - 0.05, alto: 0.24, estantes: [1, 1], grosor: 0 }), g = rep.encima < 0.25 ? o.formas[i] : (o.formas[i] = null);
    const pan = T.movil('pano', caja(w - 0.03, 0.006, prof - 0.02, 0, piso - 0.004, 0, { r: 0 })), sil = T.movil('siluetas', ...siluetas(i, rep, g, w, piso + 0.0008)), sel = T.movil('pintado', ...geoSello());
    const l = new Casillero(d, i, o.mueble, carga.cupo, rep, piso, V(x, 0, fondo / 2 + 0.95), 62); l.mezcla = !g; if (!g) o.celdas[i] = rep.celda;
    // `tabla` se inclina con el frente
    const movil = new THREE.Group(), tabla = new THREE.Group(); o.grupo.add(movil, l.nodo); movil.add(tabla); tabla.position.set(0, 0.005, F);
    const bCel = blanco(o, l, o.grupo, col, fila, 0.05, x, y + fila / 2, F + 0.01), bFre = blanco(o, l, tabla, col - 0.02, hf + 0.03, 0.1, 0, hf / 2, 0.02), bAde = blanco(o, l, movil, w + 0.02, 0.4, prof + 0.04, 0, 0.2, 0, 'adentro');
    blanco(o, l, tabla, 0.24, 0.13, 0.1, 0, 0.062, 0.045); silueta(o, l, tabla, ...bulto);
    bAde.layers.disable(0); bFre.layers.disable(0);
    l.poner = () => {
      const a = l.a.x, ve = a > 0.002;
      pone(a, l.ladeo.x, l.brinco.x * (0.35 + a * 0.65));
      base.decompose(l.nodo.position, l.nodo.quaternion, l.nodo.scale); movil.position.copy(l.nodo.position); movil.quaternion.copy(l.nodo.quaternion); tabla.rotation.x = a * 0.42;
      l.nodo.visible = ve; T.ver('siluetas', sil, ve); T.ver('pano', pan, ve);
      T.mover('pano', pan, base); T.mover('siluetas', sil, base);
      if (bCel.layers.isEnabled(0) === l.abierto) { bCel.layers.toggle(0); bFre.layers.toggle(0); bAde.layers.toggle(0); }
      moverSello(T, l, sel, mf, 0.345, hf / 2 + 0.004, 0.03, true);
    };
    l.colorear = (_, k) => T.tinta('papel', pap, k);
    o.alListo.push(() => T.tinta('pano', pan, _c.set(FIELTROS[(i + Math.floor(i / def.columnas)) % FIELTROS.length])));
    o.lugares.push(l);
  }
  return alto;
}

/** Interior de una cámara: cinco caras que miran hacia adentro, con los rincones más oscuros. */
function interior(w: number, h: number, d: number, y: number, z: number, c: string, est: number): G[] {
  const q = new THREE.Color(c), caras = [new THREE.PlaneGeometry(w, h, 4, 6).translate(0, 0, -d / 2), new THREE.PlaneGeometry(d, h, 3, 6).rotateY(Math.PI / 2).translate(-w / 2, 0, 0), new THREE.PlaneGeometry(d, h, 3, 6).rotateY(-Math.PI / 2).translate(w / 2, 0, 0), new THREE.PlaneGeometry(w, d, 4, 3).rotateX(Math.PI / 2).translate(0, h / 2, 0), new THREE.PlaneGeometry(w, d, 4, 3).rotateX(-Math.PI / 2).translate(0, -h / 2, 0)];
  return caras.map((g0, k) => {
    const g = g0.toNonIndexed(), p = g.attributes.position, a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const dx = w / 2 - Math.abs(p.getX(i)), dy = p.getY(i) + h / 2, dz = p.getZ(i) + d / 2, cerca = [k === 0 ? 1 : dz, k === 1 || k === 2 ? 1 : dx, k > 2 ? 1 : dy];
      let s = k === 4 ? 0.8 : k === 0 ? 0.96 : 0.88;
      for (const r of cerca) s *= 1 - 0.4 * Math.exp(-r / 0.07);
      // sombra que deja cada estante debajo
      if (k < 3 && est > 1) { const f = ((dy / h) * est) % 1; s *= 0.8 + 0.2 * (1 - f); }
      a[i * 3] = q.r * s; a[i * 3 + 1] = q.g * s; a[i * 3 + 2] = q.b * s;
    }
    return g.setAttribute('color', new THREE.BufferAttribute(a, 3)).translate(0, y + h / 2, z);
  });
}

interface Hojas { col: number; fila: number; /** ancho y alto de cada hoja */ w: number; h: number; y: number; z: number; peso: number; /** hasta dónde sobresale la hoja (sin la manija): ahí está la bisagra */ g: number }
/** Giro de una hoja abierta: un poco menos de un cuarto de vuelta, así la manija no llega a la mitad que le toca a la vecina. */
const GIRO = 1.45;
/** Casillero con dos hojas que abren hacia afuera: la mitad de vuelo que una puerta entera y no tapa al vecino. */
function conHojas(o: Obra, i: number, x: number, y: number, k: Hojas, geos: (s: number) => Partial<Record<NomLote, G[]>> & { metal: G[] }, rot: { lote: number }, rep: Reparto, carga: Carga, piso: number, vol: { w: number; h: number; d: number; z: number }) {
  const { T, def } = o, d = def.lugares[i], hojas = [1, -1].map((s) => { const gs = geos(s), tirador = gs.metal[0].clone(); return { s, tirador, ids: Object.entries(gs).map(([n, g]) => [n as NomLote, T.movil(n as NomLote, ...g)] as const) }; });
  // giran sobre el canto de adelante: el espesor queda del lado propio y dos vecinas abiertas no se tocan
  const m = new THREE.Matrix4(), pone = (a: number, bx: number, by: number) => { for (const { s, ids } of hojas) { const t = -s * a * GIRO; m.makeRotationY(t).setPosition(x - s * k.w + bx - k.g * Math.sin(t), y + k.y + by, k.z + k.g * (1 - Math.cos(t))); for (const [n, id] of ids) T.mover(n, id, m); } };
  if (!d) { o.alListo.push(() => { pone(0, 0, 0); T.tinta('papel', rot.lote, _c.set('#d8d0c0')); }); return null; }
  const l = new Casillero(d, i, o.mueble, carga.cupo, rep, piso, V(x, 0, MEDIDAS[def.tipo].fondo / 2 + 0.85), k.peso), sel = T.movil('pintado', ...geoSello());
  l.nodo.position.set(x, y, vol.z); o.grupo.add(l.nodo);
  const bCel = blanco(o, l, o.grupo, k.col, k.fila, 0.05, x, y + k.fila / 2, k.z), bAde = blanco(o, l, o.grupo, k.col - 0.02, k.fila, vol.d + 0.04, x, y + k.fila / 2, vol.z, 'adentro');
  const bHojas = hojas.map(({ s, tirador }) => {
    const p = new THREE.Group(), c = (tirador.computeBoundingBox(), tirador.boundingBox!), my = (c.min.y + c.max.y) / 2; o.grupo.add(p); p.position.set(x - s * k.w, y + k.y, k.z + k.g); tirador.translate(0, 0, -k.g);
    blanco(o, l, p, 0.13, c.max.y - c.min.y + 0.12, 0.09, s * (k.w - 0.065), my, 0.03); silueta(o, l, p, caja(k.w - 0.004, k.h, k.g, (s * k.w) / 2, k.h / 2, -k.g / 2), tirador); tirador.dispose();
    return { s, p, b: blanco(o, l, p, k.w, k.h, 0.04, (s * k.w) / 2, k.h / 2, -k.g / 2) };
  });
  // el dintel con el rótulo sigue apuntable con la puerta abierta
  blanco(o, l, o.grupo, k.col - 0.01, k.fila - k.y - k.h + 0.01, 0.05, x, y + (k.fila + k.y + k.h) / 2, k.z);
  for (const b of [bAde, ...bHojas.map((h) => h.b)]) b.layers.disable(0);
  const quietaBase = new THREE.Matrix4().makeTranslation(x, y, 0);
  l.poner = () => {
    const a = l.a.x;
    pone(a, l.ladeo.x * (0.5 - 0.42 * a), 0);
    l.nodo.position.set(x + l.ladeo.x * 0.5, y + l.brinco.x * 0.3, vol.z);
    for (const h of bHojas) h.p.rotation.y = -h.s * a * GIRO;
    if (bCel.layers.isEnabled(0) === l.abierto) for (const b of [bCel, bAde, ...bHojas.map((h) => h.b)]) b.layers.toggle(0);
    moverSello(T, l, sel, quietaBase, 0, k.y + k.h * 0.8, k.z + 0.045);
  };
  l.colorear = (_, c) => T.tinta('papel', rot.lote, c);
  o.lugares.push(l);
  return l;
}

function heladera(o: Obra, estilo: EstiloSala): number {
  const { T, def, ancho, rnd } = o, { col, fila, zocalo } = MEDIDAS.heladera, H = def.filas * fila, tope = zocalo + H, F = 0.355, ESM = '#ecede2', MENTA = '#b5cfc3', MENTA2 = '#a3c0b3';
  // gabinete esmaltado
  for (const s of [-1, 1]) T.fijo('pintado', caja(0.03, H, 0.735, s * (ancho / 2 - 0.015), zocalo + H / 2, -0.018, { c: MENTA, r: 0.012 }));
  T.fijo('pintado', caja(ancho, 0.05, 0.75, 0, tope + 0.012, -0.014, { c: MENTA, r: 0.02 }), caja(ancho - 0.02, H, 0.012, 0, zocalo + H / 2, -0.385, { c: MENTA2, r: 0 }), caja(ancho - 0.06, zocalo - 0.03, 0.66, 0, zocalo / 2 + 0.012, -0.03, { c: '#3b4442', r: 0.004 }), caja(ancho, 0.022, 0.74, 0, zocalo, -0.016, { c: MENTA, r: 0.008 }), caja(ancho + 0.004, 0.016, 0.01, 0, tope + 0.012, F + 0.008, { c: estilo.acento, r: 0.003 }));
  for (let k = 0; k < Math.floor(ancho / 0.08) - 2; k++) T.fijo('metal', caja(0.046, 0.05, 0.004, -ancho / 2 + 0.12 + k * 0.08, 0.075, 0.302, { r: 0 }));
  for (let c = 1; c < def.columnas; c++) T.fijo('pintado', caja(0.03, H, 0.73, (c - def.columnas / 2) * col, zocalo + H / 2, -0.012, { c: MENTA, r: 0.004 }));
  // arriba: cajas térmicas y frascos, atrás del cartel
  const alto = corona(o, tope + 0.0372, 0.2, 0.02, 0.4, 'pintado', 'cajas frascos', '#8d9a98');

  const iw = 0.885, id = 0.67, ih = 0.796, yi = 0.02, zi = -0.03, wH = 0.4625, hH = 0.812, yH = 0.012, lw = 0.37, lh = (lw * RH) / RW;
  for (let i = 0; i < def.columnas * def.filas; i++) {
    const c = i % def.columnas, f = Math.floor(i / def.columnas), x = (c + 0.5 - def.columnas / 2) * col, y = zocalo + (def.filas - 1 - f) * fila;
    const carga = o.cargas[i] ?? { cupo: 4, tam: { w: 0.2, h: 0.2, d: 0.2 } }, rep = repartir(carga, { w: iw - 0.03, d: id - 0.05, alto: ih - 0.01, estantes: [2, 3], grosor: 0.012 }), pisoI = yi + 0.01, alza = (ih - 0.01) / rep.estantes;
    T.fijo('pintado', caja(col - 0.028, fila - yH - hH - 0.004, 0.03, x, y + (fila + yH + hH) / 2 - 0.002, F - 0.0125, { c: MENTA2, r: 0.005 }),
      caja(col - 0.03, 0.028, 0.055, x, y + 0.007, F - 0.036, { c: MENTA2, r: 0.004 }), caja(col - 0.03, 0.02, 0.06, x, y + yi + ih + 0.01, F - 0.0375, { c: MENTA2, r: 0 }), ...[-1, 1].map((s) => caja(0.022, ih + 0.02, 0.055, x + s * (iw / 2 + 0.01), y + yi + ih / 2, F - 0.0365, { c: MENTA2, r: 0 })),
      // termómetro de aguja
      cilindro(0.021, 0.021, 0.004, 0, 0, 0, 10, '#fbf8ea').rotateX(Math.PI / 2).translate(x + 0.37, y + (fila + yH + hH) / 2 - 0.003, F + 0.01), caja(0.003, 0.017, 0.002, 0, 0.006, 0, { c: '#b8392b', r: 0 }).rotateZ(0.7 - rnd() * 1.1).translate(x + 0.37, y + (fila + yH + hH) / 2 - 0.006, F + 0.013));
    const yr = y + (fila + yH + hH) / 2 - 0.003, pap = T.movil('papel', lamina(lw, lh, x, yr, F + 0.0075, recRotulo(i)));
    T.fijo('metal', ...marco(lw, lh, 0.005, 0.008, x, yr, F + 0.007, { r: 0 }), cilindro(0.026, 0.026, 0.008, 0, 0, 0, 10).rotateX(Math.PI / 2).translate(x + 0.37, yr, F + 0.006));
    // cámara: paredes, bandejas esmaltadas y tubo; brillan con la luz de adentro
    const bandejas = Array.from({ length: rep.estantes }, (_, e) => [caja(iw - 0.03, 0.008, id - 0.045, 0, pisoI + e * alza - 0.004, zi, { c: '#d3dfdb', r: 0.003 }), caja(iw - 0.03, 0.009, 0.006, 0, pisoI + e * alza - 0.0035, zi + id / 2 - 0.022, { c: '#2f5f8f', r: 0 })]).flat();
    const luz = T.movil('luz', ...interior(iw, ih, id, yi, zi, '#b9d6dd', rep.estantes).concat(bandejas), pintar(cilindro(0.011, 0.011, iw * 0.72, 0, 0, 0, 6).rotateZ(Math.PI / 2).translate(0, yi + ih - 0.02, F - 0.09), '#eaf8ff', 2.4));
    for (let e = 1; e < rep.estantes; e++) {
      const yb = y + pisoI + e * alza - 0.013, zf = zi + id / 2 - 0.012, zb = zi - id / 2 + 0.02;
      T.fijo('metal', barra(V(x - iw / 2, yb, zf), V(x + iw / 2, yb, zf), 0.006, 6, true), barra(V(x - iw / 2, yb + 0.016, zf + 0.002), V(x + iw / 2, yb + 0.016, zf + 0.002), 0.004, 5, true), barra(V(x - iw / 2, yb, zb), V(x + iw / 2, yb, zb), 0.005, 4, true), ...Array.from({ length: 13 }, (_, j) => { const xx = x + (j / 12 - 0.5) * (iw - 0.03); return barra(V(xx, yb, zf), V(xx, yb, zb), 0.0028, 3, true); }));
    }
    const t = 0.048;
    const l = conHojas(o, i, x, y, { col, fila, w: wH, h: hH, y: yH, z: F, peso: 44, g: 0.0405 }, (s) => {
      const cx = (s * wH) / 2, a = wH - 0.004, xm = s * (wH - t / 2 - 0.004);
      return {
        pintado: [...marco(a - t * 2, hH - t * 2, t, 0.034, cx, hH / 2, 0.021, { c: ESM, r: 0.009 }), ...marco(a - t * 2 + 0.01, hH - t * 2 + 0.01, 0.022, 0.01, cx, hH / 2, 0.001, { c: '#4a5250', r: 0 }), ...marco(a - t * 2 - 0.014, hH - t * 2 - 0.014, 0.007, 0.006, cx, hH / 2, 0.0375, { c: '#5a6462', r: 0 })],
        vidrio: [lamina(a - t * 2, hH - t * 2, cx, hH / 2, 0.03, [0, 0, 1, 1])],
        metal: [barra(V(xm, hH * 0.36, 0.068), V(xm, hH * 0.64, 0.068), 0.0085, 6), ...[0.39, 0.61].map((q) => barra(V(xm, hH * q, 0.034), V(xm, hH * q, 0.068), 0.006, 4, true)), ...[0.08, 0.92].map((q) => barra(V(-s * 0.002, hH * q - 0.03, 0.03), V(-s * 0.002, hH * q + 0.03, 0.03), 0.009, 6))],
      };
    }, { lote: pap }, rep, carga, pisoI, { w: iw, h: ih, d: id, z: zi });
    const en = new THREE.Matrix4().makeTranslation(x, y, 0);
    o.alListo.push(() => { T.mover('luz', luz, en); T.tinta('luz', luz, _c.setScalar(0.3)); });
    if (!l) continue;
    const g = rep.encima < 0.25 ? o.formas[i] : (o.formas[i] = null), sil = T.movil('siluetas', ...siluetas(i, rep, g, iw, pisoI + 0.001)), tinta = l.colorear; l.mezcla = !g; if (!g) o.celdas[i] = rep.celda;
    o.alListo.push(() => T.mover('siluetas', sil, _m.makeTranslation(x, y, zi)));
    l.colorear = (q, k) => { tinta(q, k); const b = 0.3 + q.luz * 0.95; T.tinta('luz', luz, _c.setRGB(b * 0.97, b, b * 1.02)); };
  }
  return alto;
}

function vitrina(o: Obra): number {
  const { T, def, ancho, rnd } = o, { col, fila, fondo, zocalo } = MEDIDAS.vitrina, H = def.filas * fila, tope = zocalo + H, F = fondo / 2 - 0.028, P = fondo - 0.04;
  // cuerpo sobre patas torneadas, con un estante bajo
  for (const s of [-1, 1]) T.fijo('mueble', caja(0.034, H, P, s * (ancho / 2 - 0.017), zocalo + H / 2, -0.014, { eje: 'y' }));
  for (let c = 1; c < def.columnas; c++) T.fijo('mueble', caja(0.03, H, P, (c - def.columnas / 2) * col, zocalo + H / 2, -0.014, { eje: 'y', r: 0.003 }));
  T.fijo('mueble', caja(ancho + 0.03, 0.03, fondo - 0.005, 0, zocalo - 0.012, 0, { r: 0.009 }), caja(ancho - 0.06, 0.06, 0.02, 0, zocalo - 0.055, F - 0.02), caja(ancho - 0.02, H, 0.012, 0, zocalo + H / 2, -fondo / 2 + 0.014, { r: 0 }),
    caja(ancho + 0.02, 0.022, fondo - 0.01, 0, tope + 0.009, 0, { r: 0.007 }), caja(ancho + 0.055, 0.024, fondo + 0.012, 0, tope + 0.031, 0.006, { r: 0.009 }), caja(ancho - 0.09, 0.022, P - 0.06, 0, 0.17, -0.01, { r: 0.006 }));
  const perfil = [[0.016, 0], [0.02, 0.02], [0.014, 0.05], [0.017, 0.12], [0.027, 0.15], [0.027, 0.19], [0.017, 0.22], [0.025, 0.4], [0.018, 0.43], [0.03, 0.46], [0.03, zocalo - 0.02]].map(([r, y]) => new THREE.Vector2(r, y));
  for (let c = 0; c <= def.columnas; c++) for (const s of [-1, 1]) if (c === 0 || c === def.columnas || s > 0) T.fijo('mueble', new THREE.LatheGeometry(perfil, 10).toNonIndexed().translate((c / def.columnas - 0.5) * (ancho - 0.1), 0, s > 0 ? F - 0.03 : -fondo / 2 + 0.05));
  for (let c = 0; c < def.columnas; c++) { const x = (c + 0.5 - def.columnas / 2) * col; llenar(T, x - col / 2 + 0.09, x + col / 2 - 0.09, 0.181, -0.03, 0.34, P - 0.1, rnd, 'cajas carpetas'); }
  // corona
  const alto = corona(o, tope + 0.043, 0.12, 0, 0.36, 'mueble', 'cajas carpetas frascos');

  const iw = col - 0.084, id = P - 0.03, yi = 0.022, wH = col / 2 - 0.018, hH = 0.452, yH = 0.012, ih = 0.448, zi = -0.018, lw = 0.31, lh = (lw * RH) / RW;
  for (let i = 0; i < def.columnas * def.filas; i++) {
    const c = i % def.columnas, f = Math.floor(i / def.columnas), x = (c + 0.5 - def.columnas / 2) * col, y = zocalo + (def.filas - 1 - f) * fila;
    const carga = o.cargas[i] ?? { cupo: 4, tam: { w: 0.2, h: 0.15, d: 0.2 } }, rep = repartir(carga, { w: iw - 0.05, d: id - 0.05, alto: ih - 0.008, estantes: [1, 2], grosor: 0.016 }), pisoI = yi + 0.008, alza = (ih - 0.008) / rep.estantes;
    T.fijo('mueble', caja(col - 0.026, fila - yH - hH, 0.03, x, y + (fila + yH + hH) / 2, F - 0.013, { r: 0.004 }), caja(col - 0.03, 0.02, P - 0.01, x, y + 0.008, -0.014, { r: 0.002 }), caja(col - 0.03, 0.012, P - 0.02, x, y + fila - 0.066, -0.016, { r: 0 }));
    const yr = y + (fila + yH + hH) / 2, pap = T.movil('papel', lamina(lw, lh, x, yr, F + 0.0075, recRotulo(i)));
    T.fijo('metal', ...marco(lw, lh, 0.005, 0.008, x, yr, F + 0.007, { r: 0 }));
    // forro de terciopelo en el fondo y los estantes
    T.fijo('pano', caja(iw, ih, 0.006, x, y + yi + ih / 2, zi - id / 2 + 0.01, { r: 0 }), ...[-1, 1].map((s) => caja(0.004, ih, id, x + s * (iw / 2 + 0.002), y + yi + ih / 2, zi, { r: 0 })), ...Array.from({ length: rep.estantes }, (_, e) => caja(iw - 0.006, 0.006, id - (e ? 0.03 : 0.01), x, y + pisoI + e * alza - 0.003, zi, { r: 0 })));
    for (let e = 1; e < rep.estantes; e++) T.fijo('madera', caja(iw - 0.002, 0.011, id - 0.02, x, y + pisoI + e * alza - 0.0115, zi, { r: 0.003 }));
    const t = 0.034, l = conHojas(o, i, x, y, { col, fila, w: wH, h: hH, y: yH, z: F, peso: 58, g: 0.024 }, (s) => {
      const cx = (s * wH) / 2, a = wH - 0.003, xm = s * (wH - t / 2 - 0.003);
      return {
        madera: marco(a - t * 2, hH - t * 2, t, 0.022, cx, hH / 2, 0.013, { r: 0.005 }),
        vidrio: [lamina(a - t * 2, hH - t * 2, cx, hH / 2, 0.012, [0, 0, 1, 1])],
        metal: [new THREE.SphereGeometry(0.0125, 10, 7).toNonIndexed().translate(xm, hH * 0.47, 0.036), cilindro(0.005, 0.009, 0.016, 0, 0, 0, 8).rotateX(Math.PI / 2).translate(xm, hH * 0.47, 0.028), ...[0.14, 0.86].map((q) => barra(V(-s * 0.002, hH * q - 0.022, 0.022), V(-s * 0.002, hH * q + 0.022, 0.022), 0.0055, 8))],
      };
    }, { lote: pap }, rep, carga, pisoI, { w: iw, h: ih, d: id, z: zi });
    if (!l) continue;
    const g = rep.encima < 0.25 ? o.formas[i] : (o.formas[i] = null), sil = T.movil('siluetas', ...siluetas(i, rep, g, iw, pisoI + 0.001)); l.mezcla = !g; if (!g) o.celdas[i] = rep.celda;
    o.alListo.push(() => T.mover('siluetas', sil, _m.makeTranslation(x, y, zi)));
  }
  return alto;
}

export const armarMueble: FabricaMueble = (def, cargas, estilo) => {
  const { col, fondo } = MEDIDAS[def.tipo], ancho = def.columnas * col, grupo = new THREE.Group(), T = new Taller(), rnd = (azarMueble = sembrar(def.id)), lugares: Casillero[] = [];
  grupo.position.set(def.x, 0, def.z); grupo.rotation.y = (def.giro * Math.PI) / 2; grupo.name = def.id;
  const [cw, cd] = def.giro % 2 ? [fondo, ancho] : [ancho, fondo];
  const cuerpo: Caja = { x0: def.x - cw / 2, x1: def.x + cw / 2, z0: def.z - cd / 2, z1: def.z + cd / 2, alto: 2.1 };
  const mueble: Mueble = {
    def, grupo, caja: cuerpo, lugares,
    paso(dt) { for (const l of lugares) l.paso(dt); },
    soltar() {
      grupo.removeFromParent(); T.soltar();
      for (const l of lugares) for (const b of [...l.blancos, ...l.contorno]) (b as THREE.Mesh).geometry.dispose();
      propios.forEach((p) => p.dispose());
    },
  };
  const o: Obra = { T, def, cargas, mueble, grupo, ancho, rnd, lugares, blanco: new THREE.MeshBasicMaterial(invisible), adentro: new THREE.MeshBasicMaterial({ ...invisible, side: def.tipo === 'cajonera' ? THREE.BackSide : THREE.DoubleSide }), formas: def.lugares.map(unica), celdas: [], alListo: [] };
  cuerpo.alto = def.tipo === 'cajonera' ? cajonera(o) : def.tipo === 'heladera' ? heladera(o, estilo) : vitrina(o);

  const tPapel = atlas(def, estilo, def.tipo === 'heladera'), tSil = atlasSiluetas(o.formas, o.celdas), tPano = texPano(), tVidrio = texVidrio(def.tipo === 'heladera');
  const mats: Partial<Record<NomLote, THREE.Material>> = {
    mueble: estilo.mueble, madera: estilo.madera, metal: estilo.metal,
    pintado: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: def.tipo === 'heladera' ? 0.42 : 0.7 }),
    papel: new THREE.MeshStandardMaterial({ map: tPapel, roughness: 0.85 }),
    pano: new THREE.MeshStandardMaterial({ map: tPano, roughness: 1, color: def.tipo === 'vitrina' ? TERCIOPELO : '#dcd4cc' }),
    luz: new THREE.MeshBasicMaterial({ vertexColors: true }),
    siluetas: new THREE.MeshLambertMaterial({ map: tSil, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    vidrio: new THREE.MeshStandardMaterial({ map: tVidrio, transparent: true, depthWrite: false, roughness: 0.12, side: THREE.DoubleSide }),
  };
  const propios: { dispose(): void }[] = [tPapel, tSil, tPano, tVidrio, o.blanco, o.adentro, ...(['pintado', 'papel', 'pano', 'luz', 'siluetas', 'vidrio'] as const).map((k) => mats[k]!)];
  T.armar(mats, grupo, new THREE.Sphere(V(0, cuerpo.alto / 2, 0.2), Math.hypot(ancho / 2 + 0.1, cuerpo.alto / 2, 1.1)));
  o.alListo.forEach((f) => f());
  mueble.paso(0, 0);
  return mueble;
};
