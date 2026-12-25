// Acuerdos entre las partes del modo Depósito (primera persona).
// Unidades: 1 = 1 metro. Y hacia arriba. La sala está centrada en (0, 0), con el piso en y = 0.
// La puerta de entrada está en la pared z = +fondo/2 y se entra mirando hacia -z.
// `giro` va en cuartos de vuelta: rotation.y = giro * PI / 2. Con giro 0 el frente mira a +z; 1, a +x; 2, a -z; 3, a -x.
import type { OpcionesImagen } from '../escena/imagen';
import type * as THREE from 'three';
import type { Atributo } from '../contenido/piezas';
import type { Ajustes, Meta, Nivel } from './ajustes';

/** Las geometrías de MODELOS están en unidades de la mesa: acá se dibujan multiplicadas por esto (fémur: 0,52 m). */
export const ESCALA = 0.22;
export const OJOS = 1.62;
/** Altura de los ojos agachado: alcanza para ver el piso debajo de las mesas y los cajones de abajo. */
export const AGACHADO = 0.86;

export type IdSala = 'huesos' | 'extremos' | 'frio' | 'craneo' | 'aula';
export type Giro = 0 | 1 | 2 | 3;
/** Rectángulo sólido alineado a los ejes. */
export interface Caja { x0: number; x1: number; z0: number; z1: number; alto: number }

// ---------- plano (datos) ----------
export type TipoMueble = 'cajonera' | 'heladera' | 'vitrina';
/** `rotulo` es lo que dice el cartelito: en castellano o en latín, según la partida. */
export interface DefLugar { rotulo: string; pide: Partial<Record<Atributo, string>> }
/** Parte del cuerpo que se muestra en miniatura sobre el mueble. */
export type Pedazo = 'cabeza' | 'torax' | 'abdomen' | 'pelvis' | 'brazo' | 'mano' | 'pierna' | 'pie' | 'columna' | 'esqueleto' | 'cuerpo';
/** `lugares` se lee de izquierda a derecha y de arriba hacia abajo, mirando el frente. Si sobran casilleros, van sin rótulo y no se abren. */
export interface DefMueble { id: string; tipo: TipoMueble; x: number; z: number; giro: Giro; columnas: number; filas: number; cartel: string; lugares: DefLugar[]; pedazo?: Pedazo }
/** Ancho de columna, alto de fila, fondo y zócalo. La huella del mueble es columnas * col por fondo, centrada en (x, z). */
export const MEDIDAS: Record<TipoMueble, { col: number; fila: number; fondo: number; zocalo: number }> = {
  cajonera: { col: 0.95, fila: 0.32, fondo: 0.8, zocalo: 0.1 },
  heladera: { col: 0.95, fila: 0.92, fondo: 0.8, zocalo: 0.14 },
  vitrina: { col: 1.1, fila: 0.55, fondo: 0.55, zocalo: 0.62 },
};
export type TipoApoyo = 'mesa' | 'mesada' | 'escritorio' | 'banco';
/** Donde puede quedar desorden. `w` corre por el eje x del mundo y `d` por el z. */
export interface DefApoyo { tipo: TipoApoyo; x: number; z: number; w: number; d: number; alto: number; /** Escritorio del jugador: acá no queda desorden. */ hub?: boolean }
/** Estantería alta de adorno: solo ocupa lugar y arma los pasillos. */
export interface DefEstanteria { x: number; z: number; w: number; d: number; alto: number }
export interface DefSala {
  id: IdSala; nombre: string; ancho: number; fondo: number; alto: number;
  muebles: DefMueble[]; apoyos: DefApoyo[]; estanterias: DefEstanteria[];
  /** Tablero de la pared de la puerta donde se firma el fin del turno. */
  planilla: { x: number; z: number };
  carrito: { x: number; z: number };
  /** Caja de objetos perdidos, apoyada en el piso. */
  perdidos: { x: number; z: number };
  /** Maniquí con todas las piezas puestas, al lado del escritorio y con lugar para rodearlo. `giro` en radianes. */
  maniqui: { x: number; z: number; giro: number };
  /** Pizarrón de pie con el mapa de la sala. `giro` en radianes. */
  pizarron: { x: number; z: number; giro: number };
}
export type TipoRastro = 'cinta' | 'martillo' | 'resina' | 'ferula' | 'guante' | 'radiografia' | 'plantilla' | 'estetoscopio' | 'lamina' | 'probeta' | 'porotos' | 'dentadura' | 'tarjetas' | 'otoscopio' | 'goniometro' | 'collarin';
/** Hallazgo: algo de estudio que quedó olvidado y enseña a reconocer una pieza. */
export interface DefRastro { id: string; tipo: TipoRastro; titulo: string; texto: string; /** Piezas del turno que ayuda a reconocer. */ piezas: string[]; /** Una línea, para la ficha del cuaderno. */ truco: string }
/** Cómo quedó el desorden: prolijo sobre las mesas, a medias, o tirado por toda la sala. */
export type Reparto = 'mesas' | 'mixto' | 'suelto';
export interface DefTurno { reparto: Reparto; /** Turno al azar: no cuenta para abrir salas. */ libre?: boolean; id: string; sala: IdSala; titulo: string; consigna: string; piezas: Record<string, number>; rastros: DefRastro[] }

// ---------- src/caminar/salas ----------
/** Colores y materiales que los muebles toman de la sala. */
export interface EstiloSala { madera: THREE.Material; mueble: THREE.Material; metal: THREE.Material; acento: string }
export interface Sala {
  grupo: THREE.Group;
  /** Paredes, apoyos, estanterías y adornos que frenan el paso. No incluye los muebles. */
  cajas: Caja[];
  /** Lugares extra para el desorden además de los apoyos y el piso (sillas, alféizares, banquetas). */
  rincones: { x: number; y: number; z: number }[];
  estilo: EstiloSala;
  piso: 'madera' | 'baldosa';
  /** Para apuntarles con la mirada. */
  puerta: THREE.Object3D;
  planilla: THREE.Object3D;
  perdidos: THREE.Object3D;
  paso(dt: number, hora: number): void;
  /** false: sin sombras dinámicas ni detalles caros. */
  calidad(o: boolean | OpcionesImagen): void;
  /** Escribe el avance en la planilla de la pared. */
  anotar(lineas: string[]): void;
  soltar(): void;
}

// ---------- src/caminar/muebles ----------
export interface Lugar {
  readonly def: DefLugar;
  readonly indice: number;
  readonly mueble: Mueble;
  readonly cupo: number;
  /** Se mueve con el cajón. Las piezas guardadas son hijas de este nodo. */
  readonly nodo: THREE.Object3D;
  /** Mallas a las que se les puede apuntar; cada una lleva userData.lugar = este lugar y userData.parte = 'frente' (tabla, puerta, manija, rótulo) o 'adentro'. */
  readonly blancos: THREE.Object3D[];
  /** Silueta del frente (tabla o puertas, con la manija) para dibujarle un contorno. Se mueve con él; su material no se ve. */
  readonly contorno: THREE.Object3D[];
  readonly abierto: boolean;
  readonly sellado: boolean;
  /** Posición y giro del hueco i, en coordenadas de `nodo`. La pieza se apoya con su base (y = 0 de su geometría) en y. Con `tam` (en metros) la centra en su casillero sin que se salga. */
  /** `k`: cuánto se achica la pieza para no invadir el casillero de al lado. */
  hueco(i: number, tam?: { x: number; z: number }): { x: number; y: number; z: number; giro: number; k: number };
  /** Punto del mundo justo enfrente, sobre el piso, donde caen las piezas rechazadas. */
  frente(): THREE.Vector3;
  abrir(): void;
  cerrar(): void;
  /** Muestra el sello verde de completo (o lo saca). Sellado también se puede abrir. */
  sellar(si: boolean): void;
  /** Resalta el rótulo cuando se lo mira. */
  mirar(si: boolean): void;
  /** Sacudida corta: 'bien' al encastrar una pieza, 'mal' al rechazar. */
  sacudir(como: 'bien' | 'mal'): void;
}
export interface Mueble {
  readonly def: DefMueble;
  readonly grupo: THREE.Group;
  readonly caja: Caja;
  readonly lugares: Lugar[];
  paso(dt: number, hora: number): void;
  soltar(): void;
}
/** Lo que un lugar tiene que saber para repartir sus huecos: cuántas piezas entran y el tamaño (en metros) de la más grande que acepta. */
export interface Carga { cupo: number; tam: { w: number; h: number; d: number } }
export type FabricaMueble = (def: DefMueble, cargas: Carga[], estilo: EstiloSala) => Mueble;

// ---------- src/caminar/interfaz ----------
export type IdMejora = 'brazos' | 'carrito' | 'zapatillas' | 'lector' | 'campanita';
export interface DefMejora { id: IdMejora; nombre: string; texto: string; precios: number[] }
/** `nivel`: dificultad con la que se logró esa nota. `puntos` y `tiempo`: mejor puntaje jugando por puntaje y contra reloj. */
export interface Hecho { nota: number; dificil: boolean; nivel?: Nivel; puntos?: number; tiempo?: number }
/** Lo que se va sumando partida tras partida, para los logros. Solo cuenta de dificultad media para arriba. */
export interface Cuentas { piezas: number; turnos: number; perfectos: number; salas: string[]; tipos: string[]; dificiles: string[]; impecables: string[] }
export interface PartidaDeposito {
  turnos: Record<string, Hecho>; mejoras: Partial<Record<IdMejora, number>>; /** Los que quedan para canjear por mejoras. */ puntos: number; /** Todos los que se ganaron: de acá sale el rango y nunca baja. */ total: number; rastros: string[];
  ajustes: Ajustes;
  /** Todos los turnos abiertos, sin orden. */
  libre: boolean;
  logros: Record<string, number>; cuentas: Cuentas;
  /** Ya eligió por dónde empezar. */
  presentado: boolean; tutorial: boolean;
  /** Ya vio el recorrido de la sala de ayudantes. */
  sala: boolean;
  /** Cuántas veces hizo cada acción: los carteles de teclas dejan de mostrar lo que ya se sabe. */
  sabe: Record<string, number>; carteles: 'siempre' | 'principio' | 'nunca'; mapita: boolean;
}
/** Un renglón de la cuenta final: qué fue, cómo se calculó y cuánto dio. */
export interface Renglon { que: string; como: string; puntos: number; suma?: 'subtotal' | 'total' }
export interface Resultado {
  turno: DefTurno; ajustes: Ajustes; nivel: Nivel; meta: Meta; nota: number; segundos: number; guardadas: number; total: number; pistas: number; rechazos: number; rachaMax: number;
  puntos: number; /** Mejor marca anterior en este turno, si había. */ antes: number | null; record: boolean; seAcabo: boolean;
  /** Solo las que quedaron mal o sin guardar. */
  errores: { id: string; nombre: string; estaba: string; iba: string }[];
  /** Lo que se sumó al puntaje general, y de dónde salió. */ ganados: number; detalle: Renglon[]; /** Rango nuevo, si se llegó a uno. */ subio: string | null;
  rastros: DefRastro[]; abreSala: string | null; haySiguiente: boolean;
  /** Logros que se destrabaron recién. */
  logros: string[];
}
/** Qué icono lleva la mira: lo que va a pasar con E o con clic. */
export type TipoMira = 'nada' | 'agarrar' | 'sacar' | 'guardar' | 'cargar' | 'abrir' | 'cerrar' | 'empujar' | 'estacionar' | 'ver' | 'tocar' | 'firmar' | 'elegir' | 'comprar' | 'salir' | 'lleno';
// ---------- agregados a src/sonido.ts ----------
export interface SonidoDeposito {
  paso(piso: 'madera' | 'baldosa', corriendo: boolean): void;
  /** Ruedas del carrito, sonido continuo: 0 lo apaga. Se llama en cada cuadro. */
  ruedas(velocidad: number): void;
  heladera(abre: boolean): void;
  vidrio(abre: boolean): void;
  /** Fondo continuo de la sala, muy bajo; null lo apaga con un fundido. */
  ambiente(sala: IdSala | null): void;
  compra(): void;
  /** Campanita de mostrador, clara y larga. */
  campana(): void;
}
