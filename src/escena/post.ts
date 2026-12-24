import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** Brillo suave, desenfoque de miniatura en los bordes, viñeta y grano. */
export class Post {
  alta = true;
  private comp: EffectComposer;
  private fin: ShaderPass;
  constructor(private r: THREE.WebGLRenderer, private e: THREE.Scene, private c: THREE.Camera) {
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.comp.addPass(new RenderPass(e, c));
    this.comp.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.13, 0.6, 1.05));
    this.comp.addPass(new OutputPass());
    this.fin = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() }, uT: { value: 0 }, uFoco: { value: 0 }, uMini: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uT,uFoco,uMini; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        void main(){
          float b=uMini*(smoothstep(.76,1.,vUv.y)*.8+smoothstep(.13,0.,vUv.y)*.7);
          vec3 c=texture2D(tDiffuse,vUv).rgb;
          if(b>.02){ vec3 s=c; for(int i=1;i<13;i++){ float a=float(i)*2.4, r=sqrt(float(i)/12.)*b*6.; s+=texture2D(tDiffuse,vUv+vec2(cos(a),sin(a))*r*uPx).rgb; } c=s/13.; }
          vec2 q=(vUv-.5)*vec2(1.05,1.); float v=1.-smoothstep(.36,.95,length(q))*(.5+uFoco*.4);
          c*=mix(vec3(1.),vec3(1.,.9,.8),1.-v)*v;
          c=mix(c,c*c*(3.-2.*c),.16);
          c+=(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*.022;
          gl_FragColor=vec4(c,1.);
        }`,
    });
    this.comp.addPass(this.fin);
  }
  tam(w: number, h: number, pr: number) {
    this.comp.setPixelRatio(pr); this.comp.setSize(w, h);
    this.fin.uniforms.uPx.value.set(1 / w, 1 / h);
  }
  /** Prepara los materiales para donde se van a dibujar de verdad: la pantalla y el posproceso piden versiones distintas. */
  async compilar(cam = this.c) {
    const antes = this.r.getRenderTarget(); if (this.alta) this.r.setRenderTarget(this.comp.readBuffer);
    const listo = this.r.compileAsync(this.e, cam); this.r.setRenderTarget(antes); await listo;
  }
  dibujar(t: number, foco: number, mini: number) {
    if (!this.alta) { this.r.render(this.e, this.c); return; }
    this.fin.uniforms.uT.value = t; this.fin.uniforms.uFoco.value = foco; this.fin.uniforms.uMini.value = mini;
    this.comp.render();
  }
}
