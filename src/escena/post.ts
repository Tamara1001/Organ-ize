import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Contorno, type Apuntado, type TipoContorno } from './contorno';
import { conEfectos, conPreajuste, Turnos, type OpcionesImagen } from './imagen';
import { enfoque, Reflejo } from './lente';
import { Oclusion } from './oclusion';

/** La escena, con su oclusión si está pedida. Guarda la profundidad solo cuando alguien la va a mirar. */
class Escena extends RenderPass {
  oclusion: Oclusion | null = null; honda = false;
  override render(...a: Parameters<RenderPass['render']>) { const de = a[2]; this.oclusion?.antes(); de.resolveDepthBuffer = this.honda; super.render(...a); de.resolveDepthBuffer = false; this.oclusion?.despues(); }
}
/** Brillo suave, desenfoque de miniatura en los bordes, viñeta y grano. Lo demás (oclusión, reflejos, enfoque) se crea al pedirlo. */
export class Post {
  /** En falso dibuja derecho a la pantalla, sin tocar lo configurado. */
  alta = true;
  private o = conPreajuste('web');
  private comp: EffectComposer; private de: THREE.WebGLRenderTarget; private a: THREE.WebGLRenderTarget;
  private esc: Escena; private luz: UnrealBloomPass; private fin: ShaderPass;
  private piso?: Reflejo; private lente?: ReturnType<typeof enfoque>;
  private borde: Contorno; private foco = 0; private antes = 0; private px = [4, 4]; private turnos = new Turnos(); private listo = true; private vez = 0; private espera = Promise.resolve();
  /** `medida`: cuántas unidades de la escena son un metro. Caminando, 1; en la mesa, donde una mano mide 1, el valor de siempre. */
  constructor(private r: THREE.WebGLRenderer, private e: THREE.Scene, private c: THREE.PerspectiveCamera, private medida = 4.5) {
    this.comp = new EffectComposer(r, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
    this.a = this.comp.renderTarget1; this.de = this.comp.renderTarget2; this.de.depthTexture = new THREE.DepthTexture(4, 4);
    // en el segundo lienzo solo hay pasadas a pantalla completa: ni bordes que suavizar ni profundidad
    this.a.samples = 0; this.a.depthBuffer = false;
    this.comp.addPass((this.esc = new Escena(e, c)));
    this.comp.addPass((this.luz = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.13, 0.6, 1.05)));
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
    this.comp.addPass(this.fin); this.borde = new Contorno(r, c, medida);
  }
  /** Cambia los efectos en el momento. Lo que se apaga se suelta. Va después de `sala.calidad(o)`, que mueve las luces.
   * La promesa avisa cuándo se puede volver a dibujar: recién ahí conviene cambiar el tamaño del lienzo, que lo borra. */
  configurar(o: OpcionesImagen): Promise<void> {
    const antes = this.o, { comp, esc, c } = this, z = this.de.depthTexture!; this.o = { ...o };
    if (o.oclusion !== antes.oclusion) { esc.oclusion?.soltar(); esc.oclusion = o.oclusion ? new Oclusion(this.r, this.e, c, 0.42 * this.medida, o.oclusion > 1) : null; esc.oclusion?.tam(this.px[0], this.px[1]); }
    if (!!o.reflejos !== !!this.piso) { if (this.piso) { comp.removePass(this.piso); this.piso.dispose(); this.piso = undefined; } else { this.piso = new Reflejo(this.e, c, z); comp.insertPass(this.piso, 1); } }
    if (!!o.enfoque !== !!this.lente) { if (this.lente) { comp.removePass(this.lente); this.lente.dispose(); this.lente = undefined; } else { this.lente = enfoque(c, z); comp.insertPass(this.lente, comp.passes.indexOf(this.luz)); } }
    // prender una sombra o pasar a dibujar directo obliga a preparar de nuevo los materiales: mientras tanto queda el último cuadro
    if (o.lamparas !== antes.lamparas || conEfectos(o) !== conEfectos(antes)) { const n = ++this.vez; this.listo = false; this.espera = this.compilar().catch(() => {}).then(() => { if (n === this.vez) this.listo = true; }); }
    this.luz.enabled = o.resplandor > 0; this.luz.strength = o.resplandor > 1 ? 0.24 : 0.13; this.luz.radius = o.resplandor > 1 ? 0.75 : 0.6; this.luz.threshold = o.resplandor > 1 ? 0.98 : 1.05; this.fin.enabled = !!o.acabado; return this.espera;
  }
  /** Marca lo que se apunta. Con la lista vacía el borde se va solo y no cuesta nada. */
  contorno(objetos: readonly Apuntado[], tipo: TipoContorno = 'normal') { this.borde.poner(objetos, tipo); }
  tam(w: number, h: number, pr: number) {
    this.comp.setPixelRatio(pr); this.comp.setSize(w, h);
    this.fin.uniforms.uPx.value.set(1 / w, 1 / h); this.px = [Math.max(1, Math.floor(w * pr)), Math.max(1, Math.floor(h * pr))]; this.esc.oclusion?.tam(this.px[0], this.px[1]); this.borde.tam(this.px[0], this.px[1]);
  }
  private get efectos() { return this.alta && conEfectos(this.o); }
  /** Prepara los materiales para donde se van a dibujar de verdad: la pantalla y el posproceso piden versiones distintas. */
  async compilar(cam: THREE.Camera = this.c) {
    const antes = this.r.getRenderTarget(); if (this.efectos) this.r.setRenderTarget(this.de);
    const listo = this.r.compileAsync(this.e, cam); this.r.setRenderTarget(antes); await listo;
  }
  dibujar(t: number, foco: number, mini: number) {
    if (!this.listo) return; this.turnos.paso(this.r, this.e);
    const ya = performance.now(), dt = Math.min(0.1, (ya - this.antes) / 1000), borde = this.borde.activo; this.antes = ya;
    if (!this.efectos) { this.r.render(this.e, this.c); if (borde) this.borde.dibujar(null); return; }
    this.foco += (foco - this.foco) * (1 - Math.exp(-dt * 9)); if (Math.abs(foco - this.foco) < 0.004) this.foco = foco;
    // solo las salas dicen cuánto refleja su piso: en la mesa no hay
    if (this.piso) { const k = this.e.children.find((q) => q.userData.lustre)?.userData.lustre as number | undefined; this.piso.enabled = !!k; this.piso.u.uK.value = k ?? 0; }
    if (this.lente) { this.lente.enabled = this.foco > 0.01; this.lente.u.uF.value = Math.min(1, this.foco * 1.4); }
    this.esc.honda = borde || !!this.piso?.enabled || !!this.lente?.enabled; this.comp.readBuffer = this.de; this.comp.writeBuffer = this.a;
    this.fin.uniforms.uT.value = t; this.fin.uniforms.uFoco.value = foco; this.fin.uniforms.uMini.value = mini;
    this.comp.render(); if (borde) this.borde.dibujar(this.de.depthTexture);
  }
}
