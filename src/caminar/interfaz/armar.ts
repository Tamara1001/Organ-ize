// Los paneles de antes y después del turno, en HTML: elegir turno y armar la partida, logros, mejoras y bienvenida.
import { ingles, num } from '../../idioma';
import { ICONO } from '../../interfaz/iconos';
import { CANTIDADES, NOMBRE_NIVEL, nivelDe, PRESETS, presetDe, type Ajustes, type Preset } from '../ajustes';
import { AYUDAS, cuentan, DONDE, METAS } from '../base/carteles';
import type { EstadoBase } from '../base/tipos';
import { abierto, SALAS, TURNOS } from '../contenido';
import { LOGROS } from '../logros';
import { cuantasPiezas, rango } from '../reglas';
import type { PartidaDeposito } from '../tipos';

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export { num };
export const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ingles() ? ',' : '.');
export const puntos = (n: number) => `${miles(n)} puntos`;
/** El rango y cuánto falta para el próximo. */
export function carrera(total: number): string {
  const r = rango(total), va = r.sigue ? (total - r.desde) / (r.hasta - r.desde) : 1;
  return `<div class="hd-rango"><p><b>${r.nombre}</b><span>${r.sigue ? `Faltan ${miles(r.hasta - total)} para ${r.sigue}` : 'No hay nada más arriba'}</span></p><u aria-hidden="true"><s style="width:${(va * 100).toFixed(1)}%"></s></u></div>`;
}
export function logros(p: PartidaDeposito): string {
  const lista = (dificil: boolean) => `<ul class="hd-logros">${LOGROS.filter((l) => !!l.dificil === dificil).map((l) => {
    const si = !!p.logros[l.id], va = !si && l.va?.(p);
    return `<li class="${si ? 'si' : ''}"><i>${si ? ICONO.bien : ''}</i><div><h4>${esc(l.nombre)}</h4><p>${esc(l.texto)}</p>${va ? `<u aria-label="${va[0]} de ${va[1]}"><s style="width:${Math.min(100, (va[0] / va[1]) * 100)}%"></s></u><small>${miles(va[0])} de ${miles(va[1])}</small>` : ''}</div></li>`;
  }).join('')}</ul>`, n = LOGROS.filter((l) => p.logros[l.id]).length;
  return `<div class="hoja hd-hoja-logros"><header><h2>Logros</h2><p>${n} de ${LOGROS.length}</p><button class="boton" data-a="volver" data-foco>Volver<kbd>Esc</kbd></button></header>
    <div class="hd-rueda" tabindex="0"><h3>Desde dificultad media</h3>${lista(false)}<h3>Solo en difícil</h3>${lista(true)}</div></div>`;
}
type Valor = string | number | boolean;
const opta = (k: keyof Ajustes, a: Ajustes, nombre: string, ops: [Valor, string][]) =>
  `<div class="opta" role="radiogroup" aria-label="${nombre}">${ops.map(([v, t]) => `<button role="radio" aria-checked="${a[k] === v}" data-a="ajuste" data-k="${k}" data-v='${JSON.stringify(v)}'>${t}</button>`).join('')}</div>`;
/** La planilla de la partida: a la izquierda el nivel, a la derecha cómo se juega. */
export function planilla(e: EstadoBase, finas: boolean): string {
  const p = e.partida, a = p.ajustes, pre = presetDe(a), t = TURNOS[e.elegido];
  const niveles = SALAS.map((s) => {
    const propios = TURNOS.map((q, i) => ({ q, i })).filter((x) => x.q.sala === s.id), cerrada = !abierto(p, propios[0].i);
    return `<li class="${cerrada ? 'cerrada' : ''}"><img src="./salas/${s.id}.webp" alt=""><h4>${esc(s.nombre)}</h4><div>${propios.map(({ q, i }) => {
      const si = abierto(p, i), h = p.turnos[q.id], este = !e.extra && e.elegido === i;
      return `<button data-a="turno" data-v="${i}" aria-pressed="${este}" ${si ? '' : 'disabled'}><b>${si ? i + 1 : ICONO.candado}</b><span>${esc(q.titulo)}</span>${h ? `<em>${h.nivel === 0 ? ICONO.bien : num(h.nota)}</em>` : ''}</button>`;
    }).join('')}${propios.every((x) => abierto(p, x.i)) ? `<button class="azar" data-a="extra" data-v="${s.id}" aria-pressed="${e.extra === s.id}">Al azar</button>` : ''}</div></li>`;
  }).join('');
  return `<div class="hoja hd-armado"><header><h2>Armar la partida</h2><div class="opta" role="radiogroup" aria-label="Turnos"><button role="radio" aria-checked="${!p.libre}" data-a="libre" data-v="false">Campaña</button><button role="radio" aria-checked="${p.libre}" data-a="libre" data-v="true">Modo libre</button></div><p>${p.libre ? 'Todos los turnos abiertos, en el orden que quieras.' : 'Los turnos se abren de a uno.'}</p></header>
    <ol class="hd-niveles">${niveles}</ol>
    <section class="hd-reglas"><div class="hd-presets" role="radiogroup" aria-label="Dificultad">${(Object.keys(PRESETS) as Preset[]).map((k) => `<button role="radio" aria-checked="${pre === k}" data-a="preset" data-v="${k}">${PRESETS[k].nombre}</button>`).join('')}</div>
      <p class="hd-para">${pre ? PRESETS[pre].para : `A tu medida. Por las ayudas que elegiste, vale como ${NOMBRE_NIVEL[nivelDe(a)].toLowerCase()}.`}</p>
      <dl><div><dt>Objetivo</dt><dd>${opta('meta', a, 'Objetivo', METAS.map(([v, x]) => [v, x]))}</dd></div>
        <div><dt>Piezas sueltas</dt><dd>${opta('cantidad', a, 'Piezas sueltas', CANTIDADES.map((c) => [c, String(e.extra ? Math.round(80 * c) : cuantasPiezas(t, c))]))}</dd></div>
        <div><dt>Dónde están</dt><dd>${opta('donde', a, 'Dónde están', DONDE)}</dd></div></dl>
      <details class="hd-finas" ${finas ? 'open' : ''}><summary>Ayudas, una por una</summary><dl>${AYUDAS.map(([k, nombre, ops]) => `<div><dt>${nombre}</dt><dd>${opta(k, a, nombre, ops)}</dd></div>`).join('')}</dl></details></section>
    <footer><p>${cuentan(a)}</p><button class="boton" data-a="seguir">Listo<kbd>Esc</kbd></button><button class="boton fuerte" data-a="empezar" data-foco>Jugar</button></footer></div>`;
}
/** La primera vez: por dónde conviene empezar. */
export const bienvenida = () => `<div class="hoja hd-bienvenida"><h2>¿Cuánta anatomía sabés?</h2><p>Con eso te preparo la primera partida. Después podés cambiar todo.</p>
  <ul>${([['aprender', 'Nada todavía', 'Vas a ver todos los nombres y una flecha te marca a dónde va cada cosa.'], ['medio', 'Estoy cursando', 'El nombre aparece cuando agarrás la pieza. El lugar lo encontrás vos.'], ['dificil', 'Ya rendí', 'Sin nombres, con los rótulos en latín y separando derecha de izquierda.']] as const)
    .map(([v, t, x], i) => `<li><button data-a="nivel-inicial" data-v="${v}" ${i ? '' : 'data-foco'}><b>${t}</b><span>${x}</span></button></li>`).join('')}</ul></div>`;
