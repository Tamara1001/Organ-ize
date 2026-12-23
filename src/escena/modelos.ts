import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { PIEZA } from '../contenido/piezas';

/** Las piezas izquierdas que no tienen modelo propio se espejan la primera vez que alguien las pide. */
class Modelos extends Map<string, THREE.BufferGeometry> {
  override get(id: string) {
    const ya = super.get(id); if (ya) return ya;
    const de = PIEZA.get(id)?.espejo, g = de && super.get(de); if (!g) return undefined;
    const e = g.clone(), x = e.index!;
    for (const n of ['position', 'normal']) { const a = e.getAttribute(n); for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); }
    for (let i = 0; i < x.count; i += 3) { const a = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, a); }
    e.computeBoundingBox(); e.computeBoundingSphere(); this.set(id, e); return e;
  }
}
export const MODELOS: Map<string, THREE.BufferGeometry> = new Modelos();

export async function cargarModelos(progreso: (t: number) => void) {
  const g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('./modelos/piezas.glb', (e) => progreso(e.total ? e.loaded / e.total : 0.5));
  g.scene.updateMatrixWorld(true);
  g.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    // los atributos vienen comprimidos en enteros: se pasan a decimales para poder deformarlos
    const s = o.geometry as THREE.BufferGeometry, d = new THREE.BufferGeometry();
    for (const n of ['position', 'normal', 'color']) {
      const a = s.getAttribute(n), f = new Float32Array(a.count * 3);
      for (let i = 0; i < a.count; i++) { f[i * 3] = a.getX(i); f[i * 3 + 1] = a.getY(i); f[i * 3 + 2] = a.getZ(i); }
      d.setAttribute(n, new THREE.BufferAttribute(f, 3));
    }
    d.setIndex(s.getIndex());
    d.applyMatrix4(o.matrixWorld);
    d.computeBoundingBox(); d.computeBoundingSphere();
    MODELOS.set(o.name || o.parent!.name, d);
  });
}
export function materialPieza(organo: boolean): THREE.MeshStandardMaterial {
  return organo
    ? new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 0.9 })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, envMapIntensity: 0.8 });
}
