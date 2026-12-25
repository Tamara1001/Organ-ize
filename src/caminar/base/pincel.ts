// Carteles que se tocan: un lienzo sobre un plano, con sus zonas. Se vuelve a dibujar solo cuando cambia lo que muestra.
import * as THREE from 'three';
import { ambientar, type Ambiente } from '../salas/taller';
import type { AccionBase, EstadoBase } from './tipos';

export type X = CanvasRenderingContext2D;
export const ROJO = '#b5202d', CHAPA = '#a3222b', CREMA = '#fdf8e8', TINTA = '#2f2a28', TINTA2 = '#5b4c41', TIZA = '#f3f0e2', TIZA2 = 'rgba(243,240,226,.8)', AMARILLA = '#ffd867', PIZARRA = '#23463c';
const LETRA = 'Archivo, sans-serif';

// ---------- letra ----------
interface OpTexto { max?: number; peso?: number; color?: string; al?: CanvasTextAlign }
/** Una línea centrada en `py`, más chica si no entra. */
export function escribir(x: X, t: string, px: number, py: number, tam: number, o: OpTexto = {}) {
  x.textBaseline = 'middle'; x.textAlign = o.al ?? 'left'; x.fillStyle = o.color ?? TINTA; x.font = `${o.peso ?? 400} ${tam}px ${LETRA}`;
  const w = x.measureText(t).width, k = o.max && w > o.max ? o.max / w : 1; if (k < 1) x.font = `${o.peso ?? 400} ${tam * k}px ${LETRA}`;
  x.fillText(t, px, py); return w * k;
}
/** Varias líneas que nunca pasan de `lineas`. `py` es el medio del bloque o, con `arriba`, el medio del primer renglón. Devuelve el alto. */
export function parrafo(x: X, t: string, px: number, py: number, tam: number, max: number, lineas: number, o: OpTexto & { arriba?: boolean } = {}): number {
  let ls: string[] = [], s = tam;
  for (;; s *= 0.96) {
    x.font = `${o.peso ?? 400} ${s}px ${LETRA}`; ls = ['']; let ancha = 0;
    for (const p of t.split(' ')) { const u = ls[ls.length - 1], v = u ? u + ' ' + p : p; if (u && x.measureText(v).width > max) ls.push(p); else ls[ls.length - 1] = v; ancha = Math.max(ancha, x.measureText(ls[ls.length - 1]).width); }
    if ((ls.length <= lineas && ancha <= max) || s < tam * 0.5) break;
  }
  const alto = s * 1.24, y0 = o.arriba ? py : py - (alto * (ls.length - 1)) / 2; ls.forEach((l, i) => escribir(x, l, px, y0 + i * alto, s, { ...o, max })); return alto * ls.length;
}
export function redondo(x: X, a: number, b: number, w: number, h: number, r: number) { x.beginPath(); x.roundRect(a, b, w, h, r); }
/** Trazo a mano alrededor de algo: dos vueltas que no coinciden. */
export function rodear(x: X, a: number, b: number, w: number, h: number, color: string, g: number) {
  x.strokeStyle = color; x.lineCap = x.lineJoin = 'round';
  for (const [d, k, r] of [[0, 1, 0.24], [g * 0.7, 0.62, 0.3]] as const) { x.lineWidth = g * k; x.save(); x.translate(a + w / 2, b + h / 2); x.rotate(d ? 0.004 : -0.003); redondo(x, -w / 2 - d, -h / 2 + d * 0.6, w + d * 1.4, h - d * 0.5, Math.min(w, h) * r); x.stroke(); x.restore(); }
}
export function candado(x: X, cx: number, cy: number, s: number, color: string) {
  x.strokeStyle = x.fillStyle = color; x.lineWidth = s * 0.13; x.beginPath(); x.arc(cx, cy - s * 0.12, s * 0.24, Math.PI, 0); x.lineTo(cx + s * 0.24, cy + s * 0.08); x.moveTo(cx - s * 0.24, cy - s * 0.12); x.lineTo(cx - s * 0.24, cy + s * 0.08); x.stroke();
  redondo(x, cx - s * 0.4, cy + s * 0.02, s * 0.8, s * 0.5, s * 0.08); x.fill();
}
export function tilde(x: X, cx: number, cy: number, s: number, color: string, g = s * 0.16) { x.strokeStyle = color; x.lineWidth = g; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(cx - s * 0.36, cy + s * 0.02); x.lineTo(cx - s * 0.09, cy + s * 0.29); x.lineTo(cx + s * 0.4, cy - s * 0.28); x.stroke(); }

// ---------- fondos ----------
/** Hoja de cuaderno cuadriculada, apenas marcada para que no pelee con el texto. */
export function hoja(x: X, W: number, H: number, paso = 40, color = '#fdf8ea') {
  x.fillStyle = color; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(95,140,190,.17)'; x.lineWidth = 1.6; x.beginPath(); for (let v = paso; v < H; v += paso) { x.moveTo(0, v); x.lineTo(W, v); } for (let u = paso; u < W; u += paso) { x.moveTo(u, 0); x.lineTo(u, H); } x.stroke();
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(110,75,30,.07)'); g.addColorStop(0.08, 'rgba(110,75,30,0)'); g.addColorStop(0.94, 'rgba(110,75,30,0)'); g.addColorStop(1, 'rgba(110,75,30,.10)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
}
/** Chapa roja enlozada, la de los carteles de cada zona. */
export function chapa(x: X, W: number, H: number) {
  x.fillStyle = CHAPA; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(40,0,0,.16)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = CREMA; x.lineWidth = H * 0.022; redondo(x, H * 0.07, H * 0.07, W - H * 0.14, H * 0.86, H * 0.07); x.stroke();
}
/** Chapa clara: para lo que está a la espalda y no tiene que llamar la atención. */
export function suave(x: X, W: number, H: number) { x.fillStyle = '#e4d6b8'; x.fillRect(0, 0, W, H); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(90,60,20,.14)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(90,64,40,.55)'; x.lineWidth = H * 0.022; redondo(x, H * 0.08, H * 0.08, W - H * 0.16, H * 0.84, H * 0.07); x.stroke(); }
let grano: HTMLCanvasElement | null = null;
export function pizarra(x: X, W: number, H: number) {
  x.fillStyle = PIZARRA; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(255,255,255,.04)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.save(); x.translate((i * 397) % W, (i * 241) % H); x.rotate(i); x.scale(W * 0.2, W * 0.045); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); }
}
/** El poro del pizarrón, por encima de lo escrito. */
export function poro(x: X, W: number, H: number) {
  if (!grano) { grano = document.createElement('canvas'); grano.width = grano.height = 256; const z = grano.getContext('2d')!; for (let i = 0; i < 2600; i++) { z.fillStyle = `rgba(35,70,60,${Math.random() * 0.38})`; z.fillRect(Math.random() * 256, Math.random() * 256, 2.2, 1.6); } }
  x.fillStyle = x.createPattern(grano, 'repeat')!; x.fillRect(0, 0, W, H);
}
/** Una opción para elegir. En el pizarrón lo elegido va con tiza amarilla; en papel, con birome roja. */
export function opcion(x: X, t: string, a: number, b: number, w: number, h: number, tam: number, si: boolean, tiza: boolean) {
  redondo(x, a, b, w, h, h * 0.2); x.fillStyle = tiza ? (si ? 'rgba(255,216,103,.17)' : 'rgba(243,240,226,.05)') : si ? '#fbe3dc' : 'rgba(255,255,255,.75)'; x.fill();
  if (si) rodear(x, a, b, w, h, tiza ? AMARILLA : ROJO, h * 0.075); else { x.strokeStyle = tiza ? 'rgba(243,240,226,.36)' : 'rgba(70,55,45,.38)'; x.lineWidth = h * 0.028; redondo(x, a, b, w, h, h * 0.2); x.stroke(); }
  escribir(x, t, a + w / 2, b + h * 0.53, tam, { al: 'center', peso: 700, max: w - h * 0.3, color: tiza ? (si ? AMARILLA : TIZA) : si ? ROJO : TINTA });
}

// ---------- el cartel ----------
/** Medidas en puntos del lienzo. */
export interface Zona { x: number; y: number; w: number; h: number; accion: AccionBase; titulo: string; detalle?: string; puede: boolean }
export interface DefTablero {
  /** En metros. */ w: number; h: number;
  /** Puntos por metro. */ k: number;
  tiza?: boolean; alcance?: number;
  /** De qué depende el dibujo: si no cambia, no se rehace. */
  clave(e: EstadoBase): string;
  pintar(x: X, W: number, H: number, e: EstadoBase): Zona[];
}
const UNO = new THREE.PlaneGeometry(1, 1), NADA = new THREE.MeshBasicMaterial({ visible: false });
export class Tablero {
  readonly malla: THREE.Mesh; zonas: Zona[] = [];
  private x: X; private tex: THREE.CanvasTexture; private marcos: THREE.Mesh[] = []; private antes = '';
  constructor(readonly def: DefTablero, amb: Ambiente, aniso: number) {
    const c = document.createElement('canvas'); c.width = Math.round(def.w * def.k); c.height = Math.round(def.h * def.k); this.x = c.getContext('2d')!;
    this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = aniso;
    this.malla = new THREE.Mesh(new THREE.PlaneGeometry(def.w, def.h), ambientar(new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.93, envMapIntensity: 0.5 }), amb)); this.malla.receiveShadow = true;
  }
  /** Devuelve si hubo que rehacerlo. */
  dibujar(e: EstadoBase, forzar = false): boolean {
    const k = this.def.clave(e); if (k === this.antes && !forzar) return false;
    this.antes = k; const { x } = this, c = x.canvas; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.setLineDash([]);
    this.zonas = this.def.pintar(x, c.width, c.height, e); this.tex.needsUpdate = true; this.zonas.forEach((_, i) => this.marco(i)); return true;
  }
  en(uv: THREE.Vector2): number { const a = uv.x * this.x.canvas.width, b = (1 - uv.y) * this.x.canvas.height; return this.zonas.findIndex((z) => a >= z.x && a <= z.x + z.w && b >= z.y && b <= z.y + z.h); }
  /** Marquito invisible sobre la zona, para el contorno y para saber dónde está. */
  marco(i: number): THREE.Mesh {
    const z = this.zonas[i], k = this.def.k, m = (this.marcos[i] ??= new THREE.Mesh(UNO, NADA)); if (!m.parent) { m.matrixAutoUpdate = false; this.malla.add(m); }
    m.position.set((z.x + z.w / 2) / k - this.def.w / 2, this.def.h / 2 - (z.y + z.h / 2) / k, 0.003); m.scale.set(z.w / k, z.h / k, 1); m.updateMatrix(); m.updateMatrixWorld(true); return m;
  }
  soltar() { this.tex.dispose(); this.malla.geometry.dispose(); (this.malla.material as THREE.Material).dispose(); }
}

/** Marco de luz que se apoya sobre lo señalado, sin tener que redibujar el cartel. */
export class Marco {
  readonly malla: THREE.Mesh; private u = { uTam: { value: new THREE.Vector2(1, 1) }, uColor: { value: new THREE.Color(ROJO) }, uA: { value: 0 }, uLleno: { value: 0.1 } };
  constructor() {
    this.malla = new THREE.Mesh(UNO, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec2 uTam; uniform vec3 uColor; uniform float uA,uLleno; varying vec2 vUv;
        void main(){ vec2 p=(vUv-.5)*uTam, q=abs(p)-uTam*.5+.026; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.022, px=fwidth(d);
          float a=max(1.-smoothstep(.0045,.0045+px,abs(d+.004)),(1.-smoothstep(0.,px,d))*uLleno); gl_FragColor=vec4(uColor,a*uA);
          #include <colorspace_fragment>
        }` })); this.malla.renderOrder = 5; this.malla.visible = false; this.malla.matrixAutoUpdate = false;
  }
  private m = new THREE.Matrix4();
  /** `sobre` es un plano de 1 por 1 escalado: el marquito de una zona. */
  apoyar(sobre: THREE.Object3D, margen = 0.012, z = 0.004) {
    const e = sobre.scale; this.u.uTam.value.set(e.x + margen * 2, e.y + margen * 2);
    this.m.makeScale((e.x + margen * 2) / e.x, (e.y + margen * 2) / e.y, 1).setPosition(0, 0, z); this.malla.matrix.multiplyMatrices(sobre.matrixWorld, this.m); this.malla.matrixWorldNeedsUpdate = true;
  }
  color(c: string, lleno = 0.1) { this.u.uColor.value.set(c); this.u.uLleno.value = lleno; }
  set alfa(a: number) { this.u.uA.value = a; this.malla.visible = a > 0.01; }
  get alfa() { return this.u.uA.value; }
  soltar() { (this.malla.material as THREE.Material).dispose(); }
}
