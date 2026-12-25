import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Premio } from '../contenido/niveles';
import { ALTO, FRENTE, PROF, tabla, type Maderas } from './cajonera';
import { MODELOS, materialPieza } from './modelos';
import { apunte, galleta, madera, nota3d, pared, pizarra } from './texturas';
import { Resorte } from './util';

const std = (color: string, roughness = 0.7, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const V2 = (...p: [number, number][]) => p.map(([x, y]) => new THREE.Vector2(x, y));
function malla(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; return k;
}
export interface Adorno { id: Premio; grupo: THREE.Group; toque: Resorte; baile: number; cada?: (h: number, a: Adorno) => void }

const GATO = { mesa: new THREE.Vector3(6.75, 0.02, 2.1), ventana: new THREE.Vector3(-8.75, 4.63, -5.0) };

export class Deposito {
  readonly grupo = new THREE.Group();
  readonly maderas: Maderas;
  readonly adornos = new Map<Premio, Adorno>();
  private agujas: THREE.Mesh[] = [];
  /** Los premios que van sobre la cajonera. En el menú se corren lejos en vez de esconderse: la lámpara tiene luz propia, y sacarla obliga a rehacer todos los materiales. */
  private premios = new THREE.Group();

  constructor(r: THREE.WebGLRenderer, readonly escena: THREE.Scene) {
    const pm = new THREE.PMREMGenerator(r);
    escena.environment = pm.fromScene(new RoomEnvironment(), 0.05).texture;
    escena.environmentIntensity = 0.26;
    escena.background = new THREE.Color('#3a2c22');

    const mesa = madera('#5e3a24', '#bd8a5c', 3, 5), caj = madera('#8a5a30', '#dcaa6c', 8), mue = madera('#4a2a18', '#94603a', 5);
    this.maderas = {
      cajon: new THREE.MeshStandardMaterial({ ...caj, bumpScale: 0.6, roughness: 0.6 }),
      mueble: new THREE.MeshStandardMaterial({ ...mue, bumpScale: 0.6, roughness: 0.55 }),
      bronce: new THREE.MeshStandardMaterial({ color: '#c99a4a', metalness: 0.9, roughness: 0.32, envMapIntensity: 2.6 }),
    };
    const g = this.grupo;
    escena.add(g);
    // mesa
    mesa.map.repeat.set(2.2, 1); mesa.bumpMap.repeat.set(2.2, 1);
    const t = malla(new THREE.BoxGeometry(30, 0.4, 13), new THREE.MeshStandardMaterial({ ...mesa, bumpScale: 1.2, roughness: 0.52 }), 0, -0.2, 0.9); t.castShadow = false; g.add(t);
    // pared
    const p = malla(new THREE.PlaneGeometry(34, 17), std('#ffffff', 0.95, { map: pared() }), 0, 3.6, -5.6); p.castShadow = false; g.add(p);
    this.pizarron(); this.ventanal(); this.repisa(); this.reloj(); this.papeles(); this.lapicero();

    // luz
    escena.add(new THREE.HemisphereLight('#ffe3c2', '#6b4a36', 0.62));
    const s = new THREE.SpotLight('#ffcf94', 3.1, 0, 0.62, 0.55, 0);
    s.position.set(-10.5, 13, 8.5); s.target.position.set(0.4, 0, -0.2); s.map = galleta(); s.castShadow = true;
    s.shadow.mapSize.set(2048, 2048); s.shadow.camera.near = 6; s.shadow.camera.far = 30; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.025; s.shadow.radius = 5;
    escena.add(s, s.target);
    const rel = new THREE.DirectionalLight('#a9c4e0', 0.5); rel.position.set(9, 7, 5); escena.add(rel);
    this.crearAdornos();
  }


  private pizarron() {
    const g = new THREE.Group(); g.position.set(0, 7.15, -5.5); g.scale.set(1.42, 1.42, 1);
    g.add(malla(new THREE.PlaneGeometry(6.6, 2.7), std('#ffffff', 0.9, { map: pizarra() }), 0, 0, 0.07));
    const m = this.maderas.cajon;
    for (const y of [-1.42, 1.42]) { const b = tabla(6.95, 0.18, 0.16, m); b.position.set(0, y, 0.06); g.add(b); }
    for (const x of [-3.38, 3.38]) { const b = tabla(0.18, 2.8, 0.16, m); b.position.set(x, 0, 0.06); g.add(b); }
    const rep = tabla(6.2, 0.06, 0.3, m); rep.position.set(0, -1.55, 0.2); g.add(rep);
    [['#ffffff', -0.8], ['#f0c968', -0.45], ['#e98d84', 1.2]].forEach(([c, x]) => { const z = malla(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 10), std(c as string, 1), x as number, -1.48, 0.24); z.rotation.z = Math.PI / 2; g.add(z); });
    g.add(malla(new THREE.BoxGeometry(0.55, 0.13, 0.18), std('#4b5a78', 1), 2.2, -1.45, 0.22));
    this.grupo.add(g);
  }
  private ventanal() {
    const g = new THREE.Group(); g.position.set(-8.6, 6.95, -5.55);
    const c = document.createElement('canvas'); c.width = 256; c.height = 256;
    const x = c.getContext('2d')!, d = x.createLinearGradient(0, 0, 0, 256); d.addColorStop(0, '#ffe7b8'); d.addColorStop(0.6, '#ffd08c'); d.addColorStop(1, '#e9b87c'); x.fillStyle = d; x.fillRect(0, 0, 256, 256);
    x.filter = 'blur(5px)'; for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${120 + Math.random() * 50},${140 + Math.random() * 40},80,.5)`; x.beginPath(); x.arc(Math.random() * 256, 180 + Math.random() * 90, 26, 0, 7); x.fill(); }
    const cielo = new THREE.CanvasTexture(c); cielo.colorSpace = THREE.SRGBColorSpace;
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(4, 4.4), new THREE.MeshBasicMaterial({ map: cielo, color: '#fff3df' })));
    const m = std('#efe6d2', 0.6);
    for (const [w, h, a, b] of [[4.3, 0.2, 0, 2.2], [4.3, 0.2, 0, -2.2], [0.2, 4.5, -2.05, 0], [0.2, 4.5, 2.05, 0], [0.12, 4.4, -0.68, 0], [0.12, 4.4, 0.68, 0], [4, 0.12, 0, 0.3]] as const) { const b1 = malla(new THREE.BoxGeometry(w, h, 0.2), m, a, b, 0.06); g.add(b1); }
    g.add(malla(new THREE.BoxGeometry(4.7, 0.12, 0.6), m, 0, -2.32, 0.25));
    this.grupo.add(g);
  }
  private repisa() {
    const g = new THREE.Group(); g.position.set(8.9, 5.0, -5.15);
    for (const y of [0, 2.1]) { const e = tabla(5.4, 0.12, 0.95, this.maderas.mueble); e.position.y = y; g.add(e); }
    const vidrio = new THREE.MeshPhysicalMaterial({ color: '#e8f4ee', roughness: 0.08, transparent: true, opacity: 0.24, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false });
    ([['rinon_d', '#d8b24a', -2.1, 0, 0.55], ['encefalo', '#a6bd83', -1.05, 0, 0.48], ['corazon', '#cf9a4a', 1.9, 2.1, 0.5]] as const).forEach(([id, col, x, y, s]) => {
      const f = new THREE.Group(); f.position.set(x, y + 0.06, 0.05);
      f.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.05, 28), vidrio)); f.children[0].position.y = 0.53;
      const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.385, 0.84, 28), new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: 0.42, roughness: 0.2, depthWrite: false })); liq.position.y = 0.45; f.add(liq);
      f.add(malla(new THREE.CylinderGeometry(0.44, 0.44, 0.15, 28), std('#37302c', 0.5), 0, 1.12, 0));
      const o = malla(MODELOS.get(id)!, materialPieza(true), 0, 0.12, 0); o.scale.setScalar(s); o.rotation.x = Math.PI / 2; o.position.set(0, 0.46, -0.18); f.add(o);
      const e = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.3, 20, 1, true, -0.55, 1.1), std('#f7ecd0', 0.9)); e.position.y = 0.3; f.add(e);
      g.add(f);
    });
    const cols = ['#a8483c', '#3f6b63', '#c79a4b', '#54678f', '#7b4a66', '#d6c7a4', '#59743f'];
    let x = 0.1;
    for (let i = 0; i < 9; i++) { const w = 0.2 + ((i * 7) % 4) * 0.045, h = 1.05 + ((i * 5) % 6) * 0.1; const l = malla(new THREE.BoxGeometry(w, h, 0.72), std(cols[i % 7], 0.75), x + w / 2, h / 2 + 0.06, 0); if (i === 8) { l.rotation.z = -0.2; l.position.x += 0.14; } l.add(malla(new THREE.BoxGeometry(w + 0.004, 0.09, 0.725), std('#ead9a8', 0.6), 0, h * 0.28, 0)); g.add(l); x += w + 0.015; }
    x = -2.4;
    for (let i = 0; i < 11; i++) { const w = 0.2 + ((i * 5) % 4) * 0.05, h = 1 + ((i * 3) % 5) * 0.11; g.add(malla(new THREE.BoxGeometry(w, h, 0.7), std(cols[(i * 3 + 2) % 7], 0.75), x + w / 2, 2.16 + h / 2, 0)); x += w + 0.015; }
    this.grupo.add(g);
  }
  private reloj() {
    const g = new THREE.Group(); g.position.set(5.75, 8.35, -5.45);
    const a = malla(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 40), std('#5c3a24', 0.5)); a.rotation.x = Math.PI / 2; g.add(a);
    const b = malla(new THREE.CircleGeometry(0.53, 40), std('#fbf4e0', 0.8), 0, 0, 0.085); g.add(b);
    for (let i = 0; i < 12; i++) { const m = malla(new THREE.BoxGeometry(0.03, i % 3 ? 0.07 : 0.12, 0.01), std('#4a3a30'), Math.sin((i * Math.PI) / 6) * 0.44, Math.cos((i * Math.PI) / 6) * 0.44, 0.09); m.rotation.z = (-i * Math.PI) / 6; g.add(m); }
    [[0.05, 0.28, '#35261c'], [0.035, 0.42, '#35261c'], [0.016, 0.45, '#c8402f']].forEach(([w, h, c]) => { const q = new THREE.BoxGeometry(w as number, h as number, 0.012); q.translate(0, (h as number) / 2 - 0.05, 0); const k = malla(q, std(c as string), 0, 0, 0.1 + this.agujas.length * 0.012); this.agujas.push(k); g.add(k); });
    this.grupo.add(g);
  }
  private papeles() {
    const hoja = (tipo: number, x: number, z: number, r: number, y: number) => { const h = malla(new THREE.PlaneGeometry(1.75, 2.4, 1, 1), std('#ffffff', 0.92, { map: apunte(tipo) }), x, y, z); h.rotation.set(-Math.PI / 2, 0, r); h.castShadow = false; this.grupo.add(h); };
    hoja(0, -7.35, 1.5, 0.22, 0.012); hoja(1, -7.9, 3.1, -0.16, 0.018); hoja(2, 7.7, 2.7, -0.24, 0.012); hoja(4, 6.95, 0.75, 0.13, 0.016);
    const nota = (t: string, c: string, x: number, y: number, z: number, r: number, plano = false) => { const q = new THREE.PlaneGeometry(0.72, 0.72, 1, 4), P = q.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.pow(Math.max(0, -P.getY(i) + 0.1), 2) * 0.35); q.computeVertexNormals(); const k = malla(q, std('#ffffff', 0.9, { map: nota3d(t, c), side: THREE.DoubleSide }), x, y, z); if (plano) k.rotation.set(-Math.PI / 2, 0, r); else k.rotation.z = r; this.grupo.add(k); };
    nota('NO tocar|la vianda', '#ffd968', 5.55, 7.05, -5.52, 0.06); nota('parcial|LUNES', '#ffb3a4', 5.65, 6.1, -5.52, -0.08); nota('devolver|el fémur', '#b9dfa9', -5.65, 7.3, -5.52, 0.07); nota('regar la|planta', '#ffd968', -5.55, 6.3, -5.52, -0.05);
    nota('repasar|carpo', '#b9dfa9', 7.1, 0.03, 3.7, 0.3, true);
  }
  private lapicero() {
    const g = new THREE.Group(); g.position.set(-7.5, 0, -0.75);
    g.add(malla(new THREE.LatheGeometry(V2([0, 0], [0.36, 0], [0.38, 0.05], [0.38, 0.8], [0.33, 0.8], [0.33, 0.08], [0, 0.08]), 28), std('#4f7d78', 0.35)));
    ['#e8a93b', '#c8402f', '#3f6fa3', '#f2e04c', '#e97fa0'].forEach((c, i) => { const l = malla(new THREE.CylinderGeometry(0.045, 0.045, 1.25, 8), std(c, 0.5), Math.cos(i * 1.3) * 0.15, 0.75, Math.sin(i * 1.3) * 0.15); l.rotation.set(Math.sin(i * 1.3) * 0.2, 0, -Math.cos(i * 1.3) * 0.2); g.add(l); });
    this.grupo.add(g);
    const res = (c: string, x: number, z: number, r: number) => { const q = new THREE.Group(); const a = malla(new THREE.CapsuleGeometry(0.085, 0.62, 4, 12), std(c, 0.4), 0, 0.09, 0); a.rotation.z = Math.PI / 2; const b = malla(new THREE.CylinderGeometry(0.093, 0.093, 0.3, 14), std('#3a3a3f', 0.5), 0.3, 0.09, 0); b.rotation.z = Math.PI / 2; q.add(a, b); q.position.set(x, 0, z); q.rotation.y = r; this.grupo.add(q); };
    res('#f2e04c', -6.55, 3.9, 0.7); res('#8ed08a', 6.75, 2.2, -0.9);
  }

  // ---------- adornos que se ganan ----------
  private crearAdornos() {
    this.grupo.add(this.premios);
    const Y = ALTO + 0.08, Z = FRENTE - PROF / 2 - 0.35;
    const alta = (id: Premio, x: number, z: number, g: THREE.Group, cada?: Adorno['cada']) => { g.position.set(x, Y, z); g.visible = false; g.traverse((o) => { o.userData.adorno = id; }); (id === 'gato' ? this.grupo : this.premios).add(g); this.adornos.set(id, { id, grupo: g, toque: new Resorte(0, 260, 9), baile: 0, cada }); };

    const mate = new THREE.Group(), cuero = std('#7a3d22', 0.55), metal = std('#d8d8d4', 0.25, { metalness: 0.9, envMapIntensity: 2.2 });
    // calabaza cerrada: la pared baja por afuera, da la vuelta en el borde y entra hasta el fondo; la yerba la tapa de lado a lado
    const perfil = new THREE.CatmullRomCurve3(([[0.02, 0], [0.17, 0.005], [0.29, 0.07], [0.365, 0.21], [0.37, 0.34], [0.325, 0.47], [0.27, 0.56], [0.25, 0.63]] as const).map(([x, y]) => new THREE.Vector3(x, y, 0))).getPoints(26).map((q) => new THREE.Vector2(q.x, q.y));
    mate.add(malla(new THREE.LatheGeometry(perfil, 40), cuero), malla(new THREE.LatheGeometry(V2([0.262, 0.635], [0.205, 0.63], [0.2, 0.6], [0.205, 0.5], [0.23, 0.36], [0.2, 0.22], [0, 0.18]), 40), std('#3f2415', 0.9, { side: THREE.DoubleSide })));
    mate.add(malla(new THREE.LatheGeometry(V2([0.275, 0.52], [0.292, 0.535], [0.29, 0.6], [0.272, 0.655], [0.24, 0.672], [0.208, 0.655], [0.2, 0.615], [0.2, 0.57]), 40), metal));
    const yerba = new THREE.RingGeometry(0.001, 0.222, 36, 7).rotateX(-Math.PI / 2), py = yerba.attributes.position;
    for (let i = 0; i < py.count; i++) { const x = py.getX(i), z = py.getZ(i), r = Math.hypot(x, z); py.setY(i, -x * 0.16 + (r > 0.2 ? 0 : Math.sin(x * 91 + z * 57) * 0.006 + Math.sin(z * 133) * 0.004)); } yerba.computeVertexNormals();
    mate.add(malla(yerba, std('#7c8a3f', 1), 0, 0.565, 0));
    const bomb = malla(new THREE.CylinderGeometry(0.02, 0.022, 0.95, 12), metal, 0.18, 0.83, 0); bomb.rotation.z = -0.35; mate.add(bomb);
    const termo = malla(new THREE.LatheGeometry(V2([0, 0], [0.24, 0], [0.26, 0.04], [0.26, 1], [0.2, 1.12], [0.2, 1.16], [0.22, 1.17], [0.22, 1.4], [0, 1.42]), 32), std('#3f7a6b', 0.3, { metalness: 0.4 }), -0.78, 0, -0.15); mate.add(termo);
    const vapor = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#fff6e6', transparent: true, opacity: 0.1, depthWrite: false })); vapor.add(s); } mate.add(vapor);
    vapor.children.forEach((s) => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d')!, d = x.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = d; x.fillRect(0, 0, 64, 64); (s as THREE.Sprite).material.map = new THREE.CanvasTexture(k); });
    alta('mate', -4.9, Z + 0.3, mate, (h) => vapor.children.forEach((s, i) => { const t = (h * 0.35 + i / 3) % 1; s.position.set(Math.sin(h * 1.4 + i * 2) * 0.07, 0.7 + t * 0.9, 0); s.scale.setScalar(0.2 + t * 0.45); (s as THREE.Sprite).material.opacity = Math.sin(t * Math.PI) * 0.2; }));

    const planta = new THREE.Group(); planta.add(malla(new THREE.LatheGeometry(V2([0, 0], [0.33, 0], [0.42, 0.6], [0.48, 0.6], [0.48, 0.74], [0.4, 0.74], [0.38, 0.64], [0, 0.64]), 32), std('#c96f48', 0.8)));
    const copa = new THREE.Group(); copa.position.y = 0.62; const hv = [std('#5c8a4a', 0.55, { side: THREE.DoubleSide }), std('#7fa85a', 0.55, { side: THREE.DoubleSide })];
    for (let i = 0; i < 17; i++) { const q = new THREE.PlaneGeometry(0.36, 1.15, 4, 8), P = q.attributes.position; for (let k = 0; k < P.count; k++) { const v = P.getY(k) / 1.15 + 0.5, u = P.getX(k); P.setXYZ(k, u * Math.sin(Math.PI * Math.pow(v, 0.75)) * 1.1, v * 1.1 - v * v * 0.35, v * v * 0.62 + Math.abs(u) * 0.4); } q.computeVertexNormals(); const l = malla(q, hv[i % 2]); l.rotation.set(-0.1 + (i % 3) * 0.17, i * 2.4, 0, 'YXZ'); l.scale.setScalar(0.75 + ((i * 7) % 5) * 0.09); copa.add(l); }
    planta.add(copa); alta('planta', -3.05, Z, planta, (h) => { copa.rotation.z = Math.sin(h * 0.9) * 0.025; });

    const cran = new THREE.Group(), c = malla(MODELOS.get('deco_craneo')!, materialPieza(false)); c.scale.setScalar(0.6); cran.add(c);
    const caja = new THREE.Box3().setFromBufferAttribute(MODELOS.get('deco_craneo')!.getAttribute('position') as THREE.BufferAttribute), ls = new THREE.Group(), ar = std('#26303a', 0.3);
    for (const s of [-1, 1]) { ls.add(malla(new THREE.TorusGeometry(0.165, 0.026, 10, 28), ar, s * 0.195, 0, 0)); const pt = malla(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), ar, s * 0.39, 0.02, -0.3); pt.rotation.set(Math.PI / 2, 0, s * 0.05); ls.add(pt); }
    ls.add(malla(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 6).rotateZ(Math.PI / 2), ar, 0, 0.03, 0)); ls.position.set(0, 0.7, caja.max.z * 0.6 - 0.02); cran.add(ls); cran.rotation.y = 0.22; alta('craneo', -1.25, Z + 0.1, cran);

    const fr = new THREE.Group(), vid = new THREE.MeshPhysicalMaterial({ color: '#dff2ea', roughness: 0.05, transparent: true, opacity: 0.25, clearcoat: 1, envMapIntensity: 2.4, depthWrite: false });
    fr.add(new THREE.Mesh(new THREE.LatheGeometry(V2([0, 0], [0.42, 0], [0.48, 0.1], [0.48, 0.95], [0.36, 1.12], [0.36, 1.2]), 36), vid));
    const lq = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.42, 0.86, 32), new THREE.MeshPhysicalMaterial({ color: '#8fce9a', emissive: '#5fae70', emissiveIntensity: 0.32, transparent: true, opacity: 0.42, depthWrite: false })); lq.position.y = 0.48; fr.add(lq);
    fr.add(malla(new THREE.CylinderGeometry(0.33, 0.29, 0.2, 24), std('#b58a5a', 0.95), 0, 1.25, 0)); const ojo = new THREE.Group(); ojo.add(malla(new THREE.SphereGeometry(0.21, 28, 20), std('#fbf4ea', 0.2)), malla(new THREE.SphereGeometry(0.213, 28, 20, 0, 7, 0, 0.52).rotateX(Math.PI / 2), std('#4a8a86', 0.2)), malla(new THREE.SphereGeometry(0.216, 20, 12, 0, 7, 0, 0.25).rotateX(Math.PI / 2), std('#1b1b20', 0.1))); ojo.position.y = 0.5; fr.add(ojo);
    alta('frasco', 0.3, Z + 0.15, fr, (h) => { ojo.position.y = 0.5 + Math.sin(h * 0.8) * 0.06; ojo.rotation.set(0.35 + Math.sin(h * 0.5) * 0.15, Math.sin(h * 0.37) * 0.7, 0); });

    const ra = new THREE.Group(); const cj = tabla(1.5, 0.85, 0.5, this.maderas.cajon, 0.1); cj.position.y = 0.45; ra.add(cj, malla(new THREE.BoxGeometry(0.78, 0.6, 0.02), std('#d9c79a', 1), -0.28, 0.45, 0.255));
    for (let i = 0; i < 7; i++) ra.add(malla(new THREE.BoxGeometry(0.74, 0.022, 0.03), std('#8a6a42', 0.9), -0.28, 0.21 + i * 0.08, 0.26));
    ra.add(malla(new THREE.BoxGeometry(0.44, 0.18, 0.02), std('#ffe6ac', 0.5, { emissive: '#ffb84a', emissiveIntensity: 0.7 }), 0.42, 0.64, 0.255)); const per: THREE.Mesh[] = []; for (const x of [0.3, 0.55]) { const k = malla(new THREE.CylinderGeometry(0.085, 0.085, 0.1, 20).rotateX(Math.PI / 2), this.maderas.bronce, x, 0.33, 0.28); per.push(k); ra.add(k); }
    const an = malla(new THREE.CylinderGeometry(0.012, 0.012, 0.95, 6), metal, 0.6, 1.25, -0.1); an.rotation.z = -0.45; ra.add(an); alta('radio', 1.95, Z + 0.1, ra, (h, a) => { ra.scale.y = 1 + Math.abs(Math.sin(h * Math.PI * 1.2)) * 0.03 * (a.baile > 0 ? 3 : 1); });

    const es = new THREE.Group(), cu = new THREE.Group(), sk = malla(MODELOS.get('deco_esqueleto')!, materialPieza(false)); sk.scale.setScalar(0.142); cu.add(sk); cu.position.y = 0.1; es.add(cu, malla(new THREE.CylinderGeometry(0.5, 0.55, 0.1, 32), this.maderas.mueble, 0, 0.05, 0));
    const pal = malla(new THREE.CylinderGeometry(0.02, 0.02, 2, 8), metal, 0, 1.05, -0.12); es.add(pal);
    const buf = std('#c8402f', 1), cuello = 2.02; const an1 = malla(new THREE.TorusGeometry(0.115, 0.055, 10, 24).rotateX(Math.PI / 2), buf, 0, cuello, -0.02); an1.scale.set(1, 1.25, 1); cu.add(an1); const tira = malla(new THREE.BoxGeometry(0.11, 0.52, 0.035), buf, 0.07, cuello - 0.27, 0.165); tira.rotation.set(-0.12, 0, 0.08); cu.add(tira);
    alta('esqueleto', 5.75, Z, es, (h, a) => { const b = a.baile > 0 ? 1 : 0; cu.rotation.z = Math.sin(h * 9) * 0.09 * b; cu.position.y = 0.1 + Math.abs(Math.sin(h * 9)) * 0.1 * b; cu.rotation.y = -0.25 + Math.sin(h * 4.5) * 0.4 * b; });

    const la = new THREE.Group(), vd = std('#3f7a5c', 0.3); la.add(malla(new THREE.CylinderGeometry(0.34, 0.38, 0.08, 32), this.maderas.bronce, 0, 0.04, 0), malla(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 10), this.maderas.bronce, 0, 0.6, 0));
    const pant = malla(new THREE.CylinderGeometry(0.34, 0.34, 1.15, 28, 1, true, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2), vd, 0, 1.12, 0); (pant.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; const foco = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.75, 4, 10).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe2a0' })); foco.position.y = 1.16; la.add(pant, foco);
    const lz = new THREE.PointLight('#ffb45e', 9, 7, 1.7); lz.position.set(0, 0.95, 0.35); la.add(lz); la.userData.prendida = true; alta('lampara', 3.85, Z, la, () => { const on = la.userData.prendida as boolean; lz.intensity += ((on ? 9 : 0) - lz.intensity) * 0.2; foco.material.color.set(on ? '#ffe2a0' : '#8c8270'); });

    const ga = new THREE.Group(), pel = std('#d98c4a', 0.95), cla = std('#f7e6cc', 0.95), cuerpo = malla(new THREE.SphereGeometry(0.55, 32, 24), pel, 0, 0.36, 0); cuerpo.scale.set(1.25, 0.72, 0.8); ga.add(cuerpo);
    for (const [x, r] of [[-0.12, 0.1], [0.12, 0], [0.36, -0.1]]) { const ry = malla(new THREE.TorusGeometry(0.44, 0.03, 8, 26, 2).rotateZ(0.57), std('#b3672e', 1), x, 0.33, 0); ry.rotation.y = Math.PI / 2 + r; ry.scale.set(0.93, 0.86, 1); ga.add(ry); }
    const cab = new THREE.Group(); cab.position.set(-0.62, 0.5, 0.22); const cb = malla(new THREE.SphereGeometry(0.31, 28, 20), pel); cb.scale.set(1.06, 0.9, 0.95); cab.add(cb); for (const s of [-1, 1]) { const ore = malla(new THREE.ConeGeometry(0.11, 0.21, 4), pel, s * 0.18, 0.27, 0); ore.rotation.set(0, Math.PI / 4, -s * 0.25); cab.add(ore); const oj = malla(new THREE.TorusGeometry(0.052, 0.013, 6, 14, Math.PI).rotateZ(Math.PI), std('#4a2a18'), s * 0.12, 0.04, 0.286); cab.add(oj); }
    const hc = malla(new THREE.SphereGeometry(0.12, 16, 12), cla, 0, -0.08, 0.23); hc.scale.set(1.2, 0.75, 0.8); cab.add(hc, malla(new THREE.SphereGeometry(0.028, 10, 8), std('#d9706a'), 0, -0.02, 0.33)); ga.add(cab);
    const cola = malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.6, 0.15, 0.1], [0.72, 0.12, 0.42], [0.3, 0.1, 0.62], [-0.2, 0.1, 0.6]].map((q) => new THREE.Vector3(...(q as [number, number, number])))), 24, 0.085, 10), pel); ga.add(cola, malla(new THREE.SphereGeometry(0.088, 12, 10), cla, -0.2, 0.1, 0.6));
    alta('gato', 6.6, 0, ga, (h, a) => { const s = 1 + Math.sin(h * 1.7) * 0.025; cuerpo.scale.set(1.25, 0.72 * s, 0.8 * s); cab.rotation.z = Math.sin(h * 0.6) * 0.03 + (a.baile > 0 ? Math.sin(h * 14) * 0.08 : 0); cab.position.y = 0.5 + (a.baile > 0 ? 0.08 : 0); }); ga.position.copy(GATO.ventana);
  }
  private gatoMesa = false;
  /** El gato duerme en la ventana; mientras se ordena, se echa sobre los apuntes. */
  gatoEnMesa(si: boolean) {
    if (si === this.gatoMesa) return;
    this.gatoMesa = si;
    const a = this.adornos.get('gato')!;
    a.grupo.position.copy(si ? GATO.mesa : GATO.ventana); a.grupo.rotation.y = si ? -0.35 : 0.25;
    if (a.grupo.visible) { a.toque.x = -0.95; a.toque.v = 5; }
  }
  /** En el menú, arriba del mueble van las cosas para usar; los premios vuelven con la mesa. */
  /** Bajan mientras el mueble del menú sube, y al revés: así nunca se ven unos encima de los otros. */
  guardarPremios(cuanto: number) { this.premios.position.y = cuanto > 0.97 ? -60 : -4.5 * Math.min(1, Math.max(0, cuanto) * 1.6); }
  mostrar(id: Premio, conSalto: boolean) {
    const a = this.adornos.get(id)!;
    if (a.grupo.visible) return;
    a.grupo.visible = true;
    if (conSalto) { a.toque.x = -0.95; a.toque.v = 6; }
  }
  tocar(id: Premio) { const a = this.adornos.get(id)!; a.toque.v += 3.4; a.baile = 1.6; }
  paso(dt: number, h: number) {
    const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, seg = Math.floor(s) + Math.min(1, (s % 1) * 9);
    this.agujas[0].rotation.z = (-(d.getHours() % 12) - d.getMinutes() / 60) * (Math.PI / 6); this.agujas[1].rotation.z = (-d.getMinutes() * Math.PI) / 30; this.agujas[2].rotation.z = (-(seg - 1) * Math.PI) / 30;
    for (const a of this.adornos.values()) {
      if (!a.grupo.visible) continue;
      a.baile = Math.max(0, a.baile - dt); a.toque.paso(dt); a.cada?.(h, a);
      const e = a.id === 'gato' ? 0.86 : 1, y = Math.max(0.02, 1 + a.toque.x), l = Math.max(0.02, 1 - a.toque.x * 0.5 * (a.toque.x < -0.5 ? -1.6 : 1));
      a.grupo.scale.set(l * e, y * e, l * e);
    }
  }
}
