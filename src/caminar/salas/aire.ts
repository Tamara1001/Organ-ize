// Lo que flota: haces de sol, polvo y vapor frío. Todo en el shader; el procesador no mueve nada.
import * as THREE from 'three';
import { dado } from './taller';

/** Abertura por donde entra el sol: centro y medios lados, sobre la pared. */
export interface Hueco { centro: THREE.Vector3; ancho: THREE.Vector3; alto: THREE.Vector3 }
export interface Aire { objeto: THREE.Object3D; tiempo: { value: number }; soltar(): void }

/** Matriz que lleva el cubo unidad [0,1]³ al prisma de luz: x = ancho, y = alto, z = hacia adentro. */
function prisma(h: Hueco, sol: THREE.Vector3): THREE.Matrix4 {
  const o = h.centro.clone().sub(h.ancho).sub(h.alto), a = h.ancho.clone().multiplyScalar(2), b = h.alto.clone().multiplyScalar(2), arriba = h.centro.y + Math.abs(h.alto.y), c = sol.clone().multiplyScalar(arriba / -sol.y);
  const m = new THREE.Matrix4().makeBasis(a, b, c); if (m.determinant() < 0) { o.add(a); a.negate(); m.makeBasis(a, b, c); }
  return m.setPosition(o);
}
/** Haces de luz: se calcula cuánto camino recorre la mirada dentro de cada prisma. */
export function haces(hs: Hueco[], sol: THREE.Vector3, color: string, fuerza: number, panos: number): Aire {
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color).multiplyScalar(fuerza) }, uN: { value: panos } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: 'varying vec3 vL,vW; flat varying vec3 vO; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vL=position; vW=w.xyz; vO=(inverse(modelMatrix*instanceMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform float uT,uN; uniform vec3 uC; varying vec3 vL,vW; flat varying vec3 vO;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        bool dentro=all(greaterThan(vO,vec3(0.)))&&all(lessThan(vO,vec3(1.))); if(gl_FrontFacing==dentro) discard;
        vec3 d=vL-vO, a=(vec3(0.)-vO)/d, b=(vec3(1.)-vO)/d, mi=min(a,b), ma=max(a,b); float t0=max(max(mi.x,mi.y),max(mi.z,0.)), t1=min(min(ma.x,ma.y),ma.z);
        float dy=vW.y-cameraPosition.y; if(dy<0.) t1=min(t1,-cameraPosition.y/dy); if(t1<=t0) discard;
        float s=0.; for(int i=0;i<5;i++){ vec3 p=vO+d*mix(t0,t1,(float(i)+.5)/5.); vec2 q=smoothstep(vec2(0.),vec2(.09),p.xy)*smoothstep(vec2(0.),vec2(.09),1.-p.xy); float f=abs(fract(p.x*uN)-.5); s+=q.x*q.y*mix(.55,1.,smoothstep(.5,.4,f))*mix(1.,.3,p.z)*(.7+.6*n(vec2(p.x*7.+uT*.02,p.y*5.-uT*.03))); }
        float l=(t1-t0)*length(vW-cameraPosition); gl_FragColor=vec4(uC*(1.-exp(-l*s/5.*.55)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  m.toneMapped = false;
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5), k = new THREE.InstancedMesh(g, m, hs.length); hs.forEach((h, i) => k.setMatrixAt(i, prisma(h, sol))); k.frustumCulled = false; k.renderOrder = 5; k.name = 'haces';
  return { objeto: k, tiempo: m.uniforms.uT, soltar() { g.dispose(); m.dispose(); k.dispose(); } };
}
/** Polvo: casi todo dentro de los haces, donde se ve. */
export function polvo(n: number, med: THREE.Vector3, hs: Hueco[], sol: THREE.Vector3, color: string): Aire {
  const d = dado(3), P = new Float32Array(n * 3), S = new Float32Array(n), v = new THREE.Vector3(), ms = hs.map((h) => prisma(h, sol));
  for (let i = 0; i < n; i++) {
    const enHaz = ms.length && i < n * 0.72;
    if (enHaz) v.set(d.entre(0.05, 0.95), d.entre(0.05, 0.95), d.entre(0.05, 0.95)).applyMatrix4(ms[i % ms.length]); else v.set(d.entre(-1, 1) * med.x, d.entre(0.2, 0.95) * med.y, d.entre(-1, 1) * med.z);
    v.toArray(P, i * 3); S[i] = enHaz ? d.entre(0.6, 1) : d.entre(0.12, 0.3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('brillo', new THREE.BufferAttribute(S, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float brillo; uniform float uT; varying float vA; void main(){ vec3 p=position; float k=position.x*13.+position.z*7.; p+=vec3(sin(uT*.13+k),sin(uT*.09+k*1.7),cos(uT*.11+k*.6))*.22; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float z=-v.z;
      gl_PointSize=clamp(${'projectionMatrix[1][1]'}*7.5/z*(.6+fract(k)*.9),1.2,9.); vA=brillo*(.55+.45*sin(uT*.8+k*3.))*smoothstep(.25,.9,z)*smoothstep(13.,5.,z); }`,
    fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(uC*vA*smoothstep(.5,.05,d),1.); }',
  });
  const k = new THREE.Points(g, m); k.frustumCulled = false; k.renderOrder = 6; k.name = 'polvo';
  return { objeto: k, tiempo: m.uniforms.uT, soltar() { g.dispose(); m.dispose(); } };
}
/** Vapor frío a ras del piso, en capas; y el que cae de los equipos de frío (`caidas`: x, y, z, ancho, giro). */
export function vapor(med: THREE.Vector3, focos: { x: number; z: number; r: number }[], caidas: [number, number, number, number, number][]): Aire {
  const P: number[] = [], T: number[] = [], I: number[] = [], cap = [0.05, 0.13, 0.23, 0.36], nx = 1;
  const quad = (v: number[][], t: number[][]) => { const o = P.length / 3; v.forEach((q) => P.push(...q)); t.forEach((q) => T.push(...q)); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  cap.forEach((y, i) => { for (let j = 0; j < nx; j++) quad([[-med.x, y, med.z], [med.x, y, med.z], [med.x, y, -med.z], [-med.x, y, -med.z]], Array(4).fill([-1, i, 0])); });
  for (const [x, y, z, w, g] of caidas) for (const s of [0, 0.12]) { const c = Math.cos(g), se = Math.sin(g), p = (a: number, b: number, d: number) => [x + a * c + (d + s) * se, b, z - a * se + (d + s) * c]; quad([p(-w / 2, y - 1.9, 0.5), p(w / 2, y - 1.9, 0.5), p(w / 2, y, 0), p(-w / 2, y, 0)], [[0, 0, w], [1, 0, w], [1, 1, w], [0, 1, w]]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('t', new THREE.Float32BufferAttribute(T, 3)); g.setIndex(I);
  const N = focos.length, m = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uF: { value: focos.map((f) => new THREE.Vector3(f.x, f.z, f.r)) }, uS: { value: med } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: 'attribute vec3 t; varying vec3 vP,vQ; void main(){ vP=position; vQ=t; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float uT; uniform vec3 uF[${N}],uS; varying vec3 vP,vQ;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float nu(vec2 p){ return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15; }
      void main(){ float a; float z=length(vP-cameraPosition);
        if(vQ.x<-.5){ vec2 q=vP.xz; vec2 w=vec2(nu(q*.5+uT*.03),nu(q*.5-uT*.025+9.))*1.6; float f=smoothstep(.36,.74,nu(q*.75+w+vec2(uT*.05,vQ.y*3.7))), k=.12; for(int i=0;i<${N};i++) k+=smoothstep(uF[i].z,0.,distance(q,uF[i].xy)); vec2 b=smoothstep(vec2(0.),vec2(.5),uS.xz-abs(q)); a=f*min(k,1.)*.46*(1.-vQ.y*.17)*mix(.35,1.,b.x*b.y); }
        else { float e=smoothstep(0.,.18,vQ.x)*smoothstep(1.,.82,vQ.x); a=e*smoothstep(0.,.35,vQ.y)*smoothstep(1.,.93,vQ.y)*smoothstep(.2,.95,nu(vec2(vQ.x*vQ.z*3.4,vQ.y*2.2+uT*.42)))*.3; }
        a*=smoothstep(.3,1.4,z); gl_FragColor=vec4(vec3(.80,.90,.97)*.92,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const k = new THREE.Mesh(g, m); k.frustumCulled = false; k.renderOrder = 4; k.name = 'vapor';
  return { objeto: k, tiempo: m.uniforms.uT, soltar() { g.dispose(); m.dispose(); } };
}
