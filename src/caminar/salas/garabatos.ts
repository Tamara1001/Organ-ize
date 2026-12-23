// El logo como lo dibujarían los estudiantes: con los mismos trazos del original, pero a pulso, en tiza o en lápiz.
import { CUERPO, FINAL, HUESO, LETRAS, PUNTO, TUBOS } from '../../interfaz/logo';
import type { Pintor } from './papeles';

type X = CanvasRenderingContext2D; type P = [number, number]; type Linea = { p: P[]; cerrada: boolean };
type Medio = 'tiza' | 'lapiz'; type Forma = 'ancho' | 'alto' | 'mascota';
const lienzo = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return [c, c.getContext('2d')!] as const; };
const sorteo = (s: number) => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };

/** Recorre un trazo del logo y lo pasa a puntos. */
function lineas(d: string, giro = '', mover: (p: P) => P = (p) => p): Linea[] {
  const [a, cx, cy] = (giro.match(/-?[\d.]+/g) ?? ['0', '0', '0']).map(Number), c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
  return d.split(/(?=M)/).map((t) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); e.setAttribute('d', t);
    const L = e.getTotalLength(), n = Math.max(1, Math.round(L / 7)), p: P[] = [];
    for (let i = 0; i <= n; i++) { const q = e.getPointAtLength((L * i) / n), x = q.x - cx, y = q.y - cy; p.push(mover([cx + x * c - y * s, cy + x * s + y * c])); }
    return { p, cerrada: /z\s*$/i.test(t) };
  });
}
/** Une los puntos con el pulso de alguien que dibuja parado: ondas lentas, distintas para cada fase. */
function pulso(ls: Linea[], fase: number, fuerza: number): Path2D {
  const r = new Path2D();
  for (const { p, cerrada } of ls) {
    const q = p.map(([x, y], i): P => { const t = i * 0.42 + fase, k = cerrada ? Math.min(1, i / 4, (p.length - 1 - i) / 4) : 1; return [x + (Math.sin(t) + Math.sin(t * 2.3 + 1.7) * 0.6) * fuerza * k, y + (Math.cos(t * 0.83 + 0.6) + Math.sin(t * 1.9) * 0.6) * fuerza * k]; });
    r.moveTo(...q[0]); if (q.length < 3) { r.lineTo(q[q.length - 1][0] + 0.1, q[q.length - 1][1]); continue; }
    for (let i = 1; i < q.length - 1; i++) r.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
    r.lineTo(...q[q.length - 1]); if (cerrada) r.closePath();
  }
  return r;
}

const VISTA: Record<Forma, [number, number, number, number]> = { ancho: [50, -44, 1222, 446], alto: [50, -500, 1222, 900], mascota: [-110, -122, 230, 262] };
/** Devuelve el dibujo suelto, sin fondo, para apoyarlo sobre un pizarrón o una hoja. */
export function garabato(w: number, medio: Medio, forma: Forma = 'ancho', semilla = 1): HTMLCanvasElement {
  const [vx, vy, vw, vh] = VISTA[forma], k = w / vw, [c, x] = lienzo(w, vh * k), [m, y] = lienzo(c.width, c.height), rnd = sorteo(semilla * 7919);
  const tiza = medio === 'tiza', T = tiza ? { tinta: '#f4f0e4', rojo: '#f2857b', claro: '#f4f0e4', azul: '#9cc4ea' } : { tinta: '#24262e', rojo: '#bd1f2c', claro: '#7f828c', azul: '#2f5ea6' };
  const G = (tiza ? 8.5 : 7.5) * (forma === 'mascota' ? 0.62 : 1), F = (tiza ? 2.1 : 1.6) * (forma === 'mascota' ? 0.6 : 1), R = forma === 'mascota' ? 0.5 : 1;
  for (const z of [x, y]) { z.setTransform(k, 0, 0, k, -vx * k, -vy * k); z.lineCap = z.lineJoin = 'round'; }
  /** Rayado inclinado, apretado y disparejo, dentro de lo que ya esté pintado en la máscara. */
  const rayar = (color: string, paso: number, grueso: number, alfa: number) => {
    y.globalCompositeOperation = 'source-in'; const [t, z] = lienzo(c.width, c.height); z.setTransform(k, 0, 0, k, -vx * k, -vy * k); z.strokeStyle = color; z.lineCap = 'round'; z.globalAlpha = alfa;
    for (let u = vx - vh; u < vx + vw; u += paso * (0.7 + rnd() * 0.6)) { z.lineWidth = grueso * (0.7 + rnd() * 0.6); z.beginPath(); z.moveTo(u, vy + vh); z.quadraticCurveTo(u + vh * 0.32, vy + vh * 0.5 + rnd() * 14, u + vh * 0.62 + rnd() * 10, vy); z.stroke(); }
    y.setTransform(1, 0, 0, 1, 0, 0); y.drawImage(t, 0, 0); y.setTransform(k, 0, 0, k, -vx * k, -vy * k); y.globalCompositeOperation = 'source-over';
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(m, 0, 0); x.setTransform(k, 0, 0, k, -vx * k, -vy * k);
  };
  const limpiar = () => { y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, m.width, m.height); y.setTransform(k, 0, 0, k, -vx * k, -vy * k); };
  /** Letra gorda: el borde se hace a dos pulsos que no coinciden, por eso sale más fino de un lado que del otro. */
  const gorda = (ls: Linea[], ancho: number, color: string | null, g = G) => {
    const f = rnd() * 60, a = pulso(ls, f, F), b = pulso(ls, f + 1.1, F);
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = ancho + g * 2.6; x.stroke(a); x.globalCompositeOperation = 'source-over';
    x.strokeStyle = T.tinta; x.lineWidth = ancho + g; x.stroke(a); x.globalCompositeOperation = 'destination-out'; x.lineWidth = ancho - g; x.stroke(b); x.globalCompositeOperation = 'source-over';
    if (color) { limpiar(); y.strokeStyle = '#000'; y.lineWidth = ancho - g * 1.7; y.stroke(b); rayar(color, (tiza ? 9 : 7) * R, (tiza ? 6.5 : 4.6) * R, tiza ? 0.85 : 0.8); }
  };
  const corazon = (ox: number, oy: number, s: number, giro: number) => {
    const ca = Math.cos(giro) * s, sa = Math.sin(giro) * s, mv = ([a, b]: P): P => [ox + a * ca - b * sa, oy + a * sa + b * ca], g = G * Math.min(1.25, Math.max(1, s * 0.6)), de = (d: string) => lineas(d, '', mv);
    const [arteria, vena, otra] = de(TUBOS); gorda([vena], 25 * s, T.azul, g); gorda([otra], 25 * s, T.azul, g); gorda([arteria], 25 * s, T.rojo, g);
    const cu = de(CUERPO), f = rnd() * 60, a = pulso(cu, f, F), b = pulso(cu, f + 2, F);
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = g * 2; x.stroke(a); x.fill(a); x.globalCompositeOperation = 'source-over';
    limpiar(); y.fillStyle = '#000'; y.fill(a); rayar(T.rojo, (tiza ? 9 : 7) * R, (tiza ? 6.5 : 4.6) * R, tiza ? 0.85 : 0.8);
    x.strokeStyle = T.tinta; x.lineWidth = g; x.stroke(a); x.lineWidth = g * 0.45; x.globalAlpha = 0.7; x.stroke(b); x.globalAlpha = 1;
    // la cara va sobre un hueco sin rayar, para que se lea
    const ojo = (ex: number, ey: number) => { const [px, py] = mv([ex, ey]); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.ellipse(px, py, 16 * s, 20 * s, giro, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.fillStyle = T.tinta; x.beginPath(); x.ellipse(px, py, 10.5 * s, 14.5 * s, giro + 0.08, 0, 7); x.fill(); const [bx, by] = mv([ex + 3.5, ey - 5]); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(bx, by, 4.6 * s, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; };
    ojo(-24, 30); ojo(34, 26);
    const boca = pulso(de('M-7 45Q-2 66 9 65 21 63 21 42'), 3, F * 0.4); x.globalCompositeOperation = 'destination-out'; x.lineWidth = g * 2.4; x.stroke(boca); x.globalCompositeOperation = 'source-over'; x.strokeStyle = T.tinta; x.lineWidth = g * 0.95; x.stroke(boca);
  };
  if (forma === 'mascota') corazon(0, 0, 1, 0.06);
  else {
    // renglones de guía, como quien quiso que saliera derecho
    x.strokeStyle = T.claro; x.globalAlpha = tiza ? 0.16 : 0.3; x.lineWidth = 2.5; for (const yy of [118, 306]) { x.beginPath(); x.moveTo(70, yy + 5); x.lineTo(1250, yy - 6); x.stroke(); } x.globalAlpha = 1;
    for (const [d, t] of LETRAS) gorda(lineas(d, t), 41, T.rojo);
    gorda(lineas(HUESO), 27, null); for (const [d, t] of FINAL) gorda(lineas(d, t), 37, null); gorda(lineas(PUNTO), 40, T.rojo);
    if (forma === 'alto') corazon(640, -190, 2.55, 0.1); else corazon(806, 84, 0.94, 0.157);
    x.strokeStyle = tiza ? '#f3d27a' : T.tinta; x.lineWidth = G * 0.8;
    for (const [sx, sy, r] of forma === 'alto' ? [[250, -120, 52], [345, -290, 28], [1045, -170, 46]] : [[292, 82, 30], [346, 126, 15], [1092, 100, 27]]) { x.beginPath(); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4 + 0.08, l = i % 2 ? r * 0.5 : r; x.moveTo(sx - Math.cos(a) * l, sy - Math.sin(a) * l); x.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); } x.stroke(); }
  }
  // grano: la tiza saltea el poro del pizarrón y el lápiz, el del papel
  const [gr, z] = lienzo(160, 160), im = z.createImageData(160, 160); for (let i = 3; i < im.data.length; i += 4) { const v = rnd(); im.data[i] = tiza ? (v > 0.8 ? 170 : v * 70) : v > 0.72 ? 130 : v * 50; } z.putImageData(im, 0, 0);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out'; x.fillStyle = x.createPattern(gr, 'repeat')!; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over';
  return c;
}

const nota = (x: X, t: string, px: number, py: number, alto: number, color: string, giro = 0, alinear: CanvasTextAlign = 'center') => { x.save(); x.translate(px, py); x.rotate(giro); x.fillStyle = color; x.textAlign = alinear; x.textBaseline = 'middle'; x.font = `${alto}px "Patrick Hand", "Segoe Print", cursive`; x.fillText(t, 0, 0); x.restore(); };
const apoyar = (x: X, w: number, h: number, medio: Medio, forma: Forma, s: number, ancho: number, cx: number, cy: number, giro: number) => { const g = garabato(w * ancho * 1.5, medio, forma, s), an = w * ancho, al = (an * g.height) / g.width; x.save(); x.translate(w * cx, h * cy); x.rotate(giro); x.drawImage(g, -an / 2, -al / 2, an, al); x.restore(); };

/** Pizarrón chico colgado, con el logo en tiza y una nota abajo. */
export const pizarrita = (texto: string, semilla: number, forma: Forma = 'ancho', fondo = '#23382f'): Pintor => (x, w, h) => {
  const rnd = sorteo(semilla * 331); x.fillStyle = fondo; x.fillRect(0, 0, w, h);
  // restos de lo que se borró con la mano
  for (let i = 0; i < 16; i++) { x.save(); x.translate(rnd() * w, rnd() * h); x.rotate(rnd() - 0.5); x.fillStyle = `rgba(235,235,220,${0.012 + rnd() * 0.022})`; x.beginPath(); x.ellipse(0, 0, w * (0.1 + rnd() * 0.2), h * (0.04 + rnd() * 0.07), 0, 0, 7); x.fill(); x.restore(); }
  apoyar(x, w, h, 'tiza', forma, semilla, forma === 'alto' ? 0.86 : 0.93, 0.5, texto ? 0.44 : 0.5, -0.025);
  if (texto) nota(x, texto, w * 0.5, h * 0.89, h * 0.08, '#dfe6d2', -0.012);
};
/** Hoja arrancada del cuaderno y pegada con cinta: el logo en lápiz, con la hoja cuadriculada o rayada. */
export const hojaLapiz = (texto: string, semilla: number, forma: Forma = 'ancho', papel: 'cuadros' | 'renglones' = 'cuadros'): Pintor => (x, w, h) => {
  const rnd = sorteo(semilla * 577), paso = h / (papel === 'cuadros' ? 20 : 11); x.fillStyle = '#fbf8ee'; x.fillRect(0, 0, w, h);
  x.lineWidth = Math.max(1, w / 420); x.strokeStyle = 'rgba(110,150,200,.36)'; x.beginPath(); for (let v = paso; v < h; v += paso) { x.moveTo(0, v); x.lineTo(w, v); } if (papel === 'cuadros') for (let u = paso; u < w; u += paso) { x.moveTo(u, 0); x.lineTo(u, h); } x.stroke();
  if (papel === 'renglones') { x.strokeStyle = 'rgba(200,60,60,.5)'; x.beginPath(); x.moveTo(w * 0.09, 0); x.lineTo(w * 0.09, h); x.stroke(); }
  // manchones de goma y dedos con grafito
  for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(70,72,84,${0.015 + rnd() * 0.03})`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, w * (0.03 + rnd() * 0.08), h * (0.02 + rnd() * 0.05), rnd() * 3, 0, 7); x.fill(); }
  apoyar(x, w, h, 'lapiz', forma, semilla, forma === 'alto' ? 0.84 : 0.9, papel === 'renglones' ? 0.53 : 0.5, texto ? 0.47 : 0.5, 0.02);
  if (texto) nota(x, texto, w * 0.52, h * 0.9, h * 0.07, '#4a4c56', -0.01);
  for (const [cx, a] of [[0.08, -0.5], [0.92, 0.5]]) { x.save(); x.translate(w * cx, h * 0.045); x.rotate(a); x.fillStyle = 'rgba(232,214,150,.72)'; x.fillRect(-w * 0.075, -h * 0.03, w * 0.15, h * 0.06); x.restore(); }
};
