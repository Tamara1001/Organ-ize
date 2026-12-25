// Página de prueba de las salas: ?sala=huesos|frio|aula&vista=0..n&post=0&limpio=1&rastros=1. Se arrastra para mirar y se camina con WASD.
import { cargarLetras } from '../interfaz/letras';
import * as THREE from 'three';
import { cargarModelos } from '../escena/modelos';
import { Post } from '../escena/post';
import { SALAS, salaPara } from './contenido';
import { crearCarrito } from './carrito';
import { crearRastro } from './rastros';
import { construirSala } from './salas';
import { MEDIDAS, OJOS, type IdSala, type TipoRastro } from './tipos';

type Vista = [string, number, number, number, number, number?];
// nombre, x, z, giro (0 mira a -z; positivo, a la izquierda), inclinación, alto de ojos
const VISTAS: Partial<Record<IdSala, Vista[]>> = {
  huesos: [['Entrada', 0, 6.2, 0, -0.06], ['Hacia la puerta', 0.5, -5, Math.PI + 0.1, -0.05], ['Ventanas', 5.2, -1, 1.35, 0.05], ['Esqueleto', 0.1, -3.9, 0.0, -0.02], ['Rincón del mate', 7.4, 2.2, -2.6, -0.15], ['Mesa', -2, 3.6, 0.7, -0.3], ['Planilla', 2.2, 4.6, Math.PI + 0.1, -0.05], ['Pared derecha', 4.5, -3.2, -1.7, 0.08], ['Estantería', 3.9, 4.4, -1.57, 0]],
  frio: [['Entrada', 0, 5.2, 0, -0.08], ['Hacia la puerta', 0.4, -4.2, Math.PI + 0.1, -0.05], ['Izquierda', 4.8, 2.4, 1.2, -0.05], ['Derecha', -5, 2.6, -1.25, -0.05], ['Desagüe', 0, 3.4, 0, -0.55], ['Planilla', 2.2, 3.6, Math.PI, -0.05], ['Estantería', -5.4, 2.2, Math.PI - 0.4, -0.05]],
  aula: [['Entrada', 0, 7.2, 0, -0.03], ['Hacia la puerta', 0.6, -6.6, Math.PI + 0.1, -0.05], ['Ventanales', 6, 1, 1.45, 0], ['Pizarrón', 0.4, -2.9, 0, 0.05], ['Láminas', -4, 0.4, -1.5, 0.05], ['Planilla', 2.4, 5.4, Math.PI + 0.1, -0.05], ['Mesa', -7.2, 4.6, -0.9, -0.3], ['Fondo', 8, 4.5, 2.6, -0.05]],
};
const q = new URLSearchParams(location.search), id = (q.get('sala') ?? 'huesos') as IdSala, def = salaPara(id, { lados: 'todos', rotulos: 'es' });
await Promise.all([cargarModelos(() => {}), cargarLetras()]);
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.98; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, 0.05, 80), t0 = performance.now(), sala = construirSala(def, r, escena), armado = performance.now() - t0;
cam.rotation.order = 'YXZ';
sala.anotar(['Turno: Después del práctico', '12 piezas guardadas', '3 cajones cerrados', 'faltan 14']);
if (!q.has('limpio')) for (const m of def.muebles) {
  const k = MEDIDAS[m.tipo], g = new THREE.Mesh(new THREE.BoxGeometry(m.columnas * k.col, k.zocalo + m.filas * k.fila, k.fondo).translate(0, (k.zocalo + m.filas * k.fila) / 2, 0), m.tipo === 'cajonera' ? sala.estilo.madera : sala.estilo.mueble); g.position.set(m.x, 0, m.z); g.rotation.y = (m.giro * Math.PI) / 2; g.castShadow = g.receiveShadow = true; escena.add(g);
}
const carro = crearCarrito(); carro.position.set(def.carrito.x, 0, def.carrito.z); escena.add(carro);
if (q.has('rastros')) (['cinta', 'martillo', 'resina', 'ferula', 'guante', 'radiografia', 'plantilla', 'estetoscopio', 'lamina', 'probeta', 'porotos', 'dentadura', 'tarjetas', 'otoscopio', 'goniometro', 'collarin'] as TipoRastro[]).forEach((t, i) => { const o = crearRastro(t); o.position.set(-1.6 + (i % 5) * 0.8, 0, def.carrito.z - 2 + Math.floor(i / 5) * 0.6); escena.add(o); });
if (q.has('rincones')) for (const p of sala.rincones) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06), new THREE.MeshBasicMaterial({ color: '#ff00aa' })); e.position.set(p.x, p.y + 0.06, p.z); escena.add(e); }
if (q.has('cajas')) for (const c of sala.cajas) { const e = new THREE.Mesh(new THREE.BoxGeometry(c.x1 - c.x0, c.alto, c.z1 - c.z0), new THREE.MeshBasicMaterial({ color: '#ff3300', wireframe: true })); e.position.set((c.x0 + c.x1) / 2, c.alto / 2, (c.z0 + c.z1) / 2); escena.add(e); }
const post = new Post(r, escena, cam); post.alta = q.get('post') !== '0';
const tam = () => { r.setPixelRatio(1); r.setSize(innerWidth, innerHeight); post.tam(innerWidth, innerHeight, 1); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
addEventListener('resize', tam); tam();
const info = document.getElementById('i')!, botones = document.getElementById('b')!;
let h = 0;
const cuadro = (dt: number) => { h += dt; sala.paso(dt, h); post.dibujar(h, 0, 0); };
const medir = () => { r.info.autoReset = true; r.render(escena, cam); const a = { calls: r.info.render.calls, tri: r.info.render.triangles }; info.textContent = `${def.nombre}: ${a.calls} llamadas, ${Math.round(a.tri / 1000)} mil triángulos, armado en ${Math.round(armado)} ms`; return a; };
const ver = (i: number) => { const v = (VISTAS[id] ?? VISTAS.frio!)[i]; cam.position.set(v[1], v[5] ?? OJOS, v[2]); cam.rotation.set(v[4], v[3], 0); const m = medir(); cuadro(0.016); return m; };
for (const s of SALAS) { const b = document.createElement('button'); b.textContent = '▸ ' + s.nombre; b.onclick = () => { location.search = '?sala=' + s.id; }; botones.append(b); }
(VISTAS[id] ?? VISTAS.frio!).forEach((v, i) => { const b = document.createElement('button'); b.textContent = v[0]; b.onclick = () => ver(i); botones.append(b); });
const teclas = new Set<string>(); addEventListener('keydown', (e) => teclas.add(e.code)); addEventListener('keyup', (e) => teclas.delete(e.code));
r.domElement.addEventListener('pointermove', (e) => { if (e.buttons) { cam.rotation.y += e.movementX * 0.004; cam.rotation.x += e.movementY * 0.004; } });
let ant = performance.now();
r.setAnimationLoop(() => { const a = performance.now(), dt = Math.min(0.05, (a - ant) / 1000); ant = a; const f = (teclas.has('KeyW') ? 1 : 0) - (teclas.has('KeyS') ? 1 : 0), l = (teclas.has('KeyD') ? 1 : 0) - (teclas.has('KeyA') ? 1 : 0), c = Math.cos(cam.rotation.y), s = Math.sin(cam.rotation.y); cam.position.x += (l * c - f * s) * dt * 3; cam.position.z += (-l * s - f * c) * dt * 3; cuadro(dt); });
ver(+(q.get('vista') ?? 0));
/** Muchos cuadros seguidos, esperando a la placa: sirve aunque el panel esté oculto. */
const costo = (n = 60) => { const gl = r.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { cuadro(0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - t) / n; };
/** Triángulos y mallas de la sala sola, sin carrito ni marcadores. */
const peso = () => { const l: [string, number][] = []; let t = 0; sala.grupo.traverse((o) => { if (o instanceof THREE.Mesh) { const n = (o.geometry.index ?? o.geometry.attributes.position).count / 3 * (o instanceof THREE.InstancedMesh ? o.count : 1); t += n; l.push([o.name, Math.round(n)]); } }); return { mallas: l.length, triangulos: Math.round(t), mayores: l.sort((a, b) => b[1] - a[1]).slice(0, 8).join(' ') }; };
Object.assign(window, { prueba: { peso, ver, medir, costo, sala, escena, cam, r, THREE, vistas: (VISTAS[id] ?? VISTAS.frio!) } });
