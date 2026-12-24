// Salas, turnos, mejoras y rastros del modo Depósito. BORRADOR: revisar la anatomía contra la bibliografía de la cátedra.
import { PIEZAS, conLado, type Atributo } from '../contenido/piezas';
import { acepta } from '../reglas/clasificar';
import type { Ajustes } from './ajustes';
import type { DefLugar, DefMejora, DefMueble, DefSala, DefTurno, PartidaDeposito, TipoMueble } from './tipos';

/** Un lugar antes de saber cómo se juega: según los ajustes queda uno solo o se parte en derecho e izquierdo. */
export interface LugarBase { rotulo: string; latin: string; pide: Partial<Record<Atributo, string>>; /** Desde qué ajuste se separa el par. */ par?: 'algunos' | 'todos' }
export type MuebleBase = Omit<DefMueble, 'columnas' | 'filas' | 'lugares'> & { lugares: LugarBase[] };
export type SalaBase = Omit<DefSala, 'muebles'> & { muebles: MuebleBase[] };

const SEPARA = new Set(['Fémur', 'Coxal', 'Escápula', 'Pulmón', 'Riñón']);
const nom = (...nombres: string[]): LugarBase[] => nombres.flatMap((nombre) => {
  const p = PIEZAS.find((x) => x.nombre === nombre); // si todavía no tiene modelo, no se le hace lugar
  return p ? [{ rotulo: nombre, latin: p.latin.replace(/ \(.*\)/, ''), pide: { nombre }, par: p.lado ? (SEPARA.has(nombre) ? 'algunos' : 'todos') : undefined }] : [];
});
const cat = (rotulo: string, latin: string, pide: Partial<Record<Atributo, string>>): LugarBase => ({ rotulo, latin, pide });

export const SALAS: SalaBase[] = [
  {
    id: 'huesos', nombre: 'Archivo de huesos', ancho: 20, fondo: 14, alto: 4.4,
    muebles: [
      { id: 'inferior', tipo: 'cajonera', x: -9.55, z: -1.5, giro: 1, cartel: 'Miembro inferior', pedazo: 'pierna', lugares: nom('Fémur', 'Coxal', 'Tibia', 'Peroné', 'Rótula', 'Calcáneo') },
      { id: 'superior', tipo: 'cajonera', x: 9.55, z: -1.5, giro: 3, cartel: 'Miembro superior', pedazo: 'brazo', lugares: nom('Húmero', 'Escápula', 'Radio', 'Cúbito', 'Clavícula', 'Escafoides') },
      { id: 'tronco', tipo: 'cajonera', x: -4, z: -6.55, giro: 0, cartel: 'Tronco', pedazo: 'columna', lugares: nom('Atlas', 'Axis', 'Vértebra cervical', 'Vértebra prominente', 'Vértebra torácica', 'Vértebra lumbar', 'Sacro', 'Cóccix', 'Esternón', 'Costilla', 'Primera costilla', 'Duodécima costilla') },
      { id: 'cabeza', tipo: 'vitrina', x: 4, z: -6.68, giro: 0, cartel: 'Cabeza', pedazo: 'cabeza', lugares: nom('Frontal', 'Mandíbula') },
    ],
    apoyos: [
      { tipo: 'mesa', x: -4.3, z: 1.2, w: 2.8, d: 1.2, alto: 0.78 }, { tipo: 'mesa', x: 4.3, z: 1.2, w: 2.8, d: 1.2, alto: 0.78 },
      { tipo: 'escritorio', x: 0, z: -2.6, w: 2, d: 0.95, alto: 0.78, hub: true }, { tipo: 'banco', x: -4.3, z: 2.5, w: 2.2, d: 0.36, alto: 0.46 },
    ],
    estanterias: [{ x: -6.6, z: 4.6, w: 0.6, d: 3.4, alto: 3 }, { x: 6.6, z: 4.6, w: 0.6, d: 3.4, alto: 3 }],
    planilla: { x: 1.9, z: 7 }, carrito: { x: -1.9, z: 4.6 }, perdidos: { x: 3.3, z: 6.5 }, maniqui: { x: 1.85, z: -2.5, giro: -0.25 }, pizarron: { x: -2.05, z: -2.75, giro: 0.35 },
  },
  {
    id: 'extremos', nombre: 'Sala de mano y pie', ancho: 18, fondo: 12, alto: 4,
    muebles: [
      { id: 'carpo', tipo: 'cajonera', x: -8.55, z: -1.2, giro: 1, cartel: 'Carpo', pedazo: 'mano', lugares: nom('Escafoides', 'Semilunar', 'Piramidal', 'Pisiforme', 'Trapecio', 'Trapezoide', 'Hueso grande', 'Ganchoso') },
      { id: 'metacarpo', tipo: 'cajonera', x: -3.6, z: -5.55, giro: 0, cartel: 'Metacarpo y dedos', pedazo: 'mano', lugares: nom('Primer metacarpiano', 'Segundo metacarpiano', 'Tercer metacarpiano', 'Cuarto metacarpiano', 'Quinto metacarpiano', 'Falange proximal de la mano', 'Falange media de la mano', 'Falange distal de la mano') },
      { id: 'tarso', tipo: 'cajonera', x: 3.6, z: -5.55, giro: 0, cartel: 'Tarso', pedazo: 'pie', lugares: nom('Calcáneo', 'Astrágalo', 'Navicular', 'Cuboides', 'Cuneiforme medial', 'Cuneiforme intermedio', 'Cuneiforme lateral') },
      { id: 'metatarso', tipo: 'cajonera', x: 8.55, z: -1.2, giro: 3, cartel: 'Metatarso y dedos', pedazo: 'pie', lugares: nom('Primer metatarsiano', 'Segundo metatarsiano', 'Tercer metatarsiano', 'Cuarto metatarsiano', 'Quinto metatarsiano', 'Falange proximal del pie', 'Falange distal del pie') },
    ],
    apoyos: [
      { tipo: 'mesa', x: -4, z: 1, w: 2.8, d: 1.2, alto: 0.78 }, { tipo: 'mesa', x: 4, z: 1, w: 2.8, d: 1.2, alto: 0.78 },
      { tipo: 'escritorio', x: 0, z: -2, w: 2, d: 0.95, alto: 0.78, hub: true }, { tipo: 'banco', x: 4, z: 2.2, w: 2, d: 0.36, alto: 0.46 },
    ],
    estanterias: [{ x: -6.4, z: 4.6, w: 2.6, d: 0.6, alto: 2.6 }],
    planilla: { x: 1.9, z: 6 }, carrito: { x: -1.8, z: 3.8 }, perdidos: { x: 3.4, z: 5.5 }, maniqui: { x: 1.85, z: -1.9, giro: -0.25 }, pizarron: { x: -2.05, z: -2.15, giro: 0.35 },
  },
  {
    id: 'frio', nombre: 'Cámara fría', ancho: 18, fondo: 12, alto: 3.6,
    muebles: [
      { id: 'torax', tipo: 'heladera', x: -4.2, z: -5.55, giro: 0, cartel: 'Tórax', pedazo: 'torax', lugares: nom('Corazón', 'Pulmón', 'Tráquea', 'Esófago', 'Timo', 'Diafragma') },
      { id: 'abdomen', tipo: 'heladera', x: 4.2, z: -5.55, giro: 0, cartel: 'Abdomen', pedazo: 'abdomen', lugares: nom('Hígado', 'Vesícula biliar', 'Estómago', 'Duodeno', 'Páncreas', 'Bazo', 'Apéndice') },
      { id: 'urinario', tipo: 'heladera', x: 8.55, z: -0.6, giro: 3, cartel: 'Riñones y compañía', pedazo: 'abdomen', lugares: nom('Riñón', 'Glándula suprarrenal', 'Uréter', 'Vejiga') },
      { id: 'grandes', tipo: 'heladera', x: -8.55, z: -3.5, giro: 1, cartel: 'Piezas grandes', pedazo: 'cuerpo', lugares: nom('Intestino delgado', 'Intestino grueso', 'Encéfalo') },
      { id: 'pelvis', tipo: 'heladera', x: -8.55, z: 0.5, giro: 1, cartel: 'Aparato reproductor', pedazo: 'pelvis', lugares: nom('Útero', 'Trompa uterina', 'Ovario', 'Próstata', 'Testículo', 'Conducto deferente', 'Vesícula seminal') },
    ],
    apoyos: [
      { tipo: 'mesada', x: -3.8, z: 0.4, w: 2.6, d: 1, alto: 0.9 }, { tipo: 'mesada', x: 3.8, z: 0.4, w: 2.6, d: 1, alto: 0.9 },
      { tipo: 'mesada', x: 0, z: -1.9, w: 2, d: 0.9, alto: 0.9, hub: true }, { tipo: 'banco', x: 6.2, z: 5.4, w: 2, d: 0.4, alto: 0.46 },
    ],
    estanterias: [{ x: -5.6, z: 4.9, w: 2.6, d: 0.6, alto: 2.2 }],
    planilla: { x: 1.9, z: 6 }, carrito: { x: -1.8, z: 3.8 }, perdidos: { x: 3.4, z: 5.5 }, maniqui: { x: 1.8, z: -1.8, giro: -0.25 }, pizarron: { x: -2.05, z: -2.05, giro: 0.35 },
  },
  {
    id: 'craneo', nombre: 'Gabinete de cabeza y cuello', ancho: 20, fondo: 13, alto: 4.2,
    muebles: [
      { id: 'neurocraneo', tipo: 'cajonera', x: -9.55, z: -1.4, giro: 1, cartel: 'Neurocráneo', pedazo: 'cabeza', lugares: nom('Frontal', 'Parietal', 'Temporal', 'Occipital', 'Esfenoides', 'Etmoides') },
      { id: 'cara', tipo: 'cajonera', x: -4.4, z: -6.05, giro: 0, cartel: 'Huesos de la cara y cuello', pedazo: 'cabeza', lugares: nom('Maxilar', 'Mandíbula', 'Cigomático', 'Nasal', 'Lagrimal', 'Palatino', 'Cornete inferior', 'Vómer', 'Hioides', 'Martillo', 'Yunque', 'Estribo') },
      { id: 'dientes', tipo: 'vitrina', x: 0.6, z: -6.18, giro: 0, cartel: 'Dientes', lugares: nom('Incisivo', 'Canino', 'Premolar', 'Molar') },
      { id: 'nervioso', tipo: 'heladera', x: 5.6, z: -6.05, giro: 0, cartel: 'Encéfalo y sentidos', pedazo: 'cabeza', lugares: nom('Encéfalo', 'Cerebelo', 'Tronco encefálico', 'Hipófisis', 'Médula espinal', 'Ojo') },
      { id: 'cuello', tipo: 'heladera', x: 9.55, z: -0.75, giro: 3, cartel: 'Boca, cuello y glándulas', pedazo: 'cabeza', lugares: nom('Lengua', 'Laringe', 'Tiroides', 'Parótida', 'Glándula submandibular', 'Glándula sublingual', 'Glándula lagrimal', 'Amígdala palatina') },
    ],
    apoyos: [
      { tipo: 'mesa', x: -4.4, z: 1.2, w: 2.8, d: 1.2, alto: 0.78 }, { tipo: 'mesa', x: 4.4, z: 1.2, w: 2.8, d: 1.2, alto: 0.78 },
      { tipo: 'escritorio', x: 0, z: -2.2, w: 2, d: 0.95, alto: 0.78, hub: true }, { tipo: 'banco', x: -4.4, z: 2.5, w: 2.2, d: 0.36, alto: 0.46 },
    ],
    estanterias: [{ x: -7, z: 4.4, w: 0.6, d: 3, alto: 3 }, { x: 7, z: 4.4, w: 0.6, d: 3, alto: 3 }],
    planilla: { x: 1.9, z: 6.5 }, carrito: { x: -1.9, z: 4.2 }, perdidos: { x: 3.4, z: 6 }, maniqui: { x: 1.85, z: -2.1, giro: -0.25 }, pizarron: { x: -2.05, z: -2.35, giro: 0.35 },
  },
  {
    id: 'aula', nombre: 'Aula de prácticos', ancho: 24, fondo: 16, alto: 4.8,
    muebles: [
      { id: 'forma', tipo: 'cajonera', x: -11.55, z: -2, giro: 1, cartel: 'Huesos por forma', pedazo: 'esqueleto', lugares: [
        cat('Largos del brazo', 'Ossa longa membri superioris', { forma: 'largo', region: 'miembro superior' }), cat('Largos de la pierna', 'Ossa longa membri inferioris', { forma: 'largo', region: 'miembro inferior' }), cat('Sesamoideos', 'Ossa sesamoidea', { forma: 'sesamoideo' }),
        cat('Planos del brazo', 'Ossa plana membri superioris', { forma: 'plano', region: 'miembro superior' }), cat('Coxales', 'Ossa coxae', { nombre: 'Coxal' }), cat('Cortos', 'Ossa brevia', { forma: 'corto' }),
        cat('Planos del tronco', 'Ossa plana trunci', { forma: 'plano', region: 'tronco' }), cat('Irregulares del tronco', 'Ossa irregularia trunci', { forma: 'irregular', region: 'tronco' })] },
      { id: 'cabezas', tipo: 'vitrina', x: 11.68, z: -5.2, giro: 3, cartel: 'Cabeza', pedazo: 'cabeza', lugares: [cat('Planos del cráneo', 'Ossa plana cranii', { forma: 'plano', region: 'cabeza' }), cat('Irregulares del cráneo', 'Ossa irregularia cranii', { forma: 'irregular', region: 'cabeza' })] },
      { id: 'sistemas', tipo: 'heladera', x: 11.55, z: 0.6, giro: 3, cartel: 'Órganos por sistema', pedazo: 'cuerpo', lugares: [
        cat('Circulatorio', 'Systema cardiovasculare', { sistema: 'circulatorio' }), cat('Respiratorio', 'Systema respiratorium', { sistema: 'respiratorio' }), cat('Digestivo', 'Systema digestorium', { sistema: 'digestivo' }), cat('Urinario', 'Systema urinarium', { sistema: 'urinario' }),
        cat('Endocrino', 'Glandulae endocrinae', { sistema: 'endocrino' }), cat('Linfático', 'Systema lymphoideum', { sistema: 'linfático' }), cat('Nervioso', 'Systema nervosum', { sistema: 'nervioso' }), cat('Reproductor', 'Systemata genitalia', { sistema: 'reproductor' })] },
    ],
    apoyos: [
      { tipo: 'mesa', x: -5, z: -1.2, w: 3, d: 1.2, alto: 0.78 }, { tipo: 'mesa', x: 0, z: -1.2, w: 3, d: 1.2, alto: 0.78 }, { tipo: 'mesa', x: 5, z: -1.2, w: 3, d: 1.2, alto: 0.78 },
      { tipo: 'mesa', x: -5, z: 2.4, w: 3, d: 1.2, alto: 0.78 }, { tipo: 'mesa', x: 0, z: 2.4, w: 3, d: 1.2, alto: 0.78 }, { tipo: 'mesa', x: 5, z: 2.4, w: 3, d: 1.2, alto: 0.78 },
      { tipo: 'escritorio', x: 0, z: -5.4, w: 2.4, d: 0.95, alto: 0.78, hub: true },
    ],
    estanterias: [],
    planilla: { x: 1.9, z: 8 }, carrito: { x: -1.9, z: 5.8 }, perdidos: { x: 3.6, z: 7.5 }, maniqui: { x: 2.1, z: -5.2, giro: -0.25 }, pizarron: { x: -3.3, z: -5.6, giro: 0.45 },
  },
];

/** Los lugares de un mueble según cómo se juega. */
function abrirLugares(m: MuebleBase, a: Pick<Ajustes, 'lados' | 'rotulos'>): DefLugar[] {
  return m.lugares.flatMap((l): DefLugar[] => {
    const t = a.rotulos === 'latin' ? l.latin : l.rotulo;
    if (!l.par || a.lados === 'no' || (a.lados === 'algunos' && l.par === 'todos')) return [{ rotulo: t, pide: l.pide }];
    return (['derecho', 'izquierdo'] as const).map((lado) => ({
      rotulo: a.rotulos === 'latin' ? `${t}, ${lado === 'derecho' ? 'dext.' : 'sin.'}` : conLado(PIEZAS.find((p) => p.nombre === l.pide.nombre && p.lado === lado)!), pide: { ...l.pide, lado },
    }));
  });
}
const FILAS: Record<TipoMueble, (n: number) => number> = { cajonera: (n) => (n > 12 ? 4 : 3), heladera: () => 2, vitrina: () => 2 };
/** Arma la sala para una partida: cada mueble toma el ancho que necesita. */
export function salaPara(id: string, a: Pick<Ajustes, 'lados' | 'rotulos'>): DefSala {
  const s = SALAS.find((x) => x.id === id)!;
  return { ...s, muebles: s.muebles.map((m) => { const lugares = abrirLugares(m, a), filas = FILAS[m.tipo](lugares.length); return { ...m, lugares, filas, columnas: Math.max(2, Math.ceil(lugares.length / filas)) }; }) };
}
/** En qué mueble de la sala va cada pieza. Vale para cualquier ajuste. */
export function muebleDe(sala: string, id: string): MuebleBase | undefined {
  const p = PIEZAS.find((x) => x.id === id); return p && SALAS.find((s) => s.id === sala)?.muebles.find((m) => m.lugares.some((l) => acepta(p, l)));
}

const cuantas = (n: number, ids: string) => Object.fromEntries(ids.split(' ').filter((i) => PIEZAS.some((p) => p.id === i)).map((i) => [i, n]));
export const TURNOS: DefTurno[] = [
  { id: 'd1', sala: 'huesos', titulo: 'Después del práctico', consigna: 'Pasaron cinco comisiones y dejaron todo sobre las mesas. Cada hueso tiene su cajón con nombre. En algunos ya hay huesos guardados: el resto está por ahí. Cerralos cuando estén completos.',
    reparto: 'mesas',
    piezas: { ...cuantas(9, 'costilla'), ...cuantas(10, 'rotula'), ...cuantas(7, 'tibia radio vertebra clavicula'), ...cuantas(6, 'humero_d femur_d femur_i esternon mandibula') },
    rastros: [
      { id: 'r1', tipo: 'nota', titulo: 'Papelito doblado', texto: '¿Alguien entendió la diferencia entre radio y cúbito? Contestar abajo.\n\nAbajo: "el radio gira, el cúbito aguanta".' },
      { id: 'r2', tipo: 'anteojos', titulo: 'Anteojos', texto: 'Con razón confundió el húmero con el fémur.' }] },
  { id: 'd2', sala: 'huesos', titulo: 'Semana de parciales', consigna: 'Hoy usaron todo. Ojo con los pares: el derecho y el izquierdo van en cajones distintos.',
    reparto: 'mixto',
    piezas: { ...cuantas(9, 'escafoides'), ...cuantas(6, 'rotula costilla vertebra atlas axis cervical prominente toracica coccix'), ...cuantas(4, 'costilla_1 costilla_12'), ...cuantas(7, 'clavicula calcaneo'), ...cuantas(6, 'tibia perone humero_d radio cubito mandibula'), ...cuantas(5, 'femur_d femur_i escapula_d escapula_i frontal esternon'), ...cuantas(4, 'coxal_d coxal_i sacro') },
    rastros: [
      { id: 'r3', tipo: 'mochila', titulo: 'Mochila', texto: 'Adentro hay tres resaltadores secos, un cuarto de alfajor y un apunte que dice "ESTO NO ENTRA". Entraba.' },
      { id: 'r4', tipo: 'nota', titulo: 'Machete diminuto', texto: 'Letra de medio milímetro. Los ocho huesos del carpo, en orden. Lo copió tantas veces que seguro ya se los sabe.' },
      { id: 'r5', tipo: 'mate', titulo: 'Mate frío', texto: 'Todavía tiene yerba. En el depósito no se toma mate. Todo el mundo toma mate en el depósito.' }] },
  { id: 'e1', sala: 'extremos', titulo: 'Veintisiete huesos', consigna: 'Una comisión desarmó las manos articuladas para contarlas. Son veintisiete huesos cada una. Hay que guardar todo por fila.',
    reparto: 'mesas',
    piezas: { ...cuantas(6, 'escafoides semilunar piramidal pisiforme trapecio trapezoide hueso_grande ganchoso'), ...cuantas(5, 'metacarpiano_1 metacarpiano_2 metacarpiano_3 metacarpiano_4 metacarpiano_5'), ...cuantas(5, 'falange_proximal_mano falange_media_mano falange_distal_mano') },
    rastros: [
      { id: 'r15', tipo: 'nota', titulo: 'Regla en una servilleta', texto: 'Fila de arriba, desde el pulgar: escafoides, semilunar, piramidal, pisiforme.\nFila de abajo: trapecio, trapezoide, grande, ganchoso.\n\n"El trapecio va con el pulgar". Subrayado tres veces.' },
      { id: 'r16', tipo: 'taza', titulo: 'Taza sin manija', texto: 'Alguien la agarraba igual. Oposición del pulgar, le dicen.' }] },
  { id: 'e2', sala: 'extremos', titulo: 'Pisando huesitos', consigna: 'Se cayó la caja de los pies y se mezcló con la de las manos. Un metacarpiano y un metatarsiano no son lo mismo: mirales la base.',
    reparto: 'suelto',
    piezas: { ...cuantas(5, 'calcaneo astragalo navicular cuboides cuna_medial cuna_intermedia cuna_lateral'), ...cuantas(4, 'metatarsiano_1 metatarsiano_2 metatarsiano_3 metatarsiano_4 metatarsiano_5 falange_proximal_pie falange_distal_pie'), ...cuantas(3, 'metacarpiano_1 metacarpiano_2 metacarpiano_3 metacarpiano_4 metacarpiano_5 falange_proximal_mano falange_media_mano falange_distal_mano'), ...cuantas(3, 'semilunar piramidal trapecio hueso_grande ganchoso') },
    rastros: [
      { id: 'r17', tipo: 'mochila', titulo: 'Mochila de básquet', texto: 'Hay una venda, dos zapatillas de distinto número y una nota de kinesiología: "reposo, por favor, en serio".' },
      { id: 'r18', tipo: 'nota', titulo: 'Cartel de la caja', texto: 'PIES. No confundir con MANOS.\n\nAbajo, con otra letra: "¿y cómo?". Más abajo: "los del pie son más largos y finitos".' }] },
  { id: 'd3', sala: 'frio', titulo: 'Corte de luz', consigna: 'Se cortó la luz y sacaron todo a las mesadas. Volvió recién. Guardá los órganos antes de que se note.',
    reparto: 'mesas',
    piezas: { ...cuantas(9, 'vejiga bazo'), ...cuantas(7, 'corazon rinon_d rinon_i'), ...cuantas(5, 'estomago encefalo traquea timo diafragma duodeno'), ...cuantas(5, 'pulmon_d pulmon_i higado') },
    rastros: [
      { id: 'r6', tipo: 'taza', titulo: 'Taza', texto: 'Dice "La mejor ayudante". No tiene nombre. Las cuatro ayudantes aseguran que es suya.' },
      { id: 'r7', tipo: 'nota', titulo: 'Cartel despegado', texto: 'NO GUARDAR LA VIANDA EN ESTA HELADERA.\n\nAgregado con birome: "ni en la de al lado".' }] },
  { id: 'd4', sala: 'frio', titulo: 'Comisión de los viernes', consigna: 'No quedó nada en su lugar, ni en las mesadas. Si dudás entre dos parecidos, miralos de cerca con el clic derecho.',
    reparto: 'suelto',
    piezas: { ...cuantas(7, 'suprarrenal vesicula'), ...cuantas(5, 'esofago pancreas bazo rinon_d rinon_i vejiga ureter apendice timo prostata testiculo vesicula_seminal conducto_deferente utero ovario trompa'), ...cuantas(4, 'corazon traquea estomago duodeno'), ...cuantas(3, 'encefalo diafragma pulmon_d pulmon_i higado intestino_delgado intestino_grueso') },
    rastros: [
      { id: 'r8', tipo: 'campera', titulo: 'Campera', texto: 'Hace frío acá adentro y se la olvidó igual. En el bolsillo hay un boleto y una lista: pan, leche, aprobar.' },
      { id: 'r9', tipo: 'llaves', titulo: 'Llaves', texto: 'El llavero es un riñoncito de plástico. Tiene escrito "el otro lo tiene Juli".' },
      { id: 'r10', tipo: 'nota', titulo: 'Hoja de práctico', texto: 'Pregunta 4: ¿qué función cumple la vesícula?\nRespuesta: "acompañar".\nCorrección en rojo: "medio punto por el cariño".' }] },
  { id: 'c1', sala: 'craneo', titulo: 'Rompecabezas', consigna: 'El cráneo desarmable volvió de una muestra hecho pedazos. Los del neurocráneo van a la izquierda y los de la cara, al fondo.',
    reparto: 'mesas',
    piezas: { ...cuantas(5, 'frontal parietal temporal occipital esfenoides etmoides'), ...cuantas(5, 'maxilar mandibula cigomatico nasal hioides'), ...cuantas(4, 'lagrimal palatino cornete vomer'), ...cuantas(5, 'incisivo canino premolar molar') },
    rastros: [
      { id: 'r19', tipo: 'nota', titulo: 'Instrucciones del cráneo', texto: 'Paso 1: ubicar el esfenoides.\nPaso 2: todo toca al esfenoides.\nPaso 3: volver al paso 1.' },
      { id: 'r20', tipo: 'anteojos', titulo: 'Anteojos de lectura', texto: 'Se apoyan en los nasales y se enganchan en los temporales. Bueno, casi: se enganchan en la oreja.' }] },
  { id: 'c2', sala: 'craneo', titulo: 'Del cuello para arriba', consigna: 'Hoy hubo práctico de cabeza y cuello completo. Hay huesitos de papel, glándulas y ojos que te miran.',
    reparto: 'suelto',
    piezas: { ...cuantas(5, 'cerebelo tronco_encefalico hipofisis ojo lengua laringe submandibular sublingual glandula_lagrimal tiroides parotida amigdala'), ...cuantas(3, 'encefalo medula_espinal parietal temporal occipital esfenoides etmoides frontal'), ...cuantas(3, 'maxilar cigomatico palatino cornete vomer hioides lagrimal nasal martillo yunque estribo'), ...cuantas(4, 'canino premolar molar incisivo') },
    rastros: [
      { id: 'r21', tipo: 'auriculares', titulo: 'Auriculares chiquitos', texto: 'Dejados justo al lado de los temporales. Adentro del temporal está el oído: capaz fue a propósito.' },
      { id: 'r22', tipo: 'mate', titulo: 'Termo con stickers', texto: 'Uno dice "glándulas salivales: trabajando desde la primera cebada".' }] },
  { id: 'd5', sala: 'aula', titulo: 'Repaso general', consigna: 'Acá los rótulos no dicen el nombre: dicen de qué tipo es. Pensá qué tienen en común.',
    reparto: 'mixto',
    piezas: { ...cuantas(10, 'rotula escafoides'), ...cuantas(8, 'vertebra corazon suprarrenal'), ...cuantas(6, 'bazo vejiga'), ...cuantas(4, 'humero_d femur_d clavicula calcaneo rinon_d rinon_i encefalo frontal mandibula vesicula timo parietal astragalo metacarpiano_1'), ...cuantas(3, 'radio tibia escapula_d escapula_i coxal_d coxal_i esternon pulmon_d pulmon_i estomago higado') },
    rastros: [
      { id: 'r11', tipo: 'paraguas', titulo: 'Paraguas', texto: 'Hoy no llovió. Es de marzo.' },
      { id: 'r12', tipo: 'libro', titulo: 'Tomo 2', texto: 'De la biblioteca. Vence hace once años. En la última página alguien escribió "aprobé, gracias" y otra persona, "yo también".' }] },
  { id: 'd6', sala: 'aula', titulo: 'La noche antes del final', consigna: 'Mañana hay mesa y todo el mundo pasó a repasar. Manos, cráneos, órganos: está todo mezclado. Es el último turno.',
    reparto: 'suelto',
    piezas: { ...cuantas(7, 'rotula escafoides'), ...cuantas(6, 'vertebra atlas costilla corazon bazo suprarrenal'), ...cuantas(6, 'calcaneo vejiga vesicula'), ...cuantas(4, 'clavicula rinon_d rinon_i encefalo frontal mandibula sacro esternon traquea'), ...cuantas(3, 'humero_d radio cubito femur_d femur_i tibia perone escapula_d escapula_i coxal_d coxal_i pulmon_d pulmon_i estomago higado'), ...cuantas(3, 'temporal occipital vomer axis semilunar cuboides metatarsiano_5 falange_distal_mano costilla_1 cerebelo laringe hipofisis prostata utero') },
    rastros: [
      { id: 'r13', tipo: 'auriculares', titulo: 'Auriculares', texto: 'Todavía suena algo. Es una clase grabada, a velocidad doble.' },
      { id: 'r14', tipo: 'nota', titulo: 'Nota para vos', texto: 'Siempre está todo en su lugar y nunca supimos quién lo hacía. Mañana rendimos. Gracias.\n\nComisión 7' }] },
];

export const MEJORAS: DefMejora[] = [
  { id: 'brazos', nombre: 'Práctica con las pilas', texto: 'Un lugar más en la mano. Se puede canjear tres veces.', precios: [1000, 2500, 5000] },
  { id: 'carrito', nombre: 'Bandeja extra', texto: 'Seis lugares más en el carrito.', precios: [2500, 5000] },
  { id: 'zapatillas', nombre: 'Zapatillas cómodas', texto: 'Caminás más rápido, también con el carrito.', precios: [2000, 4000] },
  { id: 'lector', nombre: 'Lector de etiquetas', texto: 'Al mirar un rótulo ves cuántas piezas faltan ahí, sin tener que abrirlo.', precios: [3000] },
  { id: 'campanita', nombre: 'Campanita de bolsillo', texto: 'Con la G hacés brillar las piezas sueltas desde donde estés, sin volver al escritorio.', precios: [2000] },
];
/** En la campaña los turnos se abren de a uno; en modo libre están todos. */
export const abierto = (p: Pick<PartidaDeposito, 'libre' | 'turnos'>, i: number) => p.libre || i === 0 || TURNOS[i].id in p.turnos || TURNOS[i - 1].id in p.turnos;
export const CUPO = { brazos: 5, porBrazos: 1, carrito: 18, porCarrito: 6 };

/** Turno al azar con cualquier pieza que tenga lugar en la sala. */
export function turnoLibre(sala: SalaBase, n = 90): DefTurno {
  const ids = PIEZAS.filter((p) => !p.espejo && sala.muebles.flatMap((m) => m.lugares).filter((l) => acepta(p, l)).length === 1).map((p) => p.id).sort(() => Math.random() - 0.5);
  const piezas: Record<string, number> = {}; let van = 0;
  for (const id of ids) { if (van >= n) break; piezas[id] = 1; van++; }
  while (van < n) { const quedan = ids.filter((i) => piezas[i] && piezas[i] < 9); if (!quedan.length) break; const id = quedan[Math.floor(Math.random() * quedan.length)]; piezas[id]++; van++; }
  return { id: 'libre-' + sala.id, sala: sala.id, titulo: 'Turno extra', consigna: 'Nadie te lo pidió, pero acá estás. Otra comisión, otro desorden.', reparto: (['mesas', 'mixto', 'suelto'] as const)[Math.floor(Math.random() * 3)], piezas, rastros: [], libre: true };
}
