// La presentación de cada turno: tres tomas cortas de la sala mientras cae el desorden, y termina en los ojos de quien juega.
import * as THREE from 'three';
import { OJOS, type DefSala } from './tipos';

type Pose = { p: [number, number, number]; m: [number, number, number] };
export interface Toma { dur: number; de: Pose; a: Pose; /** Lo que se lee: un renglón chico y uno grande. */ texto?: [string, string] }
export function tomas(s: DefSala): Toma[] {
  const w = s.ancho / 2, f = s.fondo / 2, hub = s.apoyos.find((a) => a.hub)!, y = Math.min(s.alto - 0.75, 3.5), ini = f - 1.15;
  return [
    { dur: 2.7, de: { p: [2.6, y, f - 0.9], m: [-1.8, 0.7, -0.6] }, a: { p: [-1.6, y - 0.3, f - 1.5], m: [1.2, 0.7, -0.8] } },
    { dur: 2.2, de: { p: [-w * 0.42, 1.75, hub.z + 2.7], m: [-w * 0.5, 1, -f] }, a: { p: [w * 0.3, 1.75, hub.z + 2.7], m: [w * 0.4, 1, -f] } },
    { dur: 1.9, de: { p: [0.5, 1.9, hub.z + 2.1], m: [0.1, 0.95, hub.z] }, a: { p: [0, OJOS, ini], m: [0, OJOS - 0.35, ini - 4.4] } },
  ];
}
const suave = (t: number) => t * t * (3 - 2 * t), p = new THREE.Vector3(), q = new THREE.Vector3(), mira = new THREE.Vector3();
export class Cine {
  private t = 0;
  readonly largo: number;
  constructor(private lista: Toma[]) { this.largo = lista.reduce((a, x) => a + x.dur, 0); }
  /** En qué toma va. */
  get toma(): Toma { let t = Math.min(this.t, this.largo - 1e-4), k = 0; while (t >= this.lista[k].dur && k < this.lista.length - 1) t -= this.lista[k++].dur; return this.lista[k]; }
  get listo() { return this.t >= this.largo; }
  paso(dt: number) { this.t += dt; }
  poner(cam: THREE.PerspectiveCamera) {
    let t = Math.min(this.t, this.largo - 1e-4), k = 0; while (t >= this.lista[k].dur && k < this.lista.length - 1) t -= this.lista[k++].dur;
    const x = this.lista[k], e = k === this.lista.length - 1 ? suave(t / x.dur) : t / x.dur;
    cam.position.copy(p.set(...x.de.p).lerp(q.set(...x.a.p), e));
    mira.set(...x.de.m).lerp(q.set(...x.a.m), e); cam.up.set(0, 1, 0); cam.rotation.order = 'YXZ'; cam.lookAt(mira);
  }
}
