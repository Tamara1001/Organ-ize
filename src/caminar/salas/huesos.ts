// Archivo de huesos: madera vieja, sol de tarde, libros que nadie devolvió.
import * as THREE from 'three';
import type { DefSala, Sala } from '../tipos';
import { haces, polvo, type Hueco } from './aire';
import { Obra } from './obra';
import { afuera, cartel, conFlecos, decano, horario, lamina, retrato, revoque, type Pintor } from './papeles';
import { hojaLapiz, pizarrita } from './garabatos';
import { Lote, bulto, caja, cil, en, esf, piel, torno, tubo } from './taller';
import { madera } from '../../escena/texturas';

const PI = Math.PI, LOMOS = ['#8f3d33', '#3f6b63', '#c0924a', '#4f618a', '#6f4460', '#cdbb94', '#586f3f', '#5d3a28', '#a86a3a'] as const;
const alfombra: Pintor = (x, w, h) => {
  const f = (c: string, m: number) => { x.fillStyle = c; x.fillRect(m, m, w - m * 2, h - m * 2); }; f('#d9c39a', 0); f('#6f2a2a', 9); f('#d3a860', 26); f('#2f4650', 31); f('#d3a860', 60); f('#8a3430', 64);
  x.fillStyle = '#d3a860'; for (let i = 0; i < 46; i++) { const a = 45, p = (i / 46) * (w - 90) + 45; for (const y of [a, h - a]) { x.save(); x.translate(p, y); x.rotate(PI / 4); x.fillRect(-4, -4, 8, 8); x.restore(); } } for (let i = 1; i < 28; i++) { const p = (i / 28) * (h - 90) + 45; for (const y of [45, w - 45]) { x.save(); x.translate(y, p); x.rotate(PI / 4); x.fillRect(-4, -4, 8, 8); x.restore(); } }
  const rombo = (a: number, b: number, c: string) => { x.fillStyle = c; x.beginPath(); x.moveTo(w / 2 - a, h / 2); x.lineTo(w / 2, h / 2 - b); x.lineTo(w / 2 + a, h / 2); x.lineTo(w / 2, h / 2 + b); x.fill(); }; rombo(w * 0.36, h * 0.36, '#d3a860'); rombo(w * 0.34, h * 0.335, '#2f4650'); rombo(w * 0.2, h * 0.2, '#d9c39a'); rombo(w * 0.18, h * 0.175, '#8a3430'); rombo(w * 0.07, h * 0.07, '#d3a860');
  for (let i = 0; i < 90; i++) { const a = i * 2.39, r = 0.25 + (i % 9) * 0.075; x.fillStyle = ['#d9c39a', '#c08a4a', '#3f6070'][i % 3]; x.beginPath(); x.arc(w / 2 + Math.cos(a) * w * r * 0.52, h / 2 + Math.sin(a) * h * r * 0.46, 3.5, 0, 7); if (Math.abs(Math.cos(a) * r) * 1.04 < 0.4 && Math.abs(Math.sin(a) * r) < 0.42) x.fill(); }
  for (let i = 0; i < h; i += 2) { x.fillStyle = `rgba(${i % 4 ? '0,0,0' : '255,240,210'},.07)`; x.fillRect(0, i, w, 1); } x.fillStyle = 'rgba(230,205,160,.10)'; x.beginPath(); x.ellipse(w * 0.5, h * 0.72, w * 0.3, h * 0.2, 0, 0, 7); x.fill();
};

export function salaHuesos(def: DefSala, r: THREE.WebGLRenderer, escena: THREE.Scene): Sala {
  const { ancho: A, fondo: F, alto: H } = def, CAL = '#ffd6a6';
  const lam: [number, number, number][] = [[-4.3, 2.5, 1.2], [4.3, 2.5, 1.2], [0, 2.55, -2.6], [-3.6, 2.75, -5.2], [3.6, 2.75, -5.2], [0, 3.05, 3], [8.4, 2.75, 4.6], [-8.4, 2.75, 4.6]];
  const tab = madera('#6d4c30', '#b99368', 13); const o = new Obra(def, r, escena, {
    altoPapeles: 2560, semilla: 7, maderas: ['#8d6238', '#ddb27c', '#573a26', '#a27248'], mueble: 'madera', acento: '#a8402f', pisoTipo: 'madera', piso: { ...tab, bumpScale: 0, bumpMap: null, roughness: 0.42, color: '#fff2e2' }, trama: { tipo: 'tablas' },
    focos: lam.slice(3).map(([x, y, z]) => ({ x, y: y - 0.1, z, color: CAL, fuerza: 1.5, alcance: 1.6 })), pared: { map: revoque(3, 0.5), color: '#f0e6d0' }, techo: { map: revoque(8, 0.5), color: '#f4ecdc' },
  });
  tab.bumpMap.dispose(); const { l, d } = o;
  // ventanas altas al oeste: por ahí entra la tarde
  const vz = [-4.7, -1.6, 1.5, 4.6], vw = 2.1, vy = 2.5, vh = 1.5, sol = new THREE.Vector3(-1, 0.47, 0.22).normalize(), hs: Hueco[] = vz.map((z) => ({ centro: new THREE.Vector3(-A / 2, vy + vh / 2, z), ancho: new THREE.Vector3(0, 0, vw / 2), alto: new THREE.Vector3(0, vh / 2, 0) }));
  o.pared('n'); o.pared('s', [[0, 0, 1.7, 2.45]]); o.pared('e'); o.pared('o', vz.map((z) => [-z, vy, vw, vh]));
  o.cielo(afuera('tarde'), 1.35);
  o.muro('o', () => {
    const g = new THREE.PlaneGeometry(F + 5, 5.4); l.pon('cielo', g, '#ffffff', 0, 3.7, -1.6);
    for (const z of vz) { const x = -z, m = '#f1e5cc'; for (const [w, h, a, b, p] of [[vw + 0.16, 0.09, 0, vh + 0.02, 0.16], [0.08, vh, -vw / 2, vh / 2, 0.16], [0.08, vh, vw / 2, vh / 2, 0.16], [0.045, vh, -vw / 6, vh / 2, 0.07], [0.045, vh, vw / 6, vh / 2, 0.07], [vw, 0.045, 0, vh * 0.62, 0.07]] as const) l.pon('mate', caja(w, h, p), m, x + a, vy + b, -0.02); l.pon('mate', caja(vw + 0.3, 0.05, 0.3, 0.012), m, x, vy - 0.02, 0.05); }
  });
  // boiserie, zócalo y cornisa
  const panel = (lado: 'n' | 's' | 'o' | 'e', x0: number, x1: number) => o.muro(lado, () => { const w = x1 - x0, c = (x0 + x1) / 2, n = Math.max(1, Math.round(w / 0.95)); l.pon('mueble', caja(w, 1.2, 0.02), '#d8cabb', c, 0.6, 0.01); l.pon('mueble', caja(w, 0.07, 0.06, 0.012), '#ffffff', c, 1.22, 0.03); l.pon('mueble', caja(w, 0.16, 0.04, 0.01), '#ffffff', c, 0.08, 0.03); l.pon('mueble', caja(w, 0.09, 0.032), '#ffffff', c, 1.12, 0.026); for (let i = 0; i <= n; i++) l.pon('mueble', caja(0.1, 0.94, 0.032), '#ffffff', x0 + (w * i) / n, 0.62, 0.0255); });
  panel('n', -A / 2, A / 2); panel('o', -F / 2, F / 2); panel('e', -F / 2, F / 2); panel('s', -A / 2, -0.98); panel('s', 0.98, A / 2);
  for (const s of ['n', 's', 'e', 'o'] as const) o.muro(s, () => { l.pon('mueble', caja(o.largo(s), 0.12, 0.1, 0.02), '#ffffff', 0, H - 0.06, 0.05); });
  for (let i = 0; i < 5; i++) l.pon('mueble', caja(A, 0.3, 0.2, 0.015), '#e8dccd', 0, H - 0.15, -F / 2 + 1.4 + i * 2.8); for (const x of [-6.6, 0, 6.6]) l.pon('mueble', caja(0.16, 0.14, F, 0.01), '#e8dccd', x, H - 0.07, 0);
  // lámparas de chapa enlozada
  for (const [x, y, z] of lam) {
    l.pon('mate', cil(0.007, 0.007, H - y - 0.1, 5), '#2a211b', x, (H + y + 0.1) / 2, z); l.pon('metal', cil(0.028, 0.036, 0.1, 12), '#d9ab5c', x, y + 0.11, z); l.pon('brillo', torno(28, [0.038, 0.09], [0.075, 0.072], [0.12, 0.05], [0.24, -0.045], [0.268, -0.062], [0.27, -0.072]), '#3f6b57', x, y, z);
    l.pon('luz', torno(28, [0.266, -0.069], [0.236, -0.052], [0.115, 0.042], [0.03, 0.066]), '#ffd9a0', x, y, z); l.pon('luz', esf(0.052, 14, 10), '#fff1cf', x, y - 0.012, z);
  }
  for (const [x, y, z] of lam.slice(0, 3)) { const p = new THREE.SpotLight(CAL, 13, 7, 1.18, 0.9, 1.6); p.position.set(x, y - 0.03, z); p.target.position.set(x, 0, z); o.grupo.add(p, p.target); }
  // ---------- pared del fondo ----------
  const esq = retrato(r, 'deco_esqueleto', [0, 0, 0], 700), cra = retrato(r, 'deco_craneo', [0, -0.5, 0]), fem = retrato(r, 'femur_d', [PI / 2, 0, 0]), hum = retrato(r, 'humero_d', [PI / 2, 0, 0]), esc = retrato(r, 'escapula_d', [PI / 2, 0, 0]), cox = retrato(r, 'coxal_d', [PI / 2, 0, 0]), ver = retrato(r, 'vertebra', [PI / 2, 0, 0]), sac = retrato(r, 'sacro', [PI / 2, 0, 0]);
  o.muro('n', () => {
    o.cuadro(o.papel('logo-tiza', 1.25, 0.78, 760, pizarrita('Comisión 4, turno noche', 1)), -1.42, 3.0, 1.25, 0.78, '#a9764a', 'madera');
    [0, 1, 2].forEach((i) => o.cuadro(o.papel('decano' + i, 0.56, 0.72, 200, decano(i)), -4.55 + i * 0.95, 3.05 + (i === 1 ? 0.07 : 0), 0.56, 0.72, '#d9a85a', 'madera', 0.06)); o.cartel('Decanos|de la Facultad', -3.6, 2.5, 0.6, 0.17, { fondo: '#d9b566', fuente: 'serif' }); o.postit('ninguno|guardaba|los huesos', -3.2, 2.4, 'amarillo', -0.08);
    o.colgada(o.papel('l-osea', 1.15, 1.75, 460, lamina('Sistema óseo', 'vista de frente', [{ img: esq, x: 0.5, y: 0.82, t: 1.12, rotulos: [[0.535, 0.055, 'cráneo'], [0.42, 0.3, 'costillas'], [0.6, 0.3, 'húmero'], [0.44, 0.5, 'coxal'], [0.55, 0.65, 'fémur'], [0.44, 0.83, 'tibia']] }])), 0, 2.75, 1.15, 1.75);
    o.colgada(o.papel('l-tronco', 1.0, 1.35, 400, lamina('Tronco y cinturas', 'columna, sacro, escápula y coxal', [{ img: ver, x: 0.28, y: 0.43, t: 0.4 }, { img: sac, x: 0.72, y: 0.43, t: 0.4 }, { img: esc, x: 0.28, y: 0.93, t: 0.46 }, { img: cox, x: 0.72, y: 0.93, t: 0.46 }])), 3.05, 3.2, 1.0, 1.35);
    o.cuadro(o.papel('c-crane', 0.6, 0.6, 260, lamina('Norberto', 'de perfil', [{ img: cra, x: 0.5, y: 0.58, t: 0.6 }])), 4.25, 3.15, 0.6, 0.6, '#ffffff');
  });
  // esqueleto con bufanda
  o.solido(-0.85, -6.42, 0.62, 0.62, 1.8, 0.8, 0.14);
  l.dentro(en(-0.85, 0, -6.42, 0.18), () => {
    const e = 1.65 / 17.07; l.pon('mueble', torno(24, [0, 0], [0.27, 0], [0.27, 0.03], [0.23, 0.055], [0, 0.055]), '#ffffff'); l.pon('metal', cil(0.011, 0.011, 1.5, 8), '#d9ab5c', 0, 0.8, -0.1); o.modelo('deco_esqueleto', 'hueso', 0, 0.09, 0, e); const cu = 0.09 + 1.65 * 0.855;
    l.pon('tela', new THREE.TorusGeometry(0.062, 0.026, 9, 22), '#b3402f', 0, cu, 0, 0, PI / 2, 0, [1.15, 1, 1]); l.pon('tela', caja(0.066, 0.34, 0.02, 0.009), '#b3402f', 0.05, cu - 0.17, 0.1, 0, -0.08, 0.08); for (const k of [0.06, 0.12, 0.27]) l.pon('tela', caja(0.068, 0.022, 0.023, 0.008), '#efd9a4', 0.05 + k * 0.08, cu - 0.02 - k, 0.1 + k * 0.08 - 0.012, 0, -0.08, 0.08);
  });
  // archivero con el cráneo que mira
  o.solido(0.95, -6.62, 0.5, 0.62, 1.32, 0.9);
  l.dentro(en(0.95, 0, -6.62), () => {
    l.pon('brillo', caja(0.48, 1.3, 0.6, 0.012), '#66796a', 0, 0.65, 0); for (let i = 0; i < 4; i++) { l.pon('brillo', caja(0.43, 0.285, 0.02, 0.008), '#74887a', 0, 0.19 + i * 0.31, 0.304 + (i === 2 ? 0.05 : 0)); l.pon('metal', caja(0.12, 0.014, 0.02), '#e0c890', 0, 0.23 + i * 0.31, 0.326 + (i === 2 ? 0.05 : 0)); }
    o.cartel('NO ABRIR', 0, 1.03, 0.2, 0.07, { fuente: 'palo', marco: '#a8332a' }, 0, 0.318); o.postit('son|galletitas', 0.12, 0.97, 'amarillo', -0.08, 0.11, 0.323); l.pon('mueble', cil(0.16, 0.17, 0.03, 24), '#ffffff', 0, 1.315, 0.02);
    l.dentro(en(0, 1.33, 0.02, -0.3, 0, 0, 0.115), () => { o.modelo('deco_craneo', 'hueso', 0, 0, 0, 1); const ar = '#26303a'; for (const s of [-1, 1]) { l.pon('brillo', new THREE.TorusGeometry(0.285, 0.045, 8, 26), ar, s * 0.335, 1.17, 1.02); l.pon('brillo', cil(0.032, 0.032, 1.05, 6), ar, s * 0.67, 1.2, 0.5, 0, PI / 2); } l.pon('brillo', cil(0.034, 0.034, 0.12, 6), ar, 0, 1.22, 1.02, 0, 0, PI / 2); });
    o.pilaPapeles(-0.02, 1.3, -0.2, 3, 0.16);
  });
  // biblioteca del rincón izquierdo
  o.solido(-7.6, -6.78, 2.9, 0.42, 3.2, 0.9);
  l.dentro(en(-7.6, 0, -6.78), () => {
    l.pon('mueble', caja(2.88, 3.19, 0.03), '#8a7464', 0, 1.6, -0.18); for (const x of [-1.43, -0.48, 0.48, 1.43]) l.pon('mueble', caja(0.04, 3.2, 0.4), '#ffffff', x, 1.6, 0); for (let j = 0; j <= 8; j++) l.pon('mueble', caja(2.86, 0.03, 0.39), '#ffffff', 0, 0.12 + j * 0.383, 0); l.pon('mueble', caja(3.0, 0.08, 0.46, 0.02), '#ffffff', 0, 3.22, 0.01); l.pon('mueble', caja(2.9, 0.11, 0.4), '#ffffff', 0, 0.055, 0.005);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 3; i++) { const x = -1.4 + i * 0.955, y = 0.136 + j * 0.383, k = (i * 5 + j * 3) % 7; if (k === 3) { o.libros(x, y, 0.42, 0.26, LOMOS); o.pilaPapeles(x + 0.65, y, 0, 6, 0.24); } else if (k === 5) { o.libros(x + 0.36, y, 0.5, 0.26, LOMOS); o.frasco(x + 0.17, y, 0.02, 0.085, 0.24, '#d9a040', ['coxal_d', 'vertebra', 'atlas'][j % 3]); } else o.libros(x, y, 0.9, 0.26, LOMOS); }
    o.cartel('LOS LIBROS SE DEVUELVEN', 0, 3.05, 0.9, 0.12, { fondo: '#e9d6a6', fuente: 'maquina' }, 0, 0.21);
  });
  // rincón derecho: cajones de embalaje y tubos con láminas
  const cajon = (x: number, z: number, w: number, h: number, dd: number, y: number, g: number, rotulo?: string) => l.dentro(en(x, y, z, g), () => { const [t, nota] = (rotulo ?? '').split('++'); if (nota) o.postit(nota, w * 0.36, h * 0.4, 'amarillo', -0.09, 0.18, dd / 2 + 0.03); l.pon('madera', caja(w - 0.03, h - 0.03, dd - 0.03), '#b89468', 0, h / 2, 0); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) l.pon('madera', caja(w - 0.006, h / 4 - 0.012, 0.018), '#e0c090', 0, h * (0.125 + i * 0.25), s * (dd / 2 - 0.008)); for (const s of [-1, 1]) { for (const k of [-1, 1]) l.pon('madera', caja(0.06, h, 0.02), '#d0ab78', s * (w / 2 - 0.03), h / 2, k * (dd / 2 + 0.008)); l.pon('madera', caja(0.02, h - 0.02, dd - 0.036), '#d8b684', s * (w / 2 - 0.016), h / 2, 0); } if (t) o.cartel(t, 0, h * 0.5, w * 0.56, h * 0.36, { fondo: '#e9d6a6', fuente: 'maquina' }, -0.03, dd / 2 + 0.022); });
  cajon(8.75, -6.35, 1.1, 0.72, 0.85, 0, 0, 'FRÁGIL++llegó|roto'); cajon(8.95, -6.4, 0.8, 0.55, 0.62, 0.72, 0.12, 'RÓTULAS|varias'); cajon(7.6, -6.5, 0.75, 0.5, 0.6, 0, -0.1, 'Donación 1974'); o.solido(8.4, -6.42, 2.4, 0.98, 1.2, 0.85); o.rincones.push({ x: 7.6, y: 0.5, z: -6.45 });
  // ---------- mesas ----------
  for (const a of def.apoyos) {
    if (a.tipo === 'banco') { o.banco(a.x, a.z, a.w, a.d, a.alto); continue; }
    if (a.tipo === 'escritorio') {
      l.dentro(en(a.x, 0, a.z), () => { l.pon('mueble', caja(a.w, 0.05, a.d, 0.014), '#ffffff', 0, a.alto - 0.025, 0); for (const s of [-1, 1]) { l.pon('mueble', caja(0.5, a.alto - 0.11, a.d - 0.1, 0.01), '#ffffff', s * (a.w / 2 - 0.29), 0.06 + (a.alto - 0.11) / 2, 0); l.pon('mueble', caja(0.46, 0.06, a.d - 0.16), '#8a7464', s * (a.w / 2 - 0.29), 0.03, 0); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { l.pon('mueble', caja(0.44, 0.19, 0.022, 0.008), '#e9dccd', s * (a.w / 2 - 0.29), 0.17 + i * 0.21, k * (a.d / 2 - 0.045)); l.pon('metal', new THREE.TorusGeometry(0.026, 0.005, 6, 14), '#d9ab5c', s * (a.w / 2 - 0.29), 0.16 + i * 0.21, k * (a.d / 2 - 0.028)); } } l.pon('mueble', caja(a.w - 1.1, 0.4, 0.025), '#ffffff', 0, 0.5, 0); });
      o.cajas.push({ x0: a.x - a.w / 2, x1: a.x + a.w / 2, z0: a.z - a.d / 2, z1: a.z + a.d / 2, alto: a.alto }); o.sombras.push({ x: a.x, z: a.z, w: a.w, d: a.d, f: 0.85, difusa: 0.26 }); continue;
    }
    o.mesa(a.x, a.z, a.w, a.d, a.alto, 'torno'); l.dentro(en(a.x, 0.218, a.z), () => { l.pon('madera', caja(a.w - 0.3, 0.022, a.d - 0.34, 0.004), '#ffffff', 0, -0.0115, 0); o.cajaArchivo(-0.75, 0, 0.36, 0.26, 0.42, 'Peronés'); o.pilaPapeles(0.55, 0, 0, 9, 0.3); });
  }
  l.pon('papel', o.papel('alfombra', 5.4, 2.7, 900, alfombra), '#ffffff', 0, 0.006, -2.6, 0, -PI / 2, 0); o.sombras.push({ x: 0, z: -2.6, w: 5.4, d: 2.7, f: 0.25, difusa: 0.05 });
  // sillas: alguna quedó corrida
  o.silla(-5, -0.02, PI + 0.1); o.silla(-3.5, 0.1, PI - 0.25); o.silla(4.7, 2.15, 0.12 + PI, false); o.silla(3.5, 2.35, PI + 0.5); o.silla(5.0, 0.0, 0.2); o.silla(0.25, -3.55, 0.25); o.banqueta(2.3, 0.75); o.banqueta(-2.2, 3.35); o.papelera(-1.2, -3.2);
  // ---------- estanterías ----------
  const ROT = ['Fémures|A a F', 'Costillas|sueltas', 'Costillas|más sueltas', 'Actas 1987', 'Carpo|(¿completo?)', 'Vértebras', 'Varios', 'Más varios', 'Falanges', 'Préstamos', 'Sin identificar', 'Exámenes|viejos'], CAR = ['#c79a64', '#b98a55', '#d3ab78', '#a8794a'];
  def.estanterias.forEach((e, k) => o.estanteria(e, 'madera', '#e4cdb0', 6, 4, (x, y, w, h, dd, n) => {
    const q = (n * 7 + k * 5) % 9; if (q < 4) { const m = q === 1 ? 1 : 2; for (let i = 0; i < m; i++) o.cajaArchivo(x + w * (m === 1 ? 0.42 : 0.26 + i * 0.49), y, 0.34, d.entre(0.24, 0.32), dd - 0.12, ROT[(n + i * 3 + k * 4) % ROT.length], d.uno(CAR)); if (m === 1) o.libros(x + w * 0.68, y, w * 0.3, 0.24, LOMOS); }
    else if (q < 6) o.biblioratos(x + 0.01, y, Math.floor(w / 0.075) - 1, 0.29, ['#5b6f66', '#8f3d33', '#3e4a5e', '#c0924a', '#6b5a48']);
    else if (q === 6) { const id = ['vertebra', 'atlas', 'coxal_i', 'sacro', 'femur_i'][(n + k) % 5]; o.frasco(x + 0.13, y, 0.1, 0.1, 0.3, '#e0a94a', id); o.frasco(x + 0.36, y, -0.08, 0.085, 0.26, '#d8b45c', '#e8d6b4'); o.frasco(x + 0.58, y, 0.08, 0.1, 0.31, '#c99040', '#d9c6a0'); }
    else if (q === 7) { o.libros(x, y, w * 0.55, 0.26, LOMOS); o.pilaPapeles(x + w * 0.8, y, 0.02, Math.min(12, Math.floor(h / 0.022)), 0.22); }
    else { o.cajaArchivo(x + 0.22, y, 0.36, 0.2, dd - 0.14, ROT[(n + 5) % ROT.length], d.uno(CAR)); o.modelo(['femur_d', 'tibia', 'humero_d'][n % 3], 'hueso', x + w * 0.76, y, 0, 0.2, 0.3); }
  }));
  // escalera apoyada en la estantería derecha
  l.dentro(en(7.35, 0, 3.7, PI / 2, -0.17), () => { for (const s of [-1, 1]) l.pon('madera', caja(0.05, 3.1, 0.035, 0.006), '#ffffff', s * 0.23, 1.55, 0); for (let i = 0; i < 9; i++) l.pon('madera', caja(0.44, 0.03, 0.08), '#ffffff', 0, 0.3 + i * 0.32, 0); }); o.cajas.push({ x0: 6.9, x1: 7.4, z0: 3.42, z1: 3.98, alto: 3 });
  // ---------- rincón del mate, detrás de la estantería derecha ----------
  l.dentro(en(9.05, 0, 5.55, -2.2), () => {
    const c = '#8a4a34'; l.pon('tela', bulto(0.78, 0.26, 0.76, 0.35, 24, 10), c, 0, 0.32, 0); l.pon('tela', bulto(0.62, 0.17, 0.62, 0.45, 20, 8), '#9c5840', 0, 0.47, 0.05); l.pon('tela', bulto(0.78, 0.72, 0.24, 0.42, 24, 12, (a, b) => 1 + 0.012 * Math.sin(a * 8) * Math.cos(b * 6)), c, 0, 0.67, -0.32, 0, -0.16); for (const s of [-1, 1]) l.pon('tela', bulto(0.2, 0.42, 0.74, 0.42, 18, 10), c, s * 0.39, 0.42, 0.02); for (const s of [-1, 1]) for (const k of [-1, 1]) l.pon('mueble', cil(0.022, 0.015, 0.2, 8), '#ffffff', s * 0.3, 0.1, k * 0.28); l.pon('tela', bulto(0.4, 0.36, 0.13, 0.5, 18, 10), '#d2a24c', 0.08, 0.68, -0.13, 0.2, -0.3, 0.15);
  }); o.solido(9.05, 5.55, 0.95, 0.95, 1, 0.8, 0.14); o.rincones.push({ x: 8.98, y: 0.56, z: 5.5 });
  l.dentro(en(9.45, 0, 4.35), () => { l.pon('mueble', cil(0.26, 0.26, 0.03, 24), '#ffffff', 0, 0.55, 0); l.pon('mueble', torno(12, [0.17, 0], [0.16, 0.03], [0.04, 0.08], [0.03, 0.3], [0.05, 0.54]), '#ffffff'); l.pon('brillo', torno(22, [0, 0], [0.052, 0], [0.055, 0.01], [0.055, 0.24], [0.042, 0.27], [0.042, 0.28], [0.048, 0.282], [0.048, 0.33], [0, 0.335]), '#3f7a6b', -0.09, 0.565, -0.08); l.pon('brillo', torno(18, [0, 0], [0.025, 0], [0.042, 0.03], [0.038, 0.06], [0.03, 0.078], [0, 0.074]), '#8a4426', 0.08, 0.565, 0.02); l.pon('metal', cil(0.004, 0.004, 0.13, 6), '#efece2', 0.1, 0.68, 0.02, 0, 0, -0.35); l.pon('mate', caja(0.2, 0.012, 0.14, 0.004), '#efe3c6', 0.02, 0.572, 0.15, 0.3); }); o.solido(9.45, 4.35, 0.5, 0.5, 0.58, 0.6, 0.1);
  // ---------- pared derecha ----------
  o.muro('e', () => {
    // reloj de péndulo sobre la cajonera
    l.dentro(en(-1.5, 3.05, 0), () => { l.pon('mueble', torno(36, [0, 0], [0.43, 0], [0.43, 0.05], [0.4, 0.075], [0.37, 0.06], [0, 0.055]), '#ffffff', 0, 0, 0, 0, PI / 2); l.pon('mate', new THREE.CircleGeometry(0.372, 36), '#f8efd8', 0, 0, 0.062); for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; l.pon('mate', caja(i % 3 ? 0.014 : 0.024, i % 3 ? 0.05 : 0.08, 0.004), '#3a2a20', Math.sin(a) * 0.31, Math.cos(a) * 0.31, 0.063, 0, 0, -a); } });
    const g = o.papel('titulo', 2.2, 0.34, 700, cartel('ARCHIVO DE HUESOS', { fondo: '#5d3a28', tinta: '#efd9a4', fuente: 'serif' })); o.cuadro(g, -1.5, 3.9, 2.2, 0.22, '#d9a85a', 'madera', 0.035);
    o.colgada(o.papel('l-superior', 1.05, 1.5, 420, lamina('Miembro superior', 'húmero, radio y cúbito', [{ img: hum, x: 0.32, y: 0.78, t: 0.95 }, { img: retrato(r, 'radio', [PI / 2, 0, 0]), x: 0.6, y: 0.78, t: 0.86 }, { img: retrato(r, 'cubito', [PI / 2, 0, 0]), x: 0.8, y: 0.78, t: 0.86 }])), -4.6, 2.65, 1.05, 1.5);
    o.colgada(o.papel('l-inferior', 1.05, 1.5, 420, lamina('Miembro inferior', 'fémur, tibia y peroné', [{ img: fem, x: 0.33, y: 0.78, t: 1.0 }, { img: retrato(r, 'tibia', [PI / 2, 0, 0]), x: 0.62, y: 0.78, t: 0.9 }, { img: retrato(r, 'perone', [PI / 2, 0, 0]), x: 0.82, y: 0.78, t: 0.9 }])), 1.55, 2.65, 1.05, 1.5);
    o.cuadro(o.papel('decano3', 0.5, 0.64, 180, decano(4)), 3.1, 2.4, 0.5, 0.64, '#d9a85a', 'madera'); o.cartel('Fundador del|turno noche', 3.1, 1.93, 0.34, 0.13, { fondo: '#d9b566', fuente: 'serif' }); o.cartel('*PROHIBIDO|tomar mate en la sala', 4.7, 1.82, 0.5, 0.3, { fuente: 'palo', fondo: '#f6efdc', marco: '#a8402f' }); o.charla([['¿y este|mate?'], ['no es|de nadie']], 4.86, 1.62);
  });
  const manecillas = [[0.02, 0.2], [0.013, 0.3]].map(([w, h], i) => { const g = new THREE.BoxGeometry(w, h, 0.006).translate(0, h / 2 - 0.03, 0), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#3a2a20' })); m.position.set(A / 2 - 0.07 - i * 0.006, 3.05, -1.5); m.rotation.y = -PI / 2; m.userData.quieto = false; o.grupo.add(m); o.basura.push(m.material); return m; });
  o.cada.push(() => { const t = new Date(), mi = t.getMinutes() + t.getSeconds() / 60; manecillas[0].rotation.z = -(((t.getHours() % 12) + mi / 60) * PI) / 6; manecillas[1].rotation.z = (-mi * PI) / 30; });
  // ---------- pared izquierda, bajo las ventanas ----------
  o.muro('o', () => {
    o.cartel('Si lo usaste,|*guardalo|donde va', 3.6, 1.82, 0.62, 0.5, { fondo: '#f3e3b8', marco: '#a8402f' }, 0.02); o.cartel('Se busca:|*RÓTULA IZQUIERDA|responde al nombre|de Norma', -1.5, 1.85, 0.46, 0.62, { fuente: 'maquina' }, -0.03); o.charla([['¿hay|recompensa?'], ['un alfajor']], -1.29, 1.485, 0.16); l.pon('papel', o.papel('flecos', 0.36, 0.46, 220, conFlecos('Compro apuntes|de Anatomía', '#ffe9a0')), '#ffffff', -2.4, 1.72, 0.012, 0, 0, 0.03);
    // radiador
    for (const x of [-3.4, 5.6]) { for (let i = 0; i < 12; i++) l.pon('brillo', caja(0.05, 0.62, 0.13, 0.022), '#e6d9be', x - 0.36 + i * 0.066, 0.44, 0.15); l.pon('brillo', cil(0.018, 0.018, 0.9, 8), '#e6d9be', x, 0.2, 0.15, 0, 0, PI / 2); }
  }); o.solido(-9.85, 3.4, 0.4, 0.95, 0.75, 0.6, 0.1); o.solido(-9.85, -5.6, 0.4, 0.95, 0.75, 0.6, 0.1);
  // rincón izquierdo: barril con láminas enrolladas y cajas
  l.pon('madera', torno(20, [0.2, 0], [0.25, 0.25], [0.26, 0.34], [0.22, 0.62], [0.205, 0.62], [0.24, 0.34], [0.19, 0.04], [0, 0.04]), '#c79a68', -9.5, 0, 6.4); for (const y of [0.12, 0.5]) l.pon('metal', cil(y < 0.3 ? 0.236 : 0.243, y < 0.3 ? 0.226 : 0.254, 0.035, 20, true), '#8d8578', -9.5, y, 6.4); for (let i = 0; i < 7; i++) { const a = i * 2.4, k = 0.05 + (i % 3) * 0.045; l.pon('mate', cil(0.024, 0.024, 0.95 + (i % 3) * 0.12, 10), ['#efe0bb', '#e4cf9e', '#d8dcc8'][i % 3], -9.5 + Math.cos(a) * k * 1.4, 0.62, 6.4 + Math.sin(a) * k * 1.4, 0, Math.sin(a) * 0.12, -Math.cos(a) * 0.12); } o.solido(-9.5, 6.4, 0.52, 0.52, 1.1, 0.7, 0.08);
  cajon(-8.35, 6.5, 0.9, 0.55, 0.62, 0, 0.03 + PI, 'Mudanza|1998++sin abrir'); o.solido(-8.35, 6.5, 0.95, 0.66, 0.55, 0.8, 0.1); o.rincones.push({ x: -8.35, y: 0.55, z: 6.48 });
  // ---------- pared de la puerta ----------
  o.muro('s', () => {
    l.pon('papel', o.papel('logo-lapiz', 0.72, 0.5, 520, hojaLapiz('lo hizo Juli en el recreo', 2)), '#ffffff', 2.3, 2.3, 0.012, 0, 0, 0.03);
    o.percha(3.9, 1.85, 6, 0.34); o.colgado(3.1, 1.82, 0.03, '#f4efe2', 0.98); o.colgado(3.5, 1.82, 0.03, '#efe9da', 1.02); o.colgado(4.15, 1.82, 0.03, '#f6f1e6', 0.95); o.colgado(4.75, 1.82, 0.03, '#7a8a66', 0.72, true); o.cartel('Guardapolvos|sin dueño', 3.85, 2.36, 0.55, 0.26, { fuente: 'palo', fondo: '#f6efdc', marco: '#5d3a28' }); o.charla([['¿de quién|son?'], ['de nadie']], 4.14, 2.19, 0.16);
    // corcho
    l.pon('mate', caja(1.7, 1.05, 0.02), '#c08f58', -5.2, 1.95, 0.015); for (const s of [-1, 1]) { l.pon('madera', caja(1.8, 0.05, 0.04), '#ffffff', -5.2, 1.95 + s * 0.54, 0.02); l.pon('madera', caja(0.05, 1.05, 0.04), '#ffffff', -5.2 + s * 0.875, 1.95, 0.02); }
    l.pon('papel', o.papel('horario', 0.72, 0.6, 420, horario), '#ffffff', -5.6, 2.05, 0.03, 0, 0, 0.015); o.postit('¿y la 7?', -5.32, 1.84, 'rosa', -0.08, 0.15, 0.036); o.cartel('Final de Anatomía|*lunes 8 hs|traer DNI', -4.95, 2.18, 0.42, 0.42, { fondo: '#cfe3c4' }, -0.04, 0.03); o.postit('y valor', -4.72, 1.97, 'amarillo', -0.09, 0.14, 0.036); o.charla([['regar|la planta'], ['¿qué|planta?']], -5.05, 1.74, 0.18, 0.032); o.cartel('Grupo de estudio|martes 18 hs', -5.75, 1.6, 0.36, 0.2, { fuente: 'mano', fondo: '#dbe6ee' }, 0.02, 0.03); o.postit('se estudia|poco', -5.49, 1.52, 'rosa', -0.08, 0.14, 0.036); for (const [x, y] of [[-5.6, 2.32], [-4.95, 2.36], [-5.75, 1.68]]) l.pon('brillo', esf(0.013, 8, 6), '#c8402f', x, y, 0.04);
    o.cartel('Cerrar la puerta|sin golpearla', 1.42, 1.8, 0.42, 0.22, { fuente: 'palo', fondo: '#f6efdc', marco: '#5d3a28' }); o.postit('se|despiertan', 1.62, 1.64, 'amarillo', -0.08); o.cartel('ÚLTIMO EN SALIR: APAGÁ LA LUZ', 0, 2.92, 1.7, 0.22, { fondo: '#efe0bb', marco: '#5d3a28', fuente: 'serif' });
    // llave de luz y matafuego
    l.pon('brillo', caja(0.08, 0.12, 0.015, 0.006), '#f1e8d2', 1.12, 1.35, 0.01); l.pon('mate', caja(0.02, 0.04, 0.02), '#d8ccb0', 1.12, 1.36, 0.02); l.dentro(en(-2.75, 0.75, 0.1), () => { l.pon('brillo', torno(18, [0, 0], [0.075, 0.01], [0.078, 0.04], [0.078, 0.36], [0.05, 0.43], [0.025, 0.45], [0, 0.45]), '#c23b2a'); l.pon('mate', caja(0.05, 0.05, 0.05), '#2a2624', 0, 0.47, 0); l.pon('mate', tubo(0.009, 12, 6, [0.02, 0.48, 0.01], [0.1, 0.46, 0.03], [0.1, 0.25, 0.05], [0.085, 0.14, 0.05]), '#2a2624'); l.pon('mate', cil(0.0798, 0.0798, 0.12, 18, true), '#f6ecd0', 0, 0.2, 0); });
  });
  // puerta de dos hojas con vidrio repartido
  { const p = new Lote(); for (const s of [-1, 1]) { p.pon('mueble', caja(0.12, 2.5, 0.2, 0.012), '#ffffff', s * 0.91, 1.25, 0.03); p.dentro(en(s * 0.425, 0, -0.02), () => { p.pon('madera', caja(0.84, 0.95, 0.045), '#c98f5c', 0, 0.485, 0); p.pon('madera', caja(0.84, 0.13, 0.045), '#c98f5c', 0, 2.375, 0); for (const k of [-1, 1]) p.pon('madera', caja(0.13, 1.4, 0.045), '#c98f5c', k * 0.355, 1.63, 0); p.pon('madera', caja(0.03, 1.36, 0.035), '#c98f5c', 0, 1.63, 0); for (const y of [1.4, 1.85]) p.pon('madera', caja(0.6, 0.03, 0.035), '#c98f5c', 0, y, 0); p.pon('madera', caja(0.56, 0.62, 0.02, 0.008), '#e0ac78', 0, 0.5, 0.025); p.pon('luz', new THREE.PlaneGeometry(0.6, 1.4), '#c79a62', 0, 1.63, -0.012); p.pon('metal', caja(0.05, 0.2, 0.012, 0.005), '#d9ab5c', -s * 0.36, 1.03, 0.028); p.pon('metal', cil(0.012, 0.012, 0.12, 8), '#d9ab5c', -s * 0.33, 1.05, 0.06, 0, 0, PI / 2); }); } p.pon('mueble', caja(1.94, 0.12, 0.2, 0.012), '#ffffff', 0, 2.5, 0.03); p.pon('madera', caja(1.7, 0.02, 0.2), '#ffffff', 0, 0.01, 0); p.armar(o.M, ['luz'], o.puerta); }
  o.tablero('FIRMÁ ANTES DE IRTE', 0.062); o.cajaPerdidos('madera', '#dcb98c', (q) => {
    q.pon('tela', bulto(0.3, 0.22, 0.26, 0.8, 18, 10, (a, b) => 1 + 0.06 * Math.sin(a * 6 + b * 9)), '#4f7a8a', -0.2, 0.38, 0); q.pon('tela', piel(20, 6, (u, v) => { const a = -u * PI * 2, k = 0.075 + v * 0.02; return [Math.cos(a) * k, 0.16 - v * 0.12, Math.sin(a) * k]; }), '#c8402f', 0.1, 0.4, 0.05, 0, 0.4, 0.3); q.pon('tela', esf(0.04, 10, 8), '#f3e6c4', 0.04, 0.57, 0.09); q.pon('brillo', esf(0.1, 18, 12), '#e08a3c', 0.24, 0.42, -0.08); q.pon('madera', tubo(0.012, 18, 7, [0.29, 0.25, 0.12], [0.31, 0.6, 0.13], [0.31, 0.7, 0.13], [0.28, 0.74, 0.13], [0.245, 0.7, 0.13]), '#d08a50'); q.pon('mate', caja(0.03, 0.26, 0.2), '#586f3f', -0.02, 0.42, -0.1, 0.2, 0, 0.2);
  });
  // ---------- luz ----------
  o.luzPrincipal('#ffd9ae', 4.1, sol, 3); const cielo = new THREE.HemisphereLight('#f4f1ee', '#a5968a', 1.05); o.grupo.add(cielo);
  const baja = sol.clone().negate(); o.agregarAire(haces(hs, baja, '#ffd3a0', 0.3, 3)); o.agregarAire(polvo(420, o.amb.medidas, hs, baja, '#ffd9a0'));
  return o.terminar('#8a6f54', [10, 70], 1);
}
