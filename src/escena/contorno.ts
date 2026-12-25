// El borde de lo que se está apuntando. Se dibuja la silueta de esos objetos aparte y el borde sale de agrandarla:
// queda parejo con cualquier forma o material, y anda igual con o sin posproceso.
import * as THREE from 'three';
import { Pasada, Prestada, VISTA, mirarCon, vista } from './lienzo';

/** Un objeto entero, o una sola parte de un mueble dibujado por lotes. */
export type Apuntado = THREE.Object3D | { lote: THREE.BatchedMesh; i: number };
export type TipoContorno = 'normal' | 'accion';
const DURA = 100, v = new THREE.Vector3(), esfera = new THREE.Sphere(), matriz = new THREE.Matrix4();
/** Lo que no hace a la silueta: carteles, chispas, halos y brillos sumados. */
const silueta = (o: THREE.Object3D, m: THREE.Material | undefined) => !!m && m.depthTest && m.depthFunc === THREE.LessEqualDepth && m.blending !== THREE.AdditiveBlending && !(o instanceof THREE.Sprite || o instanceof THREE.Points || o instanceof THREE.Line);
const COLORES = { normal: ['#fff6e0', '#a3182a'], accion: ['#ffe27a', '#a3182a'] } as const;

export class Contorno {
  private lista: readonly Apuntado[] = []; private fuerza = 0; private hacia = 0; private antes = 0;
  private mapa: THREE.WebGLRenderTarget | null = null; private prestada: Prestada | null = null; private borde; private W = 4; private H = 4;
  private moldes: THREE.Mesh[] = []; private tapa = new THREE.MeshBasicMaterial();
  constructor(private r: THREE.WebGLRenderer, private c: THREE.PerspectiveCamera, medida: number) {
    const u = { ...vista(), tM: { value: null as THREE.Texture | null }, tZ: { value: null as THREE.Texture | null }, uPx: { value: new THREE.Vector2() }, uAncho: { value: 3 }, uA: { value: 0 }, uMed: { value: medida }, uDerecho: { value: false }, uCaja: { value: new THREE.Vector4(-1, -1, 1, 1) }, uC: { value: new THREE.Color() }, uF: { value: new THREE.Color() } };
    this.borde = new Pasada(u, `uniform sampler2D tM,tZ; uniform vec2 uPx; uniform float uAncho,uA,uMed; uniform bool uDerecho; uniform vec3 uC,uF; uniform vec4 uCaja; ${VISTA}
      // fuera de la caja quedan siluetas de lo que se apuntaba antes: esas no cuentan
      vec2 M(vec2 q){ vec2 p=q*2.-1., t=step(uCaja.xy,p)*step(p,uCaja.zw); return texture2D(tM,q).xy*t.x*t.y; }
      void main(){ vec2 uv=gl_FragCoord.xy*uPx, a=M(uv); float todo=a.x, crema=a.x, cerca=a.x>.04?a.y/a.x:0.;
        for(int i=0;i<16;i++){ float g=float(i)*.39269908; vec2 d=vec2(cos(g),sin(g))*uPx*uAncho, p=M(uv+d), q=M(uv+d*.52); todo=max(todo,max(p.x,q.x)); crema=max(crema,q.x); if(p.x>.04) cerca=max(cerca,p.y/p.x); if(q.x>.04) cerca=max(cerca,q.y/q.x); }
        float f=todo*(1.-a.x)*uA; if(f<.004) discard;
        // se acerca un poco: el piso donde apoya el objeto queda delante de su base y taparia el borde
        float z=1./cerca, n=z/uMed; z=max(z-uMed*(.03+.004*n*n),uCerca.x*1.01);
        if(uDerecho) gl_FragDepth=clamp((uCerca.y-uCerca.x*uCerca.y/z)/(uCerca.y-uCerca.x),0.,1.); else { gl_FragDepth=0.; if(metros(texture2D(tZ,uv).x)<z) discard; }
        gl_FragColor=vec4(mix(uF,uC,crema),f); }`,
    { transparent: true, blending: THREE.NormalBlending, depthTest: true, vertexShader: 'uniform vec4 uCaja; void main(){ gl_Position=vec4(mix(uCaja.xy,uCaja.zw,uv),0.,1.); }' });
    this.borde.malla.geometry = new THREE.PlaneGeometry(1, 1);
  }
  tam(w: number, h: number) { this.W = w; this.H = h; this.mapa?.setSize(w, h); this.borde.u.uPx.value.set(1 / w, 1 / h); this.borde.u.uAncho.value = Math.max(2.4, (3.4 * h) / 1080); }
  /** Lista vacía: se apaga. Se puede llamar en cada cuadro con lo mismo. */
  poner(l: readonly Apuntado[], tipo: TipoContorno) {
    const [c, f] = COLORES[tipo]; if (l.length) { this.borde.u.uC.value.set(c).convertLinearToSRGB(); this.borde.u.uF.value.set(f).convertLinearToSRGB(); }
    this.hacia = l.length ? 1 : 0; if (!l.length) return; const a = this.lista, igual = (p: Apuntado, q: Apuntado) => p === q || ('lote' in p && 'lote' in q && p.lote === q.lote && p.i === q.i);
    if (l.length !== a.length || l.some((q, i) => !igual(q, a[i]))) { this.lista = l.slice(); this.fuerza = Math.min(this.fuerza, 0.35); }
  }
  /** Avanza la aparición y dice si hay algo para dibujar. */
  get activo() {
    const t = performance.now(), d = Math.min(50, t - this.antes) / DURA; this.antes = t; if (!this.lista.length) return false;
    this.fuerza = this.hacia ? Math.min(1, this.fuerza + d) : Math.max(0, this.fuerza - d); if (!this.fuerza && !this.hacia) { this.lista = []; for (const m of this.moldes) m.geometry = this.borde.malla.geometry; } return this.lista.length > 0;
  }
  private molde(i: number) { const m = (this.moldes[i] ??= new THREE.Mesh(this.borde.malla.geometry, this.tapa)); m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = true; return m; }
  private partes = new Map<string, THREE.BufferGeometry>();
  /** Un pedazo de un lote, con los mismos datos y otro tramo. */
  private parte(l: THREE.BatchedMesh, i: number) {
    const id = l.getGeometryIdAt(i), k = l.uuid + id; let g = this.partes.get(k);
    if (!g) { const de = l.geometry, q = l.getGeometryRangeAt(id)!; g = new THREE.BufferGeometry(); g.setAttribute('position', de.attributes.position); g.setIndex(de.index); g.setDrawRange(q.start, q.count); const p = de.attributes.position, b = new THREE.Box3(); for (let j = q.vertexStart; j < q.vertexStart + q.vertexCount; j++) b.expandByPoint(v.fromBufferAttribute(p, j)); g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); if (this.partes.size > 60) this.partes.clear(); this.partes.set(k, g); }
    return g;
  }
  /** Los objetos que hay que dibujar, y en `uCaja` la parte de la pantalla que ocupan. */
  private juntar(): THREE.Object3D[] {
    const { c } = this, l: THREE.Object3D[] = [], k = this.borde.u.uCaja.value, P = c.projectionMatrix.elements; let n = 0; k.set(1, 1, -1, -1);
    const suma = (g: THREE.BufferGeometry, m: THREE.Matrix4) => {
      if (!g.boundingSphere) g.computeBoundingSphere(); esfera.copy(g.boundingSphere!).applyMatrix4(m); v.copy(esfera.center).applyMatrix4(c.matrixWorldInverse); const r = esfera.radius, z = -v.z;
      if (z - r < c.near) { k.set(-1, -1, 1, 1); return; }
      for (const s of [-r, r]) for (const d of [z - r, z + r]) { const x = ((v.x + s) * P[0]) / d, y = ((v.y + s) * P[5]) / d; k.set(Math.min(k.x, x), Math.min(k.y, y), Math.max(k.z, x), Math.max(k.w, y)); }
    };
    for (const q of this.lista) {
      if ('lote' in q) { if (!q.lote.parent) continue; const m = this.molde(n++); m.geometry = this.parte(q.lote, q.i); m.matrixWorld.multiplyMatrices(q.lote.matrixWorld, q.lote.getMatrixAt(q.i, matriz)); suma(m.geometry, m.matrixWorld); l.push(m); continue; }
      let ve: THREE.Object3D | null = q; while (ve?.visible) ve = ve.parent; if (ve) continue;
      // si lo que se apunta es una caja invisible, esa caja es la silueta
      const o = q as THREE.Mesh; if (o.isMesh && !Array.isArray(o.material) && !o.material.visible) { const m = this.molde(n++); m.geometry = o.geometry; m.matrixWorld.copy(o.matrixWorld); suma(o.geometry, o.matrixWorld); l.push(m); continue; }
      q.traverseVisible((x) => { const m = x as THREE.Mesh, t = Array.isArray(m.material) ? m.material[0] : m.material; if (!m.isMesh || !t?.visible || !silueta(m, t)) return; const e = (m as THREE.InstancedMesh & THREE.BatchedMesh); if (e.isInstancedMesh || e.isBatchedMesh) { if (!e.boundingSphere) e.computeBoundingSphere(); const g = m.geometry, s = g.boundingSphere; g.boundingSphere = e.boundingSphere; suma(g, m.matrixWorld); g.boundingSphere = s; } else suma(m.geometry, m.matrixWorld); });
      l.push(q);
    }
    const mx = 16 / this.W, my = 16 / this.H; k.set(Math.max(-1, k.x - mx), Math.max(-1, k.y - my), Math.min(1, k.z + mx), Math.min(1, k.w + my)); return k.z > k.x && k.w > k.y ? l : [];
  }
  /** Sobre lo último que se dibujó en la pantalla. Sin `prof`, lo que tapa sale de la profundidad de la propia pantalla. */
  dibujar(prof: THREE.Texture | null) {
    const { r, W, H } = this, u = this.borde.u, l = this.juntar(); if (!l.length) return;
    this.mapa ??= new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, format: THREE.RGFormat, samples: 4 });
    this.prestada ??= new Prestada(new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending,
      vertexShader: 'varying float vZ;\n#include <common>\n#include <batching_pars_vertex>\n#include <morphtarget_pars_vertex>\n#include <skinning_pars_vertex>\nvoid main(){\n#include <batching_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinbase_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\nvZ=-mvPosition.z; }',
      fragmentShader: 'varying float vZ; void main(){ gl_FragColor=vec4(1.,1./vZ,0.,1.); }' }));
    const m = this.mapa, k = u.uCaja.value, x = Math.floor((k.x * 0.5 + 0.5) * W), y = Math.floor((k.y * 0.5 + 0.5) * H); m.scissorTest = true; m.scissor.set(x, y, Math.ceil((k.z * 0.5 + 0.5) * W) - x, Math.ceil((k.w * 0.5 + 0.5) * H) - y);
    this.prestada.dibujar(r, this.c, m, l, silueta); mirarCon(u, this.c); u.tM.value = m.texture; u.tZ.value = prof; u.uDerecho.value = !prof; u.uA.value = this.fuerza * this.fuerza * (3 - 2 * this.fuerza);
    this.borde.m.depthFunc = prof ? THREE.AlwaysDepth : THREE.LessEqualDepth; this.borde.dibujar(r, null);
  }
  soltar() { this.mapa?.dispose(); this.borde.soltar(); this.borde.malla.geometry.dispose(); this.tapa.dispose(); }
}
