// Lo que comparten la oclusión, el contorno y la lente: una pasada a pantalla completa y una escena prestada.
import * as THREE from 'three';

const TRI = new THREE.BufferGeometry(); TRI.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); TRI.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
const OJO = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
/** Cuentas que usan todos para pasar de la profundidad guardada a metros y de ahí a la posición vista por la cámara. */
export const VISTA = `uniform vec2 uCerca,uTan;
  float metros(float d){ return uCerca.x*uCerca.y/(uCerca.y-d*(uCerca.y-uCerca.x)); }
  vec3 lugar(vec2 uv,float z){ return vec3((uv*2.-1.)*uTan*z,-z); }`;
export const vista = () => ({ uCerca: { value: new THREE.Vector2() }, uTan: { value: new THREE.Vector2() } });
export function mirarCon(u: ReturnType<typeof vista>, c: THREE.PerspectiveCamera) { u.uCerca.value.set(c.near, c.far); u.uTan.value.set(1 / c.projectionMatrix.elements[0], 1 / c.projectionMatrix.elements[5]); }

/** Un sombreador que se aplica a toda la pantalla. */
export class Pasada<U extends Record<string, THREE.IUniform>> {
  readonly m: THREE.ShaderMaterial; readonly malla: THREE.Mesh;
  constructor(readonly u: U, fragmentShader: string, extra: THREE.ShaderMaterialParameters = {}) {
    this.m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...extra });
    this.malla = new THREE.Mesh(TRI, this.m); this.malla.frustumCulled = false; this.malla.raycast = () => {};
  }
  /** Dibuja sin borrar lo que haya en el destino. */
  dibujar(r: THREE.WebGLRenderer, a: THREE.WebGLRenderTarget | null) { const c = r.autoClear; r.autoClear = false; r.setRenderTarget(a); r.render(this.malla, OJO); r.autoClear = c; }
  soltar() { this.m.dispose(); }
}

/** Escena que toma prestados objetos de otra para dibujarlos con un solo material, sin fondo, niebla ni sombras nuevas. */
export class Prestada {
  private e = new THREE.Scene(); private fuera: [THREE.Object3D, number][] = []; private color = new THREE.Color();
  constructor(m: THREE.Material) { this.e.overrideMaterial = m; this.e.matrixWorldAutoUpdate = false; }
  /** `sirve` decide qué mallas entran; lo que no, se saltea sin perder a sus hijos. */
  dibujar(r: THREE.WebGLRenderer, c: THREE.Camera, a: THREE.WebGLRenderTarget, l: THREE.Object3D[], sirve: (o: THREE.Object3D, m: THREE.Material | undefined) => boolean, fondo = '#000000', alfa = 0) {
    const f = this.fuera, s = r.shadowMap, pedida = s.needsUpdate, sola = s.autoUpdate, limpia = r.autoClear, a0 = r.getClearAlpha(); r.getClearColor(this.color);
    for (const q of l) q.traverseVisible((o) => { const m = (o as THREE.Mesh).material; if (m && !sirve(o, Array.isArray(m) ? m[0] : m)) { f.push([o, o.layers.mask]); o.layers.mask = 0; } });
    // las sombras pedidas se dibujan con la escena de verdad, no con esta
    s.needsUpdate = s.autoUpdate = false; this.e.children = l; r.setRenderTarget(a); r.setClearColor(fondo, alfa); r.autoClear = true;
    try { r.render(this.e, c); } finally {
      this.e.children = []; for (const [o, k] of f) o.layers.mask = k; f.length = 0;
      s.needsUpdate = pedida; s.autoUpdate = sola; r.setClearColor(this.color, a0); r.autoClear = limpia;
    }
  }
}
