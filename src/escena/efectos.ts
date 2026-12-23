import * as THREE from 'three';
import { azar } from './util';
import { marca, mota } from './texturas';

interface Papel { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; w: THREE.Vector3; vida: number; s: number }
interface Polvo { p: THREE.Vector3; v: THREE.Vector3; vida: number; total: number; s: number }
interface Marca { m: THREE.Sprite; t: number }

const COLORES = ['#e8554a', '#f3c262', '#7fae5a', '#6f8bc4', '#f2a7a2', '#fff3cf'];
const NP = 260, ND = 160, NM = 130;

export class Efectos {
  readonly grupo = new THREE.Group();
  private papeles: Papel[] = [];
  private polvos: Polvo[] = [];
  private marcas: Marca[] = [];
  private malla: THREE.InstancedMesh;
  private puntos: THREE.Points;
  private motas: THREE.Points;
  private tex = { bien: marca('bien'), mal: marca('mal') };
  private o = new THREE.Object3D();
  private ip = 0;
  private id = 0;
  trauma = 0;

  constructor() {
    const g = new THREE.PlaneGeometry(0.13, 0.19);
    this.malla = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), NP);
    this.malla.frustumCulled = false;
    const c = new THREE.Color();
    for (let i = 0; i < NP; i++) { this.malla.setColorAt(i, c.set(COLORES[i % COLORES.length])); this.o.scale.setScalar(0); this.o.updateMatrix(); this.malla.setMatrixAt(i, this.o.matrix); }
    this.malla.visible = false;

    const t = mota();
    const gd = new THREE.BufferGeometry();
    gd.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ND * 3).fill(-99), 3));
    gd.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(ND * 2), 2));
    this.puntos = new THREE.Points(gd, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uT: { value: t }, uC: { value: new THREE.Color('#f3dfba') } },
      vertexShader: 'attribute vec2 aS; varying float vA; void main(){ vA=aS.y; vec4 m=modelViewMatrix*vec4(position,1.); gl_PointSize=aS.x*900./-m.z; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform sampler2D uT; uniform vec3 uC; varying float vA; void main(){ gl_FragColor=vec4(uC, texture2D(uT,gl_PointCoord).a*vA); }',
    }));
    this.puntos.frustumCulled = false;

    const gm = new THREE.BufferGeometry(), pm = new Float32Array(NM * 3), am = new Float32Array(NM);
    for (let i = 0; i < NM; i++) { pm.set([azar(-8, 6), azar(0.5, 6), azar(-4.5, 4)], i * 3); am[i] = Math.random() * 100; }
    gm.setAttribute('position', new THREE.BufferAttribute(pm, 3)); gm.setAttribute('aF', new THREE.BufferAttribute(am, 1));
    this.motas = new THREE.Points(gm, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: t }, uH: { value: 0 } },
      vertexShader: 'attribute float aF; uniform float uH; varying float vA; void main(){ vec3 p=position; float t=uH*.12+aF; p+=vec3(sin(t*1.3+aF)*.7, sin(t)*.6, cos(t*.9+aF*2.)*.6); vA=(.35+.3*sin(t*3.))*smoothstep(7.,-6.,p.x); vec4 m=modelViewMatrix*vec4(p,1.); gl_PointSize=38./-m.z; gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform sampler2D uT; varying float vA; void main(){ gl_FragColor=vec4(vec3(1.,.86,.6)*vA, texture2D(uT,gl_PointCoord).a*vA); }',
    }));
    this.motas.frustumCulled = false;
    this.grupo.add(this.malla, this.puntos, this.motas);
  }
  polvo(p: THREE.Vector3, n: number, fuerza = 1) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + azar(-0.3, 0.3), r = azar(0.5, 1.5) * fuerza, t = azar(0.35, 0.75);
      this.polvos[this.id++ % ND] = { p: p.clone().add(new THREE.Vector3(Math.cos(a) * 0.15, 0.05, Math.sin(a) * 0.15)), v: new THREE.Vector3(Math.cos(a) * r, azar(0.2, 0.8) * fuerza, Math.sin(a) * r), vida: t, total: t, s: azar(0.12, 0.3) };
    }
  }
  papelitos(p: THREE.Vector3, n: number, fuerza = 1) {
    for (let i = 0; i < n; i++) this.papeles[this.ip++ % NP] = {
      p: p.clone().add(new THREE.Vector3(azar(-0.4, 0.4), 0, azar(-0.3, 0.3))), v: new THREE.Vector3(azar(-3, 3), azar(4, 9), azar(-1.5, 3)).multiplyScalar(fuerza),
      r: new THREE.Euler(azar(0, 6), azar(0, 6), azar(0, 6)), w: new THREE.Vector3(azar(-9, 9), azar(-9, 9), azar(-9, 9)), vida: azar(2, 3.6), s: azar(0.6, 1.15),
    };
  }
  marcar(p: THREE.Vector3, tipo: 'bien' | 'mal') {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex[tipo], depthTest: false, transparent: true }));
    m.position.copy(p); m.renderOrder = 10; m.scale.setScalar(0);
    this.grupo.add(m); this.marcas.push({ m, t: 0 });
  }
  sacudir(x: number) { this.trauma = Math.min(1, this.trauma + x); }

  paso(dt: number, hora: number) {
    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    (this.motas.material as THREE.ShaderMaterial).uniforms.uH.value = hora;
    let vivos = false;
    this.papeles.forEach((q, i) => {
      if (q.vida <= -1) return;
      vivos = true;
      q.vida -= dt;
      q.v.y -= 9 * dt; q.v.multiplyScalar(Math.exp(-dt * 1.7));
      q.v.x += Math.sin(hora * 5 + i) * dt * 2.5;
      q.p.addScaledVector(q.v, dt);
      if (q.p.y < 0.03) { q.p.y = 0.03; q.v.set(0, 0, 0); q.r.x = -Math.PI / 2; q.r.y = 0; } else { q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; q.r.z += q.w.z * dt; }
      this.o.position.copy(q.p); this.o.rotation.copy(q.r); this.o.scale.setScalar(q.s * Math.min(1, Math.max(0, q.vida * 2.5))); this.o.updateMatrix();
      this.malla.setMatrixAt(i, this.o.matrix);
      if (q.vida <= 0) q.vida = -1;
    });
    this.malla.visible = vivos; this.malla.instanceMatrix.needsUpdate = vivos;
    const P = this.puntos.geometry.attributes.position as THREE.BufferAttribute, S = this.puntos.geometry.attributes.aS as THREE.BufferAttribute;
    this.polvos.forEach((q, i) => {
      if (q.vida <= 0) { S.setXY(i, 0, 0); return; }
      q.vida -= dt; q.v.multiplyScalar(Math.exp(-dt * 4)); q.p.addScaledVector(q.v, dt);
      const t = Math.max(0, q.vida / q.total);
      P.setXYZ(i, q.p.x, q.p.y, q.p.z); S.setXY(i, q.s * (1.7 - t), t * 0.42);
    });
    P.needsUpdate = S.needsUpdate = true;
    this.marcas = this.marcas.filter((q) => {
      q.t += dt;
      const e = q.t < 0.16 ? (q.t / 0.16) * 1.25 : 1.25 - Math.min(1, (q.t - 0.16) / 0.1) * 0.25;
      q.m.scale.setScalar(0.62 * e); q.m.position.y += dt * 0.55;
      q.m.material.opacity = Math.min(1, Math.max(0, (0.95 - q.t) * 4));
      if (q.t < 0.95) return true;
      this.grupo.remove(q.m); q.m.material.dispose();
      return false;
    });
  }
}
