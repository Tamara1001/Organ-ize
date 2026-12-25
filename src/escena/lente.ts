// Efectos que miran la escena ya dibujada y su profundidad: el reflejo del piso y el fondo desenfocado.
import * as THREE from 'three';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { Pasada, VISTA, mirarCon, vista } from './lienzo';

/** Una pasada del posproceso con la profundidad de la escena a mano. */
class Lente<U extends Record<string, THREE.IUniform>> extends Pass {
  readonly p; readonly u;
  constructor(private c: THREE.PerspectiveCamera, z: THREE.Texture, u: U, codigo: string) {
    super(); this.p = new Pasada({ ...vista(), tDiffuse: { value: null as THREE.Texture | null }, tZ: { value: z }, uPx: { value: new THREE.Vector2() }, ...u }, `uniform sampler2D tDiffuse,tZ; uniform vec2 uPx; varying vec2 vUv; ${VISTA}
      float hondo(vec2 q){ return metros(textureLod(tZ,q,0.).x); } float ruido(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      ${codigo}`); this.u = this.p.u as typeof this.p.u & U;
  }
  override setSize(w: number, h: number) { this.p.u.uPx.value.set(1 / w, 1 / h); }
  override render(r: THREE.WebGLRenderer, a: THREE.WebGLRenderTarget, de: THREE.WebGLRenderTarget) { mirarCon(this.p.u, this.c); this.p.u.tDiffuse.value = de.texture; this.p.dibujar(r, this.renderToScreen ? null : a); }
  override dispose() { this.p.soltar(); }
}
/** El piso (y = 0) refleja lo que tiene encima: la sala se dibuja otra vez, a media resolución, vista desde abajo del piso. */
export class Reflejo extends Lente<{ tR: { value: THREE.Texture }; tH: { value: THREE.Texture }; uK: { value: number }; uM: { value: THREE.Matrix4 }; uE: { value: THREE.Matrix4 } }> {
  private rt: THREE.WebGLRenderTarget; private espejo = new THREE.PerspectiveCamera();
  constructor(private e: THREE.Scene, private ojo: THREE.PerspectiveCamera, z: THREE.Texture) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
    super(ojo, z, { tR: { value: rt.texture }, tH: { value: rt.depthTexture! }, uK: { value: 0 }, uM: { value: ojo.matrixWorld }, uE: { value: new THREE.Matrix4() } }, `uniform sampler2D tR,tH; uniform float uK; uniform mat4 uM,uE;
      void main(){ vec4 base=texture2D(tDiffuse,vUv); gl_FragColor=base; float z=hondo(vUv); if(z>uCerca.y*.9) return; vec4 w=uM*vec4(lugar(vUv,z),1.); if(abs(w.y)>.004+z*.0008) return;
        vec3 I=normalize(w.xyz-uM[3].xyz); float cosa=clamp(-I.y,0.,1.), F=uK*(.07+.93*pow(1.-cosa,3.2)); vec4 q=uE*vec4(w.x,0.,w.z,1.); vec2 s=q.xy/q.w;
        // cuanto mas lejos del piso esta lo reflejado, mas borroso
        float lejos=0., g=ruido(gl_FragCoord.xy)*6.283; for(int i=0;i<4;i++) lejos+=min(metros(textureLod(tH,s+vec2(cos(g+float(i)*1.571),sin(g+float(i)*1.571))*.004,0.).x)-z,4.)*.25;
        float r=.0012+.05*clamp(lejos,0.,3.)/(z+max(lejos,0.)); vec3 c=vec3(0.); for(int i=0;i<14;i++){ float h=g+float(i)*2.4; c+=min(textureLod(tR,s+vec2(cos(h)*uPx.x/uPx.y,sin(h)*1.6)*r*sqrt((float(i)+.5)/14.),0.).rgb,vec3(4.)); }
        gl_FragColor.rgb=mix(base.rgb,c/14.,F); }`); this.rt = rt; this.espejo.matrixAutoUpdate = this.espejo.matrixWorldAutoUpdate = false;
  }
  override setSize(w: number, h: number) { super.setSize(w, h); this.rt.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
  override render(r: THREE.WebGLRenderer, a: THREE.WebGLRenderTarget, de: THREE.WebGLRenderTarget) {
    const { ojo, espejo: c, e } = this, s = r.shadowMap, sola = s.autoUpdate, limpia = r.autoClear, m = c.matrixWorld.copy(ojo.matrixWorld).elements;
    // se da vuelta en y, y también el eje vertical de la cámara: así las caras siguen mirando para el mismo lado
    m[1] *= -1; m[9] *= -1; m[13] *= -1; m[4] *= -1; m[6] *= -1; c.matrixWorldInverse.copy(c.matrixWorld).invert(); c.projectionMatrix.copy(ojo.projectionMatrix); c.projectionMatrixInverse.copy(ojo.projectionMatrixInverse); c.near = ojo.near; c.far = ojo.far;
    this.u.uE.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // sin lo que cuelga de la cámara (las manos) ni lo que flota
    const fuera: THREE.Object3D[] = []; e.traverseVisible((o) => { if (o === ojo || o.userData.flota) { fuera.push(o); } }); for (const o of fuera) o.visible = false;
    s.autoUpdate = e.matrixWorldAutoUpdate = false; r.autoClear = true; r.setRenderTarget(this.rt); r.render(e, c); s.autoUpdate = sola; e.matrixWorldAutoUpdate = true; r.autoClear = limpia; for (const o of fuera) o.visible = true;
    super.render(r, a, de);
  }
  override dispose() { super.dispose(); this.rt.depthTexture?.dispose(); this.rt.dispose(); }
}
/** Desenfoca lo que está detrás de la pieza que se mira de cerca. `uF`: cuánto, de 0 a 1. */
export const enfoque = (c: THREE.PerspectiveCamera, z: THREE.Texture) => new Lente(c, z, { uF: { value: 0 } }, `uniform float uF;
  void main(){ float cerca=uCerca.y; for(int i=0;i<24;i++){ float a=float(i)*2.4, r=.17*sqrt((float(i)+.5)/24.); cerca=min(cerca,hondo(vec2(.5)+vec2(cos(a)*uPx.x/uPx.y,sin(a))*r)); }
    float A=.009*uF, y=smoothstep(cerca*1.5,cerca*3.2,hondo(vUv)); vec3 s=texture2D(tDiffuse,vUv).rgb; if(y*A<uPx.y*.4){ gl_FragColor=vec4(s,1.); return; } float w=1., g=ruido(gl_FragCoord.xy)*6.283;
    for(int i=0;i<40;i++){ float a=g+float(i)*2.4; vec2 q=vUv+vec2(cos(a)*uPx.x/uPx.y,sin(a))*A*y*sqrt((float(i)+.5)/40.); float p=smoothstep(cerca*1.5,cerca*2.2,hondo(q)); s+=min(textureLod(tDiffuse,q,0.).rgb,vec3(6.))*p; w+=p; }
    gl_FragColor=vec4(s/w,1.); }`);
