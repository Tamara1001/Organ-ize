// Piezas modeladas a mano sobre láminas de dominio público, porque no hay una malla libre que sirva.
// Cada hueso se arma en las coordenadas de su lámina (píxeles): `u` se lee en la vista A, `v` en la vista B y `h` es la
// altura, igual en las dos. herramientas/modelar.html muestra el modelo encima de las dos vistas y mide cuánto coinciden.
// Sirve igual en Node y en el navegador.
import { redes } from './superficie.mjs';

const mezcla = (a, b, t) => a + (b - a) * t, limitar = (x, a, b) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { const t = limitar((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Unión redondeada de dos volúmenes (positivo = adentro). */
const unir = (a, b, k) => { const t = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + t * t * k * 0.25; };
const restar = (a, b, k) => { const t = Math.max(k - Math.abs(a + b), 0) / k; return Math.min(a, -b) - t * t * k * 0.25; };
/** Volumen por secciones a lo largo de un eje: cada fila es [altura, a0, a1, b0, b1]. Las secciones son elipses, o más cuadradas con `n` > 2. */
function secciones(filas, n = 2.2) {
  const pend = filas.map((f, i) => f.map((_, k) => { const p = filas[Math.max(0, i - 1)], q = filas[Math.min(filas.length - 1, i + 1)]; return k ? (q[k] - p[k]) / (q[0] - p[0]) : 0; }));
  return (h, a, b) => {
    const h0 = filas[0][0], h1 = filas[filas.length - 1][0], x = limitar(h, h0, h1), fuera = Math.abs(h - x);
    let i = 0; while (i < filas.length - 2 && filas[i + 1][0] < x) i++;
    const p = filas[i], q = filas[i + 1], d = q[0] - p[0], t = (x - p[0]) / d, t2 = t * t, t3 = t2 * t;
    const v = (k) => (2 * t3 - 3 * t2 + 1) * p[k] + (t3 - 2 * t2 + t) * d * pend[i][k] + (-2 * t3 + 3 * t2) * q[k] + (t3 - t2) * d * pend[i + 1][k];
    const a0 = v(1), a1 = v(2), b0 = v(3), b1 = v(4), ra = Math.max(0.5, (a1 - a0) / 2), rb = Math.max(0.5, (b1 - b0) / 2);
    const e = (Math.abs((a - (a0 + a1) / 2) / ra) ** n + Math.abs((b - (b0 + b1) / 2) / rb) ** n) ** (1 / n), r = Math.min(ra, rb);
    const lado = (1 - e) * r;
    return fuera ? Math.min(lado, 0) - fuera : Math.min(lado, Math.min(h - h0, h1 - h) + r * 0.45);
  };
}
/** Cadena de esferas unidas por conos: puntos [x, y, z, radio]. `chato` estira la sección en el tercer eje. */
function cadena(puntos, k = 3, chato = 1) {
  return (x, y, z) => {
    let f = -1e9;
    for (let i = 0; i < puntos.length - 1; i++) {
      const [ax, ay, az, ar] = puntos[i], [bx, by, bz, br] = puntos[i + 1], dx = bx - ax, dy = by - ay, dz = bz - az;
      const t = limitar(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
      const d = mezcla(ar, br, t) - Math.hypot(x - ax - dx * t, y - ay - dy * t, (z - az - dz * t) / chato);
      f = i ? unir(f, d, k) : d;
    }
    return f;
  };
}
const elipse = (x, y, cx, cy, rx, ry, giro = 0) => { const c = Math.cos(giro), s = Math.sin(giro), a = x - cx, b = y - cy; return Math.hypot((a * c + b * s) / rx, (-a * s + b * c) / ry); };

// ---------- martillo ---------- Gray 916: A desde atrás (u crece hacia adentro), B desde adentro (v crece hacia adelante)
const cuerpoMartillo = secciones([
  [41, 164, 178, 324, 336], [45, 154, 188, 314, 350], [55, 147.5, 197.5, 308, 360], [65, 142, 201, 305, 366], [75, 137, 201, 304, 366], [85, 131, 197, 298, 362], [95, 125, 188, 290, 356], [104, 121.5, 176, 287.5, 348],
  [112, 119.5, 162, 291, 338], [119, 118.5, 152, 294, 333], [127, 118, 147, 293, 331.5], [137, 115, 143.5, 292.5, 331], [147, 113, 143, 294, 330], [157, 114, 144.5, 299, 329.4], [167, 120, 148.5, 304, 329], [177, 127.5, 155.5, 308, 328.4], [187, 135.5, 160.5, 311, 328],
  [197, 146, 166, 312, 327.4], [207, 154.5, 170.5, 313, 327], [217, 160.5, 173, 314.4, 327], [227, 162.3, 173.6, 316.5, 327.4], [236, 163.2, 171.6, 319, 329.4], [242, 164, 169, 322, 331],
]);
const lateral = cadena([[93.5, 306, 128, 3.6], [104, 307, 131.5, 7.6], [118, 309, 138, 12.5]], 6), anterior = cadena([[352, 134.5, 133, 1.7], [340, 135, 131.5, 2.7], [328, 135, 131, 6]], 4);
function martillo(u, v, h) {
  let f = cuerpoMartillo(h, u, v);
  f = unir(f, lateral(u, v, h), 9); f = unir(f, anterior(v, h, u), 7);
  // carilla para el yunque: mira hacia atrás, hundida, con reborde y una cresta que la parte en dos
  const e = elipse(u, h, 163, 82, 27, 40, 0.42), atras = suave(330, 316, v);
  f -= atras * (4.2 * suave(1.02, 0.78, e) - 1.5 * Math.exp(-(((e - 1.08) / 0.1) ** 2)));
  f += atras * 2.2 * suave(1, 0.7, e) * Math.exp(-((((h - 88) * 0.9 - (u - 158) * 0.35) / 6) ** 2));
  return f;
}
// ---------- yunque ---------- Gray 917: A desde adentro (u crece hacia adelante), B de frente (v crece hacia afuera)
const cuerpoYunque = secciones([
  [6.5, 163, 177, 360, 378], [11, 154, 187, 350, 388], [18, 144, 193.5, 341, 394], [28, 137, 197, 335.5, 397], [40, 131, 198, 333, 398], [50, 128, 196.5, 332.5, 397], [59, 127, 193.5, 333.5, 393], [67, 127, 194, 335, 389], [76, 128, 203, 335, 386], [85, 129, 209, 332.5, 383.5], [93, 130, 210, 331, 382.5],
  [100, 131, 206.5, 332.5, 380.5], [107, 132.5, 199, 335, 377.5], [113, 136, 192, 335.5, 375], [119, 142.5, 188, 335.5, 373.5], [127, 150, 186.4, 336.4, 372.5], [140, 157, 185.4, 341, 373.4], [157, 159.8, 181.4, 350, 376.4], [168, 160.6, 178.6, 359, 379.6], [179, 161.8, 176.8, 364.5, 381.8], [190.5, 164.2, 176.5, 366.4, 382], [202, 167.4, 178.4, 364, 378.6], [210, 171, 180, 361, 374],
]);
const cortaYunque = secciones([ // a lo largo de u: la rama corta, que va hacia atrás
  [50, 96, 100, 363, 369], [55, 91.8, 103.6, 359, 373], [62, 84, 107.4, 355, 376], [72, 75.6, 110, 352, 380], [83, 67.2, 111, 350, 383], [97, 58.6, 110.6, 347, 386], [114, 43, 109.6, 345, 389], [130, 29, 108, 344, 391], [150, 20, 104, 344, 391],
]);
const lenticular = cadena([[173, 366, 208, 5.2], [176, 359, 207, 4], [178, 352, 204, 3.6]], 3);
function yunque(u, v, h) {
  let f = unir(cuerpoYunque(h, u, v), cortaYunque(u, h, v), 10);
  f = unir(f, lenticular(u, v, h), 5);
  const disco = Math.min(3.2 - Math.abs(v - 348), (1 - elipse(u, h, 178, 203.5, 7.8, 10.6)) * 7.8); f = unir(f, disco, 2.5);
  // carilla para el martillo: mira hacia adelante, en silla de montar
  const ancho = mezcla(24, 19, suave(50, 85, h)), e = Math.max(Math.abs(v - mezcla(366, 357, suave(40, 95, h))) / ancho, Math.abs(h - 58) / 47), adelante = suave(168, 184, u);
  f -= adelante * (4.4 * suave(1, 0.66, e) - 1.4 * Math.exp(-(((e - 1.04) / 0.1) ** 2)));
  // fosita de la punta de la rama corta, donde se ata el ligamento
  f -= 1.6 * suave(1, 0.5, elipse(u, h, 73, 98, 15, 9)) * suave(362, 354, v);
  return f;
}
// ---------- estribo ---------- Gray 918: A de arriba (u crece hacia adelante, h hacia la base), B la base (v crece hacia arriba)
const cabezaEstribo = secciones([[58, 178.5, 202.5, -8.6, 8.6], [62, 177.8, 203.2, -9.4, 9.4], [68, 178.6, 202.6, -9, 9], [74, 179.6, 201.4, -7.4, 7.4], [81, 176, 202.4, -6.4, 6.4], [88, 171, 204, -5.6, 5.6]], 2.3);
const ramaAtras = cadena([[181, 82, 0, 6.6], [170, 90, 0, 6], [161.5, 98, 0, 5], [156, 108, 0, 4.4], [153.8, 120, 0, 4], [153.6, 130, 0, 4.4], [153, 137, 0, 5.4]], 3, 1.45), ramaAdelante = cadena([[196, 81, 0, 6], [202.5, 91, 0, 5], [207.6, 102, 0, 4.2], [210, 114, 0, 3.8], [210.6, 126, 0, 3.8], [210.6, 137, 0, 4.8]], 3, 1.4);
const surcoAtras = cadena([[175, 97, 0, 3], [165.5, 106, 0, 3.2], [161, 117, 0, 3.2], [160, 131, 0, 3.2]], 2, 1.3), surcoAdelante = cadena([[197, 98, 0, 2.6], [202.4, 108, 0, 2.8], [204.4, 119, 0, 2.8], [204.4, 131, 0, 2.8]], 2, 1.3);
function estribo(u, v, h) {
  let f = cabezaEstribo(h, u, v);
  f -= 2.6 * suave(1, 0.3, elipse(u, v, 190.5, 0, 9.4, 6.6)) * suave(64, 58, h); // hoyito donde apoya el yunque
  f = unir(f, unir(ramaAtras(u, h, v), ramaAdelante(u, h, v), 4), 6);
  f = restar(f, Math.max(surcoAtras(u, h, v), surcoAdelante(u, h, v)), 2.5);
  // base: borde de arriba convexo y borde de abajo casi recto
  const c = (u - 179.6) / 37, arriba = 17.5 * Math.sqrt(Math.max(0, 1 - Math.abs(c) ** 2.5)), abajo = -13.4 * Math.max(0, 1 - Math.abs(c) ** 7) ** 0.5 + 1.8 * (1 - c * c);
  const contorno = Math.min(arriba - v, v - abajo, (1 - Math.abs(c)) * 37), placa = Math.min(contorno * 0.8, 2.7 - Math.abs(h - 139.4 + 0.9 * (1 - c * c))) , reborde = Math.min(contorno, 3.4 - Math.hypot(contorno - 2.4, h - 138.2));
  return unir(f, unir(placa, reborde, 1.5), 3.5);
}

/** `mm` pasa de la lámina (hueso izquierdo) al hueso DERECHO en los ejes de BodyParts3D: derecha -> -X, adelante -> -Y, arriba -> +Z. */
export const MODELADAS = {
  martillo: { f: martillo, caja: [[84, 280, 34], [208, 374, 250]], escala: 7.6 / 201, mm: (u, v, h) => [u - 150, -(v - 320), -(h - 140)], vistas: [{ lamina: '6/6b/Gray916.png', de: 'A, desde atrás', x: 'u', dy: 0, cerca: ['v', -1], semilla: [160, 80] }, { lamina: '6/6b/Gray916.png', de: 'B, desde adentro', x: 'v', dy: 4, cerca: ['u', 1], semilla: [335, 80] }] },
  yunque: { f: yunque, caja: [[42, 324, 0], [218, 406, 222]], escala: 7.0 / 205, mm: (u, v, h) => [-(v - 365), -(u - 165), -(h - 100)], vistas: [{ lamina: 'd/df/Gray917.png', de: 'A, desde adentro', x: 'u', dy: 0, cerca: ['v', -1], semilla: [150, 60] }, { lamina: 'd/df/Gray917.png', de: 'B, de frente', x: 'v', dy: 0, cerca: ['u', 1], semilla: [365, 60] }] },
  estribo: { f: estribo, caja: [[134, -24, 50], [226, 26, 150]], escala: 3.25 / 85, mm: (u, v, h) => [h - 100, -(u - 180), v], vistas: [{ lamina: 'c/c1/Gray918.png', de: 'A, de arriba', x: 'u', dy: 0, cerca: ['v', 1], semilla: [190, 78] }, { lamina: 'c/c1/Gray918.png', de: 'B, la base', x: 'u', y: 'v', dx: 88.5, dy: 82.5, cerca: ['h', 1], semilla: [270, 80] }] },
};
/** Superficie en coordenadas de la lámina. */
export function enLamina(id, paso = 1.4) {
  const { f, caja: [a, b] } = MODELADAS[id], dim = a.map((v, e) => Math.ceil((b[e] - v) / paso) + 1), campo = new Float32Array(dim[0] * dim[1] * dim[2]);
  for (let z = 0, i = 0; z < dim[2]; z++) for (let y = 0; y < dim[1]; y++) for (let x = 0; x < dim[0]; x++, i++) campo[i] = f(a[0] + x * paso, a[1] + y * paso, a[2] + z * paso);
  return redes(campo, dim, a, paso);
}
/** Superficie en milímetros, lista para preparar-modelos.mjs. */
export function modelada(id, paso) {
  const { mm, escala } = MODELADAS[id], m = enLamina(id, paso), pos = new Float32Array(m.pos.length), o = mm(0, 0, 0);
  for (let i = 0; i < pos.length; i += 3) pos.set(mm(m.pos[i], m.pos[i + 1], m.pos[i + 2]).map((v) => v * escala), i);
  const c = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => mm(...e).map((v, k) => v - o[k])), det = c[0][0] * (c[1][1] * c[2][2] - c[1][2] * c[2][1]) - c[0][1] * (c[1][0] * c[2][2] - c[1][2] * c[2][0]) + c[0][2] * (c[1][0] * c[2][1] - c[1][1] * c[2][0]);
  const idx = m.idx.slice(); if (det < 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; // las caras siguen mirando hacia afuera
  return { nombre: id, pos, idx };
}
