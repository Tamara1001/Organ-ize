// Arte promocional hecho con los modelos, la luz y el logo del juego. Lo maneja sacar.mjs desde un Chrome sin ventana.
import * as THREE from 'three';
import { armarMueble, Cajon } from '../../src/escena/cajonera';
import { Deposito } from '../../src/escena/deposito';
import { cargarModelos, materialPieza, MODELOS } from '../../src/escena/modelos';
import { PIEZA } from '../../src/contenido/piezas';
import { cargarLetras } from '../../src/interfaz/letras';
import { LOGO, MASCOTA } from '../../src/interfaz/logo';
import { DURA, preparar, type Escena } from './portada-gif';

const tela = document.getElementById('tela')!;
/** x, y: centro en pantalla (0 a 1). t: tamaño según el alto. d: distancia a la cámara. r: giro. */
type Vuelo = [id: string, x: number, y: number, t: number, d: number, r: [number, number, number]];
interface Arte { w: number; h: number; cam: [number, number, number]; mira: [number, number, number]; fov: number; vuelan: Vuelo[]; logo?: [x: number, y: number, ancho: number]; cajon?: number }

/** Relleno del cajón: dos hileras de piezas apiladas, siempre las mismas. */
const RELLENO = ['vertebra', 'rinon_d', 'escapula_d', 'corazon', 'mandibula', 'bazo', 'costilla', 'sacro', 'pulmon_d', 'esternon', 'intestino_delgado', 'atlas', 'pancreas'];
const monton = (x0: number, x1: number, y: number, t: number, d: number): Vuelo[] => RELLENO.filter((id) => PIEZA.has(id)).flatMap((id, i, l) => { const f = i % 2, u = i / (l.length - 1); return [[id, x0 + (x1 - x0) * u, y + (Math.abs(u - 0.5) < 0.16 ? -0.02 : f ? 0.035 : -0.012), t * (0.92 + ((i * 7) % 5) * 0.05), d - f * 0.45, [0.6 + ((i * 3) % 4) * 0.25, ((i * 5) % 7) * 0.5, ((i * 11) % 9) * 0.4 - 1.6]] as Vuelo]; });

const ARTES: Record<string, Arte> = {
  hero: {
    w: 1920, h: 1080, cam: [0, 5.4, 10.6], mira: [0, 1.75, -2.4], fov: 38, cajon: 7.6, logo: [0.5, 0.235, 0.56],
    vuelan: [
      ...monton(0.29, 0.71, 0.665, 0.17, 9.4),
      ['deco_craneo', 0.5, 0.605, 0.33, 8.6, [0.06, -0.3, 0.05]], ['encefalo', 0.352, 0.57, 0.23, 8.8, [0.5, 0.5, 0.15]], ['higado', 0.652, 0.585, 0.24, 8.8, [0.9, -0.2, -0.1]],
      ['femur_d', 0.155, 0.47, 0.6, 7.8, [1.35, 0.15, 0.3]], ['humero_d', 0.85, 0.47, 0.56, 7.8, [1.35, 0, -0.3]],
      ['estomago', 0.235, 0.735, 0.24, 7.6, [1, 0.3, 0.2]], ['pulmon_d', 0.775, 0.735, 0.27, 7.6, [1.1, 0.3, -0.35]], ['rinon_d', 0.105, 0.86, 0.23, 6.8, [1.1, 0, 0.45]], ['vertebra', 0.895, 0.85, 0.25, 6.8, [0.9, 0.4, -0.2]],
      ['escapula_d', 0.062, 0.2, 0.25, 8.2, [1.2, 0.2, 0.4]], ['ojo', 0.945, 0.175, 0.13, 8.2, [1.2, -0.4, 0]], ['molar', 0.045, 0.6, 0.12, 7.8, [0.2, 0.4, 0.35]], ['costilla', 0.83, 0.115, 0.2, 9, [1.1, 0.2, 0.5]], ['bazo', 0.955, 0.56, 0.14, 7.8, [1.1, 0, -0.5]],
    ],
  },
  // fondo del marco en itch.io antes de darle a jugar: sin logo y con el centro libre para el botón
  embed: {
    w: 1280, h: 720, cam: [0, 5.4, 10.6], mira: [0, 2.75, -2.4], fov: 38, cajon: 7.6,
    vuelan: [
      ...monton(0.29, 0.71, 0.775, 0.17, 9.4),
      ['deco_craneo', 0.5, 0.735, 0.3, 8.6, [0.06, -0.3, 0.05]], ['encefalo', 0.345, 0.67, 0.24, 8.8, [0.5, 0.5, 0.15]], ['higado', 0.66, 0.68, 0.25, 8.8, [0.9, -0.2, -0.1]],
      ['femur_d', 0.15, 0.5, 0.62, 7.8, [1.35, 0.15, 0.3]], ['humero_d', 0.855, 0.5, 0.58, 7.8, [1.35, 0, -0.3]],
      ['estomago', 0.235, 0.83, 0.24, 7.6, [1, 0.3, 0.2]], ['pulmon_d', 0.775, 0.83, 0.27, 7.6, [1.1, 0.3, -0.35]], ['rinon_d', 0.085, 0.86, 0.22, 6.8, [1.1, 0, 0.45]], ['vertebra', 0.915, 0.86, 0.24, 6.8, [0.9, 0.4, -0.2]],
      ['escapula_d', 0.06, 0.2, 0.26, 8.2, [1.2, 0.2, 0.4]], ['ojo', 0.94, 0.17, 0.14, 8.2, [1.2, -0.4, 0]], ['traquea', 0.285, 0.36, 0.24, 8.4, [1.4, 0.2, 0.3]], ['mandibula', 0.715, 0.37, 0.19, 8.4, [0.5, -0.5, -0.15]],
      ['molar', 0.245, 0.12, 0.12, 8.4, [0.2, 0.4, 0.35]], ['costilla', 0.765, 0.12, 0.2, 9, [1.1, 0.2, 0.5]], ['bazo', 0.965, 0.55, 0.14, 7.8, [1.1, 0, -0.5]],
    ],
  },
  portada: {
    w: 630, h: 500, cam: [0, 5.2, 9.4], mira: [0, 2, -2.4], fov: 40, cajon: 5.8, logo: [0.5, 0.215, 0.93],
    vuelan: [
      ...monton(0.2, 0.8, 0.735, 0.19, 8.4),
      ['deco_craneo', 0.5, 0.605, 0.37, 7.6, [0.06, -0.3, 0.05]], ['encefalo', 0.265, 0.615, 0.28, 7.8, [0.5, 0.5, 0.15]], ['higado', 0.745, 0.63, 0.29, 7.8, [0.9, -0.2, -0.1]],
      ['femur_d', 0.07, 0.58, 0.55, 7, [1.35, 0.15, 0.3]], ['humero_d', 0.935, 0.57, 0.5, 7, [1.35, 0, -0.3]], ['rinon_d', 0.14, 0.865, 0.24, 6.2, [1.1, 0, 0.45]], ['pulmon_d', 0.87, 0.86, 0.28, 6.2, [1.1, 0.3, -0.35]],
    ],
  },
  social: {
    w: 1200, h: 630, cam: [0, 5.4, 10.6], mira: [0, 1.75, -2.4], fov: 38, cajon: 7.6, logo: [0.5, 0.245, 0.58],
    vuelan: [
      ...monton(0.27, 0.73, 0.68, 0.18, 9.4),
      ['deco_craneo', 0.5, 0.6, 0.33, 8.6, [0.06, -0.3, 0.05]], ['encefalo', 0.345, 0.59, 0.25, 8.8, [0.5, 0.5, 0.15]], ['higado', 0.66, 0.6, 0.26, 8.8, [0.9, -0.2, -0.1]],
      ['femur_d', 0.14, 0.47, 0.62, 7.8, [1.35, 0.15, 0.3]], ['humero_d', 0.865, 0.47, 0.58, 7.8, [1.35, 0, -0.3]], ['estomago', 0.225, 0.77, 0.25, 7.6, [1, 0.3, 0.2]], ['pulmon_d', 0.785, 0.77, 0.28, 7.6, [1.1, 0.3, -0.35]],
      ['escapula_d', 0.055, 0.2, 0.26, 8.2, [1.2, 0.2, 0.4]], ['ojo', 0.945, 0.19, 0.14, 8.2, [1.2, -0.4, 0]],
    ],
  },
  banner: {
    w: 1920, h: 480, cam: [0, 4.4, 11], mira: [0, 1.5, -2.4], fov: 20, logo: [0.5, 0.5, 0.42],
    vuelan: [
      ['deco_craneo', 0.2, 0.52, 0.62, 9.4, [0.1, 0.35, 0.05]], ['femur_d', 0.065, 0.46, 0.85, 9, [1.35, 0.15, 0.3]], ['estomago', 0.115, 0.8, 0.3, 8.6, [1, 0.3, 0.2]], ['molar', 0.13, 0.17, 0.2, 9.2, [0.2, 0.4, 0.35]], ['rinon_d', 0.268, 0.84, 0.26, 8.8, [1.1, 0, 0.3]], ['vertebra', 0.27, 0.16, 0.22, 9.6, [0.7, 0.3, 0.3]],
      ['encefalo', 0.8, 0.5, 0.5, 9.4, [0.5, -0.4, -0.05]], ['humero_d', 0.935, 0.5, 0.85, 9, [1.35, 0, -0.3]], ['higado', 0.875, 0.82, 0.34, 8.6, [0.9, -0.2, -0.1]], ['pulmon_d', 0.735, 0.82, 0.3, 8.8, [1.1, 0.3, 0.15]], ['ojo', 0.868, 0.17, 0.19, 9.2, [1.2, -0.4, 0]], ['bazo', 0.735, 0.17, 0.2, 9.6, [1.1, 0, 0.6]],
    ],
  },
};
// el fondo ancho, sin logo, con las piezas a los costados para poder poner texto encima
ARTES['hero-ancho'] = { ...ARTES.banner, w: 1920, h: 620, fov: 25, logo: undefined, vuelan: ARTES.banner.vuelan.map(([id, x, y, t, d, r]) => [id, x, y, t * 0.84, d, r] as Vuelo) };

// la animada baja un poco el logo para que el corazón pueda saltar sin cortarse
ARTES['portada-gif'] = { ...ARTES.portada, logo: [0.5, 0.232, 0.93] };

// para abrir y cerrar el trailer: el mismo cajón, en pantalla ancha
ARTES.titulo = { ...ARTES.hero, vuelan: [...monton(0.29, 0.71, 0.665, 0.17, 9.4), ...ARTES.hero.vuelan.slice(RELLENO.filter((id) => PIEZA.has(id)).length, -8).filter(([id]) => id !== 'estomago'), ['rinon_d', 0.19, 0.79, 0.22, 7.2, [1.1, 0, 0.45]], ['pulmon_d', 0.8, 0.78, 0.26, 7.4, [1.1, 0.3, -0.35]]] };

// para cerrar el corto vertical: el logo arriba, el cajón al medio y lugar abajo para la dirección
ARTES.vertical = {
  w: 1080, h: 1920, cam: [0, 5.2, 11], mira: [0, 1.3, -2.4], fov: 52, cajon: 5.2, logo: [0.5, 0.27, 0.9],
  vuelan: [
    ...monton(0.2, 0.8, 0.575, 0.105, 9.8),
    ['deco_craneo', 0.5, 0.49, 0.2, 9, [0.06, -0.3, 0.05]], ['encefalo', 0.24, 0.5, 0.145, 9.2, [0.5, 0.5, 0.15]], ['higado', 0.77, 0.505, 0.15, 9.2, [0.9, -0.2, -0.1]],
    ['femur_d', 0.1, 0.43, 0.27, 8.4, [1.35, 0.15, 0.3]], ['humero_d', 0.91, 0.42, 0.25, 8.4, [1.35, 0, -0.3]], ['rinon_d', 0.13, 0.66, 0.12, 7.6, [1.1, 0, 0.45]], ['pulmon_d', 0.87, 0.66, 0.14, 7.6, [1.1, 0.3, -0.35]],
  ],
};

const nodo = (id: string) => { const m = new THREE.Mesh(MODELOS.get(id)!, materialPieza(PIEZA.get(id)?.tipo === 'organo')); m.castShadow = m.receiveShadow = true; return m; };
const centrado = (id: string, r: [number, number, number]) => { const m = nodo(id), g = new THREE.Group(), s = m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere!); m.position.copy(s.center).multiplyScalar(-1); g.add(m); g.rotation.order = 'ZYX'; g.rotation.set(...r); return { g, radio: s.radius }; };
const dibujante = (w: number, h: number, k: number, alfa = false) => { const r = new THREE.WebGLRenderer({ antialias: true, alpha: alfa, preserveDrawingBuffer: true }); r.setPixelRatio(k); r.setSize(w, h); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; return r; };

let pinta: ((t: number) => void) | undefined, escena: Escena | undefined, momento: ((t: number) => void) | undefined;
/** Arma una composición. Después `cuadro(t)` la mueve: t de 0 a 1 es una vuelta entera, para los GIF. */
async function arte(q: string, k = 1) {
  const a = ARTES[q]; tela.replaceChildren(); tela.style.cssText = `width:${a.w}px;height:${a.h}px`;
  const r = dibujante(a.w, a.h, k), e = new THREE.Scene(), dep = new Deposito(r, e), cam = new THREE.PerspectiveCamera(a.fov, a.w / a.h, 0.1, 80); tela.append(r.domElement);
  cam.position.set(...a.cam); cam.lookAt(...a.mira); cam.updateMatrixWorld();
  let cajon: Cajon | undefined;
  if (a.cajon) { const c = cajon = new Cajon(0, { rotulo: new URLSearchParams(location.search).get('lang') === 'en' ? 'Anatomy' : 'Anatomía', pide: {} } as never, 0, a.cajon, dep.maderas); c.apertura.x = c.apertura.obj = 1; c.dibujar(0.016, 0, false); e.add(c.grupo, armarMueble([c], dep.maderas)); }
  // luz de contra, para separar las piezas del fondo
  const contra = new THREE.DirectionalLight('#ffe2b8', 1.5); contra.position.set(3, 7, -6); e.add(contra);
  const luz = new THREE.DirectionalLight('#fff4e4', 0.7); luz.position.set(-2, 5, 12); e.add(luz);
  const alto = 2 * Math.tan((a.fov * Math.PI) / 360), fl = a.vuelan.map(([id, x, y, t, d, g], i) => {
    const { g: n, radio } = centrado(id, g), p = new THREE.Vector3(x * 2 - 1, 1 - y * 2, 0.5).unproject(cam).sub(cam.position), av = p.dot(cam.getWorldDirection(new THREE.Vector3())); p.multiplyScalar(d / av).add(cam.position);
    n.position.copy(p); n.scale.setScalar((t * alto * d) / (2 * radio)); e.add(n); return { n, p, g, i };
  });
  if (a.logo) { tela.insertAdjacentHTML('beforeend', LOGO); const l = tela.querySelector<SVGElement>('.logo')!; l.style.left = a.logo[0] * 100 + '%'; l.style.top = a.logo[1] * 100 + '%'; l.style.width = a.logo[2] * a.w + 'px'; }
  const s = document.createElement('div'); s.className = 'sombra'; r.domElement.after(s);
  pinta = (t) => { for (const f of fl) { const w = t * Math.PI * 2 + f.i * 1.7; f.n.position.y = f.p.y + Math.sin(w) * 0.09; f.n.rotation.set(f.g[0], f.g[1] + Math.sin(w + 1) * 0.09, f.g[2] + Math.cos(w) * 0.05); } dep.paso(1 / 60, t); r.render(e, cam); };
  escena = cajon && { fl, cajon, tela, dibujar: () => r.render(e, cam) };
  await r.compileAsync(e, cam); pinta(0); return [a.w, a.h];
}

/** La portada animada: `momento(t)` la lleva a ese segundo. */
async function animada(k = 2, q = 'portada-gif') { const [w, h] = await arte(q, k); momento = preparar(escena!); return [w, h, DURA]; }

/** Una pieza sola, sin fondo. */
let solo: { r: THREE.WebGLRenderer; e: THREE.Scene; c: THREE.PerspectiveCamera } | undefined;
function pieza(id: string, r: [number, number, number], px = 512): HTMLCanvasElement {
  if (!solo) { const q = dibujante(px, px, 1, true), e = new THREE.Scene(); q.shadowMap.enabled = false; e.add(new THREE.HemisphereLight('#fff3e0', '#a58468', 2)); const l = new THREE.DirectionalLight('#fff', 2.6); l.position.set(-3, 5, 5); e.add(l); const c = new THREE.PerspectiveCamera(24, 1, 0.1, 50); c.position.z = 5; solo = { r: q, e, c }; }
  const { g, radio } = centrado(id, r); g.scale.setScalar(0.92 / radio); solo.e.add(g); solo.r.render(solo.e, solo.c); g.removeFromParent();
  const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d')!.drawImage(solo.r.domElement, 0, 0, px, px); return c;
}
const REJA: [string, [number, number, number]][] = [['deco_craneo', [0.05, 0.4, 0]], ['femur_d', [1.4, 0.1, 0.7]], ['encefalo', [0.5, 0.5, 0.15]], ['vertebra', [1.2, 0.2, 0.2]], ['estomago', [1.4, 0, 0.1]], ['molar', [0.1, 0.4, 0.2]], ['pulmon_d', [1.4, 0, 0.1]], ['costilla', [1.4, 0, 0.5]], ['rinon_d', [1.4, 0, -0.3]], ['escapula_d', [1.4, 0, 0.2]], ['higado', [1.3, 0, 0]], ['mandibula', [0.5, 0.5, 0]], ['corazon', [1.3, 0.2, 0.1]], ['sacro', [1.3, 0.2, -0.2]], ['bazo', [1.2, 0, 0.5]], ['ojo', [1.2, -0.3, 0]]];
/** Fondo que se repite sin costuras: siluetas del tono de la hoja, para no competir con el texto de la página. */
function mosaico(estilo: 'hoja' | 'rojo' | 'color', L = 1024) {
  tela.replaceChildren(); tela.style.cssText = `width:${L}px;height:${L}px`; const c = document.createElement('canvas'); c.width = c.height = L; tela.append(c); const x = c.getContext('2d')!;
  x.fillStyle = estilo === 'hoja' ? '#fbfaf4' : estilo === 'rojo' ? '#a51b29' : '#b5202d'; x.fillRect(0, 0, L, L);
  if (estilo === 'hoja') { x.fillStyle = '#dbe5f3'; for (let i = 0; i < L; i += 32) { x.fillRect(i, 0, 1.5, L); x.fillRect(0, i, L, 1.5); } }
  // cuatro columnas corridas media fila, como un empapelado
  const N = 4, P = L / N, filas = 4, F = L / filas;
  for (let i = 0; i < N; i++) for (let j = 0; j < filas; j++) {
    const k = ((i * 4 + j) * 5) % REJA.length, [id, r] = REJA[k], T = P * 0.92, s = pieza(id, r), X = (i + 0.5) * P, Y = (j + 0.5 + (i % 2) * 0.5) * F;
    const tinta = document.createElement('canvas'); tinta.width = tinta.height = 512; const y = tinta.getContext('2d')!; y.drawImage(s, 0, 0);
    if (estilo !== 'color') { y.globalCompositeOperation = 'source-atop'; y.globalAlpha = estilo === 'hoja' ? 0.8 : 0.84; y.fillStyle = estilo === 'hoja' ? '#e9eef7' : '#94131f'; y.fillRect(0, 0, 512, 512); }
    for (const dx of [-L, 0, L]) for (const dy of [-L, 0, L]) {
      if (estilo === 'color') { const b = document.createElement('canvas'); b.width = b.height = 512; const z = b.getContext('2d')!; z.drawImage(s, 0, 0); z.globalCompositeOperation = 'source-in'; for (const [col, g] of [['#7c0f1c', 11], ['#fff', 7]] as const) { z.fillStyle = col; z.fillRect(0, 0, 512, 512); for (let q = 0; q < 28; q++) { const an = (q / 28) * Math.PI * 2; x.drawImage(b, X + dx - T / 2 + Math.cos(an) * g, Y + dy - T / 2 + Math.sin(an) * g, T, T); } } }
      x.drawImage(tinta, X + dx - T / 2, Y + dy - T / 2, T, T);
    }
  }
  return [L, L];
}
function vector(svg: string, w: number, h: number, fondo = '') { tela.replaceChildren(); tela.style.cssText = `width:${w}px;height:${h}px;${fondo}`; tela.innerHTML = svg; const s = tela.querySelector('svg')!; s.style.cssText = 'position:static;translate:none;filter:none;width:100%;height:100%;display:block'; return [w, h]; }

await Promise.all([cargarModelos(() => {}), cargarLetras()]);
Object.assign(window, { arte, animada, momento: (t: number) => momento?.(t), mosaico, cuadro: (t: number) => pinta?.(t), logo: () => vector(LOGO, 2420, 920), mascota: () => vector(MASCOTA, 940, 1160), icono: () => vector(`<svg viewBox="0 0 512 512"><rect width="512" height="512" fill="#fdfcf6"/><path d="${Array.from({ length: 17 }, (_, i) => `M${i * 32} 0V512M0 ${i * 32}H512`).join('')}" stroke="#d3dff0" stroke-width="2"/><path d="M64 0V512" stroke="#e0323f" stroke-width="5"/><svg x="82" y="36" width="376" height="440">${MASCOTA}</svg></svg>`, 512, 512), svgs: () => ({ logo: LOGO, mascota: MASCOTA }), listo: true });
