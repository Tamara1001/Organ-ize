// El resplandor de la campanita: alrededor de cada pieza suelta respira un halo, salen ondas y parpadea un destello. Se ve a través de los muebles.
import * as THREE from 'three';
import type { Suelta } from './suelta';

const MAX = 240, centro = new THREE.Vector3();
export class Ecos {
  readonly puntos: THREE.Points;
  private pos = new Float32Array(MAX * 3);
  /** x: cuándo le llega la onda; y: radio en metros; z: desfase, para que no latan todas juntas. */
  private dato = new Float32Array(MAX * 3);
  private u = { uT: { value: 0 }, uA: { value: 0 }, uPx: { value: 1 }, uQuieto: { value: 0 } };
  constructor(quieto: boolean) {
    const g = new THREE.BufferGeometry(); this.u.uQuieto.value = quieto ? 1 : 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aDato', new THREE.BufferAttribute(this.dato, 3));
    this.puntos = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.u,
      vertexShader: `attribute vec3 aDato; uniform float uT, uPx; varying float vE, vF;
        void main(){ vE=uT-aDato.x; vF=aDato.z; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m;
          gl_PointSize=vE<0. ? 0. : clamp(2.*aDato.y*uPx/max(.1,-m.z),70.,1000.); }`,
      fragmentShader: `uniform float uA, uQuieto; varying float vE, vF;
        float onda(float r, float f){ float d=(r-f)/(.035+.05*f); return exp(-d*d)*pow(1.-f,1.4); }
        void main(){
          vec2 p=gl_PointCoord*2.-1.; float r=length(p); if(vE<0.||r>1.) discard;
          float e=mix(vE,.3,uQuieto), late=.5+.5*sin(e*5.2+vF*6.28), entra=min(1.,vE*5.);
          float halo=exp(-r*r*(7.5-3.*late))*(.62+.38*late);
          float ondas=onda(r,fract(e*.62+vF))+onda(r,fract(e*.62+vF+.5));
          float golpe=onda(r,min(1.,vE*1.5))*1.3*step(vE,.66);
          float a=atan(p.y,p.x)+e*.45, rayos=pow(max(0.,cos(a*4.)),26.)*exp(-r*(5.5-2.*late))*(.25+.75*late);
          float fin=1.-smoothstep(.82,1.,r);
          vec3 c=mix(vec3(1.,.3,.05),vec3(1.,.82,.3),clamp(halo+rayos,0.,1.));
          float k=min(1.,halo*.42+ondas*.24+golpe*.45+rayos*.4)*uA*entra*fin;
          gl_FragColor=vec4(c*k,k*.62); }` // mitad luz y mitad tinta: se nota también sobre los azulejos blancos,
    }));
    this.puntos.frustumCulled = false; this.puntos.renderOrder = 17; this.puntos.visible = false;
  }
  apagar() { this.puntos.visible = false; }
  /** `t`: segundos desde el toque; la onda avanza a `vel` metros por segundo desde `desde`. */
  paso(piezas: Suelta[], t: number, fuerza: number, desde: THREE.Vector3, vel: number, cam: THREE.PerspectiveCamera, alto: number) {
    let n = 0;
    for (const p of piezas) {
      if (p.donde !== 'sala' || n >= MAX) continue;
      p.malla.geometry.boundingBox!.getCenter(centro); p.nodo.localToWorld(centro); centro.toArray(this.pos, n * 3);
      const i = n * 3, tam = Math.max(p.tam.x, p.tam.y, p.tam.z);
      this.dato[i] = p.nodo.position.distanceTo(desde) / vel; this.dato[i + 1] = Math.min(0.95, 0.4 + tam * 0.85); this.dato[i + 2] = (i * 0.618034) % 1; n++;
    }
    const g = this.puntos.geometry; g.setDrawRange(0, n); g.attributes.position.needsUpdate = true; g.attributes.aDato.needsUpdate = true;
    // con la sala llena se suman unos sobre otros: ahí cada uno alumbra menos
    this.u.uT.value = t; this.u.uA.value = fuerza * Math.max(0.3, Math.min(1, 14 / Math.max(1, n))); this.u.uPx.value = (alto / 2) * cam.projectionMatrix.elements[5]; this.puntos.visible = n > 0;
  }
}
