import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { DefCajon } from '../contenido/niveles';
import { acomodar } from '../reglas/acomodar';
import type { Pieza } from './pieza';
import { rotulo } from './texturas';
import { Resorte } from './util';

export const ANCHO = 13.4, PROF = 2.6, FRENTE = -1.62, ALTO = 0.98;
const PISO = 0.4, PARED = 0.09, FIELTROS = ['#a8483c', '#c08a35', '#4f7d63', '#4a6a94', '#865580', '#6d7a3c'];

export interface Maderas { cajon: THREE.Material; mueble: THREE.Material; bronce: THREE.Material }

/** Caja con UV en unidades del mundo, para que la veta tenga siempre el mismo tamaño. */
export function tabla(w: number, h: number, d: number, m: THREE.Material, r = 0.03, vetaZ = false): THREE.Mesh {
  const g = r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, o = Math.random();
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i));
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    let u: number, v: number;
    if (ny > nx && ny > nz) [u, v] = vetaZ ? [z, x] : [x, z]; else if (nz > nx) [u, v] = [x, y]; else [u, v] = [z, y];
    uv.setXY(i, u / 5 + o, v / 2.5 + o * 3);
  }
  const k = new THREE.Mesh(g, m);
  k.castShadow = k.receiveShadow = true;
  return k;
}

const giraz = (g: THREE.BufferGeometry) => g.rotateX(Math.PI / 2);
/** Tirador de bronce: un escudo calado, dos rosetas y el asa que cuelga, con una cuenta en el medio. `fijo` va al frente del cajón y `asa` gira desde sus rosetas. */
export function tirador(m: THREE.Material, r: number): { fijo: THREE.Mesh[]; asa: THREE.Group } {
  const w = r * 1.52, h = r * 0.42, s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(-w * 0.98, h * 0.75, -w * 0.72, h * 0.72); s.quadraticCurveTo(-w * 0.5, h * 0.35, -w * 0.3, h * 0.62); s.quadraticCurveTo(-w * 0.12, h * 0.72, 0, h * 1.35); s.quadraticCurveTo(w * 0.12, h * 0.72, w * 0.3, h * 0.62); s.quadraticCurveTo(w * 0.5, h * 0.35, w * 0.72, h * 0.72); s.quadraticCurveTo(w * 0.98, h * 0.75, w, 0);
  s.quadraticCurveTo(w * 0.98, -h * 0.75, w * 0.72, -h * 0.72); s.quadraticCurveTo(w * 0.5, -h * 0.35, w * 0.3, -h * 0.62); s.quadraticCurveTo(w * 0.12, -h * 0.72, 0, -h * 1.1); s.quadraticCurveTo(-w * 0.12, -h * 0.72, -w * 0.3, -h * 0.62); s.quadraticCurveTo(-w * 0.5, -h * 0.35, -w * 0.72, -h * 0.72); s.quadraticCurveTo(-w * 0.98, -h * 0.75, -w, 0);
  const de = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; return k; }, torno = (...p: [number, number][]) => giraz(new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a * r, b * r)), 22));
  const fijo = [de(new THREE.ExtrudeGeometry(s, { depth: r * 0.05, bevelEnabled: true, bevelSize: r * 0.05, bevelThickness: r * 0.05, bevelSegments: 3, curveSegments: 10 }))];
  for (const k of [-1, 1]) fijo.push(de(torno([0.3, 0], [0.3, 0.09], [0.22, 0.13], [0.12, 0.17], [0.11, 0.3], [0.19, 0.36], [0.2, 0.46], [0.13, 0.54], [0, 0.56]), k * r, 0, r * 0.06));
  const V = (x: number, y: number, z = 0) => new THREE.Vector3(x * r, y * r, z * r), asa = new THREE.Group();
  asa.add(de(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-1, 0), V(-1.1, -0.28, 0.04), V(-0.98, -0.62, 0.08), V(-0.62, -0.82, 0.1), V(-0.25, -0.86, 0.1), V(0.25, -0.86, 0.1), V(0.62, -0.82, 0.1), V(0.98, -0.62, 0.08), V(1.1, -0.28, 0.04), V(1, 0)]), 40, r * 0.105, 10)));
  const cuenta = new THREE.LatheGeometry(([[0.1, -0.42], [0.17, -0.38], [0.17, -0.31], [0.12, -0.27], [0.2, -0.1], [0.22, 0], [0.2, 0.1], [0.12, 0.27], [0.17, 0.31], [0.17, 0.38], [0.1, 0.42]] as [number, number][]).map(([a, b]) => new THREE.Vector2(a * r, b * r)), 18).rotateZ(Math.PI / 2); asa.add(de(cuenta, 0, -0.86 * r, 0.1 * r));
  return { fijo, asa };
}

export class Cajon {
  readonly grupo = new THREE.Group();
  readonly apertura = new Resorte(0, 95, 17);
  readonly brincoY = new Resorte(0, 300, 14);
  estado: 'abierto' | 'revisando' | 'cerrado' = 'abierto';
  piezas: Pieza[] = [];
  errores = 0;
  resalte = 0;
  private fieltro: THREE.MeshStandardMaterial;
  private tirador: THREE.Group;
  private placa: THREE.MeshStandardMaterial;
  private sello: THREE.Group;
  private selloS = new Resorte(0, 320, 15);
  private zAnt = 0;
  encima = false;
  frenteEncima = false;

  constructor(readonly i: number, readonly def: DefCajon, readonly x: number, readonly ancho: number, m: Maderas) {
    const w = ancho, h = 0.72, g = this.grupo;
    this.fieltro = new THREE.MeshStandardMaterial({ color: FIELTROS[i % FIELTROS.length], roughness: 1 });
    const fondo = tabla(w - 0.1, 0.08, PROF, this.fieltro, 0); fondo.position.y = PISO - 0.04;
    const izq = tabla(PARED, h - 0.12, PROF, m.cajon, 0.02), der = izq.clone(), atras = tabla(w - 0.1, h - 0.12, PARED, m.cajon, 0.02);
    izq.position.set(-w / 2 + 0.09, h / 2, 0); der.position.set(w / 2 - 0.09, h / 2, 0); atras.position.set(0, h / 2, -PROF / 2 + PARED / 2);
    const frente = tabla(w, h + 0.16, 0.16, m.cajon, 0.05); frente.position.set(0, h / 2 + 0.05, PROF / 2 + 0.04);
    const aw = Math.min(w - 0.5, 2.3);
    this.placa = new THREE.MeshStandardMaterial({ map: rotulo(def.rotulo, aw), roughness: 0.85, emissive: '#ffd98a', emissiveIntensity: 0 });
    const marco = tabla(aw + 0.12, 0.5, 0.05, m.bronce, 0.02); marco.position.set(0, h / 2 + 0.17, PROF / 2 + 0.13);
    const papel = new THREE.Mesh(new THREE.PlaneGeometry(aw, 0.39), this.placa); papel.position.set(0, h / 2 + 0.17, PROF / 2 + 0.161);
    const ti = tirador(m.bronce, 0.17); this.tirador = ti.asa; this.tirador.position.set(0, 0.21, PROF / 2 + 0.19); for (const q of ti.fijo) { q.position.y += 0.21; q.position.z += PROF / 2 + 0.12; g.add(q); }
    // sello verde que aparece al completar
    this.sello = new THREE.Group();
    const disco = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 28), new THREE.MeshPhysicalMaterial({ color: '#4f8a4b', roughness: 0.3, clearcoat: 1 }));
    disco.rotation.x = Math.PI / 2;
    const tilde = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.09, 0.01, 0), new THREE.Vector3(-0.025, -0.06, 0), new THREE.Vector3(0.1, 0.08, 0)], false, 'catmullrom', 0.05), 14, 0.019, 6), new THREE.MeshStandardMaterial({ color: '#fff8e6' }));
    tilde.position.z = 0.03;
    this.sello.add(disco, tilde); this.sello.position.set(w / 2 - 0.24, 0.26, PROF / 2 + 0.16); this.sello.scale.setScalar(0);
    g.add(fondo, izq, der, atras, frente, marco, papel, this.tirador, this.sello);
    g.position.set(x, 0, this.z);
    this.zAnt = this.z;
  }
  get z() { return FRENTE - PROF / 2 + this.apertura.x * (PROF + 0.06); }
  contiene(x: number, z: number) { return Math.abs(x - this.x) < this.ancho / 2 && z > this.z - PROF / 2 - 0.5 && z < this.z + PROF / 2 + 0.1; }

  /** Reparte lugares. `previa` es la pieza que se está por soltar: las demás le hacen espacio. */
  acomodar(previa?: Pieza): number {
    const todas = previa && !this.piezas.includes(previa) ? [...this.piezas, previa] : this.piezas;
    const l = acomodar(todas.map((p) => ({ w: p.tam.x, d: p.tam.z })), this.ancho - 0.3, PROF - 0.24);
    let mia = 1;
    todas.forEach((p, k) => {
      if (p === previa) { mia = l[k].s; p.meta.set(this.x + l[k].x, 1.1, this.z + l[k].z); return; }
      p.meta.set(this.x + l[k].x, PISO + 0.02 + this.brincoY.x, this.z + l[k].z);
      p.escala.obj = l[k].s;
    });
    return mia;
  }
  paso(dt: number) {
    this.apertura.paso(dt); this.brincoY.paso(dt); this.selloS.paso(dt);
    if (this.apertura.x < 0) { this.apertura.x = 0; this.apertura.v *= -0.18; }
    // el contenido viaja con el cajón
    const dz = this.z - this.zAnt; this.zAnt = this.z;
    for (const p of this.piezas) if (p.estado === 'cajon') { p.p.z += dz; p.meta.z += dz; }
  }
  dibujar(dt: number, hora: number, invitar: boolean) {
    this.grupo.position.set(this.x, this.brincoY.x, this.z);
    const o = this.encima ? 0.5 : this.resalte > 0 ? 0.45 + 0.35 * Math.sin(hora * 7) : 0;
    this.resalte = Math.max(0, this.resalte - dt);
    this.fieltro.emissive.copy(this.fieltro.color); this.fieltro.emissiveIntensity += (o - this.fieltro.emissiveIntensity) * Math.min(1, dt * 14);
    const l = this.frenteEncima ? 0.22 : this.resalte > 0 ? 0.25 : invitar ? 0.08 + 0.07 * Math.sin(hora * 4 + this.i) : 0;
    this.placa.emissiveIntensity += (l - this.placa.emissiveIntensity) * Math.min(1, dt * 14);
    this.tirador.rotation.x = -(this.frenteEncima ? 0.5 : invitar ? 0.25 + 0.25 * Math.sin(hora * 6 + this.i) : 0);
    this.sello.scale.setScalar(Math.max(0, this.selloS.x));
  }
  sellar() { this.selloS.obj = 1; this.selloS.v = 14; }
  soltarRecursos() {
    this.grupo.removeFromParent();
    this.grupo.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    this.placa.map?.dispose(); this.placa.dispose(); this.fieltro.dispose();
  }
}

/** Reparte el ancho del mueble; los cajones que esperan más piezas son apenas más anchos. */
export function armarCajones(defs: DefCajon[], esperadas: number[], m: Maderas): Cajon[] {
  const util = Math.min(ANCHO - 0.5, defs.length * 4.3), pesos = esperadas.map((n) => 1 + 0.11 * Math.min(n, 5)), total = pesos.reduce((a, b) => a + b, 0);
  let x = -util / 2;
  return defs.map((d, i) => {
    const w = (pesos[i] / total) * util, c = new Cajon(i, d, x + w / 2, w - 0.12, m);
    x += w;
    return c;
  });
}
/** Cuerpo del mueble, con un hueco oscuro para cada cajón. */
export function armarMueble(cs: Cajon[], m: Maderas): THREE.Group {
  const g = new THREE.Group(), z = FRENTE - PROF / 2 - 0.06, d = PROF + 0.3;
  const tapa = tabla(ANCHO + 0.3, 0.16, d + 0.24, m.mueble, 0.05); tapa.position.set(0, ALTO, z);
  const base = tabla(ANCHO, 0.07, d, m.mueble, 0); base.position.set(0, 0.02, z);
  const fondo = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO, ALTO), new THREE.MeshBasicMaterial({ color: '#1c120c' })); fondo.position.set(0, ALTO / 2, z - d / 2 + 0.05);
  g.add(tapa, base, fondo);
  const izq = cs[0].x - cs[0].ancho / 2 - 0.06, der = cs[cs.length - 1].x + cs[cs.length - 1].ancho / 2 + 0.06;
  // laterales macizos si hay pocos cajones
  for (const [a, b] of [[-ANCHO / 2, izq], [der, ANCHO / 2]]) { const t = tabla(Math.max(0.1, b - a), ALTO - 0.06, d, m.mueble, 0.02); t.position.set((a + b) / 2, ALTO / 2, z); g.add(t); }
  for (let i = 0; i < cs.length - 1; i++) { const t = tabla(0.1, ALTO - 0.06, d, m.mueble, 0); t.position.set(cs[i].x + cs[i].ancho / 2 + 0.06, ALTO / 2, z); g.add(t); }
  return g;
}
