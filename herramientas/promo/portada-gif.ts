// La portada animada de itch.io: las piezas saltan al cajón, se cierra, el corazón festeja y todo vuelve a salir.
// El cuadro 0 es la portada quieta, porque en los listados a veces se ve solo ese.
import * as THREE from 'three';
import type { Cajon } from '../../src/escena/cajonera';

export interface Volador { n: THREE.Group; p: THREE.Vector3; g: [number, number, number]; i: number }
export interface Escena { fl: Volador[]; cajon: Cajon; tela: HTMLElement; dibujar: () => void }
export const DURA = 4.7, SUELTAS = 7;
const CIERRA = 2.52, GOLPE = 2.7, TIEMBLA = 3.42, ABRE = 3.72;

const lim = (x: number) => Math.min(1, Math.max(0, x)), entre = (t: number, a: number, b: number) => lim((t - a) / (b - a));
const suave = (x: number) => x * x * (3 - 2 * x), sale = (x: number) => 1 - (1 - x) ** 3, mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
const rebote = (x: number, s = 1.7) => 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2;
/** Vibración que se apaga: arranca en `t0` y dura unos `d` segundos. */
const resorte = (t: number, t0: number, d: number, f: number) => (t < t0 ? 0 : Math.exp((-(t - t0) * 5) / d) * Math.sin((t - t0) * f));

// orden en que entran, según su puesto en la portada: cráneo 0, encéfalo 1, hígado 2, fémur 3, húmero 4, riñón 5, pulmón 6
const ORDEN = [5, 6, 2, 1, 3, 4, 0];
const DESTINO: [x: number, y: number, z: number, escala: number, giro: number][] = [[0, 0.95, 0.1, 0.72, 0], [-1.35, 0.85, 0.1, 0.72, 0], [1.35, 0.85, 0.1, 0.72, 0], [-0.9, 1.05, 0.5, 0.62, 1.2], [0.9, 1.05, 0.5, 0.62, -1.2], [-2.05, 0.85, 0.4, 0.8, 0.6], [2.05, 0.85, 0.4, 0.8, -0.5]];
const entra = (k: number) => 0.5 + ORDEN.indexOf(k) * 0.215, VUELO = 0.46;

const ESTRELLA = 'M0-10Q1.6-1.6 10 0 1.6 1.6 0 10-1.6 1.6-10 0-1.6-1.6 0-10Z';
const CHISPAS: [x: number, y: number, dx: number, dy: number, r: number][] = [[120, 402, -62, -52, 2.1], [190, 386, -34, -78, 1.4], [276, 378, -14, -62, 1.8], [356, 378, 16, -70, 1.5], [440, 386, 36, -80, 2], [512, 402, 64, -50, 1.6]];

export function preparar(es: Escena) {
  const base = es.fl.map((f) => f.n.scale.x), nPila = es.fl.length - SUELTAS, abierto = 1;
  const svg = es.tela.querySelector<SVGSVGElement>('.logo')!, cora = svg.querySelector<SVGGElement>('.logo-corazon')!, cara = cora.querySelector('g g')!;
  const ojos = [...cara.querySelectorAll<SVGElement>('ellipse[ry="15"], circle')];
  cara.insertAdjacentHTML('beforeend', '<path class="feliz" d="M-37 36Q-24 14-11 36M21 32Q34 10 47 32" stroke="#3a0610" stroke-width="8"/>');
  const feliz = cara.querySelector<SVGElement>('.feliz')!, brillos = [...svg.children].filter((c) => c.tagName === 'path') as SVGElement[];
  for (const x of [cora, ...brillos]) { x.style.transformBox = 'fill-box'; x.style.transformOrigin = x === cora ? '50% 100%' : '50% 50%'; }
  es.tela.insertAdjacentHTML('beforeend', `<svg class="chispas" viewBox="0 0 630 500" style="position:absolute;inset:0;width:100%;height:100%">${CHISPAS.map(() => `<path d="${ESTRELLA}" fill="#fff" stroke="#4d0816" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round"/>`).join('')}</svg>`);
  const chispas = [...es.tela.querySelectorAll<SVGElement>('.chispas path')], cajon = es.cajon as unknown as { apertura: { x: number }; brincoY: { x: number }; selloS: { x: number }; z: number; dibujar(a: number, b: number, c: boolean): void };
  cajon.apertura.x = abierto; const zAbierto = cajon.z;

  return (t: number) => {
    t = ((t % DURA) + DURA) % DURA;
    // el cajón
    const cerrando = entre(t, CIERRA, GOLPE), abriendo = entre(t, ABRE, ABRE + 0.26), a = t < ABRE ? 1 - cerrando ** 2 : rebote(abriendo, 1.2);
    const temblor = entre(t, TIEMBLA, ABRE) * (t < ABRE ? 1 : 0);
    cajon.apertura.x = Math.max(0, a) + (temblor ? 0.05 * temblor * Math.abs(Math.sin(t * 34)) : 0);
    cajon.brincoY.x = 0.05 * resorte(t, GOLPE, 0.45, 38);
    for (let k = 0; k < SUELTAS; k++) cajon.brincoY.x -= 0.045 * resorte(t, entra(k) + VUELO, 0.3, 26);
    cajon.selloS.x = t < ABRE ? rebote(entre(t, GOLPE + 0.06, GOLPE + 0.34), 3) * (t > GOLPE + 0.06 ? 1 : 0) : 1 - entre(t, ABRE, ABRE + 0.12);
    cajon.dibujar(0, 0, false);
    const dz = cajon.z - zAbierto, dentro = t > GOLPE - 0.03 && t < ABRE + 0.02, baja = t < ABRE ? suave(entre(t, CIERRA - 0.2, CIERRA + 0.05)) : 1 - sale(entre(t, ABRE, ABRE + 0.3));

    es.fl.forEach((f, j) => {
      const w = (t / DURA) * Math.PI * 4 + f.i * 1.7, flota = Math.sin(w), k = j - nPila, s = base[j];
      f.n.visible = !dentro;
      if (k < 0) {
        // la pila viaja con el cajón y salta con cada pieza que cae
        let salto = 0; for (let q = 0; q < SUELTAS; q++) salto += 0.1 * Math.abs(resorte(t, entra(q) + VUELO, 0.3, 17)) * (0.5 + ((j * 5) % 4) * 0.25);
        const brota = 0.5 * Math.sin(Math.PI * entre(t, ABRE, ABRE + 0.45));
        f.n.position.set(f.p.x * mezcla(1, 0.94, baja), mezcla(f.p.y, 0.55, baja) + salto + brota, mezcla(f.p.z, -0.3 + (j % 2 ? 0.55 : -0.35), baja) + dz);
        f.n.rotation.set(f.g[0], f.g[1], f.g[2] + salto * 0.8); f.n.scale.setScalar(s * mezcla(1, 0.55, baja)); return;
      }
      const [dx, dy, dZ, de, dg] = DESTINO[k], t0 = entra(k);
      const fx = f.p.x, fy = f.p.y + flota * 0.09, fz = f.p.z, rx = f.g[0], ry = f.g[1] + Math.sin(w + 1) * 0.09, rz = f.g[2] + Math.cos(w) * 0.05;
      const cx = dx, cy = mezcla(dy, 0.55, baja), cz = -0.26 + dZ + dz, ce = s * de * mezcla(1, 0.6, baja);
      if (t < ABRE) {
        const toma = Math.sin(Math.PI * entre(t, t0 - 0.16, t0 + 0.06)), v = entre(t, t0, t0 + VUELO), h = v * v * 0.55 + v * 0.45, arco = Math.sin(Math.PI * h) * 0.95, cae = resorte(t, t0 + VUELO, 0.32, 24);
        f.n.position.set(mezcla(fx, cx, h), mezcla(fy, cy, h) + arco + toma * 0.12 - cae * 0.1, mezcla(fz, cz, h));
        f.n.rotation.set(rx, ry + h * 0.4, rz + dg * h + Math.sin(Math.PI * h) * (k % 2 ? 0.5 : -0.5));
        const e = mezcla(s, ce, h), aplasta = cae * 0.22 + toma * 0.07; f.n.scale.set(e * (1 + aplasta), e * (1 - aplasta), e * (1 + aplasta));
      } else {
        const v = entre(t, ABRE + 0.02 + ((k * 3) % SUELTAS) * 0.022, ABRE + 0.62 + ((k * 3) % SUELTAS) * 0.022), h = rebote(v, 1.5), giro = (1 - sale(v)) * (k % 2 ? 2.4 : -2.4);
        f.n.position.set(mezcla(cx, fx, h), mezcla(cy, fy, h) + Math.sin(Math.PI * v) * 0.55, mezcla(cz, fz, h));
        f.n.rotation.set(rx, ry, rz + giro); f.n.scale.setScalar(mezcla(s * 0.4, s, h));
      }
    });

    // el logo: salta con el golpe y el corazón festeja dos veces
    const g = resorte(t, GOLPE, 0.5, 26) * 0.022 + resorte(t, ABRE + 0.05, 0.5, 26) * 0.03; svg.style.scale = `${1 + g} ${1 - g}`;
    const b1 = entre(t, GOLPE + 0.06, GOLPE + 0.44), b2 = entre(t, GOLPE + 0.46, GOLPE + 0.78), alto = Math.sin(Math.PI * b1) * 15 + Math.sin(Math.PI * b2) * 10;
    const pie = 0.12 * Math.abs(resorte(t, GOLPE + 0.44, 0.2, 20)) + 0.09 * Math.abs(resorte(t, GOLPE + 0.78, 0.25, 20)) + 0.1 * Math.sin(Math.PI * entre(t, GOLPE - 0.06, GOLPE + 0.08));
    const mece = Math.sin(Math.PI * b1) * -7 + Math.sin(Math.PI * b2) * 7 + resorte(t, ABRE + 0.02, 0.5, 30) * 6;
    cora.style.transform = `translateY(${-alto}px) rotate(${mece}deg) scale(${1 + pie}, ${1 - pie + alto * 0.002})`;
    const contento = t > GOLPE + 0.04 && t < TIEMBLA + 0.1; feliz.style.display = contento ? '' : 'none'; for (const o of ojos) o.style.display = contento ? 'none' : '';
    brillos.forEach((o, i) => { const q = 1 + 0.45 * Math.sin(Math.PI * entre(t, GOLPE + i * 0.09, GOLPE + 0.36 + i * 0.09)) + 0.3 * Math.sin(Math.PI * entre(t, 0.9 + i * 0.35, 1.3 + i * 0.35)); o.style.transform = `scale(${q})`; });
    chispas.forEach((o, i) => { const [x, y, vx, vy, r] = CHISPAS[i], q = Math.max(entre(t, GOLPE - 0.02, GOLPE + 0.42) % 1, entre(t, ABRE, ABRE + 0.44) % 1), h = sale(q); o.style.display = q > 0 ? '' : 'none'; o.setAttribute('transform', `translate(${x + vx * h} ${y + vy * h}) rotate(${h * 24 - 12}) scale(${(r * Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.1))).toFixed(3)})`); });
    es.dibujar();
  };
}
