// Cámara fría: azulejos, acero, tubos y vapor. Fresca y prolija, con un pingüino de encargado.
import { valor } from '../../idioma';
import * as THREE from 'three';
import { MEDIDAS, type DefSala, type Sala } from '../tipos';
import { polvo, vapor } from './aire';
import { Obra } from './obra';
import { cartel, lamina, retrato, revoque, riesgoElectrico, type Pintor } from './papeles';
import { hojaLapiz } from './garabatos';
import { Lote, bulto, caja, cil, en, esf, piel, torno, tubo } from './taller';

const PI = Math.PI;
const temperaturas: Pintor = (x, w, h) => {
  cartel('', { fondo: '#f4f8f8' })(x, w, h); x.fillStyle = '#2f6a86'; x.fillRect(0, 0, w, h * 0.13); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${h * 0.05}px Arial`; x.fillText('CONTROL DE TEMPERATURA', w / 2, h * 0.07);
  x.strokeStyle = 'rgba(40,70,90,.5)'; x.fillStyle = '#27457f'; const f = [['Lu', '4,0°', 'Juli'], ['Ma', '4,1°', 'Juli'], ['Mi', '4,0°', 'Juli'], ['Ju', 'fresco', 'Tomi'], ['Vi', '4,2°', 'Juli'], ['Sá', 'nadie vino', '—'], ['Do', 'frío igual', '?']];
  f.forEach((r, i) => { const y = h * (0.2 + i * 0.108); x.strokeRect(w * 0.06, y - h * 0.05, w * 0.88, h * 0.108); r.forEach((t, j) => { x.font = j ? `${h * 0.07}px "Patrick Hand"` : `700 ${h * 0.055}px Arial`; x.fillText(t, w * [0.15, 0.48, 0.81][j], y + 4); }); });
};
const pantalla = (t: string, c = '#7df0ff'): Pintor => (x, w, h) => { x.fillStyle = '#0c1a20'; x.fillRect(0, 0, w, h); x.shadowColor = c; x.shadowBlur = h * 0.2; x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 ${h * 0.62}px Archivo`; x.fillText(t, w / 2, h * 0.56); x.shadowBlur = 0; };

export function salaFrio(def: DefSala, r: THREE.WebGLRenderer, escena: THREE.Scene): Sala {
  const { ancho: A, fondo: F, alto: H } = def, T = 0.15;
  const tx = [-5.4, 0, 5.4], tz = [-3.1, 1.6];
  const o = new Obra(def, r, escena, {
    semilla: 2, maderas: ['#8a9698', '#c3cfcf', '#4d6470', '#7f99a4'], mueble: '#dfe9ec', acento: '#2f7f9a', pisoTipo: 'baldosa',
    piso: { color: '#7397a2', roughness: 0.2, envMapIntensity: 1.5 }, trama: { tipo: 'baldosa', tam: 0.3, junta: 0.007, colorJunta: '#4a6872', inclina: 0.014, varia: 0.22 },
    focos: [[-5.4, 1.6], [5.4, 1.6], [0, -3.1]].map(([x, z]) => ({ x, y: H - 0.3, z, color: '#dcf1ff', fuerza: 0.42, alcance: 2.1 })),
    pared: { color: '#e0ecee', roughness: 0.17, envMapIntensity: 1.2 }, paredTrama: { tipo: 'baldosa', tam: T, junta: 0.004, colorJunta: '#8fa8b0', inclina: 0.022, varia: 0.07, franja: { filas: [8, 10], color: '#2a7f9e' }, zocalo: { alto: T * 8, color: '#92c8cf' } }, techo: { map: revoque(6, 0.3), color: '#dfe9ec' },
  }), { l, d } = o;
  o.pared('n'); o.pared('s', [[0, 0, 1.8, 2.4]]); o.pared('e'); o.pared('o');
  for (const s of ['n', 'e', 'o', 's'] as const) o.muro(s, () => { const L = o.largo(s); l.pon('alto', caja(L, 0.1, 0.1, 0.03), '#e8f0f1', 0, H - 0.05, 0.05); if (s !== 's') l.pon('mate', caja(L, 0.12, 0.05, 0.02), '#6f8d97', 0, 0.06, 0.025); else for (const k of [-1, 1]) l.pon('mate', caja(L / 2 - 1, 0.12, 0.05, 0.02), '#6f8d97', k * (L / 4 + 0.5), 0.06, 0.025); });
  // paneles del techo
  for (let i = 1; i < 6; i++) l.pon('alto', caja(0.035, 0.02, F), '#b9c9cf', -A / 2 + i * 3, H - 0.01, 0); l.pon('alto', caja(A, 0.02, 0.035), '#b9c9cf', 0, H - 0.01, 0);
  // artefactos de tubos. El del fondo a la derecha es el que titila
  const tubosDe = (q: Lote, x: number, z: number, m: string) => { for (const s of [-1, 1]) q.pon(m, cil(0.019, 0.019, 1.42, 10), '#f2fbff', x, H - 0.165, z + s * 0.085, 0, 0, PI / 2); };
  for (const x of tx) for (const z of tz) { l.pon('alto', caja(1.62, 0.05, 0.36, 0.015), '#eef4f5', x, H - 0.115, z); for (const s of [-1, 1]) { l.pon('alto', caja(1.6, 0.012, 0.1), '#eef4f5', x, H - 0.155, z + s * 0.2, 0, s * 0.5); l.pon('alto', caja(0.05, 0.06, 0.24, 0.01), '#cfdade', x + s * 0.74, H - 0.165, z); l.pon('mate', cil(0.006, 0.006, 0.1, 5), '#8a9aa0', x + s * 0.5, H - 0.05, z); } if (x !== 5.4 || z !== -3.1) tubosDe(l, x, z, 'luz'); }
  { const q = new Lote(); tubosDe(q, 5.4, -3.1, 'titila'); const m = (o.M.titila = new THREE.MeshBasicMaterial({ vertexColors: true })); q.armar(o.M, ['titila'], o.grupo); const p = new THREE.PointLight('#cfeaff', 4.2, 9, 1.5); p.position.set(5.4, H - 0.5, -3.1); o.grupo.add(p);
    let falta = 9, dura = 0; o.cada.push((dt) => { falta -= dt; if (falta < 0) { falta = 14 + Math.random() * 26; dura = 0.35 + Math.random() * 0.5; } let k = 1; if (dura > 0) { dura -= dt; k = Math.sin(dura * 61) * Math.sin(dura * 23) > 0 ? 0.25 : 1; } m.color.setScalar(k); p.intensity = 4.2 * k; }); }
  for (const [x, z] of [[-5.4, -3.1], [0, 1.6]]) { const p = new THREE.PointLight('#d6eeff', 4.2, 9, 1.5); p.position.set(x, H - 0.5, z); o.grupo.add(p); }

  // ---------- pared del fondo: equipo de frío y láminas ----------
  const aspas: [number, number, number][] = [];
  o.muro('n', () => {
    for (const x of [-1.25, 1.25]) l.dentro(en(x, 2.72, 0), () => {
      l.pon('brillo', caja(2.1, 0.62, 0.5, 0.03), '#eaf1f3', 0, 0, 0.3); l.pon('mate', caja(1.96, 0.5, 0.02), '#51656e', 0, 0.01, 0.55); for (let i = 0; i < 26; i++) l.pon('metal', caja(0.006, 0.05, 0.4), '#c5d6dc', -0.94 + i * 0.075, -0.325, 0.3);
      for (const s of [-1, 1]) { for (let i = 1; i < 5; i++) l.pon('metal', new THREE.TorusGeometry(0.05 * i, 0.004, 4, 24), '#dfe9ec', s * 0.5, 0.01, 0.585); for (let i = 0; i < 3; i++) l.pon('metal', caja(0.44, 0.006, 0.006), '#dfe9ec', s * 0.5, 0.01, 0.588, 0, 0, (i * PI) / 3); l.pon('mate', cil(0.225, 0.225, 0.03, 26, true), '#dfe9ec', s * 0.5, 0.01, 0.57, 0, PI / 2); aspas.push([x + s * 0.5, 2.73, -F / 2 + 0.568]); }
      // escarcha y carámbanos
      for (let i = 0; i < 15; i++) { const h = d.entre(0.03, 0.14); l.pon('vidrio', new THREE.ConeGeometry(0.013, h, 6), '#e8fbff', d.entre(-0.98, 0.98), -0.33 - h / 2, 0.5, 0, PI); } for (let i = 0; i < 16; i++) l.pon('mate', esf(d.entre(0.02, 0.05), 6, 4), '#f6fcff', d.entre(-1, 1), 0.315, d.entre(0.1, 0.5), 0, 0, 0, [1.6, 0.35, 1.2]);
      l.pon('metal', cil(0.025, 0.025, 0.3, 10), '#c98d62', x < 0 ? -0.95 : 0.95, 0.45, 0.12);
    });
    // cañerías a lo largo del techo
    for (const [y, c, k] of [[3.22, '#c98d62', 0.022], [3.13, '#d9e2e5', 0.036]] as const) { l.pon('metal', cil(k, k, A - 0.3, 10), c, 0, y, 0.12, 0, 0, PI / 2); for (let i = 0; i < 8; i++) l.pon('metal', caja(0.03, 0.12, 0.14), '#9fb0b6', -7.7 + i * 2.2, y, 0.08); }
    o.cartel('CÁMARA FRÍA|*4 °C|no entrar sin abrigo', 0, 1.65, 0.8, 0.66, { fondo: '#f4f8f8', cabeza: { texto: 'ATENCIÓN', fondo: '#2f7f9a' } });
    o.colgada(o.papel('l-org', 1.0, 1.0, 420, lamina('Órganos del tórax', 'el corazón y sus dos vecinos', [{ img: retrato(r, 'corazon', [PI / 2, 0, 0]), x: 0.5, y: 0.62, t: 0.38 }, { img: retrato(r, 'pulmon_d', [PI / 2, 0, 0]), x: 0.22, y: 0.56, t: 0.44 }, { img: retrato(r, 'pulmon_i', [PI / 2, 0, 0]), x: 0.78, y: 0.56, t: 0.44 }], '#e6eee6')), -7.4, 2.2, 1.0, 1.0);
  });
  // pegado al costado de la heladera de abdomen, que mide lo mismo con cualquier ajuste
  { const m = def.muebles.find((q) => q.id === 'abdomen')!; l.dentro(en(m.x - (m.columnas * MEDIDAS.heladera.col) / 2, 0, m.z - 0.02, -PI / 2), () => o.cartel('Esta heladera|*NO|es para viandas', 0, 1.5, 0.5, 0.46, { fondo: '#fff6dd', marco: '#c8402f' }, 0.025)); }
  { const g = new THREE.BufferGeometry(), P: number[] = [], N: number[] = [], I: number[] = []; for (let i = 0; i < 5; i++) { const a = (i * PI * 2) / 5, b = a + 0.72, k = P.length / 3; P.push(0, 0, 0, Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.012, Math.cos((a + b) / 2) * 0.21, Math.sin((a + b) / 2) * 0.21, 0, Math.cos(b) * 0.2, Math.sin(b) * 0.2, -0.012); N.push(0, 0, 1, 0, 0.3, 1, 0, 0, 1, 0, -0.3, 1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.MeshStandardMaterial({ color: '#9fb6bf', roughness: 0.4, metalness: 0.3 }), k = new THREE.InstancedMesh(g, m, aspas.length), t = new THREE.Object3D(); o.grupo.add(k); o.basura.push(m); k.name = 'aspas';
    o.cada.push((_dt, h) => { aspas.forEach((a, i) => { t.position.set(...a); t.rotation.z = -h * (7 + i * 0.6); t.updateMatrix(); k.setMatrixAt(i, t.matrix); }); k.instanceMatrix.needsUpdate = true; }); }
  // ---------- mesadas, banco, estantería ----------
  for (const a of def.apoyos) if (a.tipo === 'banco') o.banco(a.x, a.z, a.w, a.d, a.alto, '#ffffff', true); else o.mesada(a.x, a.z, a.w, a.d, a.alto);
  const cub = ['#5f9fb8', '#e9f1f2', '#86b9b0', '#e2c25c'];
  def.estanterias.forEach((e) => o.estanteria(e, 'metal', '#d3dde0', 4, 3, (x, y, w, h, dd, n) => {
    const q = n % 6; if (q === 0 || q === 4) { const ids = [['rinon_d', 'estomago', 'vesicula'], ['pulmon_d', 'corazon', 'vejiga']][q ? 1 : 0]; ids.forEach((id, i) => o.frasco(x + 0.13 + i * 0.27, y, (i % 2) * 0.12 - 0.05, 0.105, 0.32, ['#f0dc9a', '#d6ecd8', '#f2d3a0'][i], id, '#3f5a66')); }
    else if (q === 1 || q === 3) { for (let i = 0; i < 2; i++) for (let j = 0; j < (n > 6 ? 1 : 2); j++) { const c = cub[(n + i + j) % 4]; l.pon('brillo', caja(w * 0.46, 0.17, dd - 0.14, 0.018), c, x + w * (0.25 + i * 0.5), y + 0.085 + j * 0.18, 0); l.pon('brillo', caja(w * 0.485, 0.02, dd - 0.11, 0.008), c, x + w * (0.25 + i * 0.5), y + 0.165 + j * 0.18, 0); } }
    else if (q === 2) { o.cajaArchivo(x + w * 0.27, y, 0.36, 0.26, 0.4, 'Guantes|M++quedan|solo L', '#dfe8ea'); o.cajaArchivo(x + w * 0.76, y, 0.34, 0.22, 0.38, 'Etiquetas', '#cfdde0'); }
    else { for (let i = 0; i < 5; i++) l.pon('metal', torno(18, [0, 0], [0.12, 0], [0.155, 0.07], [0.165, 0.072], [0.125, 0.008]), '#dfe8ea', x + 0.2, y + i * 0.018, 0); o.pilaPapeles(x + w * 0.72, y, 0, 5, 0.22); } void h;
  }));
  // pingüino con bufanda, arriba de todo
  const e0 = def.estanterias[0]; l.dentro(en(e0.x + 0.55, e0.alto + 0.015, e0.z - 0.02, PI - 0.35, 0, 0, 1.15), () => { l.pon('tela', bulto(0.25, 0.34, 0.22, 0.9, 22, 14), '#2c3a48', 0, 0.17, 0); l.pon('tela', bulto(0.19, 0.26, 0.12, 0.9, 18, 12), '#f6f4ec', 0, 0.145, 0.062); l.pon('tela', bulto(0.2, 0.19, 0.19, 0.95, 20, 12), '#2c3a48', 0, 0.38, 0.005); for (const s of [-1, 1]) { l.pon('tela', bulto(0.085, 0.1, 0.05, 1, 12, 8), '#f6f4ec', s * 0.042, 0.385, 0.077); l.pon('brillo', esf(0.0125, 10, 8), '#15181c', s * 0.04, 0.395, 0.101); l.pon('tela', bulto(0.04, 0.2, 0.1, 0.9, 12, 8), '#253240', s * 0.135, 0.19, 0, 0, 0, s * 0.35); l.pon('tela', bulto(0.09, 0.035, 0.13, 0.8, 12, 6), '#e8973c', s * 0.06, 0.018, 0.09); } l.pon('mate', new THREE.ConeGeometry(0.024, 0.055, 10), '#e8973c', 0, 0.362, 0.118, 0, PI / 2); l.pon('tela', new THREE.TorusGeometry(0.088, 0.026, 9, 22), '#c8402f', 0, 0.302, 0.005, 0, PI / 2, 0); l.pon('tela', caja(0.05, 0.14, 0.02, 0.008), '#c8402f', 0.06, 0.235, 0.112, 0, -0.1, 0.15); });
  l.dentro(en(e0.x + 0.08, e0.alto + 0.015, e0.z - 0.2, PI, -0.12), () => { l.pon('brillo', caja(0.46, 0.2, 0.012, 0.004), '#f4f8f8', 0, 0.1, 0); o.cartel('Encargado|de turno', 0, 0.1, 0.44, 0.18, { fuente: 'maquina', fondo: '#f8fbfb' }, 0, 0.0075); o.postit('no darle|de comer', 0.19, 0.13, 'amarillo', -0.09, 0.12, 0.014); });
  // ---------- desagüe ----------
  { const z = 2.35; l.pon('metal', caja(0.46, 0.008, 0.46, 0.003), '#b9c8cd', 0, 0.004, z); l.pon('mate', caja(0.38, 0.002, 0.38), '#1d2a30', 0, 0.0085, z); for (let i = 0; i < 9; i++) l.pon('metal', caja(0.022, 0.006, 0.39), '#d5e0e3', -0.176 + i * 0.044, 0.0105, z); o.charcos.push({ x: 0.2, z: 2.1, r: 1.7, color: '#141c1e' }); o.sombras.push({ x: 0, z, w: 0.46, d: 0.46, f: 0.35, difusa: 0.12 }); }
  // charquitos junto al desagüe
  { const g = piel(40, 3, (u, v) => { const a = -u * PI * 2, k = (0.42 + 0.13 * Math.sin(a * 2 + 1) + 0.08 * Math.sin(a * 5) + 0.05 * Math.sin(a * 9 + 2)) * (1 - v); return [Math.cos(a) * k * 1.5, 0.004, Math.sin(a) * k]; }), n = g.attributes.normal; o.M.agua = new THREE.MeshStandardMaterial({ color: '#6f8d98', roughness: 0.03, transparent: true, opacity: 0.42, envMapIntensity: 1.6, depthWrite: false }); for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); l.pon('agua', g, '#ffffff', 0.75, 0, 1.95, 0.4); l.pon('agua', g, '#ffffff', -1.7, 0, 2.7, 1.9, 0, 0, 0.55); l.pon('agua', g, '#ffffff', 6.8, 0, -2.5, 0.3, 0, 0, 0.7); }
  // ---------- pared izquierda: pileta, dispensers, abrigo ----------
  o.muro('o', () => {
    l.dentro(en(-4.2, 0, 0), () => { l.pon('metal', caja(1.0, 0.2, 0.5, 0.03), '#dfe7ea', 0, 0.82, 0.27); l.pon('mate', caja(0.82, 0.01, 0.34), '#6f858d', 0, 0.9245, 0.28); l.pon('metal', caja(0.86, 0.012, 0.38, 0.004), '#aebcc1', 0, 0.921, 0.28); for (const s of [-1, 1]) l.pon('metal', caja(0.04, 0.73, 0.04), '#c9d4d8', s * 0.44, 0.365, 0.46); l.pon('metal', cil(0.03, 0.03, 0.7, 10), '#c9d4d8', 0, 0.4, 0.2); l.pon('metal', tubo(0.014, 22, 9, [0, 1.08, 0.02], [0, 1.1, 0.12], [0, 1.28, 0.14], [0, 1.36, 0.22], [0, 1.28, 0.3], [0, 1.2, 0.3]), '#eef3f4'); for (const s of [-1, 1]) { l.pon('metal', cil(0.02, 0.02, 0.07, 10), '#eef3f4', s * 0.14, 1.09, 0.05, 0, PI / 2); l.pon('brillo', caja(0.09, 0.016, 0.02, 0.006), s < 0 ? '#c8402f' : '#2f7f9a', s * 0.14, 1.09, 0.09); } o.cartel('*Lavate las manos|antes y después|de tocar las piezas', 0, 1.78, 0.46, 0.34, { fondo: '#f4f8f8', marco: '#2f7f9a', fuente: 'palo' }, 0.01); o.charla([['no toqué|nada'], ['igual']], 0.25, 1.66, 0.15); });
    l.pon('brillo', caja(0.12, 0.22, 0.1, 0.025), '#f0f5f6', -3.5, 1.35, 0.06); l.pon('brillo', caja(0.08, 0.05, 0.03, 0.01), '#2f7f9a', -3.5, 1.27, 0.115); l.pon('brillo', caja(0.28, 0.34, 0.12, 0.02), '#f0f5f6', -4.98, 1.45, 0.07); l.pon('mate', caja(0.2, 0.09, 0.004), '#fdfbf4', -4.98, 1.24, 0.1);
  }); o.solido(-A / 2 + 0.27, 4.2, 0.54, 1.02, 1, 0.55);
  o.papelera(-A / 2 + 0.3, 5);
  // conservadoras apiladas en el rincón
  const conserva = (x: number, y: number, z: number, g: number, c: string, t: string, nota?: string) => l.dentro(en(x, y, z, g), () => { l.pon('brillo', caja(0.62, 0.34, 0.4, 0.035), c, 0, 0.17, 0); l.pon('brillo', caja(0.65, 0.09, 0.43, 0.03), '#f4f8f8', 0, 0.375, 0); l.pon('brillo', tubo(0.012, 14, 7, [-0.33, 0.3, 0.02], [-0.335, 0.46, 0.02], [0, 0.475, 0.02], [0.335, 0.46, 0.02], [0.33, 0.3, 0.02]), '#dfe8ea'); o.cartel(t, nota ? -0.06 : 0, 0.17, 0.36, 0.15, { fondo: '#f8fbfb', fuente: 'palo' }, 0, 0.203); if (nota) o.postit(nota, 0.225, 0.16, 'amarillo', -0.08, 0.13, 0.21); });
  conserva(-8.45, 0, -5.45, 0.75, '#c8402f', 'ÓRGANOS', 'no es|el asado'); conserva(-8.4, 0.43, -5.42, 0.6, '#2f7f9a', 'HIELO', valor('era')); o.solido(-8.45, -5.45, 0.85, 0.85, 0.9, 0.7, 0.14); conserva(8.45, 0, -5.42, -0.7, '#e2a93c', 'VACÍA', '¿seguro?'); o.solido(8.45, -5.42, 0.85, 0.85, 0.43, 0.7, 0.14); o.rincones.push({ x: 8.45, y: 0.42, z: -5.42 });
  // garrafas de nitrógeno
  for (const [x, h] of [[7.15, 1.25], [7.5, 1.1]]) { l.pon('brillo', torno(22, [0, 0], [0.135, 0.01], [0.14, 0.04], [0.14, h - 0.14], [0.1, h - 0.03], [0.045, h], [0.04, h + 0.05], [0, h + 0.05]), x < 7.3 ? '#5f9fb8' : '#dfe8ea', x, 0, -5.78); l.pon('metal', cil(0.05, 0.05, 0.07, 10), '#d8b56a', x, h + 0.08, -5.78); } l.pon('metal', tubo(0.006, 18, 5, [6.98, 0.85, -5.96], [7.1, 0.82, -5.62], [7.35, 0.83, -5.61], [7.55, 0.82, -5.62], [7.68, 0.85, -5.96]), '#9fb0b6'); o.solido(7.32, -5.78, 0.66, 0.34, 1.3, 0.7, 0.1);
  // ---------- pared derecha ----------
  o.muro('e', () => {
    o.colgada(o.papel('l-abd', 1.0, 1.0, 420, lamina('Abdomen', 'hígado, estómago e intestino', [{ img: retrato(r, 'higado', [PI / 2, 0, 0]), x: 0.33, y: 0.42, t: 0.4 }, { img: retrato(r, 'estomago', [PI / 2, 0, 0]), x: 0.72, y: 0.43, t: 0.36 }, { img: retrato(r, 'intestino_delgado', [PI / 2, 0, 0]), x: 0.5, y: 0.74, t: 0.34 }], '#e6eee6')), -3.4, 2.3, 1.0, 1.0); o.charla([['¿cómo entra|todo eso?'], ['apretado']], -3.02, 1.92, 0.18, 0.045);
    // visor de temperatura
    l.pon('brillo', caja(0.86, 0.4, 0.07, 0.03), '#e9f1f3', 2.4, 2.55, 0.035); l.pon('visor', o.papel('grados', 0.72, 0.28, 400, pantalla('4.0°C')), '#ffffff', 2.4, 2.55, 0.0755); o.postit('si cambia,|avisar|a Marta', 2.8, 2.36, 'amarillo', -0.07, 0.17, 0.08); l.pon('papel', o.papel('temps', 0.5, 0.62, 340, temperaturas), '#ffffff', 2.4, 1.72, 0.012, 0, 0, -0.015); o.charla([['“fresco” no es|una temperatura,|Tomi', 'rosa'], ['pero|hacía fresco', 'amarillo']], 2.62, 1.46, 0.18);
    o.cartel('Órganos por par:|derecho con derecho,|izquierdo con izquierdo', 3.35, 1.72, 0.66, 0.46, { fondo: '#f4f8f8', marco: '#2f7f9a' }); o.charla([['falta un|riñón'], ['lo tiene|Juli']], 3.5, 1.42, 0.18);
  });
  // balanza colgante sobre la mesada de la derecha
  l.dentro(en(4.75, 0, 0.4), () => { const y = 2.1; l.pon('metal', cil(0.006, 0.006, H - y - 0.2, 5), '#9fb0b6', 0, (H + y + 0.2) / 2, 0); l.pon('brillo', cil(0.17, 0.17, 0.09, 28), '#eef4f5', 0, y + 0.03, 0, 0, PI / 2); for (const g of [0, PI]) l.dentro(en(0, y + 0.03, 0, g), () => { l.pon('mate', new THREE.CircleGeometry(0.15, 26), '#fbfaf2', 0, 0, 0.047); for (let i = 0; i < 12; i++) l.pon('mate', caja(0.006, 0.025, 0.002), '#2f3b42', Math.sin(i * PI / 6) * 0.125, Math.cos(i * PI / 6) * 0.125, 0.049, 0, 0, -i * PI / 6); l.pon('brillo', caja(0.01, 0.12, 0.004), '#c8402f', 0.02, 0.04, 0.052, 0, 0, -0.35); }); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; l.pon('metal', cil(0.002, 0.002, 0.42, 4), '#cfdade', Math.cos(a) * 0.075, y - 0.32, Math.sin(a) * 0.075, 0, Math.sin(a) * -0.33, Math.cos(a) * 0.33); } l.pon('metal', torno(24, [0, 0], [0.1, 0.01], [0.16, 0.05], [0.165, 0.052], [0.105, 0.018], [0, 0.008]), '#e8eff1', 0, y - 0.56, 0); });
  // ---------- pared de la puerta ----------
  o.muro('s', () => {
    l.pon('papel', o.papel('logo-lapiz', 1.05, 0.84, 640, hojaLapiz('perdón la letra, hace frío', 9, 'alto')), '#ffffff', -3.55, 2.3, 0.014, 0, 0, 0.035);
    o.percha(-6.2, 1.75, 5, 0.36, 'metal'); o.colgado(-5.5, 1.72, 0.03, '#d9704a', 0.74, true); o.colgado(-5.95, 1.72, 0.03, '#3f7f98', 0.78, true); o.colgado(-6.85, 1.72, 0.03, '#f0f4f4', 1.0); l.dentro(en(-6.4, 1.72, 0.07), () => { l.pon('tela', piel(20, 7, (u, v) => { const a = -u * PI * 2, k = Math.sin((1 - v) * 1.5) * 0.095; return [Math.cos(a) * k, -0.16 + v * 0.17, Math.sin(a) * k * 0.7]; }), '#d9a441'); l.pon('tela', esf(0.04, 10, 8), '#f6f4ec', 0, 0.02, 0); l.pon('tela', cil(0.097, 0.097, 0.05, 20, true), '#f6f4ec', 0, -0.15, 0, 0, 0, 0, [1.02, 1, 0.74]); });
    o.cartel('Abrigos de la cátedra|Devolver después de usar', -6.2, 2.2, 0.72, 0.28, { fondo: '#f4f8f8', marco: '#2f7f9a' }); o.postit('calentitos,|por favor', -5.8, 2.04, 'amarillo', -0.07); o.cartel('SALIDA', 0, 2.72, 0.7, 0.2, { fondo: '#2f8a5c', tinta: '#f4fff6' }, 0, 0.03); l.pon('brillo', caja(0.76, 0.26, 0.024, 0.01), '#f0f5f6', 0, 2.72, 0.014); o.charla([['¿acá lavan|autos?'], ['es la|puerta']], -1.36, 1.8, 0.19);
    o.cartel('*Turno noche|La luz del fondo titila.|Mantenimiento ya está avisado.', 3.2, 1.85, 0.6, 0.4, { fuente: 'maquina', fondo: '#f8fbfb' }, -0.02); o.charla([['¿es un|fantasma?'], ['es el|arrancador']], 3.3, 1.6, 0.17); l.pon('brillo', caja(0.08, 0.12, 0.02, 0.008), '#f0f5f6', 1.25, 1.35, 0.01); l.pon('brillo', caja(0.02, 0.03, 0.02), '#5fd08a', 1.25, 1.35, 0.022);
    // tablero eléctrico
    l.pon('brillo', caja(0.6, 0.8, 0.14, 0.015), '#c3d0d5', 4.0, 1.6, 0.07); l.pon('mate', caja(0.54, 0.74, 0.01), '#cfdade', 4.0, 1.6, 0.142); l.pon('metal', cil(0.018, 0.018, 0.03, 10), '#8a9aa0', 3.78, 1.6, 0.155, 0, PI / 2); l.pon('metal', cil(0.02, 0.02, H - 2.0, 8), '#9fb0b6', 4.0, (H + 2) / 2, 0.07); l.pon('papel', o.papel('riesgo', 0.34, 0.4, 300, riesgoElectrico), '#ffffff', 4.0, 1.72, 0.151); o.charla([['¿quién|lo tocó?'], ['yo no']], 4.03, 1.41, 0.14, 0.153);
  });
  o.solido(-4, 5.93, 0.6, 0.14, 2, 0); o.cajas[o.cajas.length - 1].z1 = F / 2;
  o.banqueta(-2.2, 1.7, 0.62, true, '#dfe8ea', '#b9c6cb', 'brillo'); o.banqueta(5.2, 1.75, 0.62, true, '#5f9fb8', '#b9c6cb', 'brillo'); o.banqueta(-4.3, 1.55, 0.62, true, '#dfe8ea', '#b9c6cb', 'brillo'); o.banqueta(2.3, 1.6, 0.62, true, '#5f9fb8', '#b9c6cb', 'brillo'); o.silla(-7.55, 5.15, 1.1, true, '#c9d8da', '#8fa0a6'); o.silla(7.6, 3.1, -1.9, true, '#c9d8da', '#8fa0a6');
  // ---------- cortina de tiras ----------
  { const p = new Lote(); for (const s of [-1, 1]) p.pon('metal', caja(0.1, 2.45, 0.16, 0.012), '#dfe7ea', s * 0.94, 1.225, 0.02); p.pon('metal', caja(1.98, 0.12, 0.18, 0.012), '#dfe7ea', 0, 2.45, 0.02); p.pon('metal', caja(1.8, 0.03, 0.05), '#9fb0b6', 0, 2.36, 0.05); p.pon('metal', caja(1.8, 0.012, 0.2), '#c3d0d5', 0, 0.006, 0); p.pon('luz', new THREE.PlaneGeometry(1.8, 2.4), '#5f7f8c', 0, 1.2, -0.16); p.armar(o.M, ['luz'], o.puerta);
    const g = piel(5, 14, (u, v) => { const a = 1 - u * 2; return [a * 0.115, -2.32 * (1 - v), 0.018 * (1 - a * a)]; }), m = new THREE.MeshPhysicalMaterial({ color: '#cfeaf2', transparent: true, opacity: 0.36, roughness: 0.12, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 }), uT = { value: 0 }, k = new THREE.InstancedMesh(g, m, 10), q = new THREE.Matrix4();
    m.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float i=float(gl_InstanceID), b=position.y*position.y; transformed.z+=b*(.010*sin(uT*.9+i*.8)+.005*sin(uT*1.7+i*2.1)); transformed.x+=b*.003*sin(uT*.7+i); }'); };
    for (let i = 0; i < 10; i++) k.setMatrixAt(i, q.makeRotationY(i % 2 ? 0.1 : -0.08).setPosition(-0.81 + i * 0.18, 2.35, 0.05 + (i % 2) * 0.03)); k.name = 'cortina'; k.renderOrder = 3; o.puerta.add(k); o.basura.push(m); o.cada.push((_dt, h) => { uT.value = h; }); }
  o.tablero('FIRMÁ ANTES DE IRTE'); o.cajaPerdidos('brillo', '#5f9fb8', (q) => {
    q.pon('tela', bulto(0.32, 0.2, 0.3, 0.8, 18, 10, (a, b) => 1 + 0.07 * Math.sin(a * 6 + b * 8)), '#d9704a', -0.17, 0.38, 0.02); q.pon('tela', bulto(0.12, 0.2, 0.07, 0.7, 12, 8), '#d9a441', 0.12, 0.46, 0.02, 0, 0, -0.3); q.pon('tela', bulto(0.05, 0.1, 0.05, 0.8, 10, 6), '#d9a441', 0.19, 0.43, 0.02, 0, 0, -0.9); q.pon('brillo', torno(18, [0, 0], [0.05, 0], [0.055, 0.2], [0.045, 0.24], [0, 0.25]), '#f0f5f6', 0.28, 0.3, -0.1, 0, 0.1, -0.2); q.pon('brillo', cil(0.04, 0.04, 0.05, 14), '#c8402f', 0.33, 0.56, -0.075, 0, 0.1, -0.2); q.pon('mate', caja(0.16, 0.22, 0.02, 0.004), '#efe0bb', 0.0, 0.42, -0.14, 0.3, -0.2);
  });
  // ---------- luz y aire ----------
  o.luzPrincipal('#e4f3ff', 1.25, new THREE.Vector3(0.28, 1, 0.34), 5); o.grupo.add(new THREE.HemisphereLight('#eaf6ff', '#8fb0bc', 0.8)); o.amb.centro.set(0, 1.5, 1.2);
  o.agregarAire(vapor(o.amb.medidas, [...def.muebles.map((m) => ({ x: m.x, z: m.z, r: 3.1 })), { x: 0, z: -4.6, r: 3.4 }, { x: 0, z: 5, r: 1.6 }], [[-1.25, 2.4, -F / 2 + 0.35, 1.9, 0], [1.25, 2.4, -F / 2 + 0.35, 1.9, 0]])); o.agregarAire(polvo(130, o.amb.medidas, [], new THREE.Vector3(0, -1, 0), '#9fc4d4'));
  return o.terminar('#93b4c1', [9, 60], 0.76, ['techo', 'agua', 'visor', 'pared']);
}
