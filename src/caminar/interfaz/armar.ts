// Los paneles de antes y después del turno, en HTML: elegir turno y armar la partida, logros, mejoras y bienvenida.
import { ingles, num } from '../../idioma';
import { ICONO } from '../../interfaz/iconos';
import { LOGROS } from '../logros';
import { rango } from '../reglas';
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
/** La primera vez: por dónde conviene empezar. */
export const bienvenida = () => `<div class="hoja hd-bienvenida"><h2>¿Cuánta anatomía sabés?</h2><p>Con eso te preparo la primera partida. Después podés cambiar todo.</p>
  <ul>${([['aprender', 'Nada todavía', 'Vas a ver todos los nombres y una flecha te marca a dónde va cada cosa.'], ['medio', 'Estoy cursando', 'El nombre aparece cuando agarrás la pieza. El lugar lo encontrás vos.'], ['dificil', 'Ya rendí', 'Sin nombres, con los rótulos en latín y separando derecha de izquierda.']] as const)
    .map(([v, t, x], i) => `<li><button data-a="nivel-inicial" data-v="${v}" ${i ? '' : 'data-foco'}><b>${t}</b><span>${x}</span></button></li>`).join('')}</ul></div>`;
