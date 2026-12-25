// Los paneles de antes y después del turno, en HTML: elegir turno y armar la partida, logros, mejoras y bienvenida.
import { ingles, num } from '../../idioma';
import { ICONO } from '../../interfaz/iconos';
import { CANTIDADES, faltaPara, NOMBRE_NIVEL, nivelDe, PRESETS, presetDe, type Ajustes, type Meta, type Preset } from '../ajustes';
import { abierto, MEJORAS, SALAS, salaPara, TURNOS } from '../contenido';
import { CANTIDAD_MINIMA, LOGROS } from '../logros';
import { cuantasPiezas, rango } from '../reglas';
import type { DefTurno, Hecho, PartidaDeposito } from '../tipos';
import { planta } from './planta';

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export { num };
export const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ingles() ? ',' : '.');
export const puntos = (n: number) => `${miles(n)} puntos`;
/** El rango y cuánto falta para el próximo. */
export function carrera(total: number): string {
  const r = rango(total), va = r.sigue ? (total - r.desde) / (r.hasta - r.desde) : 1;
  return `<div class="hd-rango"><p><b>${r.nombre}</b><span>${r.sigue ? `Faltan ${miles(r.hasta - total)} para ${r.sigue}` : 'No hay nada más arriba'}</span></p><u aria-hidden="true"><s style="width:${(va * 100).toFixed(1)}%"></s></u></div>`;
}

type Valor = string | number | boolean;
/** Un botón de una opción de la partida: `data-k` dice cuál y `data-v` el valor. */
const opta = (k: keyof Ajustes, a: Ajustes, nombre: string, ops: [Valor, string][]) =>
  `<div class="opta" role="radiogroup" aria-label="${nombre}">${ops.map(([v, t]) => `<button role="radio" aria-checked="${a[k] === v}" data-a="ajuste" data-k="${k}" data-v='${JSON.stringify(v)}'>${t}</button>`).join('')}</div>`;
const METAS: [Meta, string, string][] = [
  ['tranquilo', 'Tranquilo', 'Sin reloj ni marcador: los puntos se suman al final.'],
  ['puntaje', 'Puntaje', 'Cada pieza bien guardada suma, y las rachas valen más. Los errores restan.'],
  ['tiempo', 'Contra reloj', 'Cuenta regresiva: cada lugar completo te devuelve segundos.'],
];
const AYUDAS: [keyof Ajustes, string, [Valor, string][]][] = [
  ['nombreMano', 'Nombre de lo que llevás en la mano', [[true, 'Se ve'], [false, 'No se ve']]],
  ['nombreMirada', 'Nombre de la pieza que mirás', [[true, 'Se ve'], [false, 'No se ve']]],
  ['guia', 'Flecha que marca a dónde va', [[true, 'Sí'], [false, 'No']]],
  ['pistas', 'Pistas', [['libres', 'Gratis'], ['cuestan', 'Restan'], ['no', 'Sin pistas']]],
  ['rotulos', 'Cartelitos de los cajones', [['es', 'Castellano'], ['latin', 'Latín']]],
  ['lados', 'Derecha e izquierda', [['no', 'Juntas'], ['algunos', 'Algunas'], ['todos', 'Separadas']]],
  ['revisa', 'Se corrige', [['cerrar', 'Al cerrar'], ['final', 'Al final']]],
];
const listar = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`);

const marca = (h?: Hecho) => (!h ? '' : h.nivel === 0 ? `<em class="hd-hecho" aria-label="Practicado">${ICONO.bien}</em>` : `<em class="calif" aria-label="Nota ${num(h.nota)}">${num(h.nota)}</em>`);

/** Todo lo que depende del turno elegido y de los ajustes. */
export function armado(p: PartidaDeposito, t: DefTurno, finos: boolean): string {
  const a = p.ajustes, n = nivelDe(a), pre = presetDe(a), para2 = faltaPara(a, 2), para3 = faltaPara(a, 3), meta = METAS.find((m) => m[0] === a.meta)!;
  const cuentan = n >= 2 && a.cantidad >= CANTIDAD_MINIMA, falta = n < 2 ? `Para que cuenten los logros falta ${listar(para2)}.` : !cuentan ? 'Para que cuenten los logros hace falta al menos la mitad de las piezas.' : n < 3 ? `Los logros cuentan. Para los de difícil falta ${listar(para3)}.` : 'Cuentan todos los logros, también los exclusivos de difícil.';
  return `<h3>${esc(t.titulo)}</h3><p class="hd-de">${esc(t.consigna)}</p>
    <div class="hd-presets" role="radiogroup" aria-label="Dificultad">${(Object.keys(PRESETS) as Preset[]).map((k) => `<button role="radio" aria-checked="${pre === k}" data-a="preset" data-v="${k}">${PRESETS[k].nombre}</button>`).join('')}</div>
    <p class="hd-para">${pre ? PRESETS[pre].para : `A tu medida. Por las ayudas que elegiste, vale como ${NOMBRE_NIVEL[n].toLowerCase()}.`}</p>
    <dl class="hd-ayudas"><div><dt>Objetivo</dt><dd>${opta('meta', a, 'Objetivo', METAS.map(([v, x]) => [v, x]))}</dd></div>
      <div><dt>Piezas sueltas</dt><dd>${opta('cantidad', a, 'Piezas sueltas', CANTIDADES.map((c) => [c, String(cuantasPiezas(t, c))]))}</dd></div></dl>
    <p class="hd-vale">${meta[2]} ${falta}</p>
    <button class="hd-finos" data-a="finos" aria-expanded="${finos}">${finos ? 'Esconder las ayudas' : 'Elegir las ayudas una por una'}${ICONO.derecha}</button>
    ${finos ? `<dl class="hd-ayudas">${AYUDAS.map(([k, nombre, ops]) => `<div><dt>${nombre}</dt><dd>${opta(k, a, nombre, ops)}</dd></div>`).join('')}</dl>` : ''}`;
}
export function mapa(p: PartidaDeposito, elegido: number, finos = false): string {
  const proximo = TURNOS.findIndex((t, i) => abierto(p, i) && !(t.id in p.turnos)), ganados = LOGROS.filter((l) => p.logros[l.id]).length;
  const salas = SALAS.map((s) => {
    const propios = TURNOS.map((t, i) => ({ t, i })).filter((x) => x.t.sala === s.id), cerrada = !abierto(p, propios[0].i), cosas = propios.flatMap((x) => x.t.rastros), vistas = cosas.filter((c) => p.rastros.includes(c.id)).length;
    return `<li class="hd-sala${cerrada ? ' cerrada' : ''}"><div class="hd-planta">${planta(salaPara(s.id, p.ajustes), { pareja: true })}${cerrada ? ICONO.candado : ''}</div>
      <div><h3>${esc(s.nombre)}</h3><p>${cerrada ? `Se abre al terminar «${esc(TURNOS[propios[0].i - 1].titulo)}»` : `Cosas olvidadas: ${vistas} de ${cosas.length}`}${propios.every((x) => abierto(p, x.i)) ? `<button data-a="extra" data-v="${s.id}">Turno al azar</button>` : ''}</p>
      <div class="hd-turnos">${propios.map(({ t, i }) => {
        const si = abierto(p, i);
        return `<button class="hd-turno${i === elegido ? ' elegido' : ''}${i === proximo ? ' proximo' : ''}" aria-pressed="${i === elegido}" data-a="turno" data-v="${i}" ${si ? '' : 'disabled'}><b>${si ? i + 1 : ICONO.candado}</b><span>${esc(t.titulo)}</span>${marca(p.turnos[t.id])}</button>`;
      }).join('')}</div></div></li>`;
  }).join('');
  return `<div class="hoja hd-plano"><header><h2>Depósito de anatomía</h2>
      <div class="opta" role="radiogroup" aria-label="Turnos"><button role="radio" aria-checked="${!p.libre}" data-a="libre" data-v="0">Campaña</button><button role="radio" aria-checked="${p.libre}" data-a="libre" data-v="1">Modo libre</button></div>
      <p>${p.libre ? 'Todos los turnos abiertos, en el orden que quieras.' : 'Los turnos se abren de a uno.'}</p></header>
    <ol class="hd-salas">${salas}</ol><section class="hd-armar" aria-label="Armar la partida">${armado(p, TURNOS[elegido], finos)}</section>
    <footer><button class="boton" data-a="menu">${ICONO.volver}Volver al menú</button><button class="boton" data-a="cuaderno">${ICONO.cuaderno}Cuaderno</button><button class="boton" data-a="logros">Logros, ${ganados} de ${LOGROS.length}</button><button class="boton" data-a="mejoras">Mejoras, ${puntos(p.puntos)}</button><button class="boton" data-a="ajustes">${ICONO.ajustes}Ajustes</button>
      <button class="boton fuerte" data-a="empezar" data-foco>Empezar el turno</button></footer></div>`;
}
export function logros(p: PartidaDeposito): string {
  const lista = (dificil: boolean) => `<ul class="hd-logros">${LOGROS.filter((l) => !!l.dificil === dificil).map((l) => {
    const si = !!p.logros[l.id], va = !si && l.va?.(p);
    return `<li class="${si ? 'si' : ''}"><i>${si ? ICONO.bien : ''}</i><div><h4>${esc(l.nombre)}</h4><p>${esc(l.texto)}</p>${va ? `<u aria-label="${va[0]} de ${va[1]}"><s style="width:${Math.min(100, (va[0] / va[1]) * 100)}%"></s></u><small>${miles(va[0])} de ${miles(va[1])}</small>` : ''}</div></li>`;
  }).join('')}</ul>`, n = LOGROS.filter((l) => p.logros[l.id]).length;
  return `<div class="hoja hd-hoja-logros"><header><h2>Logros</h2><p>${n} de ${LOGROS.length}</p><button class="boton" data-a="volver" data-foco>Volver<kbd>Esc</kbd></button></header>
    <div class="hd-rueda" tabindex="0"><h3>Desde dificultad media</h3>${lista(false)}<h3>Solo en difícil</h3>${lista(true)}</div></div>`;
}
export function mejoras(p: PartidaDeposito): string {
  return `<div class="hoja hd-hoja-mejoras"><header><h2>Mejoras</h2><p>Tenés ${puntos(p.puntos)} para canjear</p><button class="boton" data-a="volver" data-foco>Volver<kbd>Esc</kbd></button></header>${carrera(p.total)}<ul class="hd-tienda">${MEJORAS.map((m) => {
    const n = p.mejoras[m.id] ?? 0, precio = m.precios[n];
    return `<li data-m="${m.id}"><h4>${esc(m.nombre)}<i aria-label="Nivel ${n} de ${m.precios.length}">${m.precios.map((_, k) => `<u class="${k < n ? 'si' : ''}"></u>`).join('')}</i></h4><p>${esc(m.texto)}</p>${precio === undefined ? '<em>Al máximo</em>' : `<button class="boton" data-a="comprar" data-v="${m.id}" ${p.puntos >= precio ? '' : 'disabled'}>${p.puntos >= precio ? `Canjear por ${puntos(precio)}` : `Cuesta ${miles(precio)}, te faltan ${miles(precio - p.puntos)}`}</button>`}</li>`;
  }).join('')}</ul></div>`;
}
/** La primera vez: por dónde conviene empezar. */
export const bienvenida = () => `<div class="hoja hd-bienvenida"><h2>¿Cuánta anatomía sabés?</h2><p>Con eso te preparo la primera partida. Después podés cambiar todo.</p>
  <ul>${([['aprender', 'Nada todavía', 'Vas a ver todos los nombres y una flecha te marca a dónde va cada cosa.'], ['medio', 'Estoy cursando', 'El nombre aparece cuando agarrás la pieza. El lugar lo encontrás vos.'], ['dificil', 'Ya rendí', 'Sin nombres, con los rótulos en latín y separando derecha de izquierda.']] as const)
    .map(([v, t, x], i) => `<li><button data-a="nivel-inicial" data-v="${v}" ${i ? '' : 'data-foco'}><b>${t}</b><span>${x}</span></button></li>`).join('')}</ul></div>`;
