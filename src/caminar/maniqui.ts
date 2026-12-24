// El maniquí del Depósito: el modelo anatómico de facultad, con las 38 piezas del juego puestas en su lugar.
// La mitad derecha del cuerpo está entera y con la silueta de la piel; la izquierda, abierta para ver los órganos.
// Lo arma herramientas/preparar-maniqui.mjs. Se puede mover, girar y escalar `grupo` sin avisarle a nadie.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PIEZA } from '../contenido/piezas';
import { aTextura, madera } from '../escena/texturas';
import { Lote, caja, cil, esf, torno, tubo } from './salas/taller';
import type { Pedazo } from './tipos';

export interface Maniqui {
  /** Origen en el piso, centrado, frente hacia +z. */
  grupo: THREE.Group;
  /** Lo que ocupa, para choques. */
  caja: { w: number; d: number; alto: number };
  /** Id de la pieza del juego que toca el rayo (la más cercana, con ayuda para las chicas) y a qué distancia. */
  apuntar(ray: THREE.Raycaster): { id: string; d: number } | null;
  /** Brilla esa pieza, de los dos lados si es par sin lado. */
  resaltar(id: string | null): void;
  soltar(): void;
}

const BASE = 0.06, MARGEN = 0.015;
/** Metros de ayuda alrededor de las piezas chicas, finas o medio tapadas. */
const AYUDA: Record<string, number> = { escafoides: 0.016, suprarrenal: 0.016, vesicula: 0.014, atlas: 0.016, pancreas: 0.014, vejiga: 0.014, rotula: 0.01, vertebra: 0.014, esofago: 0.014, costilla: 0.008, clavicula: 0.006, traquea: 0.006 };
/** Dónde se prueba: el centro, un anillo chico y uno grande. */
const PUNTOS = [[0, 0], ...[[6, 0.008], [8, 0.016]].flatMap(([n, r]) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]))];

// ---------- árbol de cajas para el rayo ----------
class Arbol {
  private cajas: number[] = []; private izq: number[] = []; private cant: number[] = [];
  private tri: Float32Array; readonly de: Uint8Array;
  readonly caja = new THREE.Box3();
  /** `de` dice de qué pieza es cada triángulo. */
  constructor(pos: Float32Array, idx: Uint32Array, de: Uint8Array) {
    const n = de.length, orden = Uint32Array.from({ length: n }, (_, i) => i), cen = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) for (let d = 0; d < 3; d++) cen[Math.floor(i / 3) * 3 + d] += pos[idx[i] * 3 + d] / 3;
    const nodo = (a: number, b: number): number => {
      const k = this.izq.length, m = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], c = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; this.izq.push(0); this.cant.push(0);
      for (let i = a; i < b; i++) for (let d = 0; d < 3; d++) {
        for (let e = 0; e < 3; e++) { const v = pos[idx[orden[i] * 3 + e] * 3 + d]; if (v < m[d]) m[d] = v; if (v > m[d + 3]) m[d + 3] = v; }
        const v = cen[orden[i] * 3 + d]; if (v < c[d]) c[d] = v; if (v > c[d + 3]) c[d + 3] = v;
      }
      for (let d = 0; d < 6; d++) this.cajas[k * 6 + d] = m[d];
      const l = [c[3] - c[0], c[4] - c[1], c[5] - c[2]], e = l[0] > l[1] && l[0] > l[2] ? 0 : l[1] > l[2] ? 1 : 2, corte = (c[e] + c[e + 3]) / 2;
      let j = a;
      if (b - a > 8) for (let i = a; i < b; i++) if (cen[orden[i] * 3 + e] < corte) { const t = orden[i]; orden[i] = orden[j]; orden[j++] = t; }
      if (j === a || j === b) { this.izq[k] = a; this.cant[k] = b - a; return k; }
      nodo(a, j); this.izq[k] = nodo(j, b); // el hijo izquierdo es siempre k + 1
      return k;
    };
    nodo(0, n);
    this.tri = new Float32Array(n * 9); this.de = new Uint8Array(n);
    for (let i = 0; i < n; i++) { this.de[i] = de[orden[i]]; for (let e = 0; e < 3; e++) for (let d = 0; d < 3; d++) this.tri[i * 9 + e * 3 + d] = pos[idx[orden[i] * 3 + e] * 3 + d]; }
    this.caja.min.fromArray(this.cajas, 0); this.caja.max.fromArray(this.cajas, 3);
  }
  private pila = new Uint16Array(128);
  /** Distancia al primer triángulo, o -1. Deja la pieza en `ultima`. */
  ultima = 0;
  tocar(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, lejos: number): number {
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz, B = this.cajas, T = this.tri, pila = this.pila;
    let mejor = lejos, hay = false, n = 1; pila[0] = 0;
    while (n) {
      const k = pila[--n], b = k * 6;
      const x0 = (B[b] - ox) * ix, x1 = (B[b + 3] - ox) * ix, y0 = (B[b + 1] - oy) * iy, y1 = (B[b + 4] - oy) * iy, z0 = (B[b + 2] - oz) * iz, z1 = (B[b + 5] - oz) * iz;
      if (Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0) > Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), mejor)) continue;
      const c = this.cant[k];
      if (!c) { pila[n++] = k + 1; pila[n++] = this.izq[k]; continue; }
      for (let i = this.izq[k], f = i + c; i < f; i++) {
        const t = i * 9, ax = T[t], ay = T[t + 1], az = T[t + 2], e1x = T[t + 3] - ax, e1y = T[t + 4] - ay, e1z = T[t + 5] - az, e2x = T[t + 6] - ax, e2y = T[t + 7] - ay, e2z = T[t + 8] - az;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-14 && det < 1e-14) continue;
        const inv = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * inv; if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
        const h = (e2x * qx + e2y * qy + e2z * qz) * inv; if (h > 0 && h < mejor) { mejor = h; hay = true; this.ultima = this.de[i]; }
      }
    }
    return hay ? mejor : -1;
  }
}

// ---------- carga (una sola vez) ----------
interface Molde { cuerpo: THREE.BufferGeometry; piel: THREE.BufferGeometry; arbol: Arbol; ids: string[]; tramos: Map<string, [number, number]> }
let molde: Promise<Molde> | null = null;
async function cargar(): Promise<Molde> {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('./modelos/maniqui.glb');
  g.scene.updateMatrixWorld(true);
  const partes: { id: string; g: THREE.BufferGeometry }[] = [];
  g.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const s = o.geometry as THREE.BufferGeometry, d = new THREE.BufferGeometry();
    for (const n of ['position', 'normal', 'color']) {
      const a = s.getAttribute(n); if (!a) continue;
      const f = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
      d.setAttribute(n, new THREE.BufferAttribute(f, 3));
    }
    d.setIndex(s.getIndex()); d.applyMatrix4(o.matrixWorld); d.translate(0, BASE, 0);
    partes.push({ id: o.name || o.parent!.name, g: d });
  });
  // orden: huesos del juego (con los dos lados juntos), fondo, órganos. Así son dos llamadas y cada pieza es un tramo seguido.
  const ids = [...PIEZA.keys()].filter((id) => partes.some((p) => p.id === id)), piel = partes.find((p) => p.id === 'fondo_piel')!.g;
  const de = (id: string) => partes.filter((p) => p.id.split('__')[0] === id).map((p) => p.g), hueso = (id: string) => PIEZA.get(id)!.tipo === 'hueso';
  const orden: [number, THREE.BufferGeometry][] = [];
  for (const id of ids.filter(hueso)) for (const q of de(id)) orden.push([ids.indexOf(id), q]);
  for (const p of partes) if (p.id.startsWith('fondo_') && p.g !== piel) orden.push([254, p.g]);
  for (const id of ids.filter((i) => !hueso(i))) for (const q of de(id)) orden.push([ids.indexOf(id), q]);
  let nv = 0, ni = 0; for (const [, q] of orden) { nv += q.attributes.position.count; ni += q.index!.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), Q = new Float32Array(nv), I = new Uint32Array(ni), tramos = new Map<string, [number, number]>(), dueno: number[] = [], tri: number[] = [];
  let v = 0, i = 0, corte = 0;
  for (const [k, q] of orden) {
    const n = q.attributes.position.count, x = q.index!, i0 = i;
    P.set(q.attributes.position.array, v * 3); N.set(q.attributes.normal.array, v * 3); C.set(q.attributes.color.array, v * 3); Q.fill(k, v, v + n);
    for (let j = 0; j < x.count; j++) I[i++] = x.getX(j) + v;
    if (k < 254) { for (let j = i0; j < i; j++) tri.push(I[j]); for (let j = i0; j < i; j += 3) dueno.push(k); const t = tramos.get(ids[k]); if (t) t[1] += x.count; else tramos.set(ids[k], [i0, x.count]); }
    if (k === 254 || hueso(ids[k])) corte = i;
    v += n;
  }
  const cuerpo = new THREE.BufferGeometry();
  cuerpo.setAttribute('position', new THREE.BufferAttribute(P, 3)); cuerpo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); cuerpo.setAttribute('color', new THREE.BufferAttribute(C, 3)); cuerpo.setAttribute('pieza', new THREE.BufferAttribute(Q, 1));
  cuerpo.setIndex(new THREE.BufferAttribute(I, 1)); cuerpo.addGroup(0, corte, 0); cuerpo.addGroup(corte, ni - corte, 1); cuerpo.computeBoundingSphere();
  return { cuerpo, piel, ids, tramos, arbol: new Arbol(P, Uint32Array.from(tri), Uint8Array.from(dueno)) };
}

function placa(): THREE.Texture {
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 768; c.height = 144;
  x.fillStyle = '#c39a4e'; x.fillRect(0, 0, 768, 144); x.strokeStyle = '#6d4d1c'; x.lineWidth = 4; x.strokeRect(14, 14, 740, 116);
  x.fillStyle = '#3d2a10'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '700 50px Archivo, sans-serif'; x.fillText('MODELO ANATÓMICO', 384, 58); x.font = '400 29px Archivo, sans-serif'; x.fillText('No tocar los órganos. Gracias.', 384, 103);
  return aTextura(c);
}

// ---------- armado ----------
const LUZ = new THREE.Color('#ffc93d');
const uniformes = () => ({ uPieza: { value: -1 }, uBrillo: { value: 0 }, uApaga: { value: 0 } });
/** La pieza `uPieza` brilla y el resto se apaga un poco. */
function conBrillo<M extends THREE.MeshStandardMaterial>(m: M, u: ReturnType<typeof uniformes>): M {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uLuz: { value: LUZ } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pieza; uniform float uPieza; varying float vToca;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvToca = 1. - step(.5, abs(pieza - uPieza));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBrillo, uApaga; uniform vec3 uLuz; varying float vToca;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1. - uApaga * (1. - vToca);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float toca = vToca * uBrillo, canto = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.);
        totalEmissiveRadiance += toca * (diffuseColor.rgb * .25 + uLuz * (.16 + canto * .8));`);
  };
  m.customProgramCacheKey = () => 'maniqui';
  return m;
}
/** Busca qué pieza toca el rayo, con ayuda para las chicas. */
function apuntador(o3: THREE.Object3D, arbol: Arbol, ids: string[]): Maniqui['apuntar'] {
  const inv = new THREE.Matrix4(), o = new THREE.Vector3(), d = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), cerca = new THREE.Vector3(), rayo = new THREE.Ray(), zona = arbol.caja.clone().expandByScalar(MARGEN);
  return (ray) => {
    o3.updateWorldMatrix(true, false); inv.copy(o3.matrixWorld).invert();
    o.copy(ray.ray.origin).applyMatrix4(inv); d.copy(ray.ray.direction).transformDirection(inv);
    const escala = o3.matrixWorld.getMaxScaleOnAxis(), lejos = ray.far / escala;
    rayo.origin.copy(o); rayo.direction.copy(d);
    if (!rayo.intersectBox(zona, cerca) || (cerca.distanceTo(o) > lejos && !zona.containsPoint(o))) return null;
    a.set(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(); b.crossVectors(d, a);
    let centro = -1, dc = 0, mejor = -1, dm = 0;
    for (let i = 0; i < PUNTOS.length; i++) {
      const [x, y] = PUNTOS[i], r = Math.hypot(x, y), t = arbol.tocar(o.x + a.x * x + b.x * y, o.y + a.y * x + b.y * y, o.z + a.z * x + b.z * y, d.x, d.y, d.z, lejos);
      if (t < 0) continue;
      const k = arbol.ultima, ayuda = AYUDA[ids[k]] ?? 0;
      if (i === 0) { centro = k; dc = t; if (ayuda) break; } // le acertó a una chica: no hay más que buscar
      else if (mejor < 0 && (ayuda >= r - 1e-4 || centro < 0)) { mejor = k; dm = t; break; }
    }
    const k = mejor >= 0 ? mejor : centro;
    return k < 0 ? null : { id: ids[k], d: (mejor >= 0 ? dm : dc) * escala };
  };
}
export async function cargarManiqui(): Promise<Maniqui> {
  const { cuerpo, piel, arbol, ids, tramos } = await (molde ??= cargar().catch((e) => { molde = null; throw e; }));
  const grupo = new THREE.Group(); grupo.name = 'maniqui';
  const u = uniformes();
  const mats = [
    conBrillo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, envMapIntensity: 0.8 }), u),
    conBrillo(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 0.9 }), u),
  ];
  const malla = new THREE.Mesh(cuerpo, mats); malla.castShadow = malla.receiveShadow = true; grupo.add(malla);

  // la piel es una cáscara de acrílico: transparente de frente y visible en el contorno
  const cristal = new THREE.MeshStandardMaterial({ color: '#ffc9a4', roughness: 0.3, transparent: true, depthWrite: false, envMapIntensity: 0.7 });
  cristal.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float filo = 1. - abs(dot(normalize(normal), normalize(vViewPosition)));
    diffuseColor.a = .08 + .72 * filo * filo * filo;
    #include <opaque_fragment>`); };
  const cascara = new THREE.Mesh(piel, cristal); cascara.renderOrder = 2; grupo.add(cascara);

  // la pieza señalada se adivina aunque esté detrás de otra
  const sombra = new THREE.BufferGeometry(); sombra.setAttribute('position', cuerpo.attributes.position); sombra.setIndex(cuerpo.index); sombra.boundingSphere = cuerpo.boundingSphere;
  const fantasma = new THREE.Mesh(sombra, new THREE.MeshBasicMaterial({ color: '#ffd766', transparent: true, opacity: 0, depthWrite: false, depthFunc: THREE.GreaterDepth }));
  fantasma.renderOrder = 1; fantasma.visible = false; grupo.add(fantasma);

  // base de madera, caño y agarre a la columna
  const l = new Lote(), veta = madera('#5a3018', '#a3683a', 11), LISO = '#ffffff';
  for (const t of [veta.map, veta.bumpMap]) t.repeat.set(1 / 0.9, 1 / 0.45);
  l.pon('madera', caja(0.66, 0.034, 0.48, 0.008), LISO, 0, 0.017, 0); l.pon('madera', caja(0.6, 0.026, 0.42, 0.008), LISO, 0, 0.047, 0);
  const z = -0.165, y = 1.17;
  l.pon('metal', cil(0.0095, 0.0095, y - BASE, 14), LISO, 0, (y + BASE) / 2, z);
  l.pon('metal', torno(24, [0.046, 0], [0.046, 0.006], [0.02, 0.012], [0.0155, 0.05], [0.0095, 0.053]), LISO, 0, BASE, z);
  for (const a of [0.8, 2.35, 3.9, 5.5]) l.pon('metal', esf(0.0045, 8, 5), LISO, Math.cos(a) * 0.036, BASE + 0.007, z + Math.sin(a) * 0.036);
  l.pon('metal', cil(0.016, 0.016, 0.034, 14), LISO, 0, y - 0.012, z); l.pon('metal', esf(0.0125, 12, 8), LISO, 0, y + 0.008, z);
  l.pon('metal', tubo(0.006, 10, 8, [0, y - 0.012, z], [0, y - 0.012, z + 0.05], [0, y - 0.006, -0.07]), LISO);
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o), M: Record<string, THREE.MeshStandardMaterial> = {
    madera: std({ ...veta, bumpScale: 0.5, roughness: 0.42 }), metal: std({ color: '#d2d3cf', metalness: 0.9, roughness: 0.3, envMapIntensity: 1.7 }), placa: std({ map: placa(), metalness: 0.35, roughness: 0.42 }),
  };
  l.pon('placa', new THREE.PlaneGeometry(0.2, 0.0375), LISO, 0, BASE + 0.0012, 0.183, 0, -Math.PI / 2);
  const pie = l.armar(M, ['placa']); grupo.add(pie);

  let elegida = '', quiere = 0, ant = 0;
  malla.onBeforeRender = () => {
    const t = performance.now(), dt = Math.min(0.1, (t - ant) / 1000); ant = t;
    const b = (u.uBrillo.value += (quiere - u.uBrillo.value) * (1 - Math.exp(-dt * 16)));
    u.uApaga.value += (quiere * 0.55 - u.uApaga.value) * (1 - Math.exp(-dt * 7)); // el resto se apaga más despacio, para que no parpadee al recorrerlo
    if (!quiere && b < 0.01 && u.uApaga.value < 0.01) { u.uPieza.value = -1; u.uApaga.value = 0; elegida = ''; fantasma.visible = false; }
    (fantasma.material as THREE.MeshBasicMaterial).opacity = b * 0.42;
  };
  return {
    grupo, caja: { w: 0.66, d: 0.48, alto: 1.77 },
    apuntar: apuntador(grupo, arbol, ids),
    resaltar(id) {
      const t = id ? tramos.get(id) : undefined;
      if (!t) { quiere = 0; return; }
      quiere = 1; if (id === elegida) return;
      elegida = id!; u.uPieza.value = ids.indexOf(id!); u.uBrillo.value = 0.25; sombra.setDrawRange(...t); fantasma.visible = true;
    },
    soltar() {
      grupo.removeFromParent();
      for (const m of [...mats, cristal, fantasma.material as THREE.Material, ...Object.values(M)]) m.dispose();
      for (const t of [veta.map, veta.bumpMap, M.placa.map!]) t.dispose();
      for (const m of pie.children) (m as THREE.Mesh).geometry.dispose();
      cuerpo.dispose(); piel.dispose(); sombra.dispose(); // la copia en memoria queda para la próxima
    },
  };
}

// ---------- pedazos para poner sobre cada mueble ----------
/** Caja de corte de cada pedazo, en metros del maniquí: x, y (desde los pies) y z. La piel solo cubre la mitad derecha (x < 0). */
const CORTES: Record<Pedazo, { x: [number, number]; y: [number, number]; z?: [number, number]; alto: number; huesos?: boolean; giro?: number }> = {
  cabeza: { x: [-0.3, 0.3], y: [1.44, 2], alto: 0.4, giro: -0.45 },
  torax: { x: [-0.15, 0.15], y: [1.08, 1.455], alto: 0.42, giro: -0.35 },
  abdomen: { x: [-0.15, 0.15], y: [0.86, 1.2], alto: 0.4, giro: -0.3 },
  pelvis: { x: [-0.16, 0.16], y: [0.74, 1.05], alto: 0.38, giro: -0.3 },
  brazo: { x: [-0.4, -0.13], y: [0.5, 1.45], alto: 0.62, giro: 0.5 },
  mano: { x: [-0.4, -0.18], y: [0.5, 0.95], alto: 0.42, giro: 0.6 },
  pierna: { x: [-0.185, -0.004], y: [-1, 0.96], alto: 0.66, giro: 0.4 },
  pie: { x: [-0.185, -0.004], y: [-1, 0.2], alto: 0.32, giro: 0.7 },
  columna: { x: [-0.052, 0.052], y: [0.84, 1.56], z: [-0.2, 0.025], alto: 0.6, huesos: true, giro: 2.4 },
  esqueleto: { x: [-1, 1], y: [-1, 3], alto: 0.62, huesos: true, giro: -0.3 },
  cuerpo: { x: [-0.19, 0.19], y: [0.78, 2], alto: 0.6, giro: -0.35 },
};
type Punto = number[]; // posición, normal y color
/** Corta los triángulos con planos rectos, para que el borde quede limpio como en un modelo de yeso. */
function cortar(g: THREE.BufferGeometry, planos: { eje: number; signo: number; v: number }[], hasta = g.index!.count): THREE.BufferGeometry {
  const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color?.array, I = g.index!.array, P: number[] = [], N: number[] = [], C: number[] = [], Z: number[] = [], pz = g.attributes.pieza?.array;
  const dado = (k: number): Punto => { const i = k * 3; return [p[i], p[i + 1], p[i + 2], n[i], n[i + 1], n[i + 2], c ? c[i] : 1, c ? c[i + 1] : 1, c ? c[i + 2] : 1]; };
  for (let t = 0; t < hasta; t += 3) {
    if (planos.some(({ eje, signo, v }) => [0, 1, 2].every((e) => (p[I[t + e] * 3 + eje] - v) * signo < 0))) continue; // casi todos se descartan acá
    let pol = [dado(I[t]), dado(I[t + 1]), dado(I[t + 2])];
    for (const { eje, signo, v } of planos) {
      const r: Punto[] = [];
      pol.forEach((a, i) => { const b = pol[(i + 1) % pol.length], da = (a[eje] - v) * signo, db = (b[eje] - v) * signo; if (da >= 0) r.push(a); if (da >= 0 !== db >= 0) { const k = da / (da - db); r.push(a.map((x, j) => x + (b[j] - x) * k)); } });
      pol = r; if (pol.length < 3) break;
    }
    for (let i = 1; i + 1 < pol.length; i++) for (const q of [pol[0], pol[i], pol[i + 1]]) { P.push(q[0], q[1], q[2]); N.push(q[3], q[4], q[5]); C.push(q[6], q[7], q[8]); Z.push(pz ? pz[I[t]] : 254); }
  }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); r.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); r.setAttribute('pieza', new THREE.Float32BufferAttribute(Z, 1)); return r;
}
const moldes = new Map<Pedazo, { cuerpo: THREE.BufferGeometry; piel: THREE.BufferGeometry; tam: THREE.Vector3; arbol: Arbol }>();
let comun: { piel: THREE.Material; base: THREE.Material } | null = null;
/** Miniatura de un mueble: también dice qué pieza se le señala. */
export type Mini = Pick<Maniqui, 'grupo' | 'apuntar' | 'resaltar' | 'soltar'> & { /** Ancho, alto y fondo, con la base. */ tam: THREE.Vector3 };
/** Miniatura de una parte del maniquí sobre una base, apoyada en y = 0 y mirando a +z. Las geometrías duran toda la partida. */
export async function cargarPedazo(id: Pedazo): Promise<Mini> {
  const m = await (molde ??= cargar().catch((e) => { molde = null; throw e; })), q = CORTES[id];
  let k = moldes.get(id);
  if (!k) {
    const planos = ([['x', 0], ['y', 1], ['z', 2]] as const).flatMap(([e, eje]) => { const r = q[e]; return r ? [{ eje, signo: 1, v: r[0] + (eje === 1 ? BASE : 0) }, { eje, signo: -1, v: r[1] + (eje === 1 ? BASE : 0) }] : []; });
    const cuerpo = cortar(m.cuerpo, planos, q.huesos ? m.cuerpo.groups[0].count : undefined), piel = q.huesos ? new THREE.BufferGeometry() : cortar(m.piel, planos);
    cuerpo.computeBoundingBox(); const b = cuerpo.boundingBox!.clone(); if (!q.huesos) { piel.computeBoundingBox(); b.union(piel.boundingBox!); }
    const tam = b.getSize(new THREE.Vector3()), s = q.alto / tam.y;
    for (const g of [cuerpo, piel]) if (g.attributes.position) { g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(s, s, s); g.computeBoundingSphere(); }
    // solo se le puede apuntar a lo que es una pieza del juego
    const Z = cuerpo.attributes.pieza.array, tri: number[] = [], de: number[] = []; for (let t = 0; t < Z.length; t += 3) if (Z[t] < 254) { tri.push(t, t + 1, t + 2); de.push(Z[t]); }
    moldes.set(id, (k = { cuerpo, piel, tam: tam.multiplyScalar(s), arbol: new Arbol(cuerpo.attributes.position.array as Float32Array, Uint32Array.from(tri), Uint8Array.from(de)) }));
  }
  if (!comun) {
    const piel = new THREE.MeshStandardMaterial({ color: '#ffc9a4', roughness: 0.3, transparent: true, depthWrite: false, envMapIntensity: 0.7, side: THREE.DoubleSide });
    piel.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float filo = 1. - abs(dot(normalize(normal), normalize(vViewPosition)));
      diffuseColor.a = .1 + .72 * filo * filo * filo;
      #include <opaque_fragment>`); };
    comun = { piel, base: new THREE.MeshStandardMaterial({ color: '#4a2c1a', roughness: 0.45 }) };
  }
  const g = new THREE.Group(); g.name = 'pedazo_' + id;
  const u = uniformes(), mat = conBrillo(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, envMapIntensity: 0.8, side: THREE.DoubleSide }), u), cuerpo = new THREE.Mesh(k.cuerpo, mat); cuerpo.castShadow = cuerpo.receiveShadow = true; cuerpo.position.y = 0.028;
  const r = Math.max(k.tam.x, k.tam.z) / 2 + 0.03, base = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(r, 0.24), Math.min(r, 0.24) + 0.012, 0.028, 28), comun.base); base.position.y = 0.014; base.castShadow = base.receiveShadow = true;
  g.add(base, cuerpo); if (!q.huesos) { const piel = new THREE.Mesh(k.piel, comun.piel); piel.renderOrder = 2; piel.position.y = 0.028; g.add(piel); }
  g.rotation.y = q.giro ?? 0;
  return {
    grupo: g, tam: new THREE.Vector3(Math.max(k.tam.x, Math.min(r, 0.24) * 2), k.tam.y + 0.028, Math.max(k.tam.z, Math.min(r, 0.24) * 2)), apuntar: apuntador(cuerpo, k.arbol, m.ids),
    resaltar(id) { u.uPieza.value = id ? m.ids.indexOf(id) : -1; u.uBrillo.value = id ? 1 : 0; u.uApaga.value = id ? 0.5 : 0; },
    soltar() { g.removeFromParent(); mat.dispose(); base.geometry.dispose(); },
  };
}
