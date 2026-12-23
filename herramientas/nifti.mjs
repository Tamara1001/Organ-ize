// Superficie de una máscara NIfTI (.nii ya descomprimido) en los ejes de BodyParts3D. TotalSegmentator, CC BY 4.0.
import { redes } from './superficie.mjs';
export function superficie(buf, { paso = 0.6, borroso = 1.1 } = {}) {
  const d = new DataView(buf), D = [1, 2, 3].map((i) => d.getInt16(40 + i * 2, true)), V = [1, 2, 3].map((i) => d.getFloat32(76 + i * 4, true)), off = d.getFloat32(108, true), S = [0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => d.getFloat32(280 + r * 16 + c * 4, true)));
  if (d.getInt16(70, true) !== 2) throw new Error('Se esperaba una máscara de 8 bits');
  if (S.some((f, r) => f.slice(0, 3).some((v, c) => (r === c ? v <= 0 : Math.abs(v) > 1e-3)))) throw new Error('Orientación no prevista');
  const M = new Uint8Array(buf, off), a = [1e9, 1e9, 1e9], b = [-1, -1, -1];
  for (let i = 0, z = 0; z < D[2]; z++) for (let y = 0; y < D[1]; y++) for (let x = 0; x < D[0]; x++, i++) if (M[i]) [x, y, z].forEach((v, e) => { a[e] = Math.min(a[e], v); b[e] = Math.max(b[e], v); });
  const m = 4, n = a.map((v, e) => b[e] - v + 1 + 2 * m), F = new Float32Array(n[0] * n[1] * n[2]);
  for (let z = a[2], i; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) if (M[x + D[0] * (y + D[1] * z)]) { i = x - a[0] + m + n[0] * (y - a[1] + m + n[1] * (z - a[2] + m)); F[i] = 1; }
  // desenfoque gaussiano (en celdas) y remuestreo más fino: saca los escalones de 1,5 mm
  const R = Math.ceil(borroso * 3), g = Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-((i - R) ** 2) / (2 * borroso ** 2))), s = g.reduce((x, y) => x + y); let G = F;
  for (const [salto, largo] of [[1, n[0]], [n[0], n[1]], [n[0] * n[1], n[2]]]) { const O = new Float32Array(G.length); for (let i = 0; i < G.length; i++) { const p = Math.floor(i / salto) % largo; let t = 0; for (let k = -R; k <= R; k++) if (p + k >= 0 && p + k < largo) t += G[i + k * salto] * g[k + R]; O[i] = t / s; } G = O; }
  const N = n.map((v, e) => Math.floor(((v - 1) * V[e]) / paso)), Q = new Float32Array(N[0] * N[1] * N[2]);
  for (let z = 0, i = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++, i++) {
    const p = [x, y, z].map((v, e) => (v * paso) / V[e]), q = p.map(Math.floor), t = p.map((v, e) => v - q[e]); let v = 0;
    for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; v += G[q[0] + o[0] + n[0] * (q[1] + o[1] + n[1] * (q[2] + o[2]))] * o.reduce((w, c, e) => w * (c ? t[e] : 1 - t[e]), 1); }
    Q[i] = v - 0.42;
  }
  const r = redes(Q, N, [0, 0, 0], paso), pos = new Float32Array(r.pos.length);
  for (let i = 0; i < pos.length; i += 3) { pos[i] = -r.pos[i]; pos[i + 1] = -r.pos[i + 1]; pos[i + 2] = r.pos[i + 2]; } // NIfTI: derecha +X, adelante +Y. BodyParts3D: al revés (es un giro, no espeja)
  return { pos, idx: r.idx };
}
