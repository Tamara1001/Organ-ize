// Las salas del modo Depósito.
import type * as THREE from 'three';
import type { DefSala, Sala } from '../tipos';
import { salaAula } from './aula';
import { salaCraneo } from './craneo';
import { salaExtremos } from './extremos';
import { salaFrio } from './frio';
import { salaHuesos } from './huesos';

/** Arma la sala, la agrega a la escena y fija fondo, entorno y niebla. Antes hay que tener cargados MODELOS y las fuentes. */
export function construirSala(def: DefSala, r: THREE.WebGLRenderer, escena: THREE.Scene): Sala {
  return { huesos: salaHuesos, extremos: salaExtremos, craneo: salaCraneo, frio: salaFrio, aula: salaAula }[def.id](def, r, escena);
}
