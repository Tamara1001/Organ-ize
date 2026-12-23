// Fichas del cuaderno. Texto propio, verificado contra las fuentes de cada ficha.
// Los términos latinos siguen Terminologia Anatomica (TA2), consultada en ta2viewer.openanatomy.org.
import { NUEVAS, PIEZAS } from './piezas';

export interface Fuente { titulo: string; url: string }
export interface Ficha {
  latin: string;
  que: string;
  donde: string;
  funcion: string;
  reconocer: string;
  clinica: string;
  fuentes: Fuente[];
}

const os = (pagina: string, titulo: string): Fuente => ({ titulo: `OpenStax Anatomy and Physiology 2e, ${titulo}`, url: `https://openstax.org/books/anatomy-and-physiology-2e/pages/${pagina}` });
const kh = (pagina: string, titulo: string): Fuente => ({ titulo: `Kenhub, ${titulo}`, url: `https://www.kenhub.com/en/library/anatomy/${pagina}` });

const CINTURA = os('8-1-the-pectoral-girdle', '8.1 The Pectoral Girdle');
const BRAZO = os('8-2-bones-of-the-upper-limb', '8.2 Bones of the Upper Limb');
const PELVIS = os('8-3-the-pelvic-girdle-and-pelvis', '8.3 The Pelvic Girdle and Pelvis');
const PIERNA = os('8-4-bones-of-the-lower-limb', '8.4 Bones of the Lower Limb');
const CRANEO = os('7-2-the-skull', '7.2 The Skull');
const COLUMNA = os('7-3-the-vertebral-column', '7.3 The Vertebral Column');
const TORAX = os('7-4-the-thoracic-cage', '7.4 The Thoracic Cage');
const ARTICULACIONES = os('9-6-anatomy-of-selected-synovial-joints', '9.6 Anatomy of Selected Synovial Joints');

// Miembro inferior
const FEMUR: Ficha = {
  latin: 'Os femoris',
  que: 'Hueso único del muslo; es el más largo y resistente del cuerpo.',
  donde: 'Arriba articula con el acetábulo del coxal; abajo, con la tibia y la rótula.',
  funcion: 'Sostiene el peso entre la cadera y la rodilla y da inserción a músculos potentes.',
  reconocer: 'Cabeza redonda arriba y hacia la línea media; la línea áspera recorre la cara posterior. La cabeza apunta al lado contrario del que pertenece: si mira a la izquierda del cuerpo, es derecho.',
  clinica: 'La "cadera rota" de las personas mayores suele ser una fractura del cuello del fémur, favorecida por la osteoporosis.',
  fuentes: [PIERNA, ARTICULACIONES],
};

// Miembro superior
const ESCAPULA: Ficha = {
  latin: 'Scapula',
  que: 'Hueso plano y triangular de la cintura escapular.',
  donde: 'En la parte posterior del hombro; articula con la clavícula por el acromion y con el húmero por la cavidad glenoidea.',
  funcion: 'Ofrece la cavidad donde gira el húmero y sirve de anclaje a músculos del hombro.',
  reconocer: 'La espina va atrás, el ángulo inferior abajo y la cavidad glenoidea hacia afuera. Con esos tres datos, el lado al que mira la glenoidea es el lado del hueso.',
  clinica: 'Un golpe fuerte en el costado del hombro puede luxar la unión entre acromion y clavícula ("separación del hombro").',
  fuentes: [CINTURA],
};

const COXAL: Ficha = {
  latin: 'Os coxae',
  que: 'Hueso de la cadera, formado por la fusión de ilion, isquion y pubis hacia el final de la adolescencia.',
  donde: 'Articula atrás con el sacro, adelante con el otro coxal (sínfisis del pubis) y afuera con el fémur.',
  funcion: 'Transmite el peso del tronco a las piernas y protege órganos de la pelvis.',
  reconocer: 'El acetábulo mira hacia afuera, el ala del ilion va arriba y el pubis adelante. Así orientado, el lado al que mira el acetábulo es el lado del hueso.',
  clinica: 'La pelvis femenina suele ser más ancha y abierta, lo que importa en el parto y ayuda a estimar el sexo de un esqueleto.',
  fuentes: [PELVIS],
};

export const FICHAS: Record<string, Ficha> = {
  femur_d: FEMUR,
  femur_i: FEMUR,
  tibia: {
    latin: 'Tibia',
    que: 'Hueso grueso y medial de la pierna; es el que carga el peso.',
    donde: 'Arriba articula con el fémur; abajo, con el astrágalo. El peroné la acompaña por el lado externo.',
    funcion: 'Lleva el peso del cuerpo de la rodilla al tobillo.',
    reconocer: 'Extremo ancho arriba, tuberosidad y borde filoso adelante, maléolo medial abajo y hacia la línea media. El maléolo apunta al lado contrario del que pertenece el hueso.',
    clinica: 'Si la tibia es empujada con fuerza hacia atrás, como al golpear contra el tablero del auto, puede lesionarse el ligamento cruzado posterior.',
    fuentes: [PIERNA, ARTICULACIONES],
  },
  perone: {
    latin: 'Fibula',
    que: 'Hueso delgado del lado externo de la pierna; prácticamente no carga peso.',
    donde: 'Arriba articula con la tibia; abajo forma el maléolo lateral, en contacto con la tibia y el astrágalo.',
    funcion: 'Da inserción a músculos y completa la articulación del tobillo.',
    reconocer: 'Cabeza en perilla arriba; maléolo aplanado abajo. La cara articular del maléolo mira hacia adentro y su surco ancho queda atrás: con eso se deduce el lado.',
    clinica: 'Una torcedura grave hacia adentro (inversión) puede romper ligamentos del tobillo y además fracturar el extremo inferior del peroné.',
    fuentes: [PIERNA, kh('fibula', 'Fibula'), ARTICULACIONES],
  },
  rotula: {
    latin: 'Patella',
    que: 'Hueso sesamoideo, el más grande del cuerpo, incluido en el tendón del cuádriceps.',
    donde: 'Delante de la rodilla; articula solo con el fémur, no con la tibia.',
    funcion: 'Evita el roce del tendón contra el fémur y mejora la palanca del cuádriceps.',
    reconocer: 'Triangular y gruesa, con la base arriba y el vértice (punta) hacia abajo. La cara lisa articular va hacia atrás.',
    clinica: 'La "rodilla del corredor" (síndrome patelofemoral) da dolor sordo alrededor y por detrás de la rótula por sobreuso.',
    fuentes: [PIERNA, kh('patella', 'Patella')],
  },
  calcaneo: {
    latin: 'Calcaneus',
    que: 'Hueso del tarso que forma el talón; es el más grande del pie.',
    donde: 'Debajo del astrágalo, en la parte posterior del pie.',
    funcion: 'Recibe el peso que baja por el astrágalo y sirve de inserción al tendón de Aquiles.',
    reconocer: 'La tuberosidad del talón va atrás y el astrágalo apoya arriba. La repisa llamada sustentaculum tali sobresale hacia la línea media: indica el lado interno.',
    clinica: 'Como soporta el peso del cuerpo, su fractura dificulta mucho pararse y caminar.',
    fuentes: [PIERNA, os('11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs', '11.6 Muscles of the Pelvic Girdle and Lower Limbs'), kh('calcaneus', 'Calcaneus')],
  },
  coxal_d: COXAL,
  coxal_i: COXAL,

  humero_d: {
    latin: 'Humerus',
    que: 'Hueso único del brazo.',
    donde: 'Arriba articula con la escápula; en el codo, con el cúbito (por la tróclea) y el radio (por el capítulo).',
    funcion: 'Es la palanca del brazo y da inserción a músculos del hombro y del antebrazo.',
    reconocer: 'Cabeza arriba y hacia adentro; abajo, la fosa grande del olécranon va atrás y la tróclea queda del lado interno. La cabeza apunta al lado contrario del que pertenece.',
    clinica: 'El cuello quirúrgico, donde el extremo superior se une con la diáfisis, es un sitio frecuente de fractura por caídas.',
    fuentes: [BRAZO],
  },
  radio: {
    latin: 'Radius',
    que: 'Hueso lateral del antebrazo, del lado del pulgar.',
    donde: 'Su cabeza articula con el húmero y el cúbito; su extremo distal, ancho, con los huesos del carpo.',
    funcion: 'Gira sobre el cúbito para rotar la mano y sostiene la articulación de la muñeca.',
    reconocer: 'Disco arriba, extremo ancho abajo. La apófisis estiloides va hacia afuera; la cara anterior distal es lisa y cóncava y atrás sobresale el tubérculo dorsal. Así se sabe el lado.',
    clinica: 'La fractura de Colles, en el extremo distal del radio, es típica de caer sobre la mano extendida.',
    fuentes: [BRAZO, kh('the-radius-and-the-ulna', 'The radius and the ulna')],
  },
  cubito: {
    latin: 'Ulna',
    que: 'Hueso medial del antebrazo, del lado del meñique.',
    donde: 'Abraza la tróclea del húmero en el codo y articula con el radio a los costados.',
    funcion: 'Forma la bisagra del codo; su olécranon es la punta del codo.',
    reconocer: 'La escotadura en C va arriba y mira adelante; la carita para la cabeza del radio queda hacia afuera. El lado de esa carita es el lado del hueso.',
    clinica: 'En niños, caer sobre la punta del codo puede empujar el olécranon contra el húmero y fracturar la parte baja de este.',
    fuentes: [BRAZO],
  },
  escapula_d: ESCAPULA,
  escapula_i: ESCAPULA,
  clavicula: {
    latin: 'Clavicula',
    que: 'Hueso en forma de S en la parte anterior del hombro.',
    donde: 'Por dentro articula con el manubrio del esternón; por fuera, con el acromion de la escápula.',
    funcion: 'Actúa como puntal que mantiene la escápula separada del tronco.',
    reconocer: 'Extremo redondeado y prismático hacia el esternón; extremo ancho y plano hacia afuera. La cara inferior es la rugosa. Para confirmar el lado, comparar la curva en S con el atlas.',
    clinica: 'Se fractura con mucha frecuencia, sobre todo en el tercio medio.',
    fuentes: [CINTURA, kh('the-clavicle', 'The clavicle')],
  },
  escafoides: {
    latin: 'Os scaphoideum',
    que: 'Uno de los ocho huesos del carpo; su nombre alude a una barca.',
    donde: 'En la fila proximal, del lado del pulgar; articula con el radio.',
    funcion: 'Participa en la articulación de la muñeca.',
    reconocer: 'Pequeño y alargado, con forma de barquito; en la fila proximal es el más cercano al pulgar. Para saber el lado de la pieza suelta, comparala con un atlas.',
    clinica: 'Es el hueso del carpo que más se fractura; como la sangre le entra por el extremo distal, una fractura puede dejar sin riego al proximal y causar necrosis.',
    fuentes: [BRAZO],
  },

  // Tronco
  esternon: {
    latin: 'Sternum',
    que: 'Hueso plano formado por manubrio, cuerpo y apófisis xifoides.',
    donde: 'En el centro del pecho; articula con las clavículas y con los cartílagos costales.',
    funcion: 'Cierra la caja torácica por delante y protege órganos del tórax.',
    reconocer: 'El manubrio, ancho, va arriba; la apófisis xifoides, una punta pequeña, abajo. Entre manubrio y cuerpo hay un ángulo que sobresale hacia adelante.',
    clinica: 'El ángulo esternal marca la segunda costilla y sirve de referencia para contar las demás al examinar el tórax.',
    fuentes: [TORAX],
  },
  costilla: {
    latin: 'Costa',
    que: 'Hueso curvo de la caja torácica; hay doce pares.',
    donde: 'Atrás articula con las vértebras torácicas; adelante continúa en cartílago. Del 1 al 7 llega directo al esternón.',
    funcion: 'Protege corazón y pulmones y participa en la respiración.',
    reconocer: 'La cabeza y el tubérculo van atrás; el surco costal recorre el borde inferior, en la cara interna. Con eso, la curva queda hacia afuera del lado que corresponde.',
    clinica: 'Una fractura costal duele al respirar o toser, y el extremo roto puede lesionar órganos como el pulmón.',
    fuentes: [TORAX, kh('the-ribs', 'The ribs')],
  },
  vertebra: {
    latin: 'Vertebra lumbalis',
    que: 'Vértebra de la parte baja de la espalda; hay cinco.',
    donde: 'Entre las vértebras torácicas y el sacro, separada de sus vecinas por discos intervertebrales.',
    funcion: 'Soporta buena parte del peso del cuerpo y protege el contenido del canal vertebral.',
    reconocer: 'Cuerpo grande y grueso adelante, agujero vertebral en el medio y apófisis espinosa corta y roma hacia atrás.',
    clinica: 'La hernia de disco es más común entre L4 y L5 o entre L5 y el sacro, y puede causar ciática.',
    fuentes: [COLUMNA],
  },
  atlas: {
    latin: 'Atlas',
    que: 'Primera vértebra cervical (C1); no tiene cuerpo ni apófisis espinosa.',
    donde: 'Sostiene el cráneo, con cuyos cóndilos occipitales articula, y se apoya sobre el axis (C2).',
    funcion: 'Sostiene la cabeza y rodea la médula espinal.',
    reconocer: 'Un anillo con dos masas laterales y apófisis transversas largas. El arco anterior lleva por dentro la carita para el diente del axis; las superficies para el cráneo miran arriba.',
    clinica: 'Un golpe fuerte de arriba hacia abajo sobre la cabeza puede romper sus arcos: es la fractura de Jefferson.',
    fuentes: [COLUMNA, kh('atlas', 'Atlas')],
  },
  sacro: {
    latin: 'Os sacrum',
    que: 'Hueso triangular formado por la fusión de cinco vértebras, que comienza después de los 20 años.',
    donde: 'Entre los dos coxales, debajo de la quinta vértebra lumbar y encima del cóccix.',
    funcion: 'Pasa el peso del tronco a la pelvis.',
    reconocer: 'Base ancha arriba y punta abajo. La cara anterior es cóncava, con líneas transversales; la posterior es rugosa y tiene una cresta en la línea media.',
    clinica: 'La articulación sacroilíaca, entre el sacro y el ilion, es una causa relativamente común de dolor bajo de espalda.',
    fuentes: [COLUMNA, kh('sacrum', 'Sacrum')],
  },

  // Cabeza
  frontal: {
    latin: 'Os frontale',
    que: 'Hueso único del cráneo que forma la frente.',
    donde: 'Arriba de las órbitas, de cuyo techo forma parte; se une con los parietales hacia atrás.',
    funcion: 'Protege el encéfalo y aloja el seno frontal.',
    reconocer: 'Lámina curva con la convexidad hacia adelante; abajo se ven los dos bordes supraorbitarios, y entre las cejas, la glabela.',
    clinica: 'En el cráneo, la fractura más común es la lineal: líneas que irradian desde el punto del golpe.',
    fuentes: [CRANEO],
  },
  mandibula: {
    latin: 'Mandibula',
    que: 'Hueso de la mandíbula inferior; es el único móvil del cráneo, sin contar los huesecillos del oído.',
    donde: 'Articula con los huesos temporales en la articulación temporomandibular.',
    funcion: 'Sostiene los dientes inferiores y permite masticar y hablar.',
    reconocer: 'Forma de herradura: cuerpo adelante con el mentón, dientes hacia arriba y dos ramas que suben atrás, cada una con apófisis coronoides (delante) y cóndilo (detrás).',
    clinica: 'Abrir demasiado la boca o un golpe pueden luxar la articulación temporomandibular.',
    fuentes: [CRANEO, ARTICULACIONES],
  },
};

const PULMON_BASE = {
  latin: 'Pulmo',
  funcion: 'Realiza el intercambio de gases: capta oxígeno y elimina dióxido de carbono.',
  reconocer: 'Vértice arriba y base ancha abajo. Derecho: tres lóbulos y dos cisuras, más corto y ancho. Izquierdo: dos lóbulos, una cisura y la escotadura cardíaca.',
  clinica: 'Se divide en segmentos broncopulmonares: cuando una enfermedad afecta a uno, a veces puede extirparse sin afectar mucho a los vecinos.',
  fuentes: [os('22-2-the-lungs', '22.2 The Lungs')],
};

const RINON: Ficha = {
  latin: 'Ren',
  que: 'Órgano par, con forma de poroto, que produce la orina.',
  donde: 'A los lados de la columna, detrás del peritoneo. El derecho queda algo más abajo por el hígado.',
  funcion: 'Filtra la sangre y elimina desechos en la orina.',
  reconocer: 'Borde convexo hacia afuera e hilio en el borde cóncavo, hacia la línea media. Desde el hilio baja el uréter. Para distinguir el lado en la pieza suelta, comparar el hilio con el atlas.',
  clinica: 'Un cálculo renal puede causar sangrado y teñir la orina de rosado o rojo.',
  fuentes: [os('25-3-gross-anatomy-of-the-kidney', '25.3 Gross Anatomy of the Kidney'), os('25-1-physical-characteristics-of-urine', '25.1 Physical Characteristics of Urine'), kh('kidneys', 'Kidneys')],
};

const DIGESTIVO_ANEXO = os('23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder', '23.6 Accessory Organs in Digestion');
const INTESTINOS = os('23-5-the-small-and-large-intestines', '23.5 The Small and Large Intestines');
const ESOFAGO = os('23-3-the-mouth-pharynx-and-esophagus', '23.3 The Mouth, Pharynx, and Esophagus');

// Órganos
const ORGANOS: Record<string, Ficha> = {
  encefalo: {
    latin: 'Encephalon',
    que: 'Parte del sistema nervioso central alojada en el cráneo: cerebro, diencéfalo, tronco encefálico y cerebelo.',
    donde: 'Dentro de la cavidad craneal; continúa hacia abajo con la médula espinal.',
    funcion: 'Procesa la información y coordina las funciones del cuerpo.',
    reconocer: 'Cerebro con giros y surcos, dividido por la fisura longitudinal; cerebelo atrás y abajo; el tronco sale por debajo.',
    clinica: 'La interrupción del riego sanguíneo es un accidente cerebrovascular (ACV); sus efectos dependen de la zona afectada.',
    fuentes: [os('13-2-the-central-nervous-system', '13.2 The Central Nervous System'), os('13-3-circulation-and-the-central-nervous-system', '13.3 Circulation and the Central Nervous System')],
  },
  corazon: {
    latin: 'Cor',
    que: 'Órgano muscular con cuatro cámaras: dos aurículas y dos ventrículos.',
    donde: 'En el mediastino, entre los pulmones, envuelto por el pericardio y con la punta hacia la izquierda.',
    funcion: 'Bombea la sangre hacia los pulmones y hacia el resto del cuerpo.',
    reconocer: 'Forma de cono: base ancha arriba y vértice hacia abajo y a la izquierda.',
    clinica: 'Si se obstruye una arteria coronaria, muere el músculo que irriga: es el infarto de miocardio.',
    fuentes: [os('19-1-heart-anatomy', '19.1 Heart Anatomy')],
  },
  pulmon_d: {
    ...PULMON_BASE,
    que: 'Pulmón derecho: tiene tres lóbulos (superior, medio e inferior).',
    donde: 'En la mitad derecha del tórax, sobre el diafragma y al lado del mediastino.',
  },
  pulmon_i: {
    ...PULMON_BASE,
    que: 'Pulmón izquierdo: tiene dos lóbulos (superior e inferior) y es algo menor que el derecho.',
    donde: 'En la mitad izquierda del tórax, sobre el diafragma; su escotadura deja lugar al corazón.',
  },
  traquea: {
    latin: 'Trachea',
    que: 'Tubo sostenido por anillos incompletos de cartílago en forma de C.',
    donde: 'Empieza en el cuello, a continuación de la laringe; baja por delante del esófago y se divide en dos bronquios principales.',
    funcion: 'Conduce el aire hacia y desde los pulmones.',
    reconocer: 'Anillos en C abiertos hacia atrás, donde hay una membrana; abajo se bifurca en la carina.',
    clinica: 'La carina es muy sensible: si un cuerpo extraño como comida llega ahí, desencadena una tos violenta.',
    fuentes: [os('22-1-organs-and-structures-of-the-respiratory-system', '22.1 Organs and Structures of the Respiratory System')],
  },
  higado: {
    latin: 'Hepar',
    que: 'La glándula más grande del cuerpo, con un lóbulo derecho grande y uno izquierdo menor.',
    donde: 'Arriba y a la derecha del abdomen, debajo del diafragma y protegido por las costillas.',
    funcion: 'Produce bilis y procesa nutrientes y toxinas que llegan por la sangre.',
    reconocer: 'Muy voluminoso, con forma de cuña: el lóbulo grande va a la derecha y la cara lisa superior contra el diafragma.',
    clinica: 'La cirrosis es uno de los trastornos hepáticos más comunes.',
    fuentes: [DIGESTIVO_ANEXO, kh('liver', 'Liver')],
  },
  vesicula: {
    latin: 'Vesica biliaris',
    que: 'Bolsa muscular pequeña, en forma de pera, con fondo, cuerpo y cuello.',
    donde: 'En la cara posterior e inferior del lóbulo derecho del hígado.',
    funcion: 'Almacena y concentra la bilis y la libera hacia el intestino.',
    reconocer: 'Saquito con forma de pera, verde en las maquetas y gris azulado en vivo: el extremo redondeado es el fondo y el angosto, el cuello, que sigue en el conducto cístico.',
    clinica: 'Dentro pueden formarse cálculos (litiasis biliar), sobre todo de colesterol o de pigmentos.',
    fuentes: [DIGESTIVO_ANEXO, kh('gallbladder', 'Gallbladder')],
  },
  estomago: {
    latin: 'Gaster',
    que: 'Ensanchamiento del tubo digestivo con cardias, fondo, cuerpo y píloro.',
    donde: 'Bajo el diafragma, entre el esófago y el duodeno.',
    funcion: 'Mezcla el alimento con jugos gástricos hasta formar el quimo.',
    reconocer: 'Forma de bolsa en J: curvatura mayor convexa hacia afuera y menor cóncava hacia la línea media.',
    clinica: 'La mayoría de las úlceras se deben a la bacteria Helicobacter pylori o al exceso de antiinflamatorios como la aspirina.',
    fuentes: [os('23-4-the-stomach', '23.4 The Stomach')],
  },
  esofago: {
    latin: 'Oesophagus',
    que: 'Tubo muscular que mide unos 25 cm.',
    donde: 'Va de la faringe al estómago, por detrás de la tráquea. Empieza en el cuello, recorre el tórax y termina en el abdomen.',
    funcion: 'Transporta el alimento tragado hasta el estómago.',
    reconocer: 'Tubo casi recto, sin anillos de cartílago; cuando está vacío queda colapsado.',
    clinica: 'Si su esfínter inferior no cierra bien, el contenido del estómago refluye y causa acidez (ERGE).',
    fuentes: [ESOFAGO],
  },
  intestino_delgado: {
    latin: 'Intestinum tenue',
    que: 'El tramo más largo del tubo digestivo: duodeno, yeyuno e íleon.',
    donde: 'Entre el estómago y el intestino grueso, que lo enmarca.',
    funcion: 'Es donde ocurre la mayor parte de la digestión y casi toda la absorción.',
    reconocer: 'Tubo angosto muy plegado, sin las abolsaduras del colon; empieza en el duodeno, pegado al píloro.',
    clinica: 'La celiaquía y la enfermedad de Crohn son dos enfermedades que pueden afectarlo.',
    fuentes: [INTESTINOS, kh('the-small-intestine', 'The small intestine')],
  },
  intestino_grueso: {
    latin: 'Intestinum crassum',
    que: 'Último tramo del tubo digestivo: ciego, colon, recto y conducto anal.',
    donde: 'Enmarca al intestino delgado en el abdomen y baja por la pelvis hasta el periné, donde está el conducto anal.',
    funcion: 'Completa la absorción de agua y nutrientes y forma las heces.',
    reconocer: 'Tubo más ancho en forma de marco, con colon ascendente, transverso y descendente; suele mostrar abolsaduras.',
    clinica: 'La diverticulosis es la aparición de pequeñas bolsas que sobresalen de la pared del colon.',
    fuentes: [INTESTINOS, kh('large-intestine', 'Large intestine')],
  },
  pancreas: {
    latin: 'Pancreas',
    que: 'Glándula alargada con cabeza, cuerpo y cola; es a la vez digestiva y endocrina.',
    donde: 'Detrás del estómago: la cabeza en la curva del duodeno y la cola hacia el bazo.',
    funcion: 'Secreta enzimas digestivas al duodeno y hormonas como insulina y glucagón a la sangre.',
    reconocer: 'Alargado y acostado: el extremo grueso es la cabeza, a la derecha; el fino es la cola, a la izquierda.',
    clinica: 'En la pancreatitis, las enzimas digestivas dañan al propio páncreas.',
    fuentes: [DIGESTIVO_ANEXO],
  },
  bazo: {
    latin: 'Splen',
    que: 'Órgano linfático muy irrigado, de color rojo oscuro.',
    donde: 'Arriba y a la izquierda del abdomen, contra el diafragma y junto al estómago.',
    funcion: 'Filtra la sangre, retira glóbulos rojos viejos y participa en la respuesta inmunitaria.',
    reconocer: 'Cara diafragmática lisa y convexa, hacia afuera; la otra cara mira al estómago, el riñón y el colon.',
    clinica: 'Es frágil y no tiene una cápsula resistente, por eso puede lesionarse y sangrar ante un golpe.',
    fuentes: [os('21-1-anatomy-of-the-lymphatic-and-immune-systems', '21.1 Anatomy of the Lymphatic and Immune Systems'), kh('the-spleen', 'The spleen')],
  },
  rinon_d: RINON,
  rinon_i: RINON,
  vejiga: {
    latin: 'Vesica urinaria',
    que: 'Bolsa muscular distensible.',
    donde: 'En la pelvis, detrás del pubis; delante del recto en el varón y del útero en la mujer.',
    funcion: 'Guarda la orina que llega por los uréteres hasta que se elimina por la uretra.',
    reconocer: 'Saco redondeado al que entran dos uréteres y del que sale abajo la uretra; al llenarse, su cúpula sube.',
    clinica: 'Las infecciones urinarias son más frecuentes en mujeres, sobre todo porque la uretra es más corta.',
    fuentes: [os('25-2-gross-anatomy-of-urine-transport', '25.2 Gross Anatomy of Urine Transport')],
  },
  suprarrenal: {
    latin: 'Glandula suprarenalis',
    que: 'Glándula endocrina pequeña con una corteza externa y una médula interna.',
    donde: 'Apoyada sobre el polo superior de cada riñón.',
    funcion: 'La corteza produce cortisol y aldosterona; la médula, adrenalina y noradrenalina.',
    reconocer: 'La derecha tiene forma de pirámide; la izquierda, de media luna.',
    clinica: 'El exceso de cortisol produce el cuadro de Cushing, con glucemia alta y depósitos de grasa en cara y cuello.',
    fuentes: [os('17-6-the-adrenal-glands', '17.6 The Adrenal Glands'), kh('adrenal-glands', 'Adrenal glands')],
  },
};
Object.assign(FICHAS, ORGANOS);
for (const [id, n] of Object.entries(NUEVAS)) FICHAS[id] = { latin: n.latin, ...n.ficha, fuentes: (n as unknown as { fuentes: Fuente[] }).fuentes.slice(0, 3) };
FICHAS.suprarrenal_d = FICHAS.suprarrenal;
for (const p of PIEZAS) if (p.espejo) FICHAS[p.id] = FICHAS[p.espejo];
