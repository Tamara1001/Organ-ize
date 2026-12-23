// Página de prueba del maniquí: prueba-maniqui.html. Se arrastra para dar la vuelta, la rueda acerca y el puntero señala.
import { cargarLetras } from '../interfaz/letras';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PIEZA } from '../contenido/piezas';
import { cargarManiqui } from './maniqui';
import { OJOS } from './tipos';

await Promise.all([cargarLetras()]);
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('lienzo') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.98; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(66, 1, 0.05, 30);
escena.background = new THREE.Color('#6d5f4e');
escena.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.05).texture; escena.environmentIntensity = 0.32;
escena.add(new THREE.HemisphereLight('#ffe3c2', '#6b4a36', 0.75));
const sol = new THREE.DirectionalLight('#ffd6a2', 2.1); sol.position.set(-2.5, 4.5, 4); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -2, far: 12 }); sol.shadow.bias = -0.0004; sol.shadow.normalBias = 0.006; escena.add(sol);
const piso = new THREE.Mesh(new THREE.CircleGeometry(5, 48), new THREE.MeshStandardMaterial({ color: '#8d7355', roughness: 0.8 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; escena.add(piso);

const t0 = performance.now(), m = await cargarManiqui(), carga = performance.now() - t0; escena.add(m.grupo);
const ray = new THREE.Raycaster(), nombre = document.getElementById('nombre')!, datos = document.getElementById('datos')!, panel = document.getElementById('panel')!;
let az = 0, dist = 1.8, ojo = OJOS, mira = 0.95;
const poner = () => { cam.position.set(Math.sin(az) * dist, ojo, Math.cos(az) * dist); cam.lookAt(0, mira, 0); cam.updateMatrixWorld(); };
const tam = () => { r.setPixelRatio(1); r.setSize(innerWidth, innerHeight); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); };
addEventListener('resize', tam); tam();
const elegir = (id: string | null, d = 0) => { m.resaltar(id); nombre.textContent = id ? `${PIEZA.get(id)!.nombre} (${id})${d ? ` a ${d.toFixed(2)} m` : ''}` : ''; };
r.domElement.addEventListener('pointermove', (e) => {
  if (e.buttons) { az -= e.movementX * 0.006; mira = Math.min(1.8, Math.max(0, mira + e.movementY * 0.003)); poner(); return; }
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2), cam);
  const q = m.apuntar(ray); elegir(q?.id ?? null, q?.d);
});
r.domElement.addEventListener('wheel', (e) => { dist = Math.min(4, Math.max(0.5, dist + e.deltaY * 0.001)); poner(); });
/** giro en grados (0: de frente; 90: su izquierda), distancia, altura a la que se mira y alto de ojos */
const ver = (grados: number, d = 1.8, my = 0.95, o = OJOS, id: string | null = null) => { az = (grados * Math.PI) / 180; dist = d; mira = my; ojo = o; poner(); elegir(id); for (let i = 0; i < 40; i++) { const t = performance.now(); while (performance.now() - t < 12); r.render(escena, cam); } };
const VISTAS: [string, number, number, number][] = [['Frente', 0, 2, 0.9], ['Su izquierda', 90, 2, 0.9], ['Atrás', 180, 2, 0.9], ['Su derecha', 270, 2, 0.9], ['Torso', 12, 0.9, 1.2], ['Cabeza', 40, 0.8, 1.6]];
for (const [n, ...v] of VISTAS) { const b = document.createElement('button'); b.textContent = n; b.onclick = () => ver(...v); panel.append(b); }
ver(0, 2, 0.9);
r.setAnimationLoop(() => r.render(escena, cam));
r.info.autoReset = true; r.render(escena, cam);
datos.textContent = `${r.info.render.calls} llamadas, ${r.info.render.triangles} triángulos (con sombras), carga ${carga.toFixed(0)} ms`;

/** Desde ojos a 1,62 m, a 0,8, 1,2 y 2 m y cada 15°: ¿se llega a cada pieza apuntándole a su propia superficie? */
function alcance(ruido = 0) {
  const cuerpo = m.grupo.children.find((o) => o instanceof THREE.Mesh && o.geometry.getAttribute('pieza')) as THREE.Mesh, pos = cuerpo.geometry.getAttribute('position'), pz = cuerpo.geometry.getAttribute('pieza');
  const puntos = new Map<number, THREE.Vector3[]>(), todos = new Map<number, number[]>();
  for (let i = 0; i < pz.count; i++) { const k = Math.round(pz.getX(i)); if (k < 254) { if (!todos.has(k)) todos.set(k, []); todos.get(k)!.push(i); } }
  for (const [k, l] of todos) puntos.set(k, Array.from({ length: 150 }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, l[Math.floor(((i + 0.5) / 150) * l.length)])));
  const ids = [...PIEZA.keys()], o = new THREE.Vector3(), f: Record<string, unknown>[] = []; let n = 0, ms = 0, peor = 0;
  for (const [k, l] of puntos) {
    const zonas = { frente: 0, costado: 0, atras: 0 }; let mejor = 0, donde = '';
    for (let g = -180; g < 180; g += 15) for (const d of [0.8, 1.2, 2]) {
      o.set(Math.sin((g * Math.PI) / 180) * d, OJOS, Math.cos((g * Math.PI) / 180) * d); let bien = 0;
      for (const p of l) {
        ray.ray.origin.copy(o); ray.ray.direction.copy(p).sub(o).normalize(); if (ruido) ray.ray.direction.add(new THREE.Vector3().randomDirection().multiplyScalar(ruido)).normalize();
        const t = performance.now(), q = m.apuntar(ray), e = performance.now() - t; n++; ms += e; peor = Math.max(peor, e); if (q?.id === ids[k]) bien++;
      }
      const v = Math.round((bien / l.length) * 100), z = Math.abs(g) <= 60 ? 'frente' : Math.abs(g) < 120 ? 'costado' : 'atras'; zonas[z] = Math.max(zonas[z], v); if (v > mejor) { mejor = v; donde = `${g}° a ${d} m`; }
    }
    f.push({ id: ids[k], ...zonas, donde });
  }
  return { piezas: f.length, filas: f.map((x) => Object.values(x).join(' ')), promedioMs: ms / n, peorMs: peor, rayos: n };
}
Object.assign(window, { prueba: { ver, alcance, m, escena, cam, r, THREE, elegir } });
