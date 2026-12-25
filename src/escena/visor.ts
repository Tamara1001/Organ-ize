// El maniquí del menú: está parado sobre el mueble y, al elegirlo, viene adelante para girarlo y mirarlo pieza por pieza.
import * as THREE from 'three';
import type { Maniqui } from '../caminar/maniqui';
import { PIEZA } from '../contenido/piezas';
import { Resorte, clamp, giroCorto, suave } from './util';

const TAM = 1.58, MEDIO = 0.9;
interface Dato { id: string; c: THREE.Vector3; radio: number; giro: number }
export class VisorManiqui {
  /** Las piezas, de la cabeza a los pies. */
  piezas: Dato[] = [];
  private m?: Maniqui;
  private cerca = 0; private quiere = 0;
  private entra = new Resorte(0, 170, 15);
  private giro = new Resorte(0, 60, 13);
  private zoom = new Resorte(1, 70, 15);
  private mira = { x: new Resorte(0, 70, 15), y: new Resorte(MEDIO, 70, 15), z: new Resorte(0, 70, 15) };
  /** `sitio` es su lugar en el mueble: ahí vive mientras no se lo mira. */
  constructor(private sitio: THREE.Object3D, private escena: THREE.Scene) {}
  async cargar() {
    const { cargarManiqui } = await import('../caminar/maniqui'); this.m = await cargarManiqui();
    this.m.grupo.scale.setScalar(0.001); this.sitio.add(this.m.grupo); this.medir();
  }
  get listo() { return !!this.m; }
  get abierto() { return this.quiere === 1; }

  /** Dónde está cada pieza y desde qué lado se la ve mejor. El maniquí deja marcado el tramo de la que resalta, y de ahí sale. */
  private medir() {
    const m = this.m!, f = m.grupo.children.find((o) => o.renderOrder === 1) as THREE.Mesh, p = f.geometry.attributes.position, I = f.geometry.index!, v = new THREE.Vector3(), l: Dato[] = [];
    for (const id of PIEZA.keys()) {
      f.geometry.setDrawRange(0, 0); m.resaltar(id); const { start, count } = f.geometry.drawRange; if (!count || count === Infinity) continue;
      // de las que vienen de a dos se mira la del lado abierto
      const lado = [new THREE.Box3(), new THREE.Box3()]; for (let i = start; i < start + count; i++) { v.fromBufferAttribute(p, I.getX(i)); lado[v.x < 0 ? 0 : 1].expandByPoint(v); }
      const par = !lado[0].isEmpty() && !lado[1].isEmpty() && lado[1].min.x - lado[0].max.x > 0.012, b = par || lado[0].isEmpty() ? lado[1] : lado[1].isEmpty() ? lado[0] : lado[0].union(lado[1]);
      l.push({ id, c: b.getCenter(new THREE.Vector3()), radio: b.getSize(v).length() / 2, giro: NaN });
    }
    m.resaltar(null); f.visible = false; this.piezas = l.sort((a, b) => b.c.y - a.c.y);
  }
  /** Prueba la vuelta entera y se queda con el lado más de frente desde donde la pieza no está tapada. */
  private ladoDe(d: Dato): number {
    if (!Number.isNaN(d.giro)) return d.giro;
    const m = this.m!, r = new THREE.Raycaster(), o = new THREE.Vector3(), c = new THREE.Vector3(), dir = new THREE.Vector3(), g = m.grupo, antes = g.matrixWorld.clone(); let mejor = -1;
    for (const a of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, 2, -2, 2.6, -2.6, Math.PI]) {
      dir.set(-Math.sin(a), 0, -Math.cos(a)); let n = 0;
      for (const [x, y] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) { c.copy(d.c); c.x += Math.cos(a) * x * d.radio * 0.6; c.z -= Math.sin(a) * x * d.radio * 0.6; c.y += y * d.radio * 0.8; g.localToWorld(c); o.copy(d.c).addScaledVector(dir, -2); o.y = d.c.y; g.localToWorld(o); r.set(o, c.sub(o).normalize()); if (m.apuntar(r)?.id === d.id) n++; }
      const nota = n - Math.abs(a) * 0.55; if (n && nota > mejor) { mejor = nota; d.giro = -a; }
    }
    if (Number.isNaN(d.giro)) d.giro = d.c.z < -0.05 ? Math.PI : 0; g.matrixWorld.copy(antes); return d.giro;
  }

  entrar() { if (!this.m) return; this.quiere = 1; this.suelto(); this.giro.fijar(giroCorto(this.giro.x)); this.giro.obj = -0.3; }
  salir() { this.quiere = 0; this.resaltar(null); this.zoom.obj = 1; this.giro.x = giroCorto(this.giro.x); this.giro.obj = 0; this.centrar(); }
  private centrar() { this.mira.x.obj = 0; this.mira.y.obj = MEDIO; this.mira.z.obj = 0; }
  private suelto() { this.zoom.obj = 1; this.centrar(); }
  apuntar(ray: THREE.Raycaster): string | null { return this.m && this.cerca > 0.9 ? this.m.apuntar(ray)?.id ?? null : null; }
  resaltar(id: string | null) { this.m?.resaltar(id); }
  /** Lleva la vista hasta una pieza. */
  enfocar(id: string) {
    const d = this.piezas.find((p) => p.id === id); if (!d) return;
    this.giro.obj = this.giro.x + giroCorto(this.ladoDe(d) - this.giro.x); this.zoom.obj = clamp(0.62 / (d.radio + 0.12), 1.15, 2.7);
    this.mira.x.obj = d.c.x; this.mira.y.obj = d.c.y; this.mira.z.obj = d.c.z; this.resaltar(id);
  }
  /** Arrastre en píxeles; `alto` es el de la ventana. */
  arrastrar(dx: number, dy: number, alto: number) { this.giro.x += dx * 0.009; this.giro.fijar(this.giro.x); this.mira.y.obj = clamp(this.mira.y.obj + ((dy / alto) * 2.4) / this.zoom.x, ...this.alcance()); }
  acercar(s: number) { this.zoom.obj = clamp(this.zoom.obj * (s > 0 ? 0.87 : 1.15), 1, 3); this.mira.y.obj = clamp(this.mira.y.obj, ...this.alcance()); if (this.zoom.obj < 1.05) this.centrar(); }
  subir(s: number) { this.mira.y.obj = clamp(this.mira.y.obj + (s * 0.12) / this.zoom.x, ...this.alcance()); }
  private alcance(): [number, number] { const m = 0.87 * (1 - 1 / Math.max(1, this.zoom.obj)) + 0.02; return [MEDIO - m, MEDIO + m]; }

  private static q = new THREE.Quaternion(); private static y = new THREE.Vector3(0, 1, 0);
  paso(dt: number, cam: THREE.PerspectiveCamera, quieto: boolean) {
    const m = this.m; if (!m) return;
    this.entra.obj = 1; this.entra.paso(dt); this.cerca = clamp(this.cerca + (this.quiere ? dt / 0.62 : -dt / 0.5), 0, 1);
    for (const r of [this.giro, this.zoom, this.mira.x, this.mira.y, this.mira.z]) r.paso(dt);
    const g = m.grupo, t = suave(this.cerca), dentro = g.parent === this.sitio;
    if (t === 0) { if (!dentro) this.sitio.add(g); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(TAM * Math.max(0.001, this.entra.x)); return; }
    if (dentro) this.escena.add(g);
    // en su lugar del mueble
    const p0 = this.sitio.getWorldPosition(new THREE.Vector3()), q0 = this.sitio.getWorldQuaternion(new THREE.Quaternion());
    // adelante de la cámara, con el punto que se mira en el centro
    const z = this.zoom.x, k = clamp((z - 1) / 0.5, 0, 1), d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), q1 = cam.quaternion.clone().multiply(VisorManiqui.q.setFromAxisAngle(VisorManiqui.y, this.giro.x));
    const largo = Math.max(1, 1.2 / cam.aspect), f = new THREE.Vector3(this.mira.x.x * k, this.mira.y.x, this.mira.z.x * k).multiplyScalar(TAM).applyQuaternion(q1), p1 = cam.position.clone().addScaledVector(d, ((6.1 / z) * largo) / (Math.tan((cam.fov * Math.PI) / 360) / 0.3134)).sub(f);
    p1.addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), (0.24 / z) * largo);
    g.position.lerpVectors(p0, p1, t); g.quaternion.slerpQuaternions(q0, q1, t); g.position.y += Math.sin(t * Math.PI) * 0.35 * (quieto ? 0 : 1); g.scale.setScalar(TAM);
  }
}
