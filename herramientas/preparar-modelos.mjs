// Convierte BodyParts3D (OBJ, mm) y unas pocas mallas del Human Reference Atlas en un único GLB liviano con todas las piezas del juego.
// Uso: npm run modelos
//
// Para cada pieza: junta sus partes, descarta caras internas, simplifica, orienta "acostada"
// sobre la mesa (sin espejar nunca, para no arruinar la lateralidad) y hornea color y sombra
// de contacto en los vértices.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { gunzipSync, unzipSync } from 'fflate';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import * as THREE from 'three';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { MeshBVH } from 'three-mesh-bvh';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { fundir, hra } from './hra.mjs';
import { redes } from './superficie.mjs';
import { orientar, ply } from './openear.mjs';
import { superficie } from './nifti.mjs';

await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;

const DIR = new URL('../arte/bodyparts3d/', import.meta.url);
const zips = ['partof_BP3D_4.0_obj_99.zip', 'isa_BP3D_4.0_obj_99.zip'].map((f) => readFileSync(new URL(f, DIR)));

// ---------- lectura ----------
const NOMBRES = new Map(); // FJxxxx -> nombre en inglés
unzipSync(zips[0], {
  filter: (f) => { if (f.name.endsWith('.obj')) NOMBRES.set(f.name.split('/').pop().slice(0, -4), ''); return false; },
});
const cache = new Map();
function cargar(ids) {
  for (const i of ids) if (i.includes('/') && !cache.has(i)) cache.set(i, i.startsWith('openear/') ? huesecillo(i) : i.startsWith('totalsegmentator/') ? tomografia(i) : hra(i)); // 'archivo/malla': Human Reference Atlas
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
const entero = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
// 'openear/zeta/malleus': huesecillo real, siempre como oído derecho
function huesecillo(ref) {
  const [, oido, hueso] = ref.split('/'), tres = Object.fromEntries(['malleus', 'incus', 'stapes'].map((h) => [h, ply(entero(readFileSync(new URL(`../arte/openear/${oido}-${h}.ply`, import.meta.url))))]));
  return { ...orientar(tres)[hueso], nombre: hueso };
}
// 'totalsegmentator/s0777-thyroid_gland': superficie de una tomografía real
function tomografia(ref) {
  let b = readFileSync(new URL(`../arte/${ref}.nii.gz`, import.meta.url));
  while (b[0] === 0x1f && b[1] === 0x8b) b = gunzipSync(b);
  return { ...superficie(entero(b), { borroso: 1.3 }), nombre: ref };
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
    if (m.col) col.set(m.col, a); else for (let i = 0; i < m.pos.length; i += 3) col.set(m.color, a + i);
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
// Apoya la pieza sobre su cara más ancha con el giro más corto posible (nunca espeja).
function recostar(pos) {
  const n = pos.length / 3, m = [0, 0, 0], C = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < pos.length; i++) m[i % 3] += pos[i] / n;
  for (let i = 0; i < pos.length; i += 3) {
    const [x, y, z] = [pos[i] - m[0], pos[i + 1] - m[1], pos[i + 2] - m[2]];
    C[0] += x * x; C[1] += x * y; C[2] += x * z; C[3] += y * y; C[4] += y * z; C[5] += z * z;
  }
  // eje de menor dispersión: iteración inversa
  const inv = new THREE.Matrix3().set(C[0], C[1], C[2], C[1], C[3], C[4], C[2], C[4], C[5]).invert(), v = new THREE.Vector3(0.1, 1, 0.1);
  for (let i = 0; i < 60; i++) v.applyMatrix3(inv).normalize();
  if (v.y < 0) v.negate();
  const q = new THREE.Quaternion().setFromUnitVectors(v, new THREE.Vector3(0, 1, 0)), w = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) w.fromArray(pos, i).applyQuaternion(q).toArray(pos, i);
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
async function lobulos(lado) {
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
async function textoPartes() {
  const f = new URL('partof_element_parts.txt', DIR);
  if (!existsSync(f)) writeFileSync(f, await (await fetch('https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_element_parts.txt')).text());
  return readFileSync(f, 'utf8').split(/\r?\n/);
}
const PARTES = (await textoPartes()).map((l) => l.split('\t'));
const concepto = (n, excluir = /$^/) => [...new Set(PARTES.filter((r) => r[1] === n).map((r) => r[2]))].filter((e) => !excluir.test(cargar([e])[0].nombre));

// ---------- catálogo ----------
const C = (h) => new THREE.Color(h).toArray();
const HUESO = '#f0dfbd';
const hueso = (id, ids, extra = {}) => ({ id, partes: [].concat(ids).map((i) => [i, HUESO]), tris: 3600, ...extra });
const organo = (id, ids, color, extra = {}) => ({ id, partes: [].concat(ids).map((i) => [i, color]), tris: 4600, ...extra });

const colorCorazon = (n) => /vein|sinus|cava/i.test(n) ? '#5d79b8' : /pulmonary/i.test(n) ? '#6f8bc4' : /aorta|arter|branch/i.test(n) ? '#e8554a' : /right atrium/i.test(n) ? '#c65a55' : /left atrium/i.test(n) ? '#b8504f' : '#cf5148';
const ROSAS = ['#f0a9a4', '#e8958f', '#f4b9b0'];
const colorCerebro = (n) => /cerebell/i.test(n) ? '#d58e93' : /pons|medulla|midbrain/i.test(n) ? '#ecd2b4' : ROSAS[(n.replace(/^(Left|Right) /, '').length) % 3];

const fundidas = (H, r, partes) => [suavizar(fundir(partes.map(([e, c]) => ({ ...cargar([e])[0], color: C(c) })), redes, H, r), 4, 0.5)];
const SEGMENTOS = [...Array.from({ length: 8 }, (_, i) => `C${i + 1}_segment_of_cervical_spinal_cord`),
  ...[['thoracic', 12], ['lumbar', 5], ['sacral', 5]].flatMap(([z, n]) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'].slice(0, n).map((o) => (z === 'thoracic' ? `${o}_thoracic_spinal_cord_segment` : `${o}_${z}_spinal_cord_segment`)))];
const PIEZAS = [
  hueso('femur_d', 'FJ3365'), hueso('femur_i', 'FJ3259'),
  hueso('tibia', 'FJ3387'), hueso('perone', 'FJ3366', { tris: 2400 }),
  hueso('rotula', 'FJ3381', { tris: 1600 }), hueso('calcaneo', 'FJ3360', { pose: 'latD', yaw: 90, tris: 2600 }),
  hueso('humero_d', 'FJ3368'), hueso('radio', 'FJ3349', { tris: 2600 }), hueso('cubito', 'FJ3391', { tris: 2600 }),
  hueso('escapula_d', 'FJ3384', { recostar: true, pose: 'post' }), hueso('escapula_i', 'FJ3279', { recostar: true, pose: 'post' }),
  hueso('clavicula', 'FJ3362', { recostar: true, pose: 'sup', yaw: 90, tris: 2200 }),
  hueso('esternon', ['FJ3153', 'FJ3178', 'FJ3290'], { recostar: true, tris: 2800 }),
  hueso('costilla', 'FJ3346', { recostar: true, pose: 'sup', yaw: 90, tris: 2600 }),
  hueso('vertebra', 'FJ3162', { pose: 'sup', yaw: 180 }), hueso('atlas', 'FJ3176', { pose: 'sup', yaw: 180, tris: 2800 }),
  hueso('coxal_d', 'FJ3152', { recostar: true, pose: 'latD' }), hueso('coxal_i', 'FJ3288', { recostar: true, pose: 'latI' }),
  hueso('mandibula', 'FJ3289', { pose: 'sup', yaw: 180, tris: 3000 }), hueso('escafoides', 'FJ3383', { tris: 1400 }),
  hueso('sacro', 'FJ3393', { recostar: true, tris: 3600 }), hueso('frontal', 'FJ3200', { tris: 3000 }),
  { id: 'corazon', tris: 8500, interno: true, partes: () => [
    ...concepto('heart', /cusp|leaflet|papillary|Cavity/i), 'FJ2428', 'FJ2422', 'FJ2423', 'FJ3411', 'FJ2966', 'FJ3645'].map((e) => [e, colorCorazon(cargar([e])[0].nombre)]) },
  { id: 'pulmon_d', tris: 6000, yaw: 0, malla: async () => (await lobulos('right')).map((m, i) => ({ ...m, color: C(['#f2a7a2', '#dd8587', '#f7c0b4'][i]) })) },
  { id: 'pulmon_i', tris: 5400, malla: async () => (await lobulos('left')).map((m, i) => ({ ...m, color: C(['#f2a7a2', '#dd8587'][i]) })) },
  organo('traquea', ['FJ2541', 'FJ2539', 'FJ2450'], '#a8d5cf', { tris: 5200 }),
  { id: 'higado', recostar: true, tris: 5200, interno: true, partes: () => [...NOMBRES.keys()].filter((e) => /^FJ(28(1[89]|2[0-4])|2409|2816)$/.test(e)).map((e) => [e, '#a14f3a']) },
  organo('vesicula', 'FJ2817', '#7fae5a', { tris: 2400 }),
  organo('estomago', 'FJ2564', '#f0a78a'), organo('esofago', 'FJ2563', '#e3917f', { tris: 2200 }),
  { id: 'intestino_delgado', tris: 11000, partes: () => concepto('small intestine', /Mesentery|mesoapp/i).map((e) => [e, /Duoden/i.test(cargar([e])[0].nombre) ? '#e58f6d' : '#f3b08f']) },
  { id: 'intestino_grueso', tris: 8000, partes: () => concepto('large intestine', /meso|artery/i).map((e) => [e, '#d98468']) },
  organo('pancreas', 'FJ1895', '#f3c262', { tris: 4200 }), organo('bazo', 'FJ2561', '#8d4568', { recostar: true, suave: 10 }),
  organo('rinon_d', 'FJ3147', '#a8433f', { suave: 4 }), organo('rinon_i', 'FJ3145', '#a8433f', { suave: 4 }),
  organo('vejiga', 'FJ3149', '#f2d27a', { tris: 2200, redondear: 20, pose: 'sup', yaw: 180 }), organo('suprarrenal', 'FJ3129', '#e9b23f', { tris: 2200 }),
  { id: 'encefalo', tris: 11000, interno: true, pose: 'latI', partes: () => [...NOMBRES.keys()].map((e) => [e, cargar([e])[0].nombre]).filter(([, n]) => /gyrus$|occipital lobe$|parietal lobule$|^Cerebellum$|^Pons$|^Medulla oblongata$|^Midbrain$|insula$|cuneus$/i.test(n)).map(([e, n]) => [e, colorCerebro(n)]) },
  // ---------- cráneo ----------
  hueso('parietal', 'FJ3380', { pose: 'latD', recostar: true, tris: 2200 }), hueso('temporal', 'FJ3386', { pose: 'latD', tris: 3000 }),
  hueso('occipital', 'FJ3309', { pose: 'post', tris: 2800 }), hueso('esfenoides', 'FJ3394', { tris: 3600 }), hueso('etmoides', 'FJ3199', { pose: 'latD', tris: 2600 }),
  hueso('maxilar', 'FJ3375', { pose: 'latD', tris: 3000 }), hueso('cigomatico', 'FJ3392', { pose: 'latD', tris: 1800 }), hueso('nasal', 'FJ3378', { recostar: true, tris: 1700 }),
  hueso('lagrimal', 'FJ3371', { pose: 'latD', recostar: true, tris: 1700 }), hueso('palatino', 'FJ3379', { pose: 'latD', tris: 1900 }), hueso('cornete', 'FJ3369', { pose: 'latD', recostar: true, tris: 1800 }),
  hueso('vomer', 'FJ3395', { pose: 'latD', recostar: true, tris: 1700 }), hueso('hioides', 'FJ3201', { pose: 'sup', yaw: 180, tris: 1800 }),
  ...[['incisivo', 'FJ1279'], ['canino', 'FJ1281'], ['premolar', 'FJ1277'], ['molar', 'FJ1276']].map(([id, e]) => ({ id, partes: [[e, '#f7f1e2']], tris: 1900 })),
  organo('cerebelo', ['FJ1781', 'FJ1830'], '#d58e93', { pose: 'post', tris: 5600 }),
  organo('tronco_encefalico', ['FJ1769', 'FJ1831', 'FJ1770', 'FJ1817', 'FJ1775', 'FJ1822', 'FJ1774', 'FJ1821'], '#ecd2b4', { tris: 4200, interno: true }),
  { id: 'ojo', tris: 3600, pose: 'ant', partes: [['FJ1368', '#f6f0ea'], ['FJ1348', '#6d9a86'], ['FJ1356', '#26222b']] },
  organo('lengua', 'FJ2761', '#dd7f80', { pose: 'sup', yaw: 180, tris: 2600, suave: 4 }),
  { id: 'laringe', tris: 4800, partes: [['FJ2808', '#a8d5cf'], ['FJ2769', '#8fc2c4'], ['FJ2775', '#cfe6df'], ['FJ2792', '#cfe6df'], ['FJ2776', '#cfe6df'], ['FJ2793', '#cfe6df'], ['FJ2770', '#f1cf9a']] },
  organo('submandibular', 'FJ2768', '#e6b285', { pose: 'latD', suave: 4, tris: 1900 }), organo('sublingual', 'FJ2767', '#e3a08a', { pose: 'latD', suave: 4, tris: 1900 }),
  organo('glandula_lagrimal', 'FJ1350', '#f0c3a0', { recostar: true, tris: 1800 }), organo('hipofisis', 'FJ1796', '#d9906f', { pose: 'latD', tris: 1800 }),
  // ---------- mano, pie, columna y costillas ----------
  ...[['semilunar', 'FJ3374'], ['piramidal', 'FJ3390'], ['pisiforme', 'FJ3382'], ['trapecio', 'FJ3388'], ['trapezoide', 'FJ3389'], ['hueso_grande', 'FJ3361'], ['ganchoso', 'FJ3367']].map(([id, e]) => hueso(id, e, { tris: 1700 })),
  ...['FJ3350', 'FJ3352', 'FJ3354', 'FJ3356', 'FJ3358'].map((e, i) => hueso(`metacarpiano_${i + 1}`, e, { pose: 'post', recostar: true, tris: 1800 })),
  hueso('falange_proximal_mano', 'FJ3325', { pose: 'post', recostar: true, tris: 1700 }), hueso('falange_media_mano', 'FJ3306', { pose: 'post', recostar: true, tris: 1700 }), hueso('falange_distal_mano', 'FJ3196', { pose: 'post', recostar: true, tris: 1700 }),
  hueso('astragalo', 'FJ3385', { pose: 'latD', yaw: 90, tris: 2400 }), hueso('navicular', 'FJ3308', { tris: 1800 }), hueso('cuboides', 'FJ3364', { pose: 'latD', yaw: 90, tris: 1800 }),
  hueso('cuna_medial', 'FJ3377', { pose: 'latI', yaw: 90, tris: 1800 }), hueso('cuna_intermedia', 'FJ3370', { pose: 'latI', yaw: 90, tris: 1700 }), hueso('cuna_lateral', 'FJ3373', { pose: 'latI', yaw: 90, tris: 1700 }),
  ...['FJ3351', 'FJ3353', 'FJ3355', 'FJ3357', 'FJ3359'].map((e, i) => hueso(`metatarsiano_${i + 1}`, e, { pose: 'sup', recostar: true, tris: 1800 })),
  hueso('falange_proximal_pie', 'FJ3310', { pose: 'sup', recostar: true, tris: 1700 }), hueso('falange_distal_pie', 'FJ3192', { pose: 'sup', recostar: true, tris: 1700 }),
  hueso('axis', 'FJ3177', { pose: 'post', tris: 3000 }), hueso('cervical', 'FJ3164', { pose: 'sup', yaw: 180, tris: 3000 }), hueso('prominente', 'FJ3172', { pose: 'sup', yaw: 180, tris: 3000 }), hueso('toracica', 'FJ3171', { pose: 'sup', yaw: 180, tris: 3000 }),
  hueso('costilla_1', 'FJ3334', { recostar: true, pose: 'sup', yaw: 90, tris: 2200 }), hueso('costilla_12', 'FJ3332', { recostar: true, pose: 'sup', yaw: 90, tris: 1700 }),
  // ---------- órganos ----------
  organo('timo', ['FJ3150', 'FJ3151'], '#f0b7a0', { tris: 2800 }), organo('diafragma', 'FJ3131', '#c9625c', { pose: 'sup', yaw: 180, tris: 5200 }),
  organo('duodeno', 'FJ2573', '#e58f6d', { tris: 2800 }), organo('apendice', 'FJ2565', '#dd8f74', { tris: 1800 }), organo('ureter', 'FJ3146', '#eec08a', { tris: 1900 }),
  organo('prostata', 'FJ3139', '#d8957f', { tris: 2000, suave: 4 }), { id: 'testiculo', tris: 2400, suave: 4, pose: 'latD', partes: [['FJ3142', '#eadfce'], ['FJ3141', '#d99a86']] },
  organo('vesicula_seminal', 'FJ3143', '#e8c98e', { pose: 'post', tris: 1900 }), organo('conducto_deferente', 'FJ3140', '#e9d2b0', { tris: 2200 }), organo('suprarrenal_d', 'FJ3130', '#e9b23f', { tris: 2200 }),
  // ---------- Human Reference Atlas ----------
  { id: 'utero', tris: 4600, malla: () => fundidas(0.8, 1.6, [...['fundus_of_uterus', 'body_of_uterus', 'posterior_wall_of_uterus', 'anterior_wall_of_uterus', 'cornua', 'lower_uterine_segment'].map((n) => ['f-uterus/VH_F_' + n, '#d9807c']), ...['cervix', 'external_cervical_os'].map((n) => ['f-uterus/VH_F_' + n, '#eba79b'])]) },
  { id: 'trompa', tris: 3600, interno: true, partes: [['isthmus_of_fallopian_tube_R', '#dd8f84'], ['ampulla_of_uterine_tube_R', '#e59c8d'], ['uterine_tube_infundibulum_R', '#e88a80'], ['fibria_of_uterine_tube_R', '#d9696a']].map(([n, c]) => ['f-fallopian-tube-r/VH_F_' + n, c]) },
  organo('ovario', 'f-ovary-r/VH_F_right_ovary', '#ecd9c6', { pose: 'latD', tris: 1800 }),
  organo('parotida', 'm-mouth/VH_M_parotid_gland_R', '#e9bd8b', { pose: 'latD', suave: 3, tris: 2800 }),
  organo('amigdala', 'm-palatine-tonsil-r/VH_M_palatine_tonsil_R', '#e08a86', { pose: 'latI', tris: 2600 }),
  { id: 'medula_espinal', tris: 5200, recostar: true, pose: 'post', malla: () => fundidas(0.9, 2, SEGMENTOS.map((n) => ['m-spinal-cord/VH_M_' + n, '#f0dcb4'])) },
  hueso('coccix', 'm-pelvis/VH_M_coccyx', { recostar: true, pose: 'ant', tris: 1800 }),
  // ---------- OpenEar y TotalSegmentator ----------
  // En la misma escala que el resto, los huesecillos serían ilegibles: van más grandes, como en una maqueta de aula
  hueso('martillo', 'openear/zeta/malleus', { recostar: true, pose: 'post', ampliar: 2.4 }),
  hueso('yunque', 'openear/zeta/incus', { pose: 'latI', ampliar: 2.4 }),
  hueso('estribo', 'openear/zeta/stapes', { recostar: true, pose: 'sup', yaw: -45, ampliar: 2.4 }),
  organo('tiroides', 'totalsegmentator/s0777-thyroid_gland', '#b8545a', { tris: 3600 }),
  // decoración
  { id: 'deco_craneo', tris: 8000, pose: 'pie', deco: true, interno: true, partes: () => concepto('skull', /eye|gingiv|cornea|lens|retina|scler|vitre|iris|choroid|chamber|muscle|cartil|disc/i).map((e) => [e, HUESO]) },
  { id: 'deco_esqueleto', tris: 34000, pose: 'pie', deco: true, partes: () => [...NOMBRES.keys()].filter((e) => { const n = +e.slice(2); return n >= 3152 && n <= 3394; }).map((e) => [e, HUESO]) },
];

// base: anterior -> +Y (arriba), superior -> -Z (lejos), derecha del cuerpo -> -X. det = +1
const M = (a, b, c) => new THREE.Matrix3().set(...a, ...b, ...c);
const POSES = {
  ant: M([1, 0, 0], [0, -1, 0], [0, 0, -1]),
  post: M([-1, 0, 0], [0, 1, 0], [0, 0, -1]),
  sup: M([1, 0, 0], [0, 0, 1], [0, -1, 0]),
  latD: M([0, -1, 0], [-1, 0, 0], [0, 0, -1]),
  latI: M([0, 1, 0], [1, 0, 0], [0, 0, -1]),
  pie: M([1, 0, 0], [0, 0, 1], [0, -1, 0]),
};
for (const [k, m] of Object.entries(POSES)) if (Math.abs(m.determinant() - 1) > 1e-6) throw new Error('La pose ' + k + ' espeja la pieza');

// ---------- proceso ----------
const doc = new Document(), buf = doc.createBuffer(), escena = doc.createScene();
const mat = doc.createMaterial('pieza').setRoughnessFactor(0.6).setMetallicFactor(0);
const solo = process.argv[2];
const vistos = new Set(); for (const p of PIEZAS) { if (vistos.has(p.id)) throw new Error('Repetida: ' + p.id); vistos.add(p.id); }
for (const p of PIEZAS) {
  if (solo && !solo.split(',').some((s) => p.id.startsWith(s))) continue;
  const t0 = Date.now();
  let ms;
  if (p.malla) ms = await p.malla();
  else {
    const partes = typeof p.partes === 'function' ? p.partes() : p.partes;
    const crudas = cargar(partes.map((q) => q[0])), total = crudas.reduce((s, m) => s + m.idx.length / 3, 0);
    const previo = p.tris * (p.interno ? 5 : 1.6);
    ms = crudas.map((m, i) => ({ ...simplificar(m.pos, m.idx, Math.max(60, Math.round((m.idx.length / 3 / total) * previo))), color: C(partes[i][1]) }));
  }
  let { pos, idx, col } = unir(ms);
  const caja = new THREE.Box3().setFromArray(pos), tam = caja.getSize(new THREE.Vector3()), mayor = Math.max(tam.x, tam.y, tam.z);
  if (p.interno) {
    const ao = oclusion(pos, idx, mayor * 2), q = [];
    for (let i = 0; i < idx.length; i += 3) if (Math.max(ao[idx[i]], ao[idx[i + 1]], ao[idx[i + 2]]) > 0.03) q.push(idx[i], idx[i + 1], idx[i + 2]);
    idx = new Uint32Array(q);
  }
  ({ pos, idx, col } = simplificar(pos, idx, p.tris, col));
  while (!p.deco && idx.length / 3 < 1700) ({ pos, idx, col } = subdividir({ pos, idx, col }));
  for (let i = 0; i < (p.suave ?? 0); i++) { suavizar({ pos, idx }, 1, 0.55); suavizar({ pos, idx }, 1, -0.5); }
  if (p.redondear) suavizar({ pos, idx }, p.redondear, 0.6);
  // orientar
  const rot = new THREE.Matrix3().multiplyMatrices(new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(((p.yaw ?? 0) * Math.PI) / 180)), POSES[p.pose ?? 'ant']);
  const v = new THREE.Vector3();
  const tam0 = p.deco ? 1 / 100 : (2.35 * Math.pow(mayor / 466, 0.55) / mayor) * (p.ampliar ?? 1);
  for (let i = 0; i < pos.length; i += 3) v.fromArray(pos, i).applyMatrix3(rot).multiplyScalar(tam0).toArray(pos, i);
  if (p.recostar) recostar(pos);
  const b = new THREE.Box3().setFromArray(pos), c = b.getCenter(new THREE.Vector3());
  for (let i = 0; i < pos.length; i += 3) { pos[i] -= c.x; pos[i + 1] -= b.min.y; pos[i + 2] -= c.z; }
  const s = b.getSize(new THREE.Vector3()), g = normales(pos, idx), N = g.attributes.normal.array;
  // color + sombra + cavidades
  const ao = oclusion(pos, idx, Math.max(s.x, s.y, s.z) * 0.55), k = curvatura(pos, idx, N), out = new Float32Array(pos.length);
  const esHueso = p.partes && !(typeof p.partes === 'function') ? p.partes[0][1] === HUESO : p.deco;
  for (let i = 0; i < ao.length; i++) {
    const a = Math.min(1, 0.25 + ao[i] * 0.95), cav = THREE.MathUtils.clamp(1 - k[i] * 1.5, 0.68, 1.14);
    for (let d = 0; d < 3; d++) {
      const tinte = esHueso ? [1, 1.45, 2.3][d] : [1, 1.5, 1.4][d]; // las zonas hundidas viran a cálido
      out[i * 3 + d] = Math.min(1, col[i * 3 + d] * Math.pow(a, tinte) * Math.pow(cav, tinte * 0.8));
    }
  }
  const acc = (n, a, t) => doc.createAccessor(n).setArray(a).setType(t).setBuffer(buf);
  const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc('i', idx, 'SCALAR'))
    .setAttribute('POSITION', acc('p', pos, 'VEC3')).setAttribute('NORMAL', acc('n', N, 'VEC3')).setAttribute('COLOR_0', acc('c', out, 'VEC3'));
  escena.addChild(doc.createNode(p.id).setMesh(doc.createMesh(p.id).addPrimitive(prim)));
  console.log(p.id.padEnd(18), String(idx.length / 3).padStart(6), 'tris', [s.x, s.y, s.z].map((n) => n.toFixed(2)).join(' x '), `${Date.now() - t0} ms`);
}
await doc.transform(reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8 }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const glb = await io.writeBinary(doc);
const salida = new URL(solo ? '../arte/prueba.glb' : '../public/modelos/piezas.glb', import.meta.url);
writeFileSync(salida, glb);
console.log('listo', (glb.length / 1e6).toFixed(2) + ' MB');
