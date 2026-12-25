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
  { id: 'd1', sala: 'huesos', titulo: 'Después del práctico', consigna: 'Pasaron cinco comisiones y no guardaron nada. Cada hueso tiene su cajón con nombre. En algunos ya hay huesos guardados: el resto está por ahí. Cerralos cuando estén completos.',
    reparto: 'mesas',
    piezas: { ...cuantas(9, 'costilla'), ...cuantas(10, 'rotula'), ...cuantas(7, 'tibia radio vertebra clavicula'), ...cuantas(6, 'humero_d femur_d femur_i esternon mandibula') },
    rastros: [
      { id: 'r1', tipo: 'cinta', titulo: 'Cinta métrica', piezas: ['femur_d', 'femur_i'], texto: 'Tiene una marca roja en 45 cm: es lo que mide el fémur de alguien de 1,80. El fémur es el hueso más largo del cuerpo y mide cerca de la cuarta parte de la altura.', truco: 'Es el hueso más largo: mide cerca de la cuarta parte de la altura.' },
      { id: 'r2', tipo: 'martillo', titulo: 'Martillo de reflejos', piezas: ['rotula', 'tibia'], texto: 'Se golpea justo debajo de la rótula, sobre el ligamento que la une a la tibia. Ese ligamento sale de la punta de la rótula, así que la punta va siempre para abajo.', truco: 'La punta de la rótula va hacia abajo: de ahí sale el ligamento que llega a la tibia.' }] },
  { id: 'd2', sala: 'huesos', titulo: 'Semana de parciales', consigna: 'Hoy usaron todo. Ojo con los pares: el derecho y el izquierdo van en cajones distintos.',
    reparto: 'mixto',
    piezas: { ...cuantas(9, 'escafoides'), ...cuantas(6, 'rotula costilla vertebra atlas axis cervical prominente toracica coccix'), ...cuantas(4, 'costilla_1 costilla_12'), ...cuantas(7, 'clavicula calcaneo'), ...cuantas(6, 'tibia perone humero_d radio cubito mandibula'), ...cuantas(5, 'femur_d femur_i escapula_d escapula_i frontal esternon'), ...cuantas(4, 'coxal_d coxal_i sacro') },
    rastros: [
      { id: 'r3', tipo: 'resina', titulo: 'Vértebra en resina', piezas: ['cervical', 'toracica', 'vertebra'], texto: 'Una cervical metida en un bloque transparente, para mirarla por todos lados. Tiene un agujero en cada apófisis transversa, y eso solo pasa en las cervicales. Si no hay agujeros, buscá las carillas para las costillas: con carillas es torácica, sin carillas es lumbar.', truco: 'Agujeros en las transversas, cervical. Carillas para costillas, torácica. Ninguna de las dos, lumbar.' },
      { id: 'r4', tipo: 'ferula', titulo: 'Férula de antebrazo', piezas: ['radio', 'cubito'], texto: 'Sostiene la muñeca y deja el pulgar libre. El radio corre de ese lado, el del pulgar, y ahí se toma el pulso. El cúbito va del lado del meñique.', truco: 'El radio va del lado del pulgar, donde se toma el pulso. El cúbito, del lado del meñique.' }] },
  { id: 'e1', sala: 'extremos', titulo: 'Veintisiete huesos', consigna: 'Una comisión desarmó las manos articuladas para contarlas. Son veintisiete huesos cada una. Hay que guardar todo por fila.',
    reparto: 'mesas',
    piezas: { ...cuantas(6, 'escafoides semilunar piramidal pisiforme trapecio trapezoide hueso_grande ganchoso'), ...cuantas(5, 'metacarpiano_1 metacarpiano_2 metacarpiano_3 metacarpiano_4 metacarpiano_5'), ...cuantas(5, 'falange_proximal_mano falange_media_mano falange_distal_mano') },
    rastros: [
      { id: 'r15', tipo: 'guante', titulo: 'Guante dibujado', piezas: ['escafoides', 'semilunar', 'piramidal', 'pisiforme', 'trapecio', 'trapezoide', 'hueso_grande', 'ganchoso'], texto: 'Alguien marcó con fibra los ocho huesos de la muñeca. Son dos filas de cuatro y se cuentan desde el pulgar. La primera: escafoides, semilunar, piramidal y pisiforme. La que toca los dedos: trapecio, trapezoide, hueso grande y ganchoso.', truco: 'Desde el pulgar: escafoides, semilunar, piramidal, pisiforme. Fila de los dedos: trapecio, trapezoide, grande, ganchoso.' },
      { id: 'r16', tipo: 'radiografia', titulo: 'Radiografía de mano', piezas: ['escafoides'], texto: 'Tiene un círculo rojo en el escafoides, el hueso del carpo que más se quiebra. Para ubicarlo en tu mano, estirá el pulgar hacia atrás: en la muñeca se hace un huequito, y en el fondo está el escafoides.', truco: 'Estirá el pulgar hacia atrás: está en el fondo del huequito que se hace en la muñeca.' }] },
  { id: 'e2', sala: 'extremos', titulo: 'Pisando huesitos', consigna: 'Se cayó la caja de los pies y se mezcló con la de las manos. Un metacarpiano y un metatarsiano no son lo mismo: mirales la base.',
    reparto: 'suelto',
    piezas: { ...cuantas(5, 'calcaneo astragalo navicular cuboides cuna_medial cuna_intermedia cuna_lateral'), ...cuantas(4, 'metatarsiano_1 metatarsiano_2 metatarsiano_3 metatarsiano_4 metatarsiano_5 falange_proximal_pie falange_distal_pie'), ...cuantas(3, 'metacarpiano_1 metacarpiano_2 metacarpiano_3 metacarpiano_4 metacarpiano_5 falange_proximal_mano falange_media_mano falange_distal_mano'), ...cuantas(3, 'semilunar piramidal trapecio hueso_grande ganchoso') },
    rastros: [
      { id: 'r17', tipo: 'plantilla', titulo: 'Plantilla con el tarso', piezas: ['navicular', 'cuna_medial', 'cuna_intermedia', 'cuna_lateral', 'cuboides'], texto: 'Una plantilla con los huesos calcados encima. Del lado de adentro del pie van el navicular y, adelante, los tres cuneiformes. Del lado de afuera va el cuboides, que llega hasta el cuarto y el quinto metatarsiano.', truco: 'Del lado de adentro, el navicular con los tres cuneiformes adelante. Del lado de afuera, el cuboides.' }] },
  { id: 'd3', sala: 'frio', titulo: 'Corte de luz', consigna: 'Se cortó la luz y vaciaron las heladeras. Volvió recién. Guardá los órganos antes de que se note.',
    reparto: 'mesas',
    piezas: { ...cuantas(9, 'vejiga bazo'), ...cuantas(7, 'corazon rinon_d rinon_i'), ...cuantas(5, 'estomago encefalo traquea timo diafragma duodeno'), ...cuantas(5, 'pulmon_d pulmon_i higado') },
    rastros: [
      { id: 'r6', tipo: 'estetoscopio', titulo: 'Estetoscopio', piezas: ['corazon'], texto: 'Para escuchar la punta del corazón se apoya del lado izquierdo, en el quinto espacio entre las costillas. La punta va hacia abajo y a la izquierda. Los grandes vasos salen por arriba.', truco: 'La punta va hacia abajo y a la izquierda. Los grandes vasos salen por arriba.' },
      { id: 'r7', tipo: 'lamina', titulo: 'Lámina de los pulmones', piezas: ['pulmon_d', 'pulmon_i'], texto: 'El pulmón derecho tiene tres lóbulos y el izquierdo tiene dos, porque de ese lado el corazón le ocupa lugar. Contá las cisuras: dos en el derecho, una en el izquierdo.', truco: 'Tres lóbulos, derecho. Dos lóbulos, izquierdo: de ese lado está el corazón.' }] },
  { id: 'd4', sala: 'frio', titulo: 'Comisión de los viernes', consigna: 'No quedó nada en su lugar. Si dudás entre dos parecidos, miralos de cerca con el clic derecho.',
    reparto: 'suelto',
    piezas: { ...cuantas(7, 'suprarrenal vesicula'), ...cuantas(5, 'esofago pancreas bazo rinon_d rinon_i vejiga ureter apendice timo prostata testiculo vesicula_seminal conducto_deferente utero ovario trompa'), ...cuantas(4, 'corazon traquea estomago duodeno'), ...cuantas(3, 'encefalo diafragma pulmon_d pulmon_i higado intestino_delgado intestino_grueso') },
    rastros: [
      { id: 'r8', tipo: 'probeta', titulo: 'Probeta con dos marcas', piezas: ['vesicula', 'vejiga'], texto: 'La marca de 50 ml dice «vesícula» y la de 500 dice «vejiga». Las dos son bolsas, pero la vejiga guarda unas diez veces más. A la vejiga le llegan dos tubos, los uréteres. La vesícula tiene forma de pera y sigue en un solo conducto.', truco: 'Forma de pera y un solo conducto, vesícula. Grande y con dos uréteres, vejiga.' },
      { id: 'r9', tipo: 'porotos', titulo: 'Porotos en una placa', piezas: ['rinon_d', 'rinon_i'], texto: 'El riñón tiene esa misma forma. Por el hueco del poroto entran y salen los vasos, y ese lado mira a la columna. El riñón derecho queda un poco más abajo, por el hígado.', truco: 'Forma de poroto, con el hueco hacia la columna. El derecho queda un poco más abajo, por el hígado.' }] },
  { id: 'c1', sala: 'craneo', titulo: 'Rompecabezas', consigna: 'El cráneo desarmable volvió de una muestra hecho pedazos. Los del neurocráneo van a la izquierda y los de la cara, al fondo.',
    reparto: 'mesas',
    piezas: { ...cuantas(5, 'frontal parietal temporal occipital esfenoides etmoides'), ...cuantas(5, 'maxilar mandibula cigomatico nasal hioides'), ...cuantas(4, 'lagrimal palatino cornete vomer'), ...cuantas(5, 'incisivo canino premolar molar') },
    rastros: [
      { id: 'r19', tipo: 'dentadura', titulo: 'Molde de yeso', piezas: ['incisivo', 'canino', 'premolar', 'molar'], texto: 'Es la arcada de arriba. En cada mitad, desde el medio, hay dos incisivos, un canino, dos premolares y tres molares. Se distinguen por las puntas: el incisivo tiene filo, el canino una punta, el premolar dos y el molar cuatro o más.', truco: 'Mirá las puntas: filo recto, incisivo. Una, canino. Dos, premolar. Cuatro o más, molar.' },
      { id: 'r20', tipo: 'tarjetas', titulo: 'Tarjetas de estudio', piezas: ['esfenoides'], texto: 'La de arriba tiene dibujada una mariposa y atrás dice «esfenoides». El cuerpo va en el medio, las alas a los costados y las dos patas hacia abajo.', truco: 'Parece una mariposa: cuerpo en el medio, alas a los costados y dos patas hacia abajo.' }] },
  { id: 'c2', sala: 'craneo', titulo: 'Del cuello para arriba', consigna: 'Hoy hubo práctico de cabeza y cuello completo. Hay huesitos de papel, glándulas y ojos que te miran.',
    reparto: 'suelto',
    piezas: { ...cuantas(5, 'cerebelo tronco_encefalico hipofisis ojo lengua laringe submandibular sublingual glandula_lagrimal tiroides parotida amigdala'), ...cuantas(3, 'encefalo medula_espinal parietal temporal occipital esfenoides etmoides frontal'), ...cuantas(3, 'maxilar cigomatico palatino cornete vomer hioides lagrimal nasal martillo yunque estribo'), ...cuantas(4, 'canino premolar molar incisivo') },
    rastros: [
      { id: 'r21', tipo: 'otoscopio', titulo: 'Otoscopio', piezas: ['martillo', 'yunque', 'estribo'], texto: 'Sirve para mirar el tímpano. Detrás están los tres huesitos del oído, siempre en el mismo orden: el martillo pegado al tímpano, el yunque en el medio y el estribo contra la ventana oval.', truco: 'Del tímpano hacia adentro: martillo, yunque y estribo.' }] },
  { id: 'd5', sala: 'aula', titulo: 'Repaso general', consigna: 'Acá los rótulos no dicen el nombre: dicen de qué tipo es. Pensá qué tienen en común.',
    reparto: 'mixto',
    piezas: { ...cuantas(10, 'rotula escafoides'), ...cuantas(8, 'vertebra corazon suprarrenal'), ...cuantas(6, 'bazo vejiga'), ...cuantas(4, 'humero_d femur_d clavicula calcaneo rinon_d rinon_i encefalo frontal mandibula vesicula timo parietal astragalo metacarpiano_1'), ...cuantas(3, 'radio tibia escapula_d escapula_i coxal_d coxal_i esternon pulmon_d pulmon_i estomago higado') },
    rastros: [
      { id: 'r11', tipo: 'goniometro', titulo: 'Goniómetro', piezas: ['coxal_d', 'coxal_i'], texto: 'Mide cuánto se mueve una articulación. En la cadera se apoya por fuera, a la altura donde el fémur entra en el coxal. Esa copa, el acetábulo, mira siempre hacia afuera, y por eso sirve para saber de qué lado es el hueso.', truco: 'Con la cresta arriba y el pubis adelante, el acetábulo mira hacia el lado del hueso.' }] },
  { id: 'd6', sala: 'aula', titulo: 'La noche antes del final', consigna: 'Mañana hay mesa y todo el mundo pasó a repasar. Manos, cráneos, órganos: está todo mezclado. Es el último turno.',
    reparto: 'suelto',
    piezas: { ...cuantas(7, 'rotula escafoides'), ...cuantas(6, 'vertebra atlas costilla corazon bazo suprarrenal'), ...cuantas(6, 'calcaneo vejiga vesicula'), ...cuantas(4, 'clavicula rinon_d rinon_i encefalo frontal mandibula sacro esternon traquea'), ...cuantas(3, 'humero_d radio cubito femur_d femur_i tibia perone escapula_d escapula_i coxal_d coxal_i pulmon_d pulmon_i estomago higado'), ...cuantas(3, 'temporal occipital vomer axis semilunar cuboides metatarsiano_5 falange_distal_mano costilla_1 cerebelo laringe hipofisis prostata utero') },
    rastros: [
      { id: 'r13', tipo: 'collarin', titulo: 'Collarín', piezas: ['atlas', 'axis'], texto: 'Frena los dos gestos de la cabeza. El de decir que sí pasa sobre todo entre el cráneo y el atlas. El de decir que no, entre el atlas y el axis, que gira sobre su diente.', truco: 'Con el atlas decís que sí. Con el axis, que tiene el diente, decís que no.' }] },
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
