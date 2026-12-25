// Todo lo que está escrito o dibujado en las salas: carteles, láminas, pizarrones, etiquetas y planillas.
import { valor } from '../../idioma';
import * as THREE from 'three';
import { garabato } from './garabatos';
import { MODELOS } from '../../escena/modelos';
import { dado } from './taller';

type X = CanvasRenderingContext2D;
export type Pintor = (x: X, w: number, h: number) => void;
const MANO = '"Patrick Hand", cursive', MAQ = 'Archivo, sans-serif', SERIF = 'Manuale, Georgia, serif', PALO = 'Archivo, Arial, sans-serif';

/** Escribe una línea achicándola si no entra. */
function linea(x: X, t: string, cx: number, y: number, px: number, max: number, fuente: string, peso = '400') {
  x.font = `${peso} ${px}px ${fuente}`; const m = x.measureText(t).width;
  if (m > max) x.font = `${peso} ${(px * max) / m}px ${fuente}`;
  x.fillText(t, cx, y);
}
function papelViejo(x: X, w: number, h: number, color: string, uso = 1) {
  x.fillStyle = color; x.fillRect(0, 0, w, h);
  const d = dado(w * 31 + h);
  for (let i = 0; i < 9 * uso; i++) { const cx = d.f() * w, cy = d.f() * h, r = d.entre(0.1, 0.4) * w, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(120,80,30,.07)'); g.addColorStop(1, 'rgba(120,80,30,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(90,60,20,.10)'); g.addColorStop(0.12, 'rgba(90,60,20,0)'); g.addColorStop(0.9, 'rgba(90,60,20,0)'); g.addColorStop(1, 'rgba(90,60,20,.12)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
}
function cinta(x: X, cx: number, cy: number, a: number, l: number) { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = 'rgba(236,222,170,.72)'; x.fillRect(-l / 2, -l * 0.16, l, l * 0.32); x.restore(); }

export interface OpCartel { fondo?: string; tinta?: string; fuente?: 'mano' | 'maquina' | 'palo' | 'serif'; marco?: string; pie?: string; pieColor?: string; cinta?: boolean; cabeza?: { texto: string; fondo: string; tinta?: string } }
/** Cartel simple: líneas separadas con |. Un * adelante agranda la línea. */
export const cartel = (texto: string, o: OpCartel = {}): Pintor => (x, w, h) => {
  papelViejo(x, w, h, o.fondo ?? '#f8f1dd');
  let y0 = h * 0.06, y1 = h * (o.pie ? 0.8 : 0.94);
  // el marco se mide con el lado corto: en un cartel apaisado no tiene que pisar las letras
  if (o.marco) { const m = Math.min(w * 0.035, h * 0.06), g = Math.min(w * 0.018, h * 0.03); x.strokeStyle = o.marco; x.lineWidth = g; x.strokeRect(m, m, w - m * 2, h - m * 2); y0 = Math.max(y0, m + g + h * 0.03); if (!o.pie) y1 = h - y0; }
  if (o.cabeza) { x.fillStyle = o.cabeza.fondo; x.fillRect(0, 0, w, h * 0.22); x.fillStyle = o.cabeza.tinta ?? '#fff8e6'; x.textAlign = 'center'; x.textBaseline = 'middle'; linea(x, o.cabeza.texto, w / 2, h * 0.115, h * 0.13, w * 0.88, PALO, '700'); y0 = h * 0.26; }
  const f = { mano: MANO, maquina: MAQ, palo: PALO, serif: SERIF }[o.fuente ?? 'palo'], peso = o.fuente === 'mano' ? '400' : '700', ls = texto.split('|'), pesoL = ls.map((l) => (l.startsWith('*') ? 1.7 : 1)), tot = pesoL.reduce((a, b) => a + b, 0), u = (y1 - y0) / tot;
  x.fillStyle = o.tinta ?? '#2f2a28'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let y = y0; ls.forEach((l, i) => { linea(x, l.replace('*', ''), w / 2, y + (u * pesoL[i]) / 2, u * pesoL[i] * 0.8, w * 0.86, f, peso); y += u * pesoL[i]; });
  if (o.pie) { x.fillStyle = o.pieColor ?? '#2a4f8f'; x.save(); x.translate(w / 2, h * 0.88); x.rotate(-0.03); linea(x, o.pie, 0, 0, h * 0.11, w * 0.86, MANO); x.restore(); }
  if (o.cinta) { cinta(x, w * 0.08, h * 0.04, -0.7, w * 0.2); cinta(x, w * 0.92, h * 0.04, 0.7, w * 0.2); }
};

/** Colores de los taquitos de post-it. */
export const POSTIT = { amarillo: '#ffe173', rosa: '#ffb3a6', verde: '#cbe59a', celeste: '#b5dcec', naranja: '#ffc877' };
export type ColorPostit = keyof typeof POSTIT;
/** Post-it escrito a mano. El texto queda arriba para que otro pueda taparle una punta. */
export const postit = (texto: string, color: ColorPostit = 'amarillo', tinta = '#27396f'): Pintor => (x, w, h) => {
  x.fillStyle = POSTIT[color]; x.fillRect(0, 0, w, h);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(110,75,10,.20)'); g.addColorStop(0.16, 'rgba(110,75,10,.05)'); g.addColorStop(0.2, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(110,75,10,.10)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const ls = texto.split('|'), alto = Math.min(0.25, 0.66 / ls.length) * h, y0 = h * 0.45 - (alto * (ls.length - 1)) / 2;
  x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; ls.forEach((l, i) => linea(x, l, w / 2, y0 + i * alto, alto * 1.05, w * 0.88, MANO));
};
/** Señal de riesgo eléctrico, de las de verdad. */
export const riesgoElectrico: Pintor = (x, w, h) => {
  x.fillStyle = '#f6c51c'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1b1b1b'; x.lineWidth = w * 0.022; x.lineJoin = 'round'; x.strokeRect(w * 0.035, w * 0.035, w * 0.93, h - w * 0.07);
  const a = w * 0.5, t = h * 0.09, b = h * 0.6, m = (b - t) * 0.6; x.lineWidth = w * 0.045; x.beginPath(); x.moveTo(a, t); x.lineTo(a + m, b); x.lineTo(a - m, b); x.closePath(); x.stroke();
  const u = (b - t) / 100; x.fillStyle = '#1b1b1b'; x.beginPath(); ([[4, 30], [-15, 62], [-2, 62], [-9, 91], [16, 53], [3, 53], [12, 30]] as const).forEach(([i, j]) => x.lineTo(a + i * u, t + j * u)); x.fill();
  x.textAlign = 'center'; x.textBaseline = 'middle'; linea(x, 'RIESGO ELÉCTRICO', a, h * 0.72, h * 0.115, w * 0.84, PALO, '800'); linea(x, 'No abrir. Solo personal de mantenimiento', a, h * 0.85, h * 0.06, w * 0.84, PALO, '600');
};

/** Foto de un modelo sobre fondo transparente, para láminas y pizarrones. */
export function retrato(r: THREE.WebGLRenderer, id: string, giro: [number, number, number], tam = 512): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = tam;
  const g = MODELOS.get(id); if (!g) return c;
  const e = new THREE.Scene(), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })), giroG = new THREE.Group();
  g.computeBoundingBox(); m.position.copy(g.boundingBox!.getCenter(new THREE.Vector3())).negate(); giroG.add(m); giroG.rotation.set(...giro); e.add(giroG); giroG.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(m, true), t = caja.getSize(new THREE.Vector3()), k = Math.max(t.x, t.y) * 0.53, cen = caja.getCenter(new THREE.Vector3());
  e.add(new THREE.HemisphereLight('#ffffff', '#8a7a70', 1.5)); const l = new THREE.DirectionalLight('#ffffff', 2.4); l.position.set(-3, 5, 4); e.add(l);
  const cam = new THREE.OrthographicCamera(cen.x - k, cen.x + k, cen.y + k, cen.y - k, -50, 50), rt = new THREE.WebGLRenderTarget(tam, tam, { samples: 4 }), px = new Uint8Array(tam * tam * 4);
  const antes = r.getRenderTarget(), col = r.getClearColor(new THREE.Color()), alfa = r.getClearAlpha(), tono = r.toneMapping, som = r.shadowMap.enabled;
  r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = false; r.setRenderTarget(rt); r.setClearColor('#000000', 0); r.clear(); r.render(e, cam); r.readRenderTargetPixels(rt, 0, 0, tam, tam, px);
  r.setRenderTarget(antes); r.setClearColor(col, alfa); r.toneMapping = tono; r.shadowMap.enabled = som; rt.dispose(); m.material.dispose();
  const x = c.getContext('2d')!, im = x.createImageData(tam, tam);
  for (let j = 0; j < tam; j++) for (let i = 0; i < tam; i++) { const a = ((tam - 1 - j) * tam + i) * 4, b = (j * tam + i) * 4; for (let q = 0; q < 3; q++) im.data[b + q] = Math.pow(px[a + q] / 255, 1 / 2.2) * 255; im.data[b + 3] = px[a + 3]; }
  x.putImageData(im, 0, 0);
  return c;
}
/** Convierte un retrato en un dibujo de tiza: se queda con los bordes y algo de sombreado. */
export function enTiza(o: HTMLCanvasElement, color = '#f3efe2'): HTMLCanvasElement {
  const n = o.width, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d')!, a = o.getContext('2d')!.getImageData(0, 0, n, n).data, im = x.createImageData(n, n), k = new THREE.Color(color).convertLinearToSRGB(), v = (i: number, j: number) => { const p = (Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))) * 4; return (a[p] + a[p + 1] + a[p + 2]) / 3 * (a[p + 3] / 255) + a[p + 3] * 0.6; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const g = Math.hypot(v(i + 2, j) - v(i - 2, j), v(i, j + 2) - v(i, j - 2)) / 255, p = (j * n + i) * 4, dentro = a[p + 3] / 255, raya = (i + j) % 9 < 3 ? 0.16 * dentro : 0;
    im.data[p] = k.r * 255; im.data[p + 1] = k.g * 255; im.data[p + 2] = k.b * 255; im.data[p + 3] = Math.min(1, g * 1.5 + raya) * (0.6 + Math.random() * 0.4) * 255;
  }
  x.putImageData(im, 0, 0);
  return c;
}

export interface Figura { img: HTMLCanvasElement; x: number; y: number; t: number; rotulos?: [number, number, string][] }
/** Lámina de anatomía entelada, con varillas. Medidas en fracción del ancho. Los rótulos van en fracción de la figura. */
export const lamina = (titulo: string, sub: string, figs: Figura[], fondo = '#efe0bb'): Pintor => (x, w, h) => {
  papelViejo(x, w, h, fondo, 2);
  x.strokeStyle = 'rgba(70,45,25,.55)'; x.lineWidth = 2; x.strokeRect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08); x.lineWidth = 1; x.strokeRect(w * 0.052, w * 0.052, w * 0.896, h - w * 0.104);
  x.fillStyle = '#3f2a1c'; x.textAlign = 'center'; x.textBaseline = 'middle'; linea(x, titulo, w / 2, w * 0.13, w * 0.085, w * 0.8, SERIF, '700'); linea(x, sub, w / 2, w * 0.2, w * 0.036, w * 0.8, SERIF, 'italic');
  for (const f of figs) {
    const t = f.t * w, x0 = f.x * w - t / 2, y0 = f.y * w - t / 2;
    x.globalCompositeOperation = 'multiply'; x.filter = 'blur(6px) brightness(0)'; x.globalAlpha = 0.16; x.drawImage(f.img, x0 + 5, y0 + 7, t, t); x.globalAlpha = 1; x.filter = 'sepia(.35) saturate(1.15)'; x.globalCompositeOperation = 'source-over'; x.drawImage(f.img, x0, y0, t, t); x.filter = 'none';
    (f.rotulos ?? []).forEach(([a, b, txt]) => {
      const px = x0 + a * t, py = y0 + b * t, der = a > 0.5, ex = der ? w * 0.75 : w * 0.25; x.strokeStyle = '#4a3324'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, py); x.stroke(); x.beginPath(); x.arc(px, py, 2.6, 0, 7); x.fillStyle = '#a8402f'; x.fill();
      x.fillStyle = '#3f2a1c'; x.textAlign = der ? 'left' : 'right'; x.font = `italic ${w * 0.034}px ${SERIF}`; x.fillText(valor(txt), ex + (der ? 5 : -5), py); x.textAlign = 'center';
    });
  }
  x.fillStyle = 'rgba(63,42,28,.75)'; linea(x, 'Cátedra de Anatomía · lámina de uso interno', w / 2, h - w * 0.075, w * 0.026, w * 0.84, SERIF);
  // pliegues
  for (const v of [1 / 3, 2 / 3]) { const g = x.createLinearGradient(0, h * v - 7, 0, h * v + 7); g.addColorStop(0, 'rgba(80,50,20,0)'); g.addColorStop(0.48, 'rgba(80,50,20,.16)'); g.addColorStop(0.52, 'rgba(255,250,230,.3)'); g.addColorStop(1, 'rgba(255,250,230,0)'); x.fillStyle = g; x.fillRect(0, h * v - 7, w, 14); }
};

function tizaVieja(x: X, w: number, h: number, verde: string) {
  x.fillStyle = verde; x.fillRect(0, 0, w, h);
  x.filter = `blur(${h * 0.04}px)`; for (let i = 0; i < 34; i++) { x.fillStyle = `rgba(228,236,228,${Math.random() * 0.075})`; x.beginPath(); x.ellipse(Math.random() * w, Math.random() * h, w * 0.12, h * 0.07, Math.random() - 0.5, 0, 7); x.fill(); } x.filter = 'none';
}
function polvoDeTiza(x: X, w: number, h: number) { for (let i = 0; i < (w * h) / 90; i++) { x.fillStyle = `rgba(38,60,51,${Math.random() * 0.34})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 1.3); } }
function subrayado(x: X, a: number, b: number, y: number, c: string, g: number) { x.strokeStyle = c; x.lineWidth = g; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, y); x.bezierCurveTo(a + (b - a) * 0.3, y - g * 2, a + (b - a) * 0.7, y + g * 2, b, y - g); x.stroke(); }
/** Pizarrón de tres paños: temario, dibujos y avisos. */
export const pizarronAula = (figs: Record<'corazon' | 'femur' | 'craneo' | 'rinon', HTMLCanvasElement>): Pintor => (x, w, h) => {
  tizaVieja(x, w, h, '#2f4a40');
  const u = h / 100; x.textBaseline = 'middle'; x.textAlign = 'left';
  const t = (s: string, a: number, b: number, px: number, c = '#f3efe2') => { x.fillStyle = c; x.font = `${px * u}px ${MANO}`; x.fillText(valor(s), a, b * u); };
  t('Repaso general', w * 0.022, 13, 15); subrayado(x, w * 0.022, w * 0.2, 22 * u, '#f0c968', u * 0.9);
  ['1. Huesos largos, cortos y planos', '2. Cinturas: escapular y pélvica', '3. Sesamoideos: la rótula', '4. Órganos por sistema', '5. Derecho e izquierdo: el del CUERPO,', '    no el tuyo mirándolo'].forEach((s, i) => t(s, w * 0.024, 32 + i * 9.6, 7.4, i === 4 || i === 5 ? '#f5b7a8' : '#f3efe2'));
  t('Para el parcial entra todo.', w * 0.024, 92, 5.6, '#cfe0c8');
  const dib = (f: HTMLCanvasElement, cx: number, cy: number, s: number, rot = 0) => { x.save(); x.translate(cx * w, cy * u); x.rotate(rot); x.drawImage(f, -s * u / 2, -s * u / 2, s * u, s * u); x.restore(); };
  dib(enTiza(figs.corazon, '#f7c1b4'), 0.41, 45, 74); dib(enTiza(figs.femur), 0.53, 47, 86, 0.12); dib(enTiza(figs.craneo), 0.622, 40, 52); dib(enTiza(figs.rinon, '#f0d28c'), 0.622, 81, 26);
  const fl = (a: number, b: number, c: number, d: number, s: string) => { x.strokeStyle = '#f0c968'; x.lineWidth = u * 0.6; x.beginPath(); x.moveTo(a * w, b * u); x.lineTo(c * w, d * u); x.stroke(); t(s, c * w + u, d, 5.4, '#f0c968'); };
  fl(0.44, 24, 0.462, 14, 'corazón'); fl(0.54, 72, 0.557, 91, 'fémur'); fl(0.648, 30, 0.662, 16, 'cráneo'); fl(0.636, 82, 0.652, 88, 'riñón');
  t('Avisos', w * 0.735, 13, 13); subrayado(x, w * 0.735, w * 0.81, 21 * u, '#f5b7a8', u * 0.9);
  ['Martes: PARCIAL', 'Miércoles: traer mate', 'Jueves: recuperatorio', 'Viernes: no hay clase', 'Viernes: sí hay, perdón'].forEach((s, i) => { t(s, w * 0.737, 32 + i * 10, 7.4); if (i === 3) subrayado(x, w * 0.735, w * 0.86, (33 + i * 10) * u, '#f3efe2', u * 0.8); });
  x.strokeStyle = '#f0c968'; x.lineWidth = u * 0.8; x.strokeRect(w * 0.872, 4 * u, w * 0.105, 17 * u); t('NO BORRAR', w * 0.88, 13, 9, '#f0c968'); { const g = garabato(w * 0.19, 'tiza', 'alto', 5), an = w * 0.114; x.drawImage(g, w * 0.876, 30 * u, an, (an * g.height) / g.width); }
  polvoDeTiza(x, w, h);
};
/** Diapositiva del proyector. */
export const diapositiva = (f: HTMLCanvasElement): Pintor => (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#eef4f5'); g.addColorStop(1, '#d5e3e6'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = '#2f5f6b'; x.fillRect(0, 0, w, h * 0.17); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'left'; linea(x, 'Unidad 4: el corazón', w * 0.05, h * 0.09, h * 0.1, w * 0.8, PALO, '700');
  x.drawImage(f, w * 0.5, h * 0.2, h * 0.74, h * 0.74); x.fillStyle = '#28383c';
  ['Está en el tórax', 'Pesa unos 300 gramos', 'Late todo el día', 'No tiene la culpa', 'de lo que dicen', 'las canciones'].forEach((s, i) => { x.font = `${h * 0.066}px ${PALO}`; if (i < 4) { x.beginPath(); x.arc(w * 0.06, h * (0.29 + i * 0.105), h * 0.011, 0, 7); x.fill(); } x.fillText(s, w * 0.085, h * (0.29 + i * 0.105)); });
  x.fillStyle = 'rgba(40,56,60,.6)'; x.font = `${h * 0.045}px ${PALO}`; x.fillText('Diapositiva 4 de 212', w * 0.05, h * 0.94);
};
/** Horarios de las comisiones, con tachones. */
export const horario: Pintor = (x, w, h) => {
  papelViejo(x, w, h, '#fbf7ea'); x.fillStyle = '#7a3a2c'; x.fillRect(0, 0, w, h * 0.15); x.fillStyle = '#fff6e2'; x.textAlign = 'center'; x.textBaseline = 'middle'; linea(x, 'COMISIONES DE PRÁCTICOS', w / 2, h * 0.08, h * 0.075, w * 0.9, PALO, '700');
  const c = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie'], f = ['8 a 11', '11 a 14', '14 a 17', '17 a 20', '20 a 23'], cel = ['1', '4', '1', '4', '7', '2', '5', '2', '5', '8', '3', '6', '3', '6', 'mate', '4', '7', '4', '7', '9', '8', '9', '8', '9', '—'], d = dado(5);
  const cw = w * 0.92 / 6, ch = h * 0.77 / 6; x.strokeStyle = 'rgba(60,45,35,.5)'; x.lineWidth = 1.5;
  for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const a = w * 0.04 + i * cw, b = h * 0.18 + j * ch; if (i && j && d.f() < 0.35) { x.fillStyle = d.uno(['#cfe3c4', '#f3d9a6', '#f0c4b8', '#c8dbe6']); x.fillRect(a, b, cw, ch); } x.strokeRect(a, b, cw, ch); x.fillStyle = '#3b2f2a'; linea(x, j === 0 ? c[i] : i === 0 ? f[j - 1] : cel[(j - 1) * 5 + i - 1], a + cw / 2, b + ch / 2, ch * 0.44, cw * 0.86, i && j ? MAQ : PALO, '700'); }
};
/** Papelito con flecos para arrancar el teléfono. */
export const conFlecos = (texto: string, fondo: string): Pintor => (x, w, h) => {
  cartel(texto, { fondo, fuente: 'mano' })(x, w, h * 0.74); x.fillStyle = fondo; x.fillRect(0, h * 0.73, w, h * 0.27); x.strokeStyle = 'rgba(40,30,25,.55)'; x.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo((w * i) / 8, h * 0.74); x.lineTo((w * i) / 8, h); x.stroke(); if ([1, 2, 5].includes(i)) { x.fillStyle = '#8a6a48'; x.fillRect((w * i) / 8 + 1, h * 0.76, w / 8 - 2, h); } else { x.save(); x.translate((w * (i + 0.5)) / 8, h * 0.87); x.rotate(Math.PI / 2); x.fillStyle = '#3b2f2a'; linea(x, 'preguntar por Juli', 0, 0, w * 0.045, h * 0.23, MANO); x.restore(); } }
};
export const etiqueta = (t: string, fondo = '#f7ecd0'): Pintor => (x, w, h) => {
  x.fillStyle = fondo; x.fillRect(0, 0, w, h); x.strokeStyle = '#a8483c'; x.lineWidth = h * 0.03; x.strokeRect(h * 0.06, h * 0.06, w - h * 0.12, h * 0.88); x.fillStyle = '#35261c'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const l = t.split('|'); l.forEach((s, i) => linea(x, s, w / 2, h * 0.53 + (i - (l.length - 1) / 2) * h * 0.34, h * (l.length > 1 ? 0.33 : 0.42), w * 0.86, MAQ, '700'));
};
/** Retrato al óleo de un decano imaginario: silueta, solapas y bigote. */
export const decano = (i: number): Pintor => (x, w, h) => {
  const g = x.createRadialGradient(w * 0.45, h * 0.35, 0, w * 0.5, h * 0.5, h * 0.75); g.addColorStop(0, ['#8a6b45', '#5f6b52', '#75544a'][i % 3]); g.addColorStop(1, '#241a14'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const el = (c: string, a: number, b: number, rx: number, ry: number, r = 0) => { x.fillStyle = c; x.beginPath(); x.ellipse(a * w, b * h, rx * w, ry * h, r, 0, 7); x.fill(); };
  x.filter = `blur(${w * 0.006}px)`; const piel = ['#d9a883', '#c99572', '#e0b596'][i % 3], pelo = ['#d8d2c6', '#4a3428', '#8d8478'][i % 3];
  el('#221c1c', 0.5, 1.05, 0.44, 0.36); x.fillStyle = '#efe8da'; x.beginPath(); x.moveTo(w * 0.4, h * 0.68); x.lineTo(w * 0.6, h * 0.68); x.lineTo(w * 0.5, h * 0.95); x.fill(); x.fillStyle = ['#7a2f2a', '#2f4a63', '#5a4a24'][i % 3]; x.beginPath(); x.moveTo(w * 0.47, h * 0.71); x.lineTo(w * 0.53, h * 0.71); x.lineTo(w * 0.52, h * 0.95); x.lineTo(w * 0.48, h * 0.95); x.fill();
  el(piel, 0.5, 0.64, 0.09, 0.1); if (i % 3 !== 0) el(pelo, 0.5, 0.33, 0.205, 0.17); el(piel, 0.5, 0.44, 0.175, 0.205); el('rgba(90,40,25,.28)', 0.6, 0.47, 0.08, 0.17); el(piel, 0.325, 0.45, 0.03, 0.045); el(piel, 0.675, 0.45, 0.03, 0.045);
  if (i % 3 === 0) { el(pelo, 0.335, 0.38, 0.035, 0.07); el(pelo, 0.665, 0.38, 0.035, 0.07); } else el(pelo, 0.46, 0.27, 0.17, 0.07, -0.2);
  for (const s of [-1, 1]) { el('#2a1c16', 0.5 + s * 0.07, 0.42, 0.016, 0.014); el(pelo, 0.5 + s * 0.07, 0.375, 0.045, 0.012, s * 0.15); } el('rgba(140,70,45,.55)', 0.5, 0.475, 0.022, 0.035);
  if (i % 3 !== 1) { el(pelo, 0.46, 0.535, 0.06, 0.02, 0.25); el(pelo, 0.54, 0.535, 0.06, 0.02, -0.25); } else { x.strokeStyle = '#201814'; x.lineWidth = w * 0.012; for (const s of [-1, 1]) { x.beginPath(); x.arc(w * (0.5 + s * 0.07), h * 0.42, w * 0.05, 0, 7); x.stroke(); } }
  x.strokeStyle = '#7a3f30'; x.lineWidth = w * 0.01; x.beginPath(); x.arc(w * 0.5, h * 0.55, w * 0.05, 0.5, 2.6); x.stroke(); x.filter = 'none';
};
/** Hoja del tablero donde se firma el turno. */
export function pintarPlanilla(x: X, w: number, h: number, sala: string, lineas: string[]) {
  papelViejo(x, w, h, '#fdf9ec'); x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#35261c';
  linea(x, 'PLANILLA DE GUARDADO', w / 2, h * 0.075, h * 0.052, w * 0.84, MAQ, '700'); linea(x, sala, w / 2, h * 0.128, h * 0.036, w * 0.84, MAQ);
  x.strokeStyle = 'rgba(70,95,140,.32)'; x.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const y = h * (0.235 + i * 0.056); x.beginPath(); x.moveTo(w * 0.07, y); x.lineTo(w * 0.93, y); x.stroke(); }
  x.strokeStyle = 'rgba(200,80,70,.45)'; x.beginPath(); x.moveTo(w * 0.13, h * 0.17); x.lineTo(w * 0.13, h * 0.86); x.stroke();
  x.textAlign = 'left'; x.fillStyle = '#27457f'; const d = dado(lineas.length + 3);
  lineas.slice(0, 11).forEach((l, i) => { x.save(); x.translate(w * 0.155, h * (0.213 + i * 0.056)); x.rotate((d.f() - 0.6) * 0.018); linea(x, l, 0, 0, h * 0.046, w * 0.76, MANO); x.restore(); });
  x.fillStyle = '#35261c'; x.font = `400 ${h * 0.028}px ${MAQ}`; x.fillText('Firma:', w * 0.08, h * 0.935); x.strokeStyle = '#35261c'; x.beginPath(); x.moveTo(w * 0.26, h * 0.95); x.lineTo(w * 0.92, h * 0.95); x.stroke();
}
/** Lo que se ve por la ventana: cielo, copas de árboles y, a lo lejos, edificios. */
export function afuera(tipo: 'tarde' | 'manana'): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d')!, d = dado(tipo === 'tarde' ? 9 : 4), t = tipo === 'tarde';
  const g = x.createLinearGradient(0, 0, 0, 512); (t ? ['#f6c98a', '#ffdca4', '#ffe9c0'] : ['#8fc0e6', '#c3e0f0', '#eef5ee']).forEach((q, i) => g.addColorStop(i / 2, q)); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  x.filter = 'blur(14px)'; for (let i = 0; i < 16; i++) { x.fillStyle = t ? 'rgba(255,240,214,.5)' : 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(d.f() * 1024, 60 + d.f() * 170, 60 + d.f() * 120, 16 + d.f() * 16, 0, 0, 7); x.fill(); }
  x.filter = 'blur(3px)'; let a = 0; while (a < 1024) { const w = 50 + d.f() * 90, h = 110 + d.f() * 130; x.fillStyle = t ? `rgb(${205 + d.f() * 24},${160 + d.f() * 18},${122 + d.f() * 14})` : `rgb(${196 + d.f() * 24},${204 + d.f() * 18},${206 + d.f() * 18})`; x.fillRect(a, 512 - h, w, h); x.fillStyle = t ? 'rgba(130,80,50,.35)' : 'rgba(90,110,125,.35)'; for (let j = 512 - h + 14; j < 500; j += 20) for (let i = a + 9; i < a + w - 12; i += 17) if (d.f() < 0.75) x.fillRect(i, j, 8, 11); a += w; }
  for (const [n, y, r, col] of [[90, 420, 40, t ? [150, 128, 62] : [112, 148, 92]], [120, 480, 36, t ? [112, 98, 44] : [78, 122, 66]]] as const) { x.filter = 'blur(4px)'; for (let i = 0; i < n; i++) { const k = 0.8 + d.f() * 0.5; x.fillStyle = `rgba(${col[0] * k},${col[1] * k},${col[2] * k},.8)`; x.beginPath(); x.arc(d.f() * 1024, y + (d.f() - 0.5) * 90, r * (0.4 + d.f() * 0.6), 0, 7); x.fill(); } }
  const k = new THREE.CanvasTexture(c); k.colorSpace = THREE.SRGBColorSpace; k.wrapS = THREE.RepeatWrapping;
  return k;
}
/** Revoque: gris casi blanco con manchas suaves, para multiplicar por el color de la pared. */
export function revoque(semilla: number, manchas = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!, d = dado(semilla); x.fillStyle = '#f1f1f1'; x.fillRect(0, 0, 512, 512);
  const en9 = (a: number, b: number, f: (a: number, b: number) => void) => { for (const i of [-512, 0, 512]) for (const j of [-512, 0, 512]) f(a + i, b + j); };
  for (let i = 0; i < 46 * manchas; i++) { const a = d.f() * 512, b = d.f() * 512, r = d.entre(30, 120), k = d.f() < 0.5 ? '255,255,255' : '120,110,100'; en9(a, b, (p, q) => { const g = x.createRadialGradient(p, q, 0, p, q, r); g.addColorStop(0, `rgba(${k},.085)`); g.addColorStop(1, `rgba(${k},0)`); x.fillStyle = g; x.fillRect(p - r, q - r, r * 2, r * 2); }); }
  const im = x.getImageData(0, 0, 512, 512); for (let i = 0; i < im.data.length; i += 4) { const k = 1 + (d.f() - 0.5) * 0.045; im.data[i] *= k; im.data[i + 1] *= k; im.data[i + 2] *= k; } x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 2.4, 1 / 2.4); t.anisotropy = 8;
  return t;
}
/** Mosaico granítico: piedritas en cemento. Una vuelta cubre 1,6 m. */
export function granito(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!, d = dado(77); x.fillStyle = '#d8d1c2'; x.fillRect(0, 0, 1024, 1024);
  const pal = ['#f0ece2', '#e6dfd0', '#a59c8c', '#8d8578', '#6b645b', '#4c4742', '#b79a78', '#a8836a', '#dcd2bf', '#d8d4ca'];
  for (let i = 0; i < 15000; i++) {
    const a = d.f() * 1024, b = d.f() * 1024, r = 1 + Math.pow(d.f(), 3) * 7, n = 5 + Math.floor(d.f() * 3), g = d.f() * 6, k = Array.from({ length: n }, () => 0.65 + d.f() * 0.5); x.fillStyle = d.uno(pal);
    for (const p of a < 9 ? [0, 1024] : a > 1015 ? [0, -1024] : [0]) for (const q of b < 9 ? [0, 1024] : b > 1015 ? [0, -1024] : [0]) { x.beginPath(); k.forEach((e, j) => { const t = g + (j / n) * Math.PI * 2; x.lineTo(a + p + Math.cos(t) * r * e, b + q + Math.sin(t) * r * e); }); x.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
