// Datos de cada pieza. Un atributo puede tener varios valores válidos (el páncreas es digestivo y endocrino).
// BORRADOR: revisar contra la bibliografía de la cátedra antes de publicar.
import enEspanol from './mas/nuevas.json';
import { ingles, traducir } from '../idioma';
const nuevas = traducir(enEspanol);
export type Atributo = 'tipo' | 'region' | 'forma' | 'cavidad' | 'sistema' | 'lado' | 'nombre';
export interface DatosPieza {
  id: string;
  nombre: string;
  latin: string;
  tipo: 'hueso' | 'organo';
  region?: string[];
  forma?: string[];
  cavidad?: string[];
  sistema?: string[];
  lado?: 'derecho' | 'izquierdo';
  /** De la más vaga a la más clara. Nunca dicen el cajón. */
  pistas: [string, string];
  dato: string;
  /** Otros nombres que también valen al escribirla. */
  sinonimos?: string[];
  /** El modelo es el de esta otra pieza, visto en un espejo. */
  espejo?: string;
}

const h = (id: string, nombre: string, latin: string, forma: string[], region: string, pistas: [string, string], dato: string, lado?: 'derecho' | 'izquierdo'): DatosPieza =>
  ({ id, nombre, latin, tipo: 'hueso', forma, region: [region], pistas, dato, lado });
const o = (id: string, nombre: string, latin: string, sistema: string[], cavidad: string[], pistas: [string, string], dato: string, lado?: 'derecho' | 'izquierdo'): DatosPieza =>
  ({ id, nombre, latin, tipo: 'organo', sistema, cavidad, pistas, dato, lado });

const FEMUR: [string, string] = ['Tiene una cabeza redonda que se articula con la cadera.', 'La cabeza apunta hacia la línea media del cuerpo. Lo estás viendo de frente.'];
const ESCAPULA: [string, string] = ['Forma parte de la cintura escapular: de ella cuelga el brazo.', 'La ves por atrás, con la espina a la vista. La cavidad donde encaja el húmero mira hacia afuera.'];
const COXAL: [string, string] = ['Une la columna con la pierna.', 'La ves desde afuera, con el acetábulo a la vista. El pubis va hacia adelante.'];

const DE_A_UNO: DatosPieza[] = [
  h('femur_d', 'Fémur', 'Os femoris', ['largo'], 'miembro inferior', FEMUR, 'Es el hueso más largo del cuerpo.', 'derecho'),
  h('femur_i', 'Fémur', 'Os femoris', ['largo'], 'miembro inferior', FEMUR, 'Es el hueso más largo del cuerpo.', 'izquierdo'),
  h('tibia', 'Tibia', 'Tibia', ['largo'], 'miembro inferior', ['Es la que carga el peso entre la rodilla y el tobillo.', 'Su extremo de arriba es ancho y casi plano. Es más gruesa que su vecina.'], 'Su borde anterior es lo que duele cuando te golpeás la canilla.', 'derecho'),
  h('perone', 'Peroné', 'Fibula', ['largo'], 'miembro inferior', ['Es finito y acompaña a otro hueso más robusto.', 'Su punta de abajo forma el tobillo por afuera.'], 'También se llama fíbula. Casi no soporta peso.', 'derecho'),
  h('rotula', 'Rótula', 'Patella', ['sesamoideo'], 'miembro inferior', ['Vive adentro de un tendón.', 'Protege la rodilla por adelante.'], 'Es el sesamoideo más grande del cuerpo.', 'derecho'),
  h('calcaneo', 'Calcáneo', 'Calcaneus', ['corto'], 'miembro inferior', ['Es del tarso. Se ve alargado, pero se agrupa con los que miden parecido en todas sus direcciones.', 'Es lo primero que apoyás al caminar.'], 'Ahí se inserta el tendón de Aquiles.', 'derecho'),
  h('humero_d', 'Húmero', 'Humerus', ['largo'], 'miembro superior', ['Tiene una cabeza redonda y, en la otra punta, una polea.', 'Va del hombro al codo.'], 'El "hueso de la risa" es en realidad el nervio cubital, que pasa por detrás.', 'derecho'),
  h('radio', 'Radio', 'Radius', ['largo'], 'miembro superior', ['Un extremo es un disquito y el otro es ancho.', 'Gira alrededor de su vecino. Del lado del pulgar.'], 'Su extremo ancho está en la muñeca.', 'derecho'),
  h('cubito', 'Cúbito', 'Ulna', ['largo'], 'miembro superior', ['Tiene una punta con forma de llave inglesa.', 'Forma la punta del codo. Del lado del meñique.'], 'También se llama ulna.', 'derecho'),
  h('escapula_d', 'Escápula', 'Scapula', ['plano'], 'miembro superior', ESCAPULA, 'También se la llama omóplato.', 'derecho'),
  h('escapula_i', 'Escápula', 'Scapula', ['plano'], 'miembro superior', ESCAPULA, 'También se la llama omóplato.', 'izquierdo'),
  h('clavicula', 'Clavícula', 'Clavicula', ['largo'], 'miembro superior', ['Tiene forma de S.', 'Une el esternón con la escápula.'], 'Es de los huesos que se fracturan más seguido.', 'derecho'),
  h('esternon', 'Esternón', 'Sternum', ['plano'], 'tronco', ['Se arma con tres partes: manubrio, cuerpo y apófisis xifoides.', 'Cierra la caja torácica por adelante.'], 'La segunda costilla llega justo donde se unen el manubrio y el cuerpo.'),
  h('costilla', 'Costilla', 'Costa', ['plano'], 'tronco', ['Hay doce pares.', 'Protege el tórax por los costados.'], 'Las siete primeras llegan al esternón por su propio cartílago.', 'derecho'),
  h('vertebra', 'Vértebra lumbar', 'Vertebra lumbalis', ['irregular'], 'tronco', ['Tiene un cuerpo, un agujero y varias apófisis.', 'Por su agujero pasa el contenido del canal vertebral.'], 'Las lumbares son las que tienen el cuerpo más grande.'),
  h('atlas', 'Atlas', 'Atlas', ['irregular'], 'tronco', ['Es una vértebra, pero no tiene cuerpo.', 'Es la primera cervical: sostiene la cabeza.'], 'Se llama como el titán que cargaba el cielo.'),
  h('sacro', 'Sacro', 'Os sacrum', ['irregular'], 'tronco', ['Son cinco vértebras fusionadas.', 'Está entre los dos coxales.'], 'En la infancia sus vértebras todavía están separadas.'),
  h('coxal_d', 'Coxal', 'Os coxae', ['plano', 'irregular'], 'miembro inferior', COXAL, 'Se forma por la unión de ilion, isquion y pubis.', 'derecho'),
  h('coxal_i', 'Coxal', 'Os coxae', ['plano', 'irregular'], 'miembro inferior', COXAL, 'Se forma por la unión de ilion, isquion y pubis.', 'izquierdo'),
  h('escafoides', 'Escafoides', 'Os scaphoideum', ['corto'], 'miembro superior', ['Es chiquito y parecido en todas sus medidas.', 'Es uno de los ocho huesos del carpo.'], 'Su nombre quiere decir "con forma de barco".', 'derecho'),
  h('frontal', 'Frontal', 'Os frontale', ['plano'], 'cabeza', ['Es una lámina curva que protege.', 'Lo tenés arriba de los ojos.'], 'Forma también el techo de las órbitas.'),
  h('mandibula', 'Mandíbula', 'Mandibula', ['irregular'], 'cabeza', ['Se mueve cuando hablás.', 'Lleva los dientes de abajo.'], 'Es el único hueso grande de la cara que se mueve.'),

  o('encefalo', 'Encéfalo', 'Encephalon', ['nervioso'], ['craneal'], ['Está lleno de surcos y giros.', 'Está protegido por ocho huesos.'], 'Incluye cerebro, cerebelo y tronco encefálico.'),
  o('corazon', 'Corazón', 'Cor', ['circulatorio'], ['torácica'], ['Tiene cuatro cámaras.', 'Está entre los pulmones, con la punta hacia la izquierda.'], 'Late unas cien mil veces por día.'),
  o('pulmon_d', 'Pulmón', 'Pulmo', ['respiratorio'], ['torácica'], ['Contá los lóbulos.', 'Tiene tres lóbulos y dos cisuras. El hígado lo empuja desde abajo.'], 'El derecho tiene tres lóbulos.', 'derecho'),
  o('pulmon_i', 'Pulmón', 'Pulmo', ['respiratorio'], ['torácica'], ['Contá los lóbulos.', 'Tiene dos lóbulos y le deja lugar al corazón.'], 'El izquierdo tiene dos lóbulos y una escotadura cardíaca.', 'izquierdo'),
  o('traquea', 'Tráquea', 'Trachea', ['respiratorio'], ['torácica'], ['Es un tubo con anillos de cartílago.', 'Se divide en dos bronquios.'], 'Sus cartílagos tienen forma de C, abiertos por detrás.'),
  o('higado', 'Hígado', 'Hepar', ['digestivo'], ['abdominal'], ['Es una de las piezas más pesadas del estante.', 'Produce la bilis. Está abajo del diafragma, a la derecha.'], 'Es la glándula más grande del cuerpo.'),
  o('vesicula', 'Vesícula biliar', 'Vesica biliaris', ['digestivo'], ['abdominal'], ['Es una bolsita que guarda algo verde.', 'Está pegada a la cara inferior del hígado.'], 'Guarda y concentra la bilis, no la produce.'),
  o('estomago', 'Estómago', 'Gaster', ['digestivo'], ['abdominal'], ['Tiene una curvatura mayor y otra menor.', 'Recibe lo que baja por el esófago.'], 'Su contenido es muy ácido.'),
  o('esofago', 'Esófago', 'Oesophagus', ['digestivo'], ['torácica'], ['Es un tubo muscular sin anillos.', 'Lleva la comida de la faringe al estómago.'], 'Pasa por detrás de la tráquea.'),
  o('intestino_delgado', 'Intestino delgado', 'Intestinum tenue', ['digestivo'], ['abdominal'], ['Es larguísimo y está muy plegado.', 'Tiene duodeno, yeyuno e íleon.'], 'Ahí se absorbe la mayor parte de los nutrientes.'),
  o('intestino_grueso', 'Intestino grueso', 'Intestinum crassum', ['digestivo'], ['abdominal', 'pélvica'], ['Hace de marco alrededor de otro más largo.', 'Tiene colon ascendente, transverso y descendente.'], 'Absorbe agua y aloja muchísimas bacterias.'),
  o('pancreas', 'Páncreas', 'Pancreas', ['digestivo', 'endocrino'], ['abdominal'], ['Tiene dos trabajos bien distintos.', 'Produce enzimas para digerir, y también insulina.'], 'Es digestivo y endocrino: los dos cajones valen.'),
  o('bazo', 'Bazo', 'Splen', ['linfático'], ['abdominal'], ['No digiere nada, aunque viva cerca del estómago.', 'Filtra la sangre y participa en las defensas. Arriba a la izquierda.'], 'Retira de circulación los glóbulos rojos viejos.'),
  o('rinon_d', 'Riñón', 'Ren', ['urinario'], ['abdominal'], ['Tiene forma de poroto.', 'Filtra la sangre y produce orina.'], 'El derecho suele estar un poco más abajo que el izquierdo.', 'derecho'),
  o('rinon_i', 'Riñón', 'Ren', ['urinario'], ['abdominal'], ['Tiene forma de poroto.', 'Filtra la sangre y produce orina.'], 'El derecho suele estar un poco más abajo que el izquierdo.', 'izquierdo'),
  o('vejiga', 'Vejiga', 'Vesica urinaria', ['urinario'], ['pélvica'], ['Es una bolsa que se estira.', 'Está detrás del pubis y guarda la orina.'], 'Cuando se llena, sube hacia el abdomen.'),
  o('suprarrenal', 'Glándula suprarrenal', 'Glandula suprarenalis', ['endocrino'], ['abdominal'], ['Es chiquita y vive arriba de otro órgano.', 'Produce adrenalina y cortisol.'], 'Está apoyada sobre el riñón. La izquierda tiene forma de media luna.', 'izquierdo'),
  o('suprarrenal_d', 'Glándula suprarrenal', 'Glandula suprarenalis', ['endocrino'], ['abdominal'], ['Es chiquita y vive arriba de otro órgano.', 'Produce adrenalina y cortisol.'], 'Está apoyada sobre el riñón. La derecha tiene forma de pirámide.', 'derecho'),
];

/** Lo que trae cada ficha nueva en src/contenido/mas/nuevas.json (sale de docs/fichas con `npm run fichas`). */
export interface Nueva {
  nombre: string; latin: string; sinonimos?: string[]; tipo: string; forma?: string[]; region?: string; sistema?: string[]; cavidad?: string[]; par?: boolean; pistas: string[]; dato: string;
  ficha: { que: string; donde: string; funcion: string; reconocer: string; clinica: string };
}
export const NUEVAS = nuevas as unknown as Record<string, Nueva>;
for (const [id, n] of Object.entries(NUEVAS)) {
  const base = { id, nombre: n.nombre, latin: n.latin, pistas: n.pistas as [string, string], dato: n.dato, lado: n.par ? ('derecho' as const) : undefined, sinonimos: n.sinonimos };
  DE_A_UNO.push(n.tipo === 'hueso' ? { ...base, tipo: 'hueso', forma: n.forma, region: [n.region!] } : { ...base, tipo: 'organo', sistema: n.sistema, cavidad: n.cavidad });
}
/** Las que solo tienen modelo del lado derecho suman su par izquierdo: es el mismo modelo, espejado al cargar. */
const ESPEJADAS = DE_A_UNO.filter((p) => p.lado === 'derecho' && !DE_A_UNO.some((q) => q !== p && q.nombre === p.nombre))
  .map((p): DatosPieza => ({ ...p, id: p.id.replace(/_d$/, '') + '_i', lado: 'izquierdo', espejo: p.id }));

export const PIEZAS: DatosPieza[] = [...DE_A_UNO, ...ESPEJADAS];
export const esDiente = (p: DatosPieza) => /^(incisivo|canino|premolar|molar)$/.test(p.id);
/** Dónde cae al filtrar el cuaderno y el Quiz: los dientes van con los huesos, aunque estrictamente no lo sean. */
export const rubro = (p: DatosPieza): DatosPieza['tipo'] => (esDiente(p) ? 'hueso' : p.tipo);
/** La que representa a esta pieza y a su par: la que tiene modelo y ficha propios. */
export const conPar = (p: DatosPieza) => PIEZAS.filter((q) => q.nombre === p.nombre);
const FEMENINA = /^(\S*a|falange)$/i;
/** «Tibia derecha», «Radio izquierdo». */
export const ladoDe = (p: DatosPieza, lado = p.lado) => (lado ? (FEMENINA.test(p.nombre.split(' ')[0]) ? lado.replace(/o$/, 'a') : lado) : '');
export const conLado = (p: DatosPieza) => (!p.lado ? p.nombre : ingles() ? `${p.lado === 'derecho' ? 'Right' : 'Left'} ${p.nombre[0].toLowerCase()}${p.nombre.slice(1)}` : `${p.nombre} ${ladoDe(p)}`);
/** El rótulo de un cajón sin el lado: «Fémur» para «Fémur derecho». */
export const sinLado = (r: string) => r.replace(/ (derech|izquierd)[oa]$| (dexter|sinister|dextra|sinistra|dextrum|sinistrum)$/, '').replace(ingles() ? /^(?:Right|Left) (.)/ : /^$/, (_, c?: string) => c?.toUpperCase() ?? '');
export const PIEZA = new Map(PIEZAS.map((p) => [p.id, p]));
