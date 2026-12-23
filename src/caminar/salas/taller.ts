// Herramientas para armar escenografía liviana: todo lo quieto se une en una malla por material, con el color en los vértices.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Azar repetible: cada sala queda siempre igual. */
export function dado(semilla: number) {
  let s = semilla >>> 0;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { f, entre: (a: number, b: number) => a + f() * (b - a), uno: <T>(l: readonly T[]) => l[Math.floor(f() * l.length)] };
}
export type Dado = ReturnType<typeof dado>;
export const V2 = (...p: [number, number][]) => p.map(([x, y]) => new THREE.Vector2(x, y));
export const V3 = (...p: [number, number, number][]) => p.map((q) => new THREE.Vector3(...q));

let vuelta = 0;
/** Caja en metros con la veta a lo largo del lado más largo. `r` redondea los cantos. */
export function caja(w: number, h: number, d: number, r = 0): THREE.BufferGeometry {
  const g: THREE.BufferGeometry = r ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, l = [w, h, d], o = (vuelta = (vuelta + 0.6180339) % 1);
  for (let i = 0; i < p.count; i++) {
    const a = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], c = [p.getX(i), p.getY(i), p.getZ(i)], k = a[0] > a[1] && a[0] > a[2] ? 0 : a[1] > a[2] ? 1 : 2;
    let i1 = (k + 1) % 3, i2 = (k + 2) % 3; if (l[i2] > l[i1]) [i1, i2] = [i2, i1];
    uv.setXY(i, c[i1] + o * 7, c[i2] + o * 3.7);
  }
  return g;
}
export const cil = (r1: number, r2: number, h: number, seg = 12, abierto = false) => new THREE.CylinderGeometry(r1, r2, h, seg, 1, abierto);
export const torno = (seg: number, ...p: [number, number][]) => new THREE.LatheGeometry(V2(...p), seg);
export const esf = (r: number, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
export const tubo = (r: number, pasos: number, lados: number, ...p: [number, number, number][]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V3(...p), false, 'catmullrom', 0.3), pasos, r, lados);
export const plano = (w: number, h: number) => new THREE.PlaneGeometry(w, h);
export const en = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s: number | [number, number, number] = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));

interface Parte { g: THREE.BufferGeometry; c: THREE.Color; m: THREE.Matrix4 }
const colores = new Map<string, THREE.Color>();
const color = (c: string) => { let k = colores.get(c); if (!k) colores.set(c, (k = new THREE.Color(c))); return k; };

/** Junta piezas sueltas y al final arma una sola malla por material. */
export class Lote {
  private partes = new Map<string, Parte[]>();
  private pila = [new THREE.Matrix4()];
  /** Todo lo que se ponga en `f` queda en el espacio de `m`. */
  dentro(m: THREE.Matrix4, f: () => void) { this.pila.push(this.pila[this.pila.length - 1].clone().multiply(m)); f(); this.pila.pop(); }
  pon(mat: string, g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s: number | [number, number, number] = 1) {
    if (!this.partes.has(mat)) this.partes.set(mat, []);
    this.partes.get(mat)!.push({ g, c: color(c), m: this.pila[this.pila.length - 1].clone().multiply(en(x, y, z, ry, rx, rz, s)) });
  }
  private unir(l: Parte[]): THREE.BufferGeometry {
    let nv = 0, ni = 0;
    for (const { g } of l) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Float32Array(nv * 3), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3();
    let o = 0, k = 0;
    for (const { g, c, m } of l) {
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, q = g.attributes.color; nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) {
        const j = (o + i) * 3;
        v.fromBufferAttribute(p, i).applyMatrix4(m); P[j] = v.x; P[j + 1] = v.y; P[j + 2] = v.z;
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N[j] = v.x; N[j + 1] = v.y; N[j + 2] = v.z;
        if (u) { U[(o + i) * 2] = u.getX(i); U[(o + i) * 2 + 1] = u.getY(i); }
        C[j] = c.r * (q ? q.getX(i) : 1); C[j + 1] = c.g * (q ? q.getY(i) : 1); C[j + 2] = c.b * (q ? q.getZ(i) : 1);
      }
      const cuenta = g.index ? g.index.count : p.count, inv = m.determinant() < 0;
      for (let i = 0; i < cuenta; i++) { const t = inv ? i - (i % 3) + (2 - (i % 3)) : i; I[k++] = o + (g.index ? g.index.getX(t) : t); }
      o += p.count;
    }
    const r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2)); r.setAttribute('color', new THREE.BufferAttribute(C, 3));
    r.setIndex(new THREE.BufferAttribute(I, 1)); r.computeBoundingSphere(); r.computeBoundingBox();
    return r;
  }
  /** `sinSombra`: materiales que no proyectan. */
  armar(mats: Record<string, THREE.Material>, sinSombra: string[] = [], destino = new THREE.Group()): THREE.Group {
    for (const [id, l] of this.partes) {
      const k = new THREE.Mesh(this.unir(l), mats[id]); k.name = id;
      k.castShadow = !sinSombra.includes(id); k.receiveShadow = true; destino.add(k);
    }
    this.partes.clear();
    return destino;
  }
}

// ---------- luz de la sala en los materiales quietos ----------
export interface Foco { x: number; y: number; z: number; color: string; fuerza: number; alcance: number }
const NF = 8;
export type Trama =
  | { tipo: 'tablas' }
  /** `franja`: filas (contadas desde el piso) pintadas de otro color; `zocalo`: hasta qué altura va el color de abajo. */
  | { tipo: 'baldosa'; tam: number; junta: number; colorJunta: string; inclina: number; varia: number; franja?: { filas: number[]; color: string }; zocalo?: { alto: number; color: string } };
export interface Ambiente { medidas: THREE.Vector3; focos: Foco[]; centro: THREE.Vector3; luz: THREE.Texture | null }

/** Agrega a un material: penumbra en los rincones, focos de mentira, reflejos corregidos a la forma de la sala y tramas de piso. */
export function ambientar<M extends THREE.MeshStandardMaterial>(m: M, a: Ambiente, op: { piso?: boolean; trama?: Trama; reflejo?: boolean } = {}): M {
  const { trama: t } = op, P: THREE.Vector4[] = [], C: THREE.Color[] = [];
  for (let i = 0; i < NF; i++) { const f = a.focos[i]; P.push(f ? new THREE.Vector4(f.x, f.y, f.z, 1 / (f.alcance * f.alcance)) : new THREE.Vector4(0, 9, 0, 1)); C.push(f ? new THREE.Color(f.color).multiplyScalar(f.fuerza) : new THREE.Color(0, 0, 0)); }
  const n = Math.min(NF, a.focos.length);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uSala: { value: a.medidas }, uCentro: { value: a.centro }, uFocoP: { value: P }, uFocoC: { value: C }, uLuz: { value: a.luz } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
        vMundo=(modelMatrix*q).xyz; }`);
    let f = s.fragmentShader;
    f = f.replace('#include <common>', `#include <common>
      varying vec3 vMundo; uniform vec3 uSala,uCentro; uniform vec4 uFocoP[${NF}]; uniform vec3 uFocoC[${NF}]; uniform sampler2D uLuz;
      float azar1(float x){ return fract(sin(x*91.345+7.13)*43758.5453); }
      float azar2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float nube(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(azar2(i),azar2(i+vec2(1,0)),f.x),mix(azar2(i+vec2(0,1)),azar2(i+vec2(1,1)),f.x),f.y); }
      vec3 ajuste(vec3 d){ vec3 a=(vec3(uSala.x,uSala.y,uSala.z)-vMundo)/d,b=(vec3(-uSala.x,0.,-uSala.z)-vMundo)/d,k=max(a,b); return vMundo+d*max(min(min(k.x,k.y),k.z),.01)-uCentro; }
      vec3 gInclina=vec3(0.); float gRugoso=1.;`);
    if (op.reflejo) f = f.replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replaceAll('envMapRotation * reflectVec', 'envMapRotation * ajuste( reflectVec )'));
    if (t?.tipo === 'tablas') f = f.replace('#include <map_fragment>', `
      { vec2 b=vec2(vMundo.z/2.2,vMundo.x/.96); float an=.125, col=floor(vMundo.x/an), fx=fract(vMundo.x/an), h1=azar1(col), s=vMundo.z/2.6+h1*7., ti=floor(s), h2=azar2(vec2(col,ti));
        vec2 u=vec2(b.x+h1*5.+h2*3.,(fx*.9+.05+floor(h2*8.))/8.); vec4 c=textureGrad(map,u,dFdx(b),dFdy(b));
        float px=fwidth(vMundo.x)+.0001, pz=fwidth(vMundo.z)+.0001, jx=min(fx,1.-fx)*an, jz=min(fract(s),1.-fract(s))*2.6;
        float j=max((1.-smoothstep(.0012,.0012+max(.0018,px),jx))*min(1.,.005/px+.18),(1.-smoothstep(.001,.001+max(.0015,pz),jz))*min(1.,.004/pz));
        float gasto=nube(vMundo.xz*.55)*.6+nube(vMundo.xz*2.3)*.4;
        c.rgb*=mix(.74,1.14,h2)*mix(.86,1.1,gasto); c.rgb*=1.-j*.6;
        gRugoso=mix(.78,1.35,gasto)*mix(1.12,.9,c.g); gInclina=vec3((h2-.5)*.022,0.,(h1-.5)*.012);
        diffuseColor*=c; }`);
    if (t?.tipo === 'baldosa') f = f.replace('#include <map_fragment>', `
      { vec3 na=abs(normalize(cross(dFdx(vMundo),dFdy(vMundo)))); vec2 q=na.y>.6?vMundo.xz:na.x>.6?vMundo.zy:vMundo.xy; float T=${t.tam.toFixed(4)};
        vec2 id=floor(q/T), e=fract(q/T); float h=azar2(id), px=max(fwidth(q.x),fwidth(q.y))+.0001; vec2 g=min(e,1.-e)*T; float d=min(g.x,g.y);
        #ifdef USE_MAP
          vec2 r=vec2(azar2(id+3.1),azar2(id+8.7)); vec4 c=textureGrad(map,q/1.6+r*5.,dFdx(q/1.6),dFdy(q/1.6)); diffuseColor*=c;
        #endif
        ${t.zocalo ? `if(na.y<.6&&vMundo.y<${t.zocalo.alto.toFixed(3)}) diffuseColor.rgb=${glsl(t.zocalo.color)};` : ''}
        ${t.franja ? t.franja.filas.map((r) => `if(na.y<.6&&abs(id.y-${r}.)<.1) diffuseColor.rgb=${glsl(t.franja!.color)};`).join('') : ''}
        diffuseColor.rgb*=1.+(h-.5)*${t.varia.toFixed(3)}; float J=${t.junta.toFixed(4)};
        float j=(1.-smoothstep(J*.5,J*.5+max(.0012,px),d))*min(1.,J*1.6/px+.12); diffuseColor.rgb=mix(diffuseColor.rgb,${glsl(t.colorJunta)},j);
        float borde=(1.-smoothstep(J*.5,J*.5+.006,d))*step(px,.006); vec2 lado=vec2(g.x<g.y?sign(e.x-.5):0.,g.x<g.y?0.:sign(e.y-.5))*borde*.35;
        vec2 inc=(vec2(h,azar2(id+17.))-.5)*${t.inclina.toFixed(4)}+lado; gInclina=na.y>.6?vec3(inc.x,0.,inc.y):na.x>.6?vec3(0.,inc.y,inc.x):vec3(inc.x,inc.y,0.);
        gRugoso=mix(1.,3.2,j)*mix(.8,1.25,nube(q*1.7)); }`);
    f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*gRugoso,.04,1.);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gInclina,0.)).xyz);')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 nM=normalize((vec4(normal,0.)*viewMatrix).xyz), q=abs(nM), r=uSala-abs(vMundo); float alto=uSala.y-vMundo.y;
        float s=(1.-.42*exp(-max(r.x,0.)/.55)*(1.-q.x))*(1.-.42*exp(-max(r.z,0.)/.55)*(1.-q.z))*(1.-.34*exp(-max(vMundo.y,0.)/.32)*(1.-q.y))*(1.-.3*exp(-max(alto,0.)/.6)*(1.-q.y));
        vec3 suma=vec3(0.);
        ${n ? `for(int i=0;i<${n};i++){ vec3 l=uFocoP[i].xyz-vMundo; float d2=dot(l,l), d=sqrt(d2); suma+=uFocoC[i]*max(dot(nM,l)/d*.8+.2,0.)*mix(.16,1.,smoothstep(-.15,.45,l.y/d))/(1.+d2*uFocoP[i].w); }` : ''}
        vec3 piso=${op.piso ? 'texture2D(uLuz,vec2(vMundo.x/uSala.x,-vMundo.z/uSala.z)*.5+.5).rgb*2.' : 'vec3(1.)'};
        reflectedLight.indirectDiffuse=(reflectedLight.indirectDiffuse+suma*diffuseColor.rgb*(1.-metalnessFactor))*s*piso;
        reflectedLight.indirectSpecular*=s*min(piso,vec3(1.)); reflectedLight.directDiffuse*=mix(1.,s,.55)*mix(vec3(1.),piso,.45); }`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'sala' + n + (op.piso ? 'p' : '') + (op.reflejo ? 'r' : '') + JSON.stringify(t ?? '');
  return m;
}
function glsl(c: string) { const k = color(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; }

/** Sombras de contacto y charcos de luz sobre el piso, vistos desde arriba. 1 metro = 40 puntos; gris medio = sin cambios. */
export function mapaPiso(ancho: number, fondo: number, sombras: { x: number; z: number; w: number; d: number; f: number; difusa?: number }[], charcos: { x: number; z: number; r: number; color: string }[] = []): THREE.CanvasTexture {
  const K = 40, c = document.createElement('canvas'); c.width = ancho * K; c.height = fondo * K;
  const x = c.getContext('2d')!; x.fillStyle = '#808080'; x.fillRect(0, 0, c.width, c.height);
  x.translate(c.width / 2, c.height / 2); x.scale(K, K);
  x.globalCompositeOperation = 'lighter';
  for (const q of charcos) { const g = x.createRadialGradient(q.x, q.z, 0, q.x, q.z, q.r); g.addColorStop(0, q.color); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(q.x - q.r, q.z - q.r, q.r * 2, q.r * 2); }
  x.globalCompositeOperation = 'source-over';
  for (const s of sombras) for (const [b, e, f] of [[s.difusa ?? 0.22, 0.05, 0.6], [0.05, 0, 0.5]] as const) { x.filter = `blur(${b * K}px)`; x.fillStyle = `rgba(20,14,10,${s.f * f})`; x.fillRect(s.x - s.w / 2 - e, s.z - s.d / 2 - e, s.w + e * 2, s.d + e * 2); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  return t;
}

/** Un solo lienzo con todos los papeles de la sala. `poner` devuelve un plano ya recortado, en metros. */
export class Atlas {
  readonly lienzo = document.createElement('canvas');
  readonly x: CanvasRenderingContext2D;
  /** Perfil de lo ya ocupado: [x, y, ancho]. Cada papel va donde quede más arriba. */
  private perfil: [number, number, number][];
  private hechos = new Map<string, [number, number, number, number]>();
  constructor(readonly tam = 2048, readonly alto = 2048) { this.lienzo.width = tam; this.lienzo.height = alto; this.x = this.lienzo.getContext('2d')!; this.perfil = [[0, 0, tam]]; }
  poner(id: string, w: number, h: number, pw: number, pintar: (x: CanvasRenderingContext2D, w: number, h: number) => void): THREE.BufferGeometry {
    let r = this.hechos.get(id);
    if (!r) {
      const ph = Math.round((pw * h) / w), x = this.x;
      let mx = 0, my = Infinity; const W = pw + 4;
      for (const [x0] of this.perfil) { if (x0 + W > this.tam + 4) continue; let y = 0; for (const [a, b, c] of this.perfil) if (a < x0 + W && a + c > x0) y = Math.max(y, b); if (y < my) { my = y; mx = x0; } }
      if (my + ph > this.alto) { console.warn('El atlas de papeles quedó chico:', id); my = 0; }
      const nuevo: [number, number, number][] = [[mx, my + ph + 4, W]]; for (const [a, b, c] of this.perfil) { if (a < mx) nuevo.push([a, b, Math.min(c, mx - a)]); if (a + c > mx + W) { const n = Math.max(a, mx + W); nuevo.push([n, b, a + c - n]); } } this.perfil = nuevo.sort((a, b) => a[0] - b[0]);
      r = [mx, my, pw, ph]; this.hechos.set(id, r);
      x.save(); x.beginPath(); x.rect(...r); x.clip(); x.translate(mx, my); pintar(x, pw, ph); x.restore();
    }
    const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv, T = this.tam;
    for (let i = 0; i < u.count; i++) u.setXY(i, (r[0] + 1 + u.getX(i) * (r[2] - 2)) / T, 1 - (r[1] + 1 + (1 - u.getY(i)) * (r[3] - 2)) / this.alto);
    return g;
  }
}

/** Superficie a partir de una función de u y v (0 a 1). Las normales salen de la función: no quedan costuras. */
export function piel(nu: number, nv: number, f: (u: number, v: number) => [number, number, number]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = [], e = 1e-3, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, w = Math.min(1 - e, Math.max(e, v)), p = f(u, v); P.push(...p); U.push(u, v);
    a.set(...f(u + e, w)).sub(b.set(...f(u - e, w))); c.set(...f(u, w + e)).sub(d.set(...f(u, w - e))); a.cross(c).normalize(); N.push(a.x, a.y, a.z);
    if (i < nu && j < nv) { const k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return g;
}
/** Bulto blando: una caja inflada. `e` chico, más cuadrada; 1, elipsoide. `pliegue` deforma el radio. */
export function bulto(w: number, h: number, d: number, e = 0.5, nu = 24, nv = 14, pliegue: (a: number, b: number) => number = () => 1): THREE.BufferGeometry {
  const p = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), e);
  return piel(nu, nv, (u, v) => { const a = -u * Math.PI * 2, b = (v - 0.5) * Math.PI, k = pliegue(a, b), c = p(Math.cos(b)); return [(c * p(Math.cos(a)) * w * k) / 2, (p(Math.sin(b)) * h * k) / 2, (c * p(Math.sin(a)) * d * k) / 2]; });
}
/** Versión liviana de un modelo, para verlo de lejos: junta los vértices que caen en la misma celda. */
export function simplificar(g: THREE.BufferGeometry, tam: number | ((y: number) => number)): THREE.BufferGeometry {
  const p = g.attributes.position, c = g.attributes.color, ix = g.index!, ids = new Map<string, number>(), a: number[][] = [], de = new Uint32Array(p.count), I: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const celda = typeof tam === 'number' ? tam : tam(p.getY(i)), k = Math.round(p.getX(i) / celda) + '_' + Math.round(p.getY(i) / celda) + '_' + Math.round(p.getZ(i) / celda); let n = ids.get(k); if (n === undefined) { ids.set(k, (n = a.length)); a.push([0, 0, 0, 0, 0, 0, 0]); }
    const q = a[n]; de[i] = n; q[0] += p.getX(i); q[1] += p.getY(i); q[2] += p.getZ(i); if (c) { q[3] += c.getX(i); q[4] += c.getY(i); q[5] += c.getZ(i); } q[6]++;
  }
  for (let i = 0; i < ix.count; i += 3) { const x = de[ix.getX(i)], y = de[ix.getX(i + 1)], z = de[ix.getX(i + 2)]; if (x !== y && y !== z && x !== z) I.push(x, y, z); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(a.flatMap((q) => [q[0] / q[6], q[1] / q[6], q[2] / q[6]]), 3)); if (c) r.setAttribute('color', new THREE.Float32BufferAttribute(a.flatMap((q) => [q[3] / q[6], q[4] / q[6], q[5] / q[6]]), 3)); r.setIndex(I); r.computeVertexNormals();
  return r;
}
