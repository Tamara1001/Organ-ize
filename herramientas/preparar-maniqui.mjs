// Maniquí del Depósito: el esqueleto completo con las 38 piezas del juego en su lugar anatómico.
// Uso: node herramientas/preparar-maniqui.mjs   ->  public/modelos/maniqui.glb
//
// BodyParts3D usa un solo sistema de coordenadas (mm; x hacia la izquierda del cuerpo, y hacia atrás, z hacia
// arriba), así que nada se acomoda a mano: solo se pasa a metros. La lectura, la simplificación y los pulmones son
// los mismos de preparar-modelos.mjs (ese archivo genera piezas.glb al importarse, por eso están copiados).
//
// Nodos: uno por pieza con su id; "id__2" es el otro lado de un hueso que en el juego no tiene lado.
// fondo_hueso: el resto del esqueleto. fondo_piel: media silueta de piel, para dibujar translúcida.
import { readFileSync, writeFileSync } from 'node:fs';
import { unzipSync } from 'fflate';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;

const DIR = new URL('../arte/bodyparts3d/', import.meta.url);
const zips = ['partof_BP3D_4.0_obj_99.zip', 'isa_BP3D_4.0_obj_99.zip'].map((f) => readFileSync(new URL(f, DIR)));

// ---------- lectura ----------
const NOMBRES = new Map(); // FJxxxx
unzipSync(zips[0], {
  filter: (f) => { if (f.name.endsWith('.obj')) NOMBRES.set(f.name.split('/').pop().slice(0, -4), ''); return false; },
});
const cache = new Map();
function cargar(ids) {
  const faltan = new Set(ids.filter((i) => !cache.has(i)));
  for (const z of zips) {
    if (!faltan.size) break;
    const r = unzipSync(z, { filter: (f) => faltan.has(f.name.split('/').pop().slice(0, -4)) });
    for (const [n, data] of Object.entries(r)) {
      const id = n.split('/').pop().slice(0, -4);
      cache.set(id, parseObj(new TextDecoder().decode(data)));
      faltan.delete(id);
    }
  }
  if (faltan.size) throw new Error('No encontrado: ' + [...faltan]);
  return ids.map((i) => cache.get(i));
}
function parseObj(t) {
  const v = [], f = [], key = new Map(), remap = [];
  let nombre = '';
  for (const l of t.split('\n')) {
    if (l.startsWith('v ')) {
      const p = l.split(/\s+/);
      const k = p[1] + ',' + p[2] + ',' + p[3];
      let i = key.get(k);
      if (i === undefined) { i = v.length / 3; key.set(k, i); v.push(+p[1], +p[2], +p[3]); }
      remap.push(i);
    } else if (l.startsWith('f ')) {
      const p = l.trim().split(/\s+/).slice(1).map((s) => remap[parseInt(s) - 1]);
      for (let i = 1; i < p.length - 1; i++) if (p[0] !== p[i] && p[i] !== p[i + 1] && p[0] !== p[i + 1]) f.push(p[0], p[i], p[i + 1]);
    } else if (l.startsWith('# English name')) nombre = l.split(':')[1].trim();
  }
  return { nombre, pos: new Float32Array(v), idx: new Uint32Array(f) };
}

// ---------- geometría ----------
function compactar(pos, idx, col) {
  const m = new Map(), p = [], c = [], out = new Uint32Array(idx.length);
  for (let i = 0; i < idx.length; i++) {
    const a = idx[i];
    let n = m.get(a);
    if (n === undefined) { n = p.length / 3; m.set(a, n); p.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]); if (col) c.push(col[a * 3], col[a * 3 + 1], col[a * 3 + 2]); }
    out[i] = n;
  }
  return { pos: new Float32Array(p), idx: out, col: col ? new Float32Array(c) : null };
}
function simplificar(pos, idx, tris, col) {
  if (idx.length / 3 <= tris) return compactar(pos, idx, col);
  let r;
  if (col) [r] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, col, 3, [0.35, 0.35, 0.35], null, tris * 3, 1, []);
  else [r] = MeshoptSimplifier.simplify(idx, pos, 3, tris * 3, 1, []);
  if (r.length > tris * 3 * 1.5) [r] = MeshoptSimplifier.simplifySloppy(idx, pos, 3, null, tris * 3, 1);
  return compactar(pos, r, col);
}
function unir(ms) {
  let nv = 0, ni = 0;
  for (const m of ms) { nv += m.pos.length; ni += m.idx.length; }
  const pos = new Float32Array(nv), col = new Float32Array(nv), idx = new Uint32Array(ni);
  let a = 0, b = 0;
  for (const m of ms) {
    pos.set(m.pos, a);
    for (let i = 0; i < m.pos.length; i += 3) col.set(m.color, a + i);
    for (let i = 0; i < m.idx.length; i++) idx[b + i] = m.idx[i] + a / 3;
    a += m.pos.length; b += m.idx.length;
  }
  return { pos, idx, col };
}
function normales(pos, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return g;
}
function suavizar(m, n, k = 0.5) {
  const nv = m.pos.length / 3;
  for (let it = 0; it < n; it++) {
    const s = new Float32Array(m.pos.length), c = new Uint16Array(nv);
    for (let i = 0; i < m.idx.length; i += 3) for (let e = 0; e < 3; e++) {
      const a = m.idx[i + e], b = m.idx[i + (e + 1) % 3];
      for (let d = 0; d < 3; d++) { s[a * 3 + d] += m.pos[b * 3 + d]; s[b * 3 + d] += m.pos[a * 3 + d]; }
      c[a]++; c[b]++;
    }
    for (let i = 0; i < nv; i++) if (c[i]) for (let d = 0; d < 3; d++) m.pos[i * 3 + d] += (s[i * 3 + d] / c[i] - m.pos[i * 3 + d]) * k;
  }
  return m;
}
// las piezas con pocos triángulos en el original se subdividen para que no se vean facetadas
function subdividir({ pos, idx, col }) {
  const p = [...pos], c = [...col], q = [], mid = new Map();
  const medio = (a, b) => {
    const k = a < b ? a + '_' + b : b + '_' + a;
    let i = mid.get(k);
    if (i === undefined) { i = p.length / 3; mid.set(k, i); for (let d = 0; d < 3; d++) { p.push((pos[a * 3 + d] + pos[b * 3 + d]) / 2); c.push((col[a * 3 + d] + col[b * 3 + d]) / 2); } }
    return i;
  };
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, e] = [idx[i], idx[i + 1], idx[i + 2]], ab = medio(a, b), be = medio(b, e), ea = medio(e, a);
    q.push(a, ab, ea, ab, b, be, ea, be, e, ab, be, ea);
  }
  const m = { pos: new Float32Array(p), idx: new Uint32Array(q), col: new Float32Array(c) };
  suavizar(m, 1, 0.5); suavizar(m, 1, -0.52); suavizar(m, 1, 0.5); suavizar(m, 1, -0.5);
  return m;
}
// direcciones repartidas en una esfera
const DIRS = Array.from({ length: 48 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 48, r = Math.sqrt(1 - y * y), a = i * 2.399963;
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
});
function oclusion(pos, idx, alcance) {
  const g = normales(pos, idx), N = g.attributes.normal.array;
  const bvh = new MeshBVH(g.clone());
  const ao = new Float32Array(pos.length / 3), ray = new THREE.Ray(), n = new THREE.Vector3();
  for (let i = 0; i < ao.length; i++) {
    n.fromArray(N, i * 3);
    let tot = 0, libre = 0;
    for (const d of DIRS) {
      const c = d.dot(n);
      if (c <= 0.05) continue;
      tot += c;
      ray.origin.fromArray(pos, i * 3).addScaledVector(n, alcance * 0.006);
      ray.direction.copy(d);
      const h = bvh.raycastFirst(ray, THREE.DoubleSide);
      if (!h) libre += c; else if (h.distance < alcance) libre += c * (h.distance / alcance) ** 2; else libre += c;
    }
    ao[i] = tot ? libre / tot : 1;
  }
  return ao;
}
function curvatura(pos, idx, N) {
  const nv = pos.length / 3, s = new Float32Array(pos.length), c = new Uint16Array(nv), l = new Float32Array(nv);
  for (let i = 0; i < idx.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = idx[i + e], b = idx[i + (e + 1) % 3];
    let q = 0;
    for (let d = 0; d < 3; d++) { const w = pos[b * 3 + d] - pos[a * 3 + d]; q += w * w; s[a * 3 + d] += w; s[b * 3 + d] -= w; }
    q = Math.sqrt(q); l[a] += q; l[b] += q; c[a]++; c[b]++;
  }
  const k = new Float32Array(nv);
  for (let i = 0; i < nv; i++) if (c[i]) k[i] = (s[i * 3] * N[i * 3] + s[i * 3 + 1] * N[i * 3 + 1] + s[i * 3 + 2] * N[i * 3 + 2]) / l[i];
  return k; // positivo = hueco, negativo = saliente
}
// ---------- pulmones por lóbulo ----------
// BodyParts3D no trae la superficie pulmonar. Es una reconstrucción APROXIMADA: el interior de la
// caja torácica, menos el corazón y la cúpula del diafragma, cortado por las cisuras.
function lobulos(lado) {
  const costado = lado === 'right' ? -1 : 1, L = lado === 'right' ? 'right' : 'left';
  const ord = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth'];
  const costillas = cargar(ord.flatMap((o) => concepto(`${L} ${o} rib`))).map((m) => muestrear(m.pos, 160)).flat();
  const casco = new ConvexHull().setFromPoints(costillas.map((p) => new THREE.Vector3(...p)));
  const planos = casco.faces.map((f) => [f.normal.x, f.normal.y, f.normal.z, f.constant]);
  const corazon = cargar(['FJ2438', 'FJ2439', 'FJ2422', 'FJ2423', 'FJ2428']).map((m) => muestrear(m.pos, 260)).flat();
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (const p of costillas) for (let d = 0; d < 3; d++) { min[d] = Math.min(min[d], p[d] - 6); max[d] = Math.max(max[d], p[d] + 6); }
  const H = 3, dim = max.map((m, d) => Math.ceil((m - min[d]) / H) + 1), [nx, ny, nz] = dim, N = nx * ny * nz;
  const yf = min[1] + 14, yb = max[1] - 14, zt = max[2] - 4, zb = 1166, alto = zt - zb;
  const cx = costado * 72, cy = (yf + yb) / 2 - 8, base = new Float32Array(N), oblicua = new Float32Array(N), horizontal = new Float32Array(N);
  for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) {
    const X = min[0] + x * H, Y = min[1] + y * H, Z = min[2] + z * H;
    let q = -1e9;
    for (const p of planos) { const w = p[0] * X + p[1] * Y + p[2] * Z - p[3]; if (w > q) q = w; }
    let c = 1e9;
    for (const p of corazon) { const w = (p[0] - X) ** 2 + (p[1] - Y) ** 2 + (p[2] - Z) ** 2; if (w < c) c = w; }
    const piso = Z - (zb - 34 * ((Y - yf) / (yb - yf))), cupula = Math.hypot(X - cx, Y - cy, Z - (zb - 62)) - 84;
    base[i] = Math.min(-q - 11, Math.sqrt(c) - 9, X * costado - 12, piso, cupula);
    const t = (Y - yf) / (yb - yf);
    oblicua[i] = (Z - (zb + alto * (0.0 + 0.7 * t))) * 0.75 + 2.2 * Math.sin(X * 0.06); // > 0: por encima de la cisura oblicua
    horizontal[i] = Z - (zb + alto * 0.47) - 2 * Math.sin(X * 0.07);
  }
  for (let it = 0; it < 8; it++) for (const s of [1, nx, nx * ny]) {
    const o = base.slice();
    for (let i = s; i < N - s; i++) base[i] = (o[i - s] + 2 * o[i] + o[i + s]) / 4;
  }
  const G = 1.3; // media separación de la cisura
  const campos = lado === 'right'
    ? [(i) => Math.min(oblicua[i], horizontal[i]), (i) => -oblicua[i], (i) => Math.min(oblicua[i], -horizontal[i])]
    : [(i) => oblicua[i], (i) => -oblicua[i]];
  return campos.map((c) => {
    const f = new Float32Array(N);
    for (let i = 0; i < N; i++) { const a = base[i], b = c(i) - G, h = Math.max(6 - Math.abs(a - b), 0) / 6; f[i] = Math.min(a, b) - h * h * 1.5; } // mínimo suave: bordes redondeados
    return suavizar(mayorParte(redes(f, dim, min, H)), 7, 0.5);
  });
}
// se queda con el trozo conectado más grande
function mayorParte({ pos, idx }) {
  const r = Int32Array.from({ length: pos.length / 3 }, (_, i) => i), raiz = (i) => { while (r[i] !== i) i = r[i] = r[r[i]]; return i; };
  for (let i = 0; i < idx.length; i += 3) { r[raiz(idx[i])] = raiz(idx[i + 1]); r[raiz(idx[i + 1])] = raiz(idx[i + 2]); }
  const n = new Map(); for (let i = 0; i < idx.length; i += 3) { const k = raiz(idx[i]); n.set(k, (n.get(k) ?? 0) + 1); }
  const m = [...n].sort((a, b) => b[1] - a[1])[0][0], q = [];
  for (let i = 0; i < idx.length; i += 3) if (raiz(idx[i]) === m) q.push(idx[i], idx[i + 1], idx[i + 2]);
  return compactar(pos, new Uint32Array(q));
}
function muestrear(pos, n) {
  const o = [], paso = Math.max(1, Math.floor(pos.length / 3 / n));
  for (let i = 0; i < pos.length / 3; i += paso) o.push([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]);
  return o;
}
// "surface nets": superficie donde f = 0 (f > 0 es adentro)
function redes(f, [nx, ny, nz], o, H) {
  const at = (x, y, z) => x + nx * (y + ny * z), id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let c = 0, px = 0, py = 0, pz = 0;
    for (let a = 0; a < 8; a++) for (const d of [1, 2, 4]) {
      if (a & d) continue;
      const b = a | d, va = f[at(x + (a & 1), y + ((a >> 1) & 1), z + (a >> 2))], vb = f[at(x + (b & 1), y + ((b >> 1) & 1), z + (b >> 2))];
      if (va > 0 === vb > 0) continue;
      const t = va / (va - vb);
      px += (a & 1) + (d === 1 ? t : 0); py += ((a >> 1) & 1) + (d === 2 ? t : 0); pz += (a >> 2) + (d === 4 ? t : 0); c++;
    }
    if (c) { id[at(x, y, z)] = pos.length / 3; pos.push(o[0] + (x + px / c) * H, o[1] + (y + py / c) * H, o[2] + (z + pz / c) * H); }
  }
  const S = [1, nx, nx * ny];
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = at(x, y, z);
    for (let d = 0; d < 3; d++) {
      const s = f[i] > 0, t = f[i + S[d]] > 0;
      if (s === t) continue;
      const u = S[(d + 1) % 3], v = S[(d + 2) % 3], q = [id[i], id[i - u], id[i - u - v], id[i - v]];
      if (q.some((k) => k < 0)) continue;
      if (s) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}
const PARTES = readFileSync(new URL('partof_element_parts.txt', DIR), 'utf8').split(/\r?\n/).map((l) => l.split('\t'));
const concepto = (n, excluir = /$^/) => [...new Set(PARTES.filter((r) => r[1] === n).map((r) => r[2]))].filter((e) => !excluir.test(cargar([e])[0].nombre));

// ---------- catálogo ----------
const C = (h) => new THREE.Color(h).toArray();
const colorCorazon = (n) => /vein|sinus|cava/i.test(n) ? '#5d79b8' : /pulmonary/i.test(n) ? '#6f8bc4' : /aorta|arter|branch/i.test(n) ? '#e8554a' : /right atrium/i.test(n) ? '#c65a55' : /left atrium/i.test(n) ? '#b8504f' : '#cf5148';
const ROSAS = ['#f0a9a4', '#e8958f', '#f4b9b0'];
const colorCerebro = (n) => /cerebell/i.test(n) ? '#d58e93' : /pons|medulla|midbrain/i.test(n) ? '#ecd2b4' : ROSAS[(n.replace(/^(Left|Right) /, '').length) % 3];
// Pintura de yeso: el fondo es marfil apagado y cada hueso del juego lleva su tono, distinto del vecino.
const FONDO = '#e4dcc9', CARTILAGO = '#b9c9cc', DIENTE = '#f6f1e4', MEDULA = '#b4614c';
const pintura = (c) => '#' + new THREE.Color(c).lerp(new THREE.Color('#ecdfc4'), 0.07).getHexString();
const hu = (id, partes, color, ...r) => h(id, partes, pintura(color), ...r);
const h = (id, partes, color, tris, extra = {}) => ({ id, partes: [].concat(partes).map((i) => [i, color]), tris, ...extra });
const dientes = (...t) => t.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => 'FJ' + (a + i)));
const PIEZAS = [
  hu('femur_d', 'FJ3365', '#e0a94e', 1500), hu('femur_i', 'FJ3259', '#e0a94e', 1500),
  hu('tibia', 'FJ3387', '#cf7d56', 1100), hu('tibia__2', 'FJ3282', '#cf7d56', 1100),
  hu('perone', 'FJ3366', '#7fa88a', 700), hu('perone__2', 'FJ3260', '#7fa88a', 700),
  hu('rotula', 'FJ3381', '#c9605a', 306), hu('rotula__2', 'FJ3275', '#c9605a', 306),
  hu('calcaneo', 'FJ3360', '#d9b548', 800), hu('calcaneo__2', 'FJ3256', '#d9b548', 800),
  hu('humero_d', 'FJ3368', '#e0a94e', 1500),
  hu('radio', 'FJ3349', '#cf7d56', 672), hu('radio__2', 'FJ3277', '#cf7d56', 672),
  hu('cubito', 'FJ3391', '#7fa88a', 800), hu('cubito__2', 'FJ3286', '#7fa88a', 800),
  hu('escafoides', 'FJ3383', '#d2483f', 322), hu('escafoides__2', 'FJ3278', '#d2483f', 322),
  hu('escapula_d', 'FJ3384', '#86a7bd', 1700), hu('escapula_i', 'FJ3279', '#86a7bd', 1700),
  hu('clavicula', 'FJ3362', '#c9605a', 800), hu('clavicula__2', 'FJ3237', '#c9605a', 800),
  hu('esternon', ['FJ3153', 'FJ3178', 'FJ3290'], '#e0a94e', 1500),
  hu('costilla', 'FJ3346', '#cf7d56', 1000), hu('costilla__2', 'FJ3234', '#cf7d56', 1000),
  hu('vertebra', 'FJ3162', '#cf7d56', 1500), hu('atlas', 'FJ3176', '#c9605a', 1100),
  hu('coxal_d', 'FJ3152', '#86a7bd', 2374), hu('coxal_i', 'FJ3288', '#86a7bd', 2374),
  hu('sacro', 'FJ3393', '#d9b548', 2600), hu('frontal', 'FJ3200', '#86a7bd', 2800),
  { id: 'mandibula', tris: 3600, partes: [['FJ3289', '#d79a5e'], ...dientes([1254, 1260], [1268, 1274]).map((e) => [e, DIENTE])] },
  { id: 'corazon', tris: 7000, interno: true, partes: () => [
    ...concepto('heart', /cusp|leaflet|papillary|Cavity/i), 'FJ2428', 'FJ2422', 'FJ2423', 'FJ3411', 'FJ2966', 'FJ3645'].map((e) => [e, colorCorazon(cargar([e])[0].nombre)]) },
  { id: 'pulmon_d', tris: 4600, malla: () => lobulos('right').map((m, i) => ({ ...m, color: C(['#f2a7a2', '#dd8587', '#f7c0b4'][i]) })) },
  { id: 'pulmon_i', tris: 4200, malla: () => lobulos('left').map((m, i) => ({ ...m, color: C(['#f2a7a2', '#dd8587'][i]) })) },
  h('traquea', ['FJ2541', 'FJ2539', 'FJ2450'], '#a8d5cf', 3600),
  { id: 'higado', tris: 4200, interno: true, partes: () => [...NOMBRES.keys()].filter((e) => /^FJ(28(1[89]|2[0-4])|2409|2816)$/.test(e)).map((e) => [e, '#a14f3a']) },
  h('vesicula', 'FJ2817', '#7fae5a', 1200), h('estomago', 'FJ2564', '#f0a78a', 1810, { suave: 2 }), h('esofago', 'FJ2563', '#e3917f', 2400, { fino: true }),
  { id: 'intestino_delgado', tris: 9500, partes: () => concepto('small intestine', /Mesentery|mesoapp/i).map((e) => [e, /Duoden/i.test(cargar([e])[0].nombre) ? '#e58f6d' : '#f3b08f']) },
  { id: 'intestino_grueso', tris: 7000, partes: () => concepto('large intestine', /meso|artery/i).map((e) => [e, '#d98468']) },
  h('pancreas', 'FJ1895', '#f3c262', 2600), h('bazo', 'FJ2561', '#8d4568', 1330, { suave: 10 }),
  h('rinon_d', 'FJ3147', '#a8433f', 1500, { suave: 4 }), h('rinon_i', 'FJ3145', '#a8433f', 1500, { suave: 4 }),
  h('vejiga', 'FJ3149', '#f2d27a', 1000, { fino: true, redondear: 5 }),
  h('suprarrenal', 'FJ3129', '#e9b23f', 1200), h('suprarrenal__2', 'FJ3130', '#e9b23f', 1200),
  { id: 'encefalo', tris: 10000, interno: true, partes: () => [...NOMBRES.keys()].map((e) => [e, cargar([e])[0].nombre]).filter(([, n]) => /gyrus$|occipital lobe$|parietal lobule$|^Cerebellum$|^Pons$|^Medulla oblongata$|^Midbrain$|insula$|cuneus$/i.test(n)).map(([e, n]) => [e, colorCerebro(n)]) },
];

// ---------- cortes ----------
// Se queda con el lado donde n·p + d >= 0. Devuelve también el contorno del corte, para taparlo.
function cortar({ pos, idx }, n, d) {
  const p = [...pos], q = [], borde = [], nuevos = new Map(), nv = pos.length / 3, s = new Float32Array(nv);
  for (let i = 0; i < nv; i++) s[i] = n[0] * pos[i * 3] + n[1] * pos[i * 3 + 1] + n[2] * pos[i * 3 + 2] + d;
  const cruce = (a, b) => {
    const k = a < b ? a + '_' + b : b + '_' + a; let i = nuevos.get(k);
    if (i === undefined) { const t = s[a] / (s[a] - s[b]); i = p.length / 3; nuevos.set(k, i); for (let e = 0; e < 3; e++) p.push(pos[a * 3 + e] + (pos[b * 3 + e] - pos[a * 3 + e]) * t); }
    return i;
  };
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]], poli = [], c = [];
    for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3]; if (s[a] >= 0) poli.push(a); if (s[a] >= 0 !== s[b] >= 0) { const x = cruce(a, b); poli.push(x); c.push([x, s[a] >= 0]); } }
    for (let e = 1; e < poli.length - 1; e++) q.push(poli[0], poli[e], poli[e + 1]);
    if (c.length === 2) borde.push(c[0][1] ? [c[0][0], c[1][0]] : [c[1][0], c[0][0]]);
  }
  return { ...compactar(new Float32Array(p), new Uint32Array(q)), borde: borde.map((b) => b.map((i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]])) };
}
// tapa el corte de una costilla con un abanico
function tapa(borde, n) {
  if (!borde.length) return null;
  const c = [0, 0, 0], pos = [], idx = [], k = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (const [p] of borde) for (let e = 0; e < 3; e++) c[e] += p[e] / borde.length;
  k.fromArray(c);
  for (const [p, q] of borde) { const i = pos.length / 3; pos.push(...p, ...q, ...c); const giro = a.fromArray(p).sub(k).cross(b.fromArray(q).sub(k)).dot(new THREE.Vector3(...n)); idx.push(...(giro < 0 ? [i, i + 1, i + 2] : [i + 1, i, i + 2])); }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}
const area = ({ pos, idx }) => { let s = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < idx.length; i += 3) { a.fromArray(pos, idx[i] * 3); s += b.fromArray(pos, idx[i + 1] * 3).sub(a).cross(c.fromArray(pos, idx[i + 2] * 3).sub(a)).length() / 2; } return s; };
const visibles = (m, umbral) => { const ao = oclusion(m.pos, m.idx, 5000), q = []; for (let i = 0; i < m.idx.length; i += 3) if (Math.max(ao[m.idx[i]], ao[m.idx[i + 1]], ao[m.idx[i + 2]]) > umbral) q.push(m.idx[i], m.idx[i + 1], m.idx[i + 2]); return { ...m, idx: new Uint32Array(q) }; };

// ---------- esqueleto de fondo ----------
const usados = new Set(PIEZAS.flatMap((p) => (Array.isArray(p.partes) ? p.partes.map((q) => q[0]) : [])));
// El costado izquierdo del cuerpo queda abierto, como en los torsos de facultad: sin parietal, con las costillas
// aserradas por delante (menos la 1.ª y la 7.ª) y sin sus cartílagos. El derecho queda entero.
const FUERA = new Set(['FJ3274', 'FJ3242', 'FJ3245', 'FJ3248', 'FJ3251', 'FJ3254']);
const ASERRADAS = new Set(['FJ3229', 'FJ3230', 'FJ3231', 'FJ3232', 'FJ3233', 'FJ3235', 'FJ3236', 'FJ3225', 'FJ3226']);
const SIERRA = [[0, 1, 0], 70];
function fondoHueso(total) {
  const ids = [...NOMBRES.keys()].filter((e) => { const n = +e.slice(2); return n >= 3152 && n <= 3394 && !usados.has(e) && !FUERA.has(e); }).concat(dientes([1261, 1267], [1275, 1281]));
  const ms = cargar(ids), peso = ms.map((m) => Math.sqrt(area(m))), suma = peso.reduce((a, b) => a + b, 0), out = [];
  ms.forEach((m, i) => {
    const color = C(/cartilage|disk/i.test(m.nombre) ? CARTILAGO : /tooth/i.test(m.nombre) ? DIENTE : FONDO);
    let s = simplificar(m.pos, m.idx, Math.max(56, Math.round((peso[i] / suma) * total)));
    if (ASERRADAS.has(ids[i])) { const c = cortar(s, ...SIERRA), t = tapa(c.borde, SIERRA[0]); s = c; if (t) out.push({ ...t, color: C(MEDULA) }); }
    out.push({ ...s, color });
  });
  return out;
}
// ---------- piel: media silueta (mitad derecha del cuerpo) ----------
function piel(tris) {
  const [m] = cargar(['FJ2810']);
  let s = simplificar(m.pos, m.idx, tris * 5);
  s = visibles(s, 0.12);
  s = mayorParte(compactar(s.pos, s.idx));
  s = cortar(suavizar(simplificar(s.pos, s.idx, tris * 2), 2, 0.5), [-1, 0, 0], 0);
  const q = [], P = s.pos; // la entrepierna queda lisa
  for (let i = 0; i < s.idx.length; i += 3) { const a = s.idx[i] * 3; if (!(P[a] > -45 && P[a + 1] < -100 && P[a + 2] > 650 && P[a + 2] < 815)) q.push(s.idx[i], s.idx[i + 1], s.idx[i + 2]); }
  return compactar(P, new Uint32Array(q));
}

// ---------- armado ----------
const t0 = Date.now(), listas = [];
// Las normales salen de la malla original: con pocos triángulos, las superficies curvas igual se ven lisas.
const clave = (p, i) => Math.round(p[i] * 50) + ',' + Math.round(p[i + 1] * 50) + ',' + Math.round(p[i + 2] * 50);
function finas(mallas) {
  const m = new Map();
  for (const { pos, idx } of mallas) {
    let N = normales(pos, idx).attributes.normal.array;
    for (let it = 0; it < 2; it++) { const s = N.slice(); for (let i = 0; i < idx.length; i += 3) for (let e = 0; e < 3; e++) { const a = idx[i + e] * 3, b = idx[i + (e + 1) % 3] * 3; for (let d = 0; d < 3; d++) { s[a + d] += N[b + d] * 0.5; s[b + d] += N[a + d] * 0.5; } } for (let i = 0; i < s.length; i += 3) { const l = Math.hypot(s[i], s[i + 1], s[i + 2]) || 1; s[i] /= l; s[i + 1] /= l; s[i + 2] /= l; } N = s; }
    for (let i = 0; i < pos.length; i += 3) m.set(clave(pos, i), [N[i], N[i + 1], N[i + 2]]);
  }
  return m;
}
const agregar = (id, ms, op = {}, origen = null) => {
  let { pos, idx, col } = unir(ms);
  if (op.interno) { const v = visibles({ pos, idx, col }, 0.03); idx = v.idx; }
  if (op.tris) ({ pos, idx, col } = simplificar(pos, idx, op.tris, col));
  if (op.fino) while (idx.length / 3 < op.tris * 0.7) ({ pos, idx, col } = subdividir({ pos, idx, col }));
  for (let i = 0; i < (op.suave ?? 0); i++) { suavizar({ pos, idx }, 1, 0.55); suavizar({ pos, idx }, 1, -0.5); }
  if (op.redondear) suavizar({ pos, idx }, op.redondear, 0.6);
  const nor = normales(pos, idx).attributes.normal.array, f = origen && !op.suave && !op.fino ? finas(origen) : null;
  if (f) for (let i = 0; i < pos.length; i += 3) { const n = f.get(clave(pos, i)); if (n && n[0] * nor[i] + n[1] * nor[i + 1] + n[2] * nor[i + 2] > 0.35) nor.set(n, i); }
  listas.push({ id, pos, idx, col, nor });
};
for (const p of PIEZAS) {
  let ms, origen;
  if (p.malla) origen = ms = p.malla();
  else {
    const partes = typeof p.partes === 'function' ? p.partes() : p.partes, crudas = (origen = cargar(partes.map((q) => q[0]))), total = crudas.reduce((s, m) => s + m.idx.length / 3, 0), previo = p.tris * (p.interno ? 5 : 1.6);
    ms = crudas.map((m, i) => ({ ...simplificar(m.pos, m.idx, Math.max(60, Math.round((m.idx.length / 3 / total) * previo))), color: C(partes[i][1]) }));
  }
  agregar(p.id, ms, p, origen);
}
const silueta = piel(9000);
agregar('fondo_hueso', fondoHueso(35000), {}, [...NOMBRES.keys()].filter((e) => +e.slice(2) >= 3152 && +e.slice(2) <= 3394 && cache.has(e)).map((e) => cache.get(e)));
console.log('mallas', Date.now() - t0, 'ms');

// Sombra de contacto de todo el conjunto: cada órgano oscurece a su vecino.
const ORGANOS = new Set(PIEZAS.slice(PIEZAS.findIndex((p) => p.id === 'corazon')).map((p) => p.id)); // los órganos
const ALCANCE = 110, K = 0.00099, ATRAS = -95, SUELA = -78; // 1,70 m con la piel; origen entre los pies, a la altura de la suela
{
  const u = unir(listas.map((l) => ({ ...l, color: [0, 0, 0] }))), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(u.pos, 3)); g.setIndex(new THREE.BufferAttribute(u.idx, 1));
  const bvh = new MeshBVH(g), ray = new THREE.Ray(), n = new THREE.Vector3();
  for (const l of listas) {
    const N = l.nor, k = curvatura(l.pos, l.idx, N), out = new Float32Array(l.pos.length), organo = ORGANOS.has(l.id);
    for (let i = 0; i < k.length; i++) {
      n.fromArray(N, i * 3); let tot = 0, libre = 0;
      for (const d of DIRS) {
        const c = d.dot(n); if (c <= 0.05) continue; tot += c;
        ray.origin.fromArray(l.pos, i * 3).addScaledVector(n, 0.7); ray.direction.copy(d);
        const t = bvh.raycastFirst(ray, THREE.DoubleSide); libre += !t || t.distance > ALCANCE ? c : c * (t.distance / ALCANCE) ** 1.2;
      }
      const a = Math.min(1, 0.3 + (tot ? libre / tot : 1) * 0.9), cav = THREE.MathUtils.clamp(1 - k[i] * 1.5, 0.7, 1.14);
      for (let d = 0; d < 3; d++) { const tinte = (organo ? [1, 1.4, 1.35] : [1, 1.3, 1.8])[d]; out[i * 3 + d] = Math.min(1, l.col[i * 3 + d] * Math.pow(a, tinte) * Math.pow(cav, tinte * 0.8)); }
    }
    l.col = out;
  }
}
console.log('sombras', Date.now() - t0, 'ms');
listas.push({ id: 'fondo_piel', pos: silueta.pos, idx: silueta.idx, nor: normales(silueta.pos, silueta.idx).attributes.normal.array });

const doc = new Document(), buf = doc.createBuffer(), escena = doc.createScene(), mat = doc.createMaterial('maniqui');
const acc = (n, a, t) => doc.createAccessor(n).setArray(a).setType(t).setBuffer(buf);
let tris = 0;
for (const l of listas) {
  const p = new Float32Array(l.pos.length), n = new Float32Array(l.pos.length);
  for (let i = 0; i < p.length; i += 3) {
    p[i] = l.pos[i] * K; p[i + 1] = (l.pos[i + 2] - SUELA) * K; p[i + 2] = (ATRAS - l.pos[i + 1]) * K;
    n[i] = l.nor[i]; n[i + 1] = l.nor[i + 2]; n[i + 2] = -l.nor[i + 1];
  }
  const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc('i', l.idx, 'SCALAR')).setAttribute('POSITION', acc('p', p, 'VEC3')).setAttribute('NORMAL', acc('n', n, 'VEC3'));
  if (l.col) prim.setAttribute('COLOR_0', acc('c', l.col, 'VEC3'));
  escena.addChild(doc.createNode(l.id).setMesh(doc.createMesh(l.id).addPrimitive(prim)));
  tris += l.idx.length / 3; console.log(l.id.padEnd(18), String(l.idx.length / 3).padStart(6));
}
await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const glb = await new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).writeBinary(doc);
writeFileSync(new URL('../public/modelos/maniqui.glb', import.meta.url), glb);
console.log('listo', tris, 'triángulos,', (glb.length / 1e6).toFixed(2), 'MB,', Date.now() - t0, 'ms');
