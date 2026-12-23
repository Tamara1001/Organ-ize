// Página de prueba de los muebles: prueba-muebles.html?sala=huesos|frio|aula
import { cargarLetras } from '../interfaz/letras';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PIEZAS } from '../contenido/piezas';
import { MODELOS, cargarModelos, materialPieza } from '../escena/modelos';
import { madera } from '../escena/texturas';
import { salaPara, TURNOS } from './contenido';
import { armarMueble } from './muebles';
import { acepta, armar } from './reglas';
import { ESCALA, OJOS, type Carga, type EstiloSala, type IdSala, type Lugar, type Mueble } from './tipos';

const aj = { lados: 'todos', rotulos: 'es' } as const, sala = salaPara((new URLSearchParams(location.search).get('sala') ?? 'huesos') as IdSala, aj), frio = sala.id === 'frio';
await Promise.all([cargarModelos(() => {}), cargarLetras()]);

const r = new THREE.WebGLRenderer({ canvas: document.getElementById('lienzo') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.98; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, 0.05, 60);
escena.background = new THREE.Color(frio ? '#c4d0cd' : '#d8c8a6');
escena.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.05).texture; escena.environmentIntensity = 0.32;
escena.add(new THREE.HemisphereLight(frio ? '#eaf4f5' : '#ffe3c2', '#6b4a36', 0.75));
const sol = new THREE.DirectionalLight(frio ? '#eef6ff' : '#ffd6a2', 2.1); sol.position.set(-4, 7, 7); sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 6, bottom: -6, far: 24 }); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02;
escena.add(sol);

const tex = (a: string, b: string, k: number) => { const m = madera(a, b, k); for (const t of [m.map, m.bumpMap]) t.repeat.set(1 / 1.7, 1 / 0.85); return m; };
const estilo: EstiloSala = {
  madera: new THREE.MeshStandardMaterial({ ...tex('#8a5a30', '#dcaa6c', 8), bumpScale: 0.6, roughness: 0.6 }),
  mueble: new THREE.MeshStandardMaterial({ ...tex('#4a2a18', '#94603a', 5), bumpScale: 0.6, roughness: 0.55 }),
  metal: new THREE.MeshStandardMaterial(frio ? { color: '#c3cac9', metalness: 0.9, roughness: 0.3, envMapIntensity: 2.4 } : { color: '#c99a4a', metalness: 0.9, roughness: 0.32, envMapIntensity: 2.6 }),
  acento: frio ? '#2f6f78' : sala.id === 'aula' ? '#3d5a45' : '#7d3428',
};

// tamaños reales de lo que acepta cada lugar
const max = armar(TURNOS.filter((t) => t.sala === sala.id)[1], sala, { ...aj, cantidad: 1 }).cupos;
let k = 0, x = 0;
const muebles: Mueble[] = [], xs: number[] = [];
for (const d of sala.muebles) {
  const cargas: Carga[] = d.lugares.map((l) => {
    const t = new THREE.Vector3(); for (const p of PIEZAS) if (acepta(p, l)) t.max(MODELOS.get(p.id)!.boundingBox!.getSize(new THREE.Vector3()));
    return { cupo: Math.max(1, max[k++]), tam: { w: t.x * ESCALA, h: t.y * ESCALA, d: t.z * ESCALA } };
  });
  const m = armarMueble({ ...d, x: 0, z: 0, giro: 0 }, cargas, estilo), w = m.caja.x1 - m.caja.x0;
  x += w / 2; m.grupo.position.x = x; xs.push(x); x += w / 2 + 0.9; escena.add(m.grupo); muebles.push(m);
}
const largo = x + 8, piso = new THREE.Mesh(new THREE.PlaneGeometry(largo, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: frio ? '#9fb0ac' : '#8a6a4a', roughness: 0.8 })), pared = new THREE.Mesh(new THREE.PlaneGeometry(largo, 4.4), new THREE.MeshStandardMaterial({ color: frio ? '#dfe7e2' : '#e3d5b6', roughness: 0.95 }));
piso.position.set(x / 2, 0, 5.5); pared.position.set(x / 2, 2.2, -0.45); piso.receiveShadow = pared.receiveShadow = true; escena.add(piso, pared);
sol.position.x += x / 2; sol.target.position.set(x / 2, 0.8, 0); escena.add(sol.target);

const lugares = muebles.flatMap((m) => m.lugares), hueso = materialPieza(false), organo = materialPieza(true), puestas: THREE.Mesh[] = [];
function llenar(l: Lugar, n = l.cupo) {
  const ids = PIEZAS.filter((p) => acepta(p, l.def));
  for (let i = 0; i < n; i++) {
    const p = ids[i % ids.length], h = l.hueco(i), m = new THREE.Mesh(MODELOS.get(p.id)!, p.tipo === 'organo' ? organo : hueso);
    m.scale.setScalar(ESCALA); m.position.set(h.x, h.y, h.z); m.rotation.y = h.giro; m.castShadow = m.receiveShadow = true; l.nodo.add(m); puestas.push(m);
  }
}
const vaciar = () => { puestas.forEach((m) => m.removeFromParent()); puestas.length = 0; };
/** Pieza que se sale del volumen del mueble (con lo cerrado), en metros. */
function salidas(): string[] {
  const mal: string[] = [];
  for (const m of muebles) for (const l of m.lugares) {
    const a = l.abierto; m.grupo.updateMatrixWorld(true);
    const c = l.nodo.children.filter((o) => puestas.includes(o as THREE.Mesh)); if (!c.length) continue;
    const b = new THREE.Box3(); c.forEach((o) => b.expandByObject(o));
    const cw = m.caja.x1 - m.caja.x0, gx = m.grupo.position.x, dz = a && m.def.tipo === 'cajonera' ? 0.62 : 0;
    const fuera = Math.max(gx - cw / 2 - b.min.x, b.max.x - gx - cw / 2, -0.4 - b.min.z + dz, b.max.z - 0.4 - dz);
    if (fuera > 0.001) mal.push(`${l.def.rotulo}: ${fuera.toFixed(3)}`);
  }
  return mal;
}
/** Cuánto cuesta cada mueble dibujado solo, sin sombras. */
function costos() {
  const antes = escena.children.map((o) => o.visible), s = r.shadowMap.enabled, out: Record<string, string> = {};
  r.shadowMap.enabled = false;
  for (const m of muebles) {
    escena.children.forEach((o) => { o.visible = o === m.grupo; }); const f = m.grupo.position.x; cam.position.set(f, 1.3, 6); cam.lookAt(f, 1, 0); r.render(escena, cam);
    out[m.def.id] = `${m.def.tipo}: ${r.info.render.calls} llamadas, ${r.info.render.triangles} triángulos`;
  }
  escena.children.forEach((o, i) => { o.visible = antes[i]; }); r.shadowMap.enabled = s;
  return out;
}
let vista = 0, dist = 2.6, yaw = 0, pitch = -0.16, dx = 0, alto = OJOS;
function ver(i: number, d = 2.6, giro = 0, inclina = -0.16, corre = 0, y = OJOS) { vista = i; dist = d; yaw = giro; pitch = inclina; dx = corre; alto = y; }
let ant = performance.now(), hora = 0;
function paso(dt: number) {
  hora += dt; muebles.forEach((m) => m.paso(dt, hora));
  const w = innerWidth, h = innerHeight; if (r.domElement.width !== w || r.domElement.height !== h) { r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  cam.position.set(xs[vista] + dx, alto, 0.4 + dist); cam.rotation.set(pitch, yaw, 0, 'YXZ');
  r.render(escena, cam);
}
const correr = (s: number) => { for (let t = 0; t < s; t += 1 / 60) muebles.forEach((m) => m.paso(1 / 60, (hora += 1 / 60))); paso(1 / 60); };
r.setAnimationLoop(() => { const t = performance.now(), dt = Math.min(0.1, (t - ant) / 1000); ant = t; paso(dt); });

const panel = document.getElementById('panel')!, datos = document.getElementById('datos')!;
const boton = (t: string, f: () => void) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; panel.append(b); };
for (const s of ['huesos', 'extremos', 'frio', 'craneo', 'aula'].map((id) => salaPara(id, aj))) { const a = document.createElement('a'); a.href = '?sala=' + s.id; a.textContent = s.id; panel.append(a); }
muebles.forEach((m, i) => boton(m.def.cartel, () => ver(i)));
boton('Abrir', () => muebles[vista].lugares.forEach((l) => l.abrir())); boton('Cerrar', () => muebles[vista].lugares.forEach((l) => l.cerrar()));
boton('Llenar', () => { vaciar(); lugares.forEach((l) => llenar(l)); }); boton('Vaciar', vaciar);
let sel = false; boton('Sellar', () => { sel = !sel; muebles[vista].lugares.forEach((l) => l.sellar(sel)); });
boton('Bien', () => muebles[vista].lugares.forEach((l) => l.sacudir('bien'))); boton('Mal', () => muebles[vista].lugares.forEach((l) => l.sacudir('mal')));
addEventListener('mousemove', (e) => { if (e.buttons) { yaw -= e.movementX * 0.004; pitch -= e.movementY * 0.004; } });
addEventListener('keydown', (e) => { const p: Record<string, [number, number]> = { w: [0, -0.15], s: [0, 0.15], a: [-0.15, 0], d: [0.15, 0] }, q = p[e.key]; if (q) { dx += q[0]; dist += q[1]; } });
// apuntar con el centro o con el mouse resalta el rótulo; clic abre y cierra
const ray = new THREE.Raycaster(); let mirado: Lugar | null = null;
const bajo = (e: MouseEvent) => { ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), cam); return (ray.intersectObjects(lugares.flatMap((l) => l.blancos), false)[0]?.object.userData.lugar as Lugar) ?? null; };
r.domElement.addEventListener('mousemove', (e) => { const l = bajo(e); if (l !== mirado) { mirado?.mirar(false); (mirado = l)?.mirar(true); } });
r.domElement.addEventListener('click', (e) => { const l = bajo(e); if (l) l.abierto ? l.cerrar() : l.abrir(); });
datos.textContent = Object.entries(costos()).map(([a, b]) => a + ' · ' + b).join('\n');
Object.assign(window, { P: { THREE, r, escena, cam, muebles, lugares, llenar, vaciar, ver, paso, correr, costos, salidas, estilo } });
