// Lee las mallas del Human Reference Atlas (HuBMAP, CC BY 4.0) que están en arte/hra/ y las pasa a los ejes de
// BodyParts3D: milímetros, derecha del cuerpo -> -X, adelante -> -Y, arriba -> +Z. Es un giro: no espeja.
import { readFileSync } from 'node:fs';

const abiertos = new Map();
function abrir(archivo) {
  if (!abiertos.has(archivo)) {
    const b = readFileSync(new URL(`../arte/hra/3d-vh-${archivo}.glb`, import.meta.url)), n = b.readUInt32LE(12);
    abiertos.set(archivo, { j: JSON.parse(b.toString('utf8', 20, 20 + n)), bin: b.subarray(28 + n) });
  }
  return abiertos.get(archivo);
}
function leer({ j, bin }, i) {
  const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [T, tam] = { 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4], 5121: ['readUInt8', 1] }[a.componentType];
  const paso = v.byteStride ?? tam * n, o = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), out = new Float64Array(a.count * n);
  for (let k = 0; k < a.count; k++) for (let e = 0; e < n; e++) out[k * n + e] = bin[T](o + k * paso + e * tam);
  return out;
}
/** `ref` = 'f-uterus/VH_F_body_of_uterus' -> { nombre, pos, idx } con los vértices repetidos ya soldados. */
export function hra(ref) {
  const [archivo, nombre] = ref.split('/'), g = abrir(archivo), nodo = g.j.nodes.find((n) => n.name === nombre);
  if (!nodo) throw new Error('No está en el Human Reference Atlas: ' + ref);
  if (nodo.matrix || nodo.rotation || nodo.scale || nodo.translation) throw new Error('Trae una transformación que no se aplica: ' + ref);
  const pos = [], idx = [], clave = new Map();
  for (const p of g.j.meshes[nodo.mesh].primitives) {
    const v = leer(g, p.attributes.POSITION), f = p.indices === undefined ? Float64Array.from({ length: v.length / 3 }, (_, i) => i) : leer(g, p.indices);
    const mapa = Array.from({ length: v.length / 3 }, (_, i) => {
      const q = [v[i * 3] * 1000, -v[i * 3 + 2] * 1000, v[i * 3 + 1] * 1000], k = q.map((x) => Math.round(x * 1000)).join();
      let n = clave.get(k);
      if (n === undefined) { n = pos.length / 3; clave.set(k, n); pos.push(...q); }
      return n;
    });
    for (let i = 0; i < f.length; i += 3) { const [a, b, c] = [mapa[f[i]], mapa[f[i + 1]], mapa[f[i + 2]]]; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  }
  return { nombre, pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}

// Distancia (en celdas, al cuadrado) de cada celda a la más cercana con valor 0. Felzenszwalb y Huttenlocher.
function distancias(f, dim) {
  const pasos = [1, dim[0], dim[0] * dim[1]], M = Math.max(...dim), v = new Int32Array(M), z = new Float64Array(M + 1), g = new Float64Array(M);
  for (let e = 0; e < 3; e++) {
    const n = dim[e], s = pasos[e], a = (e + 1) % 3, b = (e + 2) % 3;
    for (let i = 0; i < dim[a]; i++) for (let j = 0; j < dim[b]; j++) {
      const o = i * pasos[a] + j * pasos[b];
      for (let q = 0; q < n; q++) g[q] = f[o + q * s];
      let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
      for (let q = 1; q < n; q++) {
        let x = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]);
        while (x <= z[k]) { k--; x = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); }
        v[++k] = q; z[k] = x; z[k + 1] = Infinity;
      }
      for (let q = 0, p = 0; q < n; q++) { while (z[p + 1] < q) p++; f[o + q * s] = (q - v[p]) ** 2 + g[v[p]]; }
    }
  }
  return f;
}
/**
 * Junta partes abiertas en una sola superficie cerrada: engorda todo `r` mm, llena lo que queda adentro y vuelve a
 * achicar. Tapa las juntas de menos de 2r. `redes` es el extractor de superficie; cada vértice toma el color de la parte más cercana.
 */
export function fundir(partes, redes, H, r) {
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
  for (const { pos } of partes) for (let i = 0; i < pos.length; i++) { min[i % 3] = Math.min(min[i % 3], pos[i]); max[i % 3] = Math.max(max[i % 3], pos[i]); }
  const margen = r + 4 * H, o = min.map((v) => v - margen), dim = max.map((v, e) => Math.ceil((v - min[e] + 2 * margen) / H) + 1), N = dim[0] * dim[1] * dim[2];
  const f = new Float64Array(N).fill(1e12), celda = (x, y, z) => Math.round((x - o[0]) / H) + dim[0] * (Math.round((y - o[1]) / H) + dim[1] * Math.round((z - o[2]) / H));
  const color = new Map();
  for (const { pos, idx, color: c } of partes) for (let i = 0; i < idx.length; i += 3) { // puntos sobre cada triángulo, más juntos que una celda
    const [a, b, d] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], L = Math.max(...[[a, b], [b, d], [d, a]].map(([p, q]) => Math.hypot(pos[p] - pos[q], pos[p + 1] - pos[q + 1], pos[p + 2] - pos[q + 2]))), n = Math.ceil(L / (H * 0.7)) + 1;
    for (let u = 0; u <= n; u++) for (let w = 0; w <= n - u; w++) { const s = u / n, t = w / n, k = celda(...[0, 1, 2].map((e) => pos[a + e] + (pos[b + e] - pos[a + e]) * s + (pos[d + e] - pos[a + e]) * t)); f[k] = 0; color.set(k, c); }
  }
  distancias(f, dim);
  const R = (r / H) ** 2, afuera = new Float64Array(N).fill(1e12), cola = [0], S = [1, dim[0], dim[0] * dim[1]];
  afuera[0] = 0;
  while (cola.length) { const i = cola.pop(), c = [i % dim[0], Math.floor(i / S[1]) % dim[1], Math.floor(i / S[2])]; for (let e = 0; e < 3; e++) for (const s of [-1, 1]) { const x = c[e] + s; if (x < 0 || x >= dim[e]) continue; const j = i + s * S[e]; if (afuera[j] && f[j] > R) { afuera[j] = 0; cola.push(j); } } }
  distancias(afuera, dim);
  let q = Float32Array.from(afuera, (v) => Math.sqrt(v) * H - r - H * 0.5);
  for (const s of S) { const p = q.slice(); for (let i = s; i < N - s; i++) q[i] = (p[i - s] + 2 * p[i] + p[i + s]) / 4; }
  const m = redes(q, dim, o, H), col = new Float32Array(m.pos.length), llaves = [...color].map(([k, c]) => [o[0] + (k % dim[0]) * H, o[1] + (Math.floor(k / S[1]) % dim[1]) * H, o[2] + Math.floor(k / S[2]) * H, c]);
  const varios = new Set(partes.map((p) => p.color.join())).size > 1;
  for (let i = 0; i < m.pos.length; i += 3) {
    let mejor = 1e12, c = partes[0].color;
    if (varios) for (const p of llaves) { const d = (p[0] - m.pos[i]) ** 2 + (p[1] - m.pos[i + 1]) ** 2 + (p[2] - m.pos[i + 2]) ** 2; if (d < mejor) { mejor = d; c = p[3]; } }
    col.set(c, i);
  }
  for (let v = 0; v < 6; v++) { // funde el borde entre un color y otro
    const s = Float64Array.from(col), n = new Float64Array(col.length / 3).fill(1);
    for (let i = 0; i < m.idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = m.idx[i + k], b = m.idx[i + (k + 1) % 3]; for (let e = 0; e < 3; e++) s[a * 3 + e] += col[b * 3 + e]; n[a]++; }
    for (let i = 0; i < col.length; i++) col[i] = s[i] / n[Math.floor(i / 3)];
  }
  return { ...m, col };
}
