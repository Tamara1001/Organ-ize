// Oclusión ambiental: la penumbra de los rincones y de los apoyos. Se calcula antes de la escena y se aplica
// después de lo opaco y antes de lo transparente, así los vidrios, los haces y el vapor no se ensucian.
import * as THREE from 'three';
import { Pasada, Prestada, VISTA, mirarCon, vista } from './lienzo';

const solido = (o: THREE.Object3D, m: THREE.Material | undefined) => !!m && !m.transparent && m.depthWrite && m.depthTest && !(o instanceof THREE.Sprite || o instanceof THREE.Points || o instanceof THREE.Line);

export class Oclusion {
  private normales = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });
  private prestada = new Prestada(this.normales);
  private previa: THREE.WebGLRenderTarget; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget;
  private cuenta; private limpia; private velo;
  /** `radio`: hasta qué distancia, en unidades de la escena, una cosa oscurece a otra. */
  constructor(private r: THREE.WebGLRenderer, private e: THREE.Scene, private c: THREE.PerspectiveCamera, radio: number, private fina: boolean) {
    const n = THREE.NearestFilter; this.previa = new THREE.WebGLRenderTarget(4, 4, { minFilter: n, magFilter: n, depthTexture: new THREE.DepthTexture(4, 4) });
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: n, magFilter: n, depthBuffer: false }); this.a = rt(); this.b = rt();
    const z = { value: this.previa.depthTexture }, v = vista();
    this.cuenta = new Pasada({ ...v, tZ: z, tN: { value: this.previa.texture }, uAlto: { value: 1 }, uPx: { value: new THREE.Vector2() } }, `uniform sampler2D tZ,tN; uniform float uAlto; uniform vec2 uPx; varying vec2 vUv; ${VISTA}
      const float PI=3.14159265, R=${radio.toFixed(4)}; const int CORTES=${fina ? 4 : 2}, PASOS=${fina ? 6 : 4};
      float ruido(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void mira(vec2 q,vec3 P,vec3 V,float bajo,inout float h){ if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) return; vec3 d=lugar(q,metros(texture2D(tZ,q).x))-P; float l=length(d)+1e-5; h=max(h,mix(bajo,dot(d/l,V),clamp((1.-l/R)*2.2,0.,1.))); }
      void main(){
        float d=texture2D(tZ,vUv).x, z=metros(d); if(d>=1.){ gl_FragColor=vec4(1.,z,0.,1.); return; }
        vec3 P=lugar(vUv,z), V=normalize(-P), N=normalize(texture2D(tN,vUv).xyz*2.-1.); P+=N*z*.0012;
        float px=min(R*uAlto/z,.2*uAlto*uTan.y), luz=0., g=ruido(gl_FragCoord.xy), s=ruido(gl_FragCoord.yx+37.7);
        if(px<1.5){ gl_FragColor=vec4(1.,z,0.,1.); return; }
        for(int i=0;i<CORTES;i++){
          float f=(float(i)+g)*PI/float(CORTES); vec2 w=vec2(cos(f),sin(f)); vec3 D=vec3(w,0.), O=D-dot(D,V)*V, A=normalize(cross(O,V)), n=N-A*dot(N,A);
          float ln=length(n)+1e-5, a=sign(dot(O,n))*acos(clamp(dot(n,V)/ln,0.,1.)), b0=cos(a+PI*.5), b1=cos(a-PI*.5), h0=b0, h1=b1;
          for(int j=0;j<PASOS;j++){ float t=(float(j)+s)/float(PASOS); vec2 q=w*max(t*t*px,1.2+float(j))*uPx; mira(vUv+q,P,V,b0,h0); mira(vUv-q,P,V,b1,h1); }
          float x=-acos(clamp(h1,-1.,1.)), y=acos(clamp(h0,-1.,1.)); luz+=ln*(2.*cos(a)+2.*(x+y)*sin(a)-cos(2.*x-a)-cos(2.*y-a))*.25;
        }
        gl_FragColor=vec4(clamp(luz/float(CORTES),0.,1.),z,0.,1.);
      }`);
    // el ruido se borra a lo largo y a lo ancho, sin cruzar de una cosa a otra que esta mas lejos
    this.limpia = new Pasada({ tA: { value: null as THREE.Texture | null }, uPaso: { value: new THREE.Vector2() } }, `uniform sampler2D tA; uniform vec2 uPaso; varying vec2 vUv;
      void main(){ vec2 c=texture2D(tA,vUv).xy, m=texture2D(tA,vUv+uPaso).xy, n=texture2D(tA,vUv-uPaso).xy; float cae=abs(m.y-c.y)<abs(n.y-c.y)?m.y-c.y:c.y-n.y, s=c.x, w=1.;
        for(int i=1;i<5;i++) for(int k=-1;k<2;k+=2){ float o=float(i*k); vec2 q=texture2D(tA,vUv+uPaso*o).xy; float p=exp(-o*o*.09)*exp(-abs(q.y-c.y-cae*o)/(c.y*.006+.0001)); s+=q.x*p; w+=p; }
        gl_FragColor=vec4(s/w,c.y,0.,1.); }`);
    this.velo = new Pasada({ ...v, tZ: z, tA: { value: this.a.texture }, uA: { value: new THREE.Vector2() }, uTodo: { value: new THREE.Vector2() } }, `uniform sampler2D tZ,tA; uniform vec2 uA,uTodo; ${VISTA}
      void main(){ vec2 uv=gl_FragCoord.xy*uTodo; float d=texture2D(tZ,uv).x; if(d>=1.) discard; float z=metros(d); vec2 q=uv/uA-.5, i=floor(q), f=q-i; float s=0., w=1e-4*1., t=0.;
        for(int k=0;k<4;k++){ vec2 e=vec2(k&1,k>>1), g=mix(1.-f,f,e), a=texture2D(tA,(i+e+.5)*uA).xy; float p=(g.x*g.y+.001)*exp(-abs(a.y-z)/(z*.008+.0001))+1e-5; s+=a.x*p; t+=p; }
        float o=s/t; o=mix(1.,o,${fina ? '1.' : '.9'}); o*=mix(1.,o,.35); vec3 al=vec3(.42,.34,.28), k=max(vec3(o),((o*(2.0404*al-.3324)-(4.7951*al-.6417))*o+(2.7552*al+.6903))*o); gl_FragColor=vec4(k,1.); }`,
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    const k = this.velo.malla; k.name = 'oclusion'; k.renderOrder = -1e6; k.visible = false; e.add(k);
  }
  tam(w: number, h: number) {
    const f = this.fina ? 1 : 0.5, x = Math.ceil(w * f), y = Math.ceil(h * f); this.previa.setSize(w, h); this.a.setSize(x, y); this.b.setSize(x, y);
    this.cuenta.u.uPx.value.set(1 / x, 1 / y); this.velo.u.uA.value.set(1 / x, 1 / y); this.velo.u.uTodo.value.set(1 / w, 1 / h); this.cuenta.u.uAlto.value = y;
  }
  /** Va justo antes de dibujar la escena; `despues`, justo después. */
  antes() {
    const { r, c, a, b, cuenta, limpia } = this; this.e.updateMatrixWorld(); mirarCon(cuenta.u, c); cuenta.u.uAlto.value = (a.height * c.projectionMatrix.elements[5]) / 2;
    this.prestada.dibujar(r, c, this.previa, this.e.children.slice(), solido, '#8080ff', 1);
    cuenta.dibujar(r, a); const px = cuenta.u.uPx.value; limpia.u.tA.value = a.texture; limpia.u.uPaso.value.set(px.x, 0); limpia.dibujar(r, b); limpia.u.tA.value = b.texture; limpia.u.uPaso.value.set(0, px.y); limpia.dibujar(r, a); this.velo.malla.visible = true;
  }
  despues() { this.velo.malla.visible = false; }
  soltar() { this.velo.malla.removeFromParent(); this.previa.depthTexture?.dispose(); for (const t of [this.previa, this.a, this.b]) t.dispose(); for (const p of [this.cuenta, this.limpia, this.velo]) p.soltar(); this.normales.dispose(); }
}
