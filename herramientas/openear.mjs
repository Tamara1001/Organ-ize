// Huesecillos reales de OpenEar (CC BY 4.0). Los archivos vienen en los ejes del tomógrafo, así que cada oído se orienta
// solo, por anatomía: del martillo al estribo se va hacia adentro, la cabeza del martillo está arriba y el yunque, atrás.
// Recibe los archivos ya leídos (ArrayBuffer), para servir en Node y en el navegador.
export function ply(buf) {
  const d = new DataView(buf), t = new TextDecoder('latin1').decode(new Uint8Array(buf, 0, Math.min(12000, buf.byteLength))), fin = t.indexOf('end_header\n') + 11, cab = t.slice(0, fin);
  if (!cab.includes('binary_little_endian')) throw new Error('PLY no previsto');
  const nv = +/element vertex (\d+)/.exec(cab)[1], nf = +/element face (\d+)/.exec(cab)[1], tam = { float: 4, float32: 4, double: 8, uchar: 1, uint8: 1, char: 1, int: 4, uint: 4, short: 2, ushort: 2 };
  const paso = [...cab.split('element face')[0].matchAll(/property (\w+) (\w+)\n/g)].reduce((s, m) => s + tam[m[1]], 0), extra = [...cab.split('element face')[1].matchAll(/property (?!list)(\w+) (\w+)\n/g)].reduce((s, m) => s + tam[m[1]], 0);
  const pos = new Float32Array(nv * 3), idx = []; let o = fin;
  for (let i = 0; i < nv; i++, o += paso) for (let e = 0; e < 3; e++) pos[i * 3 + e] = d.getFloat32(o + e * 4, true);
  for (let i = 0; i < nf; i++) { const n = d.getUint8(o); o++; const q = []; for (let k = 0; k < n; k++, o += 4) q.push(d.getInt32(o, true)); for (let k = 1; k < n - 1; k++) idx.push(q[0], q[k], q[k + 1]); o += extra; }
  return { pos, idx: new Uint32Array(idx) };
}
const resta = (a, b) => a.map((v, e) => v - b[e]), punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unidad = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
const centro = ({ pos }) => { const c = [0, 0, 0]; for (let i = 0; i < pos.length; i++) c[i % 3] += pos[i] / (pos.length / 3); return c; };
const lejos = ({ pos }, p, dir) => { let m = -1e9, q; for (let i = 0; i < pos.length; i += 3) { const v = [pos[i], pos[i + 1], pos[i + 2]], k = dir ? punto(resta(v, p), dir) : Math.hypot(...resta(v, p)); if (k > m) { m = k; q = v; } } return q; };
/** Devuelve los tres huesos en los ejes de BodyParts3D (derecha -> -X, adelante -> -Y, arriba -> +Z), siempre como oído DERECHO, y de qué lado era. */
export function orientar({ malleus, incus, stapes }) {
  const cm = centro(malleus), ci = centro(incus), cs = centro(stapes), punta = lejos(malleus, ci), cabeza = lejos(malleus, punta);
  const arriba = unidad(resta(cabeza, punta)); let adentro = resta(cs, cm); adentro = unidad(resta(adentro, arriba.map((v) => v * punto(adentro, arriba))));
  let adelante = cruz(arriba, adentro); const lado = punto(resta(cm, ci), adelante) > 0 ? 1 : -1; adelante = adelante.map((v) => v * lado);
  // en un oído derecho, adentro es +X, adelante es -Y y arriba es +Z; el izquierdo da la terna al revés y se espeja
  const ejes = [adentro, adelante.map((v) => -v), arriba], det = punto(ejes[0], cruz(ejes[1], ejes[2])), derecho = det > 0;
  const mover = (m) => { const pos = new Float32Array(m.pos.length); for (let i = 0; i < pos.length; i += 3) { const v = resta([m.pos[i], m.pos[i + 1], m.pos[i + 2]], cm); for (let e = 0; e < 3; e++) pos[i + e] = punto(v, ejes[e]); } const idx = m.idx.slice(); if (!derecho) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; return { pos, idx }; };
  return { lado: derecho ? 'derecho' : 'izquierdo', malleus: mover(malleus), incus: mover(incus), stapes: mover(stapes) };
}
