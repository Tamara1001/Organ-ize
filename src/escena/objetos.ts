// Lo que se usa desde el menú y está sobre la mesa: el cuaderno, la consola de ajustes y el portarretrato de los créditos.
import * as THREE from 'three';
import { MASCOTA } from '../interfaz/logo';
import { tabla, type Maderas } from './cajonera';
import { aTextura } from './texturas';
import { Resorte } from './util';

export type Objeto = 'cuaderno' | 'ajustes' | 'creditos';
export const OBJETOS: Objeto[] = ['cuaderno', 'ajustes', 'creditos'];
/** Dónde está cada uno. La etiqueta va a la derecha. */
const LUGAR: Record<Objeto, [number, number, number]> = { cuaderno: [-4.05, 1.68, 0.1], ajustes: [-0.75, 1.55, -0.05], creditos: [2.45, 1.8, 0.12] };

const std = (color: string, roughness = 0.6, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
function lienzo(w: number, h: number, dibuja: (x: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; dibuja(c.getContext('2d')!); const t = aTextura(c); t.anisotropy = 8; return { c, t }; }

export class ObjetosMenu {
  readonly grupo = new THREE.Group();
  private partes = {} as Record<Objeto, { g: THREE.Group; sube: Resorte }>;
  private elegido: Objeto | null = null;
  constructor(m: Maderas) {
    const poner = (id: Objeto, ...hijos: THREE.Object3D[]) => {
      const g = new THREE.Group(), [x, z, r] = LUGAR[id]; g.add(...hijos); g.position.set(x, 0, z); g.rotation.y = r;
      g.traverse((o) => { o.userData.objeto = id; if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true; }); this.grupo.add(g); this.partes[id] = { g, sube: new Resorte(0, 240, 15) };
    };
    const en = (k: THREE.Object3D, x: number, y: number, z: number) => { k.position.set(x, y, z); return k; };

    // cuaderno de tapa dura, con etiqueta, anillado y un señalador
    const tapa = lienzo(420, 560, (x) => {
      x.fillStyle = '#b5202d'; x.fillRect(0, 0, 420, 560); x.fillStyle = 'rgba(60,4,12,.35)'; x.fillRect(0, 0, 46, 560);
      x.fillStyle = '#fdf8e8'; x.fillRect(96, 110, 268, 170); x.strokeStyle = '#7c1520'; x.lineWidth = 5; x.strokeRect(106, 120, 248, 150);
      x.fillStyle = '#1c2442'; x.textAlign = 'center'; x.font = '700 46px Manuale, serif'; x.fillText('Anatomía', 230, 185); x.fillStyle = '#b9c4dc'; for (const y of [212, 240]) x.fillRect(130, y, 200, 3);
    }).t;
    const cuad = new THREE.Group();
    cuad.add(en(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 1.8), std('#8e1520')), 0, 0.03, 0), en(new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.13, 1.72), std('#fbf6e6', 0.95)), 0.01, 0.12, 0), en(new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 1.8), std('#b5202d')), 0, 0.21, 0));
    const cara = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tapa, roughness: 0.5 })); cuad.add(en(cara, 0, 0.2365, 0));
    for (let i = 0; i < 11; i++) cuad.add(en(new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.017, 8, 18), std('#d8d8d4', 0.25, { metalness: 0.9, envMapIntensity: 2.2 })), -0.66, 0.13, -0.78 + i * 0.156));
    cuad.add(en(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.012, 0.42), std('#ffd968', 0.8)), 0.4, 0.17, 0.98));
    poner('cuaderno', cuad);

    // consola con tres perillas que corren, como las de una radio
    const con = new THREE.Group(), base = tabla(1.5, 0.3, 1.25, m.cajon, 0.07); base.position.y = 0.16; con.add(base);
    con.add(en(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 1.05), std('#24304a', 0.55)), 0, 0.315, 0));
    [[-0.38, -0.2, '#e0a83c'], [0, 0.16, '#c8402f'], [0.38, -0.05, '#4f9f90']].forEach(([x, z, c]) => {
      con.add(en(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.01, 0.78), std('#0c1222', 0.9)), x as number, 0.334, 0));
      for (let i = -2; i <= 2; i++) con.add(en(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.006, 0.012), std('#aab6d0', 0.9)), x as number, 0.332, i * 0.17));
      con.add(en(tabla(0.24, 0.15, 0.13, std(c as string, 0.35) as THREE.Material, 0.04), x as number, 0.41, z as number));
    });
    con.rotation.x = 0.06; poner('ajustes', con);

    // portarretrato con la mascota
    const foto = lienzo(420, 420, (x) => { const g = x.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, '#ffe7c2'); g.addColorStop(1, '#f4b9a0'); x.fillStyle = g; x.fillRect(0, 0, 420, 420); });
    const img = new Image(); img.onload = () => { const x = foto.c.getContext('2d')!, h = 330, w = (h * 188) / 232; x.drawImage(img, (420 - w) / 2, 46, w, h); foto.t.needsUpdate = true; }; img.src = 'data:image/svg+xml,' + encodeURIComponent(MASCOTA.replace('<svg ', '<svg width="752" height="928" '));
    const marco = new THREE.Group(), L = 1.24; for (const [w, h, x, y] of [[L, 0.14, 0, L / 2 - 0.07], [L, 0.14, 0, -L / 2 + 0.07], [0.14, L, -L / 2 + 0.07, 0], [0.14, L, L / 2 - 0.07, 0]]) marco.add(en(tabla(w, h, 0.1, m.bronce, 0.03), x, y, 0));
    marco.add(en(new THREE.Mesh(new THREE.PlaneGeometry(L - 0.2, L - 0.2), new THREE.MeshStandardMaterial({ map: foto.t, roughness: 0.6 })), 0, 0, 0.01), en(new THREE.Mesh(new THREE.BoxGeometry(L - 0.1, L - 0.1, 0.03), std('#4a2a18')), 0, 0, -0.03));
    marco.position.y = 0.55; marco.rotation.x = -0.48; const pata = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.85, 0.03), std('#4a2a18')); pata.position.set(0, 0.4, -0.48); pata.rotation.x = 0.42; poner('creditos', marco, pata);
  }
  set visible(si: boolean) { this.grupo.visible = si; }
  apuntar(ray: THREE.Raycaster): Objeto | undefined { return this.grupo.visible ? ray.intersectObject(this.grupo, true)[0]?.object.userData.objeto : undefined; }
  resaltar(id: Objeto | null) { if (id && id !== this.elegido) this.partes[id].sube.v += 1.6; this.elegido = id; }
  paso(dt: number) {
    if (!this.grupo.visible) return;
    for (const id of OBJETOS) { const p = this.partes[id]; p.sube.obj = this.elegido === id ? 1 : 0; p.sube.paso(dt); p.g.position.y = Math.max(0, p.sube.x) * 0.16; p.g.rotation.y = LUGAR[id][2] * (1 - Math.max(0, p.sube.x)); }
  }
  /** El borde derecho de cada objeto, donde se pega su etiqueta. */
  anclas() { return OBJETOS.map((id) => new THREE.Vector3(LUGAR[id][0] + (id === 'ajustes' ? 0.86 : 0.8), 0.1, LUGAR[id][1] + 0.35)); }
}
