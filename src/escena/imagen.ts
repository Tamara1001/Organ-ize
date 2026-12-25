// Calidad de imagen: qué efectos se dibujan. «Web» es el juego como se publicó; de ahí se sube o se baja.
import * as THREE from 'three';

export type Preajuste = 'rendimiento' | 'web' | 'alta' | 'ultra';
export interface OpcionesImagen {
  preajuste: Preajuste | 'medida';
  /** Viñeta, grano y, en la mesa, bordes de miniatura. */
  acabado: 0 | 1;
  resplandor: 0 | 1 | 2;
  /** Sombras de contacto donde se tocan las cosas: 0 no, 1 suave a media resolución, 2 completa. */
  oclusion: 0 | 1 | 2;
  /** Mapa de sombras: 0 quietas, 1 normales, 2 finas, 3 muy finas. */
  sombras: 0 | 1 | 2 | 3;
  /** Borde de las sombras: 0 marcado, 1 normal, 2 suave. */
  bordes: 0 | 1 | 2;
  /** Lámparas que también dan sombra, además de la luz principal: ninguna, 2 o 4. */
  lamparas: 0 | 1 | 2;
  /** El piso refleja lo que tiene encima. */
  reflejos: 0 | 1;
  /** Al mirar una pieza de cerca, el fondo se desenfoca. */
  enfoque: 0 | 1;
  /** Haces de sol, polvo y vapor. */
  aire: 0 | 1;
  /** 0 baja, 1 media, 2 normal, 3 más puntos que la pantalla. */
  resolucion: 0 | 1 | 2 | 3;
}
type Suelta = Exclude<keyof OpcionesImagen, 'preajuste'>;
const op = (acabado: 0 | 1, resplandor: 0 | 1 | 2, oclusion: 0 | 1 | 2, sombras: 0 | 1 | 2 | 3, bordes: 0 | 1 | 2, lamparas: 0 | 1 | 2, reflejos: 0 | 1, enfoque: 0 | 1, aire: 0 | 1, resolucion: 0 | 1 | 2 | 3) => ({ acabado, resplandor, oclusion, sombras, bordes, lamparas, reflejos, enfoque, aire, resolucion });
export const PREAJUSTES: Record<Preajuste, Omit<OpcionesImagen, 'preajuste'>> = {
  rendimiento: op(0, 0, 0, 0, 1, 0, 0, 0, 0, 1),
  web: op(1, 1, 0, 1, 1, 0, 0, 0, 1, 2),
  alta: op(1, 1, 1, 2, 2, 1, 0, 1, 1, 2),
  ultra: op(1, 1, 2, 3, 2, 2, 1, 1, 1, 3),
};
const TOPES: Record<Suelta, number> = { acabado: 1, resplandor: 2, oclusion: 2, sombras: 3, bordes: 2, lamparas: 2, reflejos: 1, enfoque: 1, aire: 1, resolucion: 3 };
const SUELTAS = Object.keys(TOPES) as Suelta[];
export const conPreajuste = (p: Preajuste): OpcionesImagen => ({ preajuste: p, ...PREAJUSTES[p] });
/** Acepta lo que haya en un guardado viejo o roto. `alta: false` era «sin gráficos completos». */
export function sanear(x: unknown, alta = true): OpcionesImagen {
  if (!x || typeof x !== 'object') return conPreajuste(alta === false ? 'rendimiento' : 'web');
  const q = x as Record<string, unknown>, p = q.preajuste as string; if (Object.hasOwn(PREAJUSTES, p)) return conPreajuste(p as Preajuste);
  const o = conPreajuste('web'); for (const k of SUELTAS) { const v = Number(q[k]); if (q[k] !== undefined && Number.isInteger(v) && v >= 0 && v <= TOPES[k]) (o as unknown as Record<string, number>)[k] = v; }
  return clasificar(o);
}
/** Si lo suelto coincide con un preajuste, es ese preajuste. */
function clasificar(o: OpcionesImagen): OpcionesImagen { o.preajuste = (Object.keys(PREAJUSTES) as Preajuste[]).find((p) => SUELTAS.every((k) => PREAJUSTES[p][k] === o[k])) ?? 'medida'; return o; }
/** Devuelve las opciones con un cambio hecho, venga de un botón (`'2'`) o del código. */
export function cambiar(o: OpcionesImagen, clave: string, valor: string | number): OpcionesImagen {
  if (clave === 'preajuste') return Object.hasOwn(PREAJUSTES, valor) ? conPreajuste(valor as Preajuste) : o;
  const v = Number(valor), k = clave as Suelta; if (!Object.hasOwn(TOPES, k) || !Number.isInteger(v) || v < 0 || v > TOPES[k]) return o;
  return clasificar({ ...o, [k]: v });
}
/** ¿Hace falta el posproceso, o alcanza con dibujar derecho a la pantalla? */
export const conEfectos = (o: OpcionesImagen) => !!(o.acabado || o.resplandor || o.oclusion || o.reflejos || o.enfoque);
/** Puntos dibujados por cada punto de pantalla. `tope` es el de siempre en cada modo (2 en la mesa, 1.75 caminando). */
export function escala(o: OpcionesImagen, tope: number): number {
  const d = devicePixelRatio; if (o.resolucion === 0) return 0.75; if (o.resolucion === 1) return Math.min(d, 1); if (o.resolucion === 2) return Math.min(d, tope);
  return Math.max(Math.min(d, tope), Math.min(d * 1.5, 2.5, 3840 / innerWidth));
}

/** La baja automática solo toca la calidad de fábrica: lo que alguien eligió a mano no se cambia, se avisa. */
export const seCuidaSola = (o: OpcionesImagen) => o.preajuste === 'web';
/** Lo que se dibuja de verdad cuando la compu no llega. 0: lo elegido; 1: Rendimiento; 2: además, menos puntos. */
export const rebajada = (o: OpcionesImagen, n: number): OpcionesImagen => (n < 1 ? o : { ...conPreajuste('rendimiento'), resolucion: n > 1 ? 0 : 1 });

// ---------- sombras ----------
/** Con un radio de `FINA` para arriba, la sombra se promedia con más muestras: bordes anchos sin grano. Por debajo queda la cuenta de three. */
const FINA = 100, MUESTRAS = 18;
{
  const k = 'shadowmap_pars_fragment', antes = THREE.ShaderChunk[k];
  let s = antes.replace('vec2 radius = shadowRadius * texelSize;', `if ( shadowRadius >= ${FINA}.0 ) {
      vec2 ancho = ( shadowRadius - ${FINA}.0 ) * texelSize; float giro = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, suma = 0.0;
      for ( int i = 0; i < ${MUESTRAS}; i ++ ) suma += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, ${MUESTRAS}, giro ) * ancho, shadowCoord.z ) );
      return mix( 1.0, suma / ${MUESTRAS}.0, shadowIntensity );
    }
    vec2 radius = shadowRadius * texelSize;`);
  if (s === antes) console.warn('three: cambio el shader de sombras, los bordes suaves quedan como los de siempre');
  THREE.ShaderChunk[k] = s;
}
/** Cuando algo se mueve se rehace una lámpara por cuadro y no todas juntas: el atraso no se nota y el cuadro no se frena. */
export class Turnos {
  private turno = 0; private deuda = 0;
  /** Antes de dibujar. `needsUpdate` en verdadero es un pedido del juego; los que faltan los pide esta clase. */
  paso(r: THREE.WebGLRenderer, e: THREE.Scene) {
    const s = r.shadowMap, l = e.children.find((q) => q.userData.lamparas)?.userData.lamparas as (THREE.SpotLight | THREE.PointLight)[] | undefined; if (!l?.length) return;
    if (s.needsUpdate || s.autoUpdate) this.deuda = l.length; if (!this.deuda) return;
    this.deuda--; this.turno = (this.turno + 1) % l.length; s.needsUpdate = true; l.forEach((q, i) => { q.shadow.needsUpdate = i === this.turno || !q.shadow.map; });
  }
}
interface Base { mapa: number; radio: number; propia: boolean }
const base = (l: THREE.SpotLight | THREE.PointLight | THREE.DirectionalLight): Base => (l.userData.sombra ??= { mapa: l.shadow.mapSize.x, radio: l.shadow.radius, propia: l.castShadow });
/** Lleva las luces de `raiz` a lo pedido. Con lo de «Web» quedan como las dejó cada sala. */
export function ajustarLuces(raiz: THREE.Object3D, o: OpcionesImagen, r: THREE.WebGLRenderer) {
  const lamparas: (THREE.SpotLight | THREE.PointLight)[] = [];
  const mapa = (l: THREE.SpotLight | THREE.PointLight | THREE.DirectionalLight, n: number) => { const s = l.shadow; n = Math.min(n, r.capabilities.maxTextureSize); if (s.mapSize.x === n) return; s.mapSize.set(n, n); s.map?.dispose(); s.map = null; };
  raiz.traverse((q) => {
    if (!(q instanceof THREE.SpotLight || q instanceof THREE.PointLight || q instanceof THREE.DirectionalLight)) return;
    const b = base(q); if (!b.propia) { if (!(q instanceof THREE.DirectionalLight)) lamparas.push(q); return; }
    const k = [1, 1, 1.5, 2][o.sombras]; mapa(q, b.mapa * k);
    // el radio va en puntos del mapa: se corrige para que el borde mida lo mismo con más resolución
    q.shadow.radius = o.sombras < 2 && o.bordes === 1 ? b.radio : FINA + k * [b.radio * 0.4, b.radio, Math.min(b.radio * 1.6, b.radio + 1.8)][o.bordes];
  });
  // primero las que apuntan hacia abajo desde una lámpara: su sombra es la que más se nota y la que menos cuesta
  const cupo = [0, 2, 4][o.lamparas]; lamparas.sort((a, b) => +(b instanceof THREE.SpotLight) - +(a instanceof THREE.SpotLight) || b.intensity - a.intensity);
  // las lámparas se turnan (ver `Turnos`), salvo con las sombras quietas, que las congela la sala
  const prendidas = lamparas.slice(0, cupo); raiz.userData.lamparas = o.sombras ? prendidas : []; for (const l of prendidas) l.shadow.autoUpdate = !o.sombras;
  lamparas.forEach((l, i) => {
    const si = i < cupo; if (l.castShadow !== si) { l.castShadow = si; if (!si) { l.shadow.map?.dispose(); l.shadow.map = null; } } if (!si) return;
    const foco = l instanceof THREE.SpotLight, s = l.shadow, n = foco ? [1024, 1024, 1024, 2048][o.sombras] : [512, 512, 512, 1024][o.sombras];
    mapa(l, n); s.bias = foco ? -0.0006 : -0.002; s.normalBias = 0.02; s.camera.near = 0.12; s.camera.updateProjectionMatrix(); s.radius = foco ? FINA + (n / 1024) * [2, 5, 9][o.bordes] : (n / 512) * [1, 2, 3][o.bordes];
  });
  r.shadowMap.needsUpdate = true;
}
