import type { Atributo } from './piezas';

export interface DefCajon { rotulo: string; pide: Partial<Record<Atributo, string>> }
export interface Nivel {
  id: string;
  titulo: string;
  consigna: string;
  cajones: DefCajon[];
  piezas: string[];
  /** Oculta el nombre de las piezas */
  sinNombres?: boolean;
  premio?: Premio;
}
export type Premio = 'mate' | 'planta' | 'craneo' | 'frasco' | 'radio' | 'esqueleto' | 'lampara' | 'gato';
export const NOMBRE_PREMIO: Record<Premio, string> = {
  mate: 'un mate y su termo', planta: 'una planta', craneo: 'una calavera con anteojos', frasco: 'un frasco misterioso',
  radio: 'una radio (tocala: pone y saca la música)', esqueleto: 'un esqueleto con bufanda', lampara: 'una lámpara de escritorio', gato: 'el gato de la facultad',
};

const por = (a: Atributo, ...v: [string, string][]): DefCajon[] => v.map(([rotulo, x]) => ({ rotulo, pide: { [a]: x } }));

export const NIVELES: Nivel[] = [
  { id: 'n1', titulo: 'Primer día', premio: 'mate',
    consigna: 'Este es el depósito. Ayer hubo parciales y quedó todo así. Empezá fácil: huesos de un lado, órganos del otro.',
    cajones: por('tipo', ['Huesos', 'hueso'], ['Órganos', 'organo']),
    piezas: ['femur_d', 'corazon', 'vertebra', 'estomago', 'escapula_d', 'rinon_d', 'encefalo'] },
  { id: 'n2', titulo: 'Cajas de miembros', premio: 'planta',
    consigna: 'Los huesos van por región. Ojo con las cinturas: escapular va con el brazo, pélvica con la pierna.',
    cajones: por('region', ['Miembro superior', 'miembro superior'], ['Tronco', 'tronco'], ['Miembro inferior', 'miembro inferior']),
    piezas: ['humero_d', 'radio', 'escapula_d', 'clavicula', 'esternon', 'costilla', 'vertebra', 'femur_d', 'tibia', 'rotula', 'calcaneo'] },
  { id: 'n3', titulo: 'El cajón de los huesos', premio: 'craneo',
    consigna: 'Ahora por forma. Gracias. No como la última vez.',
    cajones: por('forma', ['Largos', 'largo'], ['Planos', 'plano'], ['Cortos', 'corto'], ['Irregulares', 'irregular'], ['Sesamoideos', 'sesamoideo']),
    piezas: ['femur_d', 'humero_d', 'perone', 'escapula_d', 'esternon', 'frontal', 'escafoides', 'calcaneo', 'atlas', 'vertebra', 'rotula'] },
  { id: 'n4', titulo: 'Cada uno en su cavidad', premio: 'frasco',
    consigna: 'Los órganos, por la cavidad donde viven. Si dudás, pensá qué tienen al lado.',
    cajones: por('cavidad', ['Craneal', 'craneal'], ['Torácica', 'torácica'], ['Abdominal', 'abdominal'], ['Pélvica', 'pélvica']),
    piezas: ['encefalo', 'corazon', 'pulmon_d', 'pulmon_i', 'higado', 'estomago', 'bazo', 'pancreas', 'vejiga'] },
  { id: 'n5', titulo: 'Estantes por sistema', premio: 'radio',
    consigna: 'Por sistema. Hay una pieza que trabaja en dos lados: ponela donde quieras, pero sabé por qué.',
    cajones: por('sistema', ['Circulatorio', 'circulatorio'], ['Respiratorio', 'respiratorio'], ['Digestivo', 'digestivo'], ['Urinario', 'urinario'], ['Endocrino', 'endocrino'], ['Linfático', 'linfático']),
    piezas: ['corazon', 'traquea', 'pulmon_d', 'higado', 'estomago', 'intestino_delgado', 'rinon_d', 'vejiga', 'suprarrenal', 'pancreas', 'bazo'] },
  { id: 'n6', titulo: '¿Izquierdo o derecho?', premio: 'esqueleto',
    consigna: 'Alguien mezcló los pares. Miralos de cerca (clic derecho) y pensá en el cuerpo, no en tu mano.',
    cajones: por('lado', ['Derecho', 'derecho'], ['Izquierdo', 'izquierdo']),
    piezas: ['femur_d', 'femur_i', 'escapula_d', 'escapula_i', 'coxal_d', 'coxal_i', 'pulmon_d', 'pulmon_i'] },
  { id: 'n7', titulo: 'Se cayeron las etiquetas', premio: 'lampara', sinNombres: true,
    consigna: 'Se despegaron los rótulos de los huesos largos. Vos sabés cuál es cuál. ¿No?',
    cajones: por('nombre', ['Húmero', 'Húmero'], ['Radio', 'Radio'], ['Cúbito', 'Cúbito'], ['Fémur', 'Fémur'], ['Tibia', 'Tibia'], ['Peroné', 'Peroné']),
    piezas: ['humero_d', 'radio', 'cubito', 'femur_i', 'tibia', 'perone'] },
  { id: 'n8', titulo: 'Víspera del final', premio: 'gato', sinNombres: true,
    consigna: 'Todo mezclado y dos criterios a la vez. Mañana es la mesa. Respirá y ordená.',
    cajones: [
      { rotulo: 'Largo, miembro superior', pide: { forma: 'largo', region: 'miembro superior' } },
      { rotulo: 'Largo, miembro inferior', pide: { forma: 'largo', region: 'miembro inferior' } },
      { rotulo: 'Plano, tronco', pide: { forma: 'plano', region: 'tronco' } },
      { rotulo: 'Órgano, tórax', pide: { tipo: 'organo', cavidad: 'torácica' } },
      { rotulo: 'Órgano, abdomen', pide: { tipo: 'organo', cavidad: 'abdominal' } },
    ],
    piezas: ['humero_d', 'cubito', 'clavicula', 'femur_d', 'perone', 'esternon', 'costilla', 'corazon', 'pulmon_i', 'esofago', 'bazo', 'vesicula', 'pancreas'] },
  { id: 'n9', titulo: 'Dos cajitas mezcladas',
    consigna: 'Se cayeron la caja de la mano y la del pie. Un metacarpiano y un metatarsiano se parecen, pero no son lo mismo: miralos de cerca.',
    cajones: por('region', ['De la mano', 'miembro superior'], ['Del pie', 'miembro inferior']),
    piezas: ['escafoides', 'trapecio', 'hueso_grande', 'ganchoso', 'metacarpiano_1', 'falange_distal_mano', 'calcaneo', 'astragalo', 'cuboides', 'cuna_medial', 'metatarsiano_1', 'falange_distal_pie'] },
  { id: 'n10', titulo: 'De arriba abajo', sinNombres: true,
    consigna: 'La columna, desarmada. Cada vértebra tiene algo que la delata: buscale el diente, los agujeros o las carillas para las costillas.',
    cajones: por('nombre', ['Atlas', 'Atlas'], ['Axis', 'Axis'], ['Torácica', 'Vértebra torácica'], ['Lumbar', 'Vértebra lumbar'], ['Sacro', 'Sacro'], ['Cóccix', 'Cóccix']),
    piezas: ['atlas', 'axis', 'toracica', 'vertebra', 'sacro', 'coccix'] },
  { id: 'n11', titulo: 'Glándulas por todos lados',
    consigna: 'Las que largan hormonas a la sangre, las que ayudan a digerir y las que defienden. El páncreas hace las dos primeras.',
    cajones: por('sistema', ['Endocrino', 'endocrino'], ['Digestivo', 'digestivo'], ['Linfático', 'linfático']),
    piezas: ['hipofisis', 'tiroides', 'suprarrenal', 'pancreas', 'parotida', 'submandibular', 'sublingual', 'timo', 'amigdala', 'bazo'] },
  { id: 'n12', titulo: 'Rompecabezas', sinNombres: true,
    consigna: 'Un cráneo desarmado. Si te perdés, buscá los bordes dentados: son las suturas.',
    cajones: por('nombre', ['Parietal', 'Parietal'], ['Temporal', 'Temporal'], ['Occipital', 'Occipital'], ['Esfenoides', 'Esfenoides'], ['Maxilar', 'Maxilar'], ['Cigomático', 'Cigomático']),
    piezas: ['parietal', 'temporal', 'occipital', 'esfenoides', 'maxilar', 'cigomatico'] },
];
