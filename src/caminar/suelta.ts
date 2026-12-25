import * as THREE from 'three';
import type { DatosPieza } from '../contenido/piezas';
import { MODELOS, materialPieza } from '../escena/modelos';
import { Resorte } from '../escena/util';
import { ESCALA, type Lugar } from './tipos';

export type Donde = 'sala' | 'manos' | 'carrito' | 'lugar';
const borde = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { uC: { value: new THREE.Color('#fff1c4') } },
  // el borde mide lo mismo en pantalla a cualquier distancia
  vertexShader: 'void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); m.xyz+=n*clamp(-m.z*.0032,.002,.014); gl_Position=projectionMatrix*m; }',
  fragmentShader: 'uniform vec3 uC; void main(){ gl_FragColor=vec4(uC*1.1,1.); }',
});
/** El brillo de la campanita: se ve a través de todo, más fuerte en el borde. */
const eco = new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: 0 }, uT: { value: 0 } },
  vertexShader: 'uniform float uT; varying vec3 vN; varying vec3 vV; varying float vS; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vS=(modelMatrix*vec4(position,1.)).y*7.+position.x*2.; vN=normalize(normalMatrix*normal); m.xyz+=vN*clamp(-m.z*.003,.002,.02)*(1.3+.7*sin(uT*5.2)); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
  // un reflejo sube por la pieza, como una luz que la recorre
  fragmentShader: 'uniform float uA,uT; varying vec3 vN; varying vec3 vV; varying float vS; void main(){ float f=1.-abs(dot(normalize(vN),vV)), b=pow(.5+.5*sin(vS-uT*6.5),10.); vec3 c=mix(vec3(1.,.2,.02),vec3(1.,.78,.08),f*f); gl_FragColor=vec4(mix(c,vec3(1.,.95,.7),b*.75),uA*min(1.,.62+.38*f+.3*b)); }',
});
/** Qué tan fuerte brilla todo lo que está destellando, de 0 a 1, y en qué segundo de su animación va. */
export const fuerzaEco = (a: number, t: number) => { eco.uniforms.uA.value = a; eco.uniforms.uT.value = t; };
/** Cerca del ojo el sol las quemaría: en la mano van un poco más apagadas. */
const enMano = { hueso: null as THREE.Material | null, organo: null as THREE.Material | null };
const comunes = { hueso: null as THREE.Material | null, organo: null as THREE.Material | null };
const local = new THREE.Matrix4(), inv = new THREE.Matrix4(), rayo = new THREE.Ray(), caja = new THREE.Box3(), punto = new THREE.Vector3();

/** Una pieza del depósito. Muchas comparten geometría y material. */
export class Suelta {
  readonly nodo = new THREE.Group();
  readonly malla: THREE.Mesh;
  private contorno: THREE.Mesh;
  readonly tam: THREE.Vector3;
  donde: Donde = 'sala';
  lugar: Lugar | null = null;
  hueco = -1;
  /** Ya estaba guardada al empezar: se puede sacar, pero devolverla no suma. */
  deAntes = false;
  private viaje: { p0: THREE.Vector3; q0: THREE.Quaternion; s0: number; p1: THREE.Vector3; q1: THREE.Quaternion; s1: number; t: number; dur: number; arco: number; fin?: () => void } | null = null;
  private aplaste = new Resorte(0, 420, 19);
  constructor(readonly datos: DatosPieza) {
    const g = MODELOS.get(datos.id)!, o = datos.tipo === 'organo' ? 'organo' : 'hueso';
    this.malla = new THREE.Mesh(g, (comunes[o] ??= materialPieza(o === 'organo')));
    this.malla.castShadow = this.malla.receiveShadow = true;
    this.contorno = new THREE.Mesh(g, borde); this.contorno.visible = false;
    this.nodo.add(this.malla, this.contorno); this.nodo.scale.setScalar(ESCALA);
    this.tam = g.boundingBox!.getSize(new THREE.Vector3()).multiplyScalar(ESCALA);
  }
  get material(): 'hueso' | 'organo' { return this.datos.tipo; }
  get viajando() { return !!this.viaje; }
  /** En la mano no proyecta sombra y usa el material más apagado. */
  cerca(si: boolean) {
    const o = this.datos.tipo;
    if (si && !enMano[o]) { const m = materialPieza(o === 'organo'); m.color.set('#f6f2ea'); m.emissive.set(o === 'organo' ? '#120a08' : '#2b2721'); enMano[o] = m; }
    this.malla.castShadow = !si; this.malla.receiveShadow = true; this.malla.material = si ? enMano[o]! : comunes[o]!;
  }
  private halo?: THREE.Mesh;
  destellar(si: boolean) {
    if (!si) { if (this.halo) this.halo.visible = false; return; }
    if (!this.halo) { this.halo = new THREE.Mesh(this.malla.geometry, eco); this.halo.renderOrder = 18; this.nodo.add(this.halo); }
    this.halo.visible = true;
  }
  resaltar(si: boolean) { this.contorno.visible = si; }
  /** Cambia de dueño sin moverse en el mundo y vuela a su nuevo sitio (en coordenadas de `padre`). */
  irA(padre: THREE.Object3D, p1: THREE.Vector3, q1: THREE.Quaternion, s1: number, dur: number, arco: number, fin?: () => void) {
    if (this.nodo.parent !== padre) {
      this.nodo.updateWorldMatrix(true, false); padre.updateWorldMatrix(true, false);
      local.copy(this.nodo.matrixWorld).premultiply(inv.copy(padre.matrixWorld).invert()).decompose(this.nodo.position, this.nodo.quaternion, this.nodo.scale);
      padre.add(this.nodo);
    }
    this.viaje = { p0: this.nodo.position.clone(), q0: this.nodo.quaternion.clone(), s0: this.nodo.scale.x, p1, q1, s1, t: 0, dur, arco, fin };
  }
  /** Dónde está, o a dónde va si todavía vuela. */
  get destino() { return this.viaje?.p1 ?? this.nodo.position; }
  /** Corrige el destino sin reiniciar el vuelo. Si ya llegó, se desliza. */
  ajustar(p1: THREE.Vector3, q1: THREE.Quaternion, s1: number, dt: number) {
    if (this.viaje) { this.viaje.p1 = p1; this.viaje.q1 = q1; this.viaje.s1 = s1; return; }
    const k = 1 - Math.exp(-dt * 14);
    this.nodo.position.lerp(p1, k); this.nodo.quaternion.slerp(q1, k); this.nodo.scale.setScalar(this.nodo.scale.x + (s1 - this.nodo.scale.x) * k);
  }
  golpe(f: number) { this.aplaste.v += f; }
  /** Devuelve si se movió, para saber si hay que rehacer las sombras. */
  paso(dt: number): boolean {
    const v = this.viaje; let mueve = false;
    if (v) {
      mueve = true; v.t = Math.min(1, v.t + dt / v.dur);
      const e = 1 - (1 - v.t) ** 2.4;
      this.nodo.position.lerpVectors(v.p0, v.p1, e); this.nodo.position.y += Math.sin(v.t * Math.PI) * v.arco;
      this.nodo.quaternion.slerpQuaternions(v.q0, v.q1, Math.min(1, e * 1.15)); this.nodo.scale.setScalar(v.s0 + (v.s1 - v.s0) * e);
      if (v.t >= 1) { this.viaje = null; this.golpe(this.material === 'organo' ? -7 : -3); v.fin?.(); }
    }
    this.aplaste.paso(dt);
    if (Math.abs(this.aplaste.x) + Math.abs(this.aplaste.v) > 1e-3) {
      const y = Math.max(0.5, 1 + this.aplaste.x), l = 1 / Math.sqrt(y);
      this.malla.scale.set(l, y, l); this.contorno.scale.copy(this.malla.scale); mueve = true;
    }
    return mueve;
  }
  /** Distancia a la que el rayo toca la pieza, con un margen para que apuntarle a las chicas sea cómodo. */
  alcance(r: THREE.Ray, margen: number): number {
    const g = this.malla.geometry;
    inv.copy(this.malla.matrixWorld).invert(); rayo.copy(r).applyMatrix4(inv);
    const s = this.nodo.getWorldScale(punto).x;
    caja.copy(g.boundingBox!).expandByScalar(margen / s);
    const q = rayo.intersectBox(caja, punto); if (!q) return caja.containsPoint(rayo.origin) ? 0 : Infinity;
    return q.applyMatrix4(this.malla.matrixWorld).distanceTo(r.origin);
  }
  quitar() { this.nodo.removeFromParent(); }
}
