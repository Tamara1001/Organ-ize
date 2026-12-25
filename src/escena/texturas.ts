import * as THREE from 'three';

function lienzo(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
}
export function aTextura(c: HTMLCanvasElement, color = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// ruido de valor que se repite sin costura
function ruido(semilla: number) {
  const g = new Float32Array(256 * 256);
  let s = semilla * 7919 + 13;
  for (let i = 0; i < g.length; i++) { s = (s * 16807) % 2147483647; g[i] = s / 2147483647; }
  return (x: number, y: number, px: number, py: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = (i: number, j: number) => g[(((i % px) + px) % px) + 256 * (((j % py) + py) % py)];
    return (a(xi, yi) * (1 - u) + a(xi + 1, yi) * u) * (1 - v) + (a(xi, yi + 1) * (1 - u) + a(xi + 1, yi + 1) * u) * v;
  };
}
/** Madera con vetas a lo largo de U. Devuelve color y relieve. */
export function madera(oscuro: string, claro: string, semilla: number, tablas = 1): { map: THREE.Texture; bumpMap: THREE.Texture } {
  const W = 1024, H = 512, [c, x] = lienzo(W, H), [cb, xb] = lienzo(W, H);
  const im = x.createImageData(W, H), ib = xb.createImageData(W, H), n = ruido(semilla), a = new THREE.Color(oscuro), b = new THREE.Color(claro);
  a.convertLinearToSRGB(); b.convertLinearToSRGB();
  for (let j = 0; j < H; j++) {
    const tabla = Math.floor((j / H) * tablas), enTabla = ((j / H) * tablas) % 1, borde = tablas > 1 ? Math.min(enTabla, 1 - enTabla) * (H / tablas) : 99;
    for (let i = 0; i < W; i++) {
      const u = i / W, v = j / H, corr = tabla * 37;
      // cada ruido da vueltas enteras y los anillos también: el final de la imagen empalma con el principio
      const onda = n(u * 4 + corr, v * 6, 4, 6) * 0.5 + n(u * 9 + corr, v * 14, 9, 14) * 0.2;
      const anillo = Math.sin(v * Math.PI * 22 + (onda * 13 + corr) * 2.1) * 0.5 + 0.5;
      const fibra = n(u * 22 + corr, v * 230, 22, 230), poro = n(u * 128, v * 512, 128, 256), grano = n(u * 70 + corr, v * 512, 70, 256);
      let t = 0.3 + anillo * 0.2 + fibra * 0.22 + grano * 0.16 + (n(corr + 3, tabla + 1, 256, 256) - 0.5) * 0.36;
      if (poro > 0.9) t -= 0.09;
      const s = borde < 2 ? 0.35 : borde < 4 ? 0.8 : 1, k = (j * W + i) * 4;
      im.data[k] = (a.r + (b.r - a.r) * t) * 255 * s; im.data[k + 1] = (a.g + (b.g - a.g) * t) * 255 * s; im.data[k + 2] = (a.b + (b.b - a.b) * t) * 255 * s; im.data[k + 3] = 255;
      const r = (0.5 + (fibra - 0.5) * 0.4 + (anillo - 0.5) * 0.15 - (poro > 0.9 ? 0.12 : 0)) * 255 * s;
      ib.data[k] = ib.data[k + 1] = ib.data[k + 2] = r; ib.data[k + 3] = 255;
    }
  }
  x.putImageData(im, 0, 0); xb.putImageData(ib, 0, 0);
  const map = aTextura(c), bumpMap = aTextura(cb, false);
  for (const t of [map, bumpMap]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}
/** Luz que entra por la ventana: marco, cortina y hojas. */
export function galleta(): THREE.Texture {
  const [c, x] = lienzo(512, 512);
  x.fillStyle = '#6d675f'; x.fillRect(0, 0, 512, 512);
  x.filter = 'blur(7px)';
  x.fillStyle = '#fff6e2';
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) x.fillRect(62 + i * 134, 70 + j * 190, 118, 172);
  x.fillStyle = 'rgba(70,62,52,.62)';
  for (let i = 0; i < 34; i++) {
    x.save(); x.translate(30 + Math.random() * 190, 40 + Math.random() * 170 + i * 2); x.rotate(Math.random() * 6);
    x.beginPath(); x.ellipse(0, 0, 25, 9, 0, 0, 7); x.fill(); x.restore();
  }
  return aTextura(c);
}
export function rotulo(texto: string, ancho: number): THREE.Texture {
  const W = Math.round(ancho * 384), H = 150, [c, x] = lienzo(W, H);
  x.fillStyle = '#f7ecd0'; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(120,80,30,.2)'); g.addColorStop(0.25, 'rgba(120,80,30,0)'); g.addColorStop(1, 'rgba(120,80,30,.12)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#35261c'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lineas = texto.includes(', ') ? [texto.split(', ')[0], texto.split(', ')[1]] : texto.split(' ').length > 1 && ancho < 2 ? [texto.split(' ')[0], texto.split(' ').slice(1).join(' ')] : [texto];
  let t = lineas.length > 1 ? 58 : 78;
  const mide = () => { x.font = `680 ${t}px Archivo, sans-serif`; return Math.max(...lineas.map((l) => x.measureText(l).width)); };
  while (mide() > W - 30 && t > 16) t -= 2;
  lineas.forEach((l, i) => x.fillText(l, W / 2, H / 2 + 5 + (i - (lineas.length - 1) / 2) * t * 1.02));
  return aTextura(c);
}
export function pizarra(): THREE.Texture {
  const [c, x] = lienzo(1024, 420);
  x.fillStyle = '#2f4a40'; x.fillRect(0, 0, 1024, 420);
  x.filter = 'blur(18px)';
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(225,235,225,${Math.random() * 0.07})`; x.beginPath(); x.ellipse(Math.random() * 1024, Math.random() * 420, 170, 34, Math.random() - 0.5, 0, 7); x.fill(); }
  x.filter = 'none';
  // recién borrada: en el menú, delante va el logo
  // textura de tiza
  x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 9000; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.22})`; x.fillRect(Math.random() * 1024, Math.random() * 420, 2, 1.4); }
  x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#2f4a40'; x.fillRect(0, 0, 1024, 420);
  return aTextura(c);
}
export function apunte(tipo: number): THREE.Texture {
  const [c, x] = lienzo(512, 700);
  x.fillStyle = ['#fdfaf0', '#fbf3dc', '#f7f8f4'][tipo % 3]; x.fillRect(0, 0, 512, 700);
  if (tipo % 3 === 1) { x.strokeStyle = 'rgba(90,130,170,.35)'; for (let y = 90; y < 690; y += 26) { x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke(); } x.strokeStyle = 'rgba(200,80,70,.5)'; x.beginPath(); x.moveTo(62, 0); x.lineTo(62, 700); x.stroke(); }
  x.fillStyle = '#3a3a4c'; x.font = '40px "Patrick Hand"';
  x.fillText(['Final de anatomía', 'Resumen: tórax', 'Trabajo práctico 7'][tipo % 3], 78, 66);
  x.font = '22px "Patrick Hand"';
  const l = ['repasar surcos!!', 'preguntan SIEMPRE esto', 'ver lámina 42', 'ojo con la cisura oblicua', 'pág. 118 a 131', '¿entra irrigación?', 'preguntar a Marta', 'dormir 8 hs (ja)'];
  for (let i = 0; i < 19; i++) {
    const y = 112 + i * 26;
    if (i % 5 === tipo % 5) { x.fillStyle = ['rgba(255,226,80,.65)', 'rgba(150,225,140,.6)', 'rgba(255,170,190,.6)'][i % 3]; x.fillRect(74, y - 19, 250, 24); x.fillStyle = '#3a3a4c'; x.fillText(l[(i + tipo * 3) % l.length], 80, y); }
    else { x.strokeStyle = 'rgba(58,58,76,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(78, y - 6); for (let u = 78; u < 330 + ((i * 53) % 130); u += 7) x.lineTo(u, y - 6 + Math.sin(u * 1.7 + i) * 3); x.stroke(); }
  }
  if (tipo % 3 !== 2) { x.strokeStyle = 'rgba(120,72,30,.32)'; x.lineWidth = 9; x.beginPath(); x.arc(390, 560, 74, 0.3, 6.1); x.stroke(); x.lineWidth = 3; x.beginPath(); x.arc(396, 556, 69, 1, 5); x.stroke(); }
  return aTextura(c);
}
export function nota3d(texto: string, color: string): THREE.Texture {
  const [c, x] = lienzo(256, 256);
  x.fillStyle = color; x.fillRect(0, 0, 256, 256);
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(0,0,0,.09)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#3b2f2a'; x.font = '42px "Patrick Hand"'; x.textAlign = 'center';
  texto.split('|').forEach((l, i, a) => x.fillText(l, 128, 138 + (i - (a.length - 1) / 2) * 46));
  return aTextura(c);
}
export function marca(tipo: 'bien' | 'mal'): THREE.Texture {
  const [c, x] = lienzo(128, 128);
  x.lineCap = x.lineJoin = 'round';
  for (const [w, col] of [[30, '#fff8e6'], [16, tipo === 'bien' ? '#4f8a4b' : '#cc4632']] as const) {
    x.lineWidth = w; x.strokeStyle = col; x.beginPath();
    if (tipo === 'bien') { x.moveTo(30, 68); x.lineTo(54, 94); x.lineTo(100, 34); } else { x.moveTo(36, 36); x.lineTo(92, 92); x.moveTo(92, 36); x.lineTo(36, 92); }
    x.stroke();
  }
  return aTextura(c);
}
export function mota(): THREE.Texture {
  const [c, x] = lienzo(64, 64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return aTextura(c);
}
export function pared(): THREE.Texture {
  const [c, x] = lienzo(1024, 512), n = ruido(5);
  x.fillStyle = '#e9dcc0'; x.fillRect(0, 0, 1024, 330);
  x.fillStyle = '#7f9c8c'; x.fillRect(0, 330, 1024, 182);
  x.fillStyle = '#5c7466'; x.fillRect(0, 326, 1024, 8);
  const im = x.getImageData(0, 0, 1024, 512);
  for (let j = 0; j < 512; j++) for (let i = 0; i < 1024; i++) { const k = (j * 1024 + i) * 4, r = 1 + (n(i / 90, j / 90, 256, 256) - 0.5) * 0.12 + (n(i / 3, j / 3, 256, 256) - 0.5) * 0.045; for (let d = 0; d < 3; d++) im.data[k + d] *= r; }
  x.putImageData(im, 0, 0);
  return aTextura(c);
}
