// Lo que dice cada cartel de la Sala de ayudantes: niveles, dificultad, ayudas, mejoras, puntos, logros y el resumen de la puerta.
import { ingles, num } from '../../idioma';
import { faltaPara, NOMBRE_NIVEL, nivelDe, PRESETS, presetDe, type Ajustes, type Meta, type Preset } from '../ajustes';
import { abierto, MEJORAS, SALAS, TURNOS, type SalaBase } from '../contenido';
import { CANTIDAD_MINIMA, LOGROS } from '../logros';
import { cuantasPiezas, rango } from '../reglas';
import type { DefMejora, IdMejora, PartidaDeposito } from '../tipos';
import { AMARILLA, candado, chapa, CREMA, escribir, hoja, opcion, parrafo, pizarra, poro, redondo, rodear, ROJO, suave, tilde, TINTA, TINTA2, TIZA, type DefTablero, type X, type Zona } from './pincel';
import type { EstadoBase } from './tipos';

type Valor = string | number | boolean;
export const METAS: [Meta, string, string][] = [
  ['tranquilo', 'Tranquilo', 'Sin reloj ni marcador: los puntos se suman al final.'],
  ['puntaje', 'Puntaje', 'Cada pieza bien guardada suma, y las rachas valen más. Los errores restan.'],
  ['tiempo', 'Contra reloj', 'Cuenta regresiva: cada lugar completo te devuelve segundos.'],
];
export const DONDE: [Ajustes['donde'], string][] = [['mesas', 'Sobre las mesas'], ['todo', 'Por todo el nivel']];
export const AYUDAS: [keyof Ajustes, string, [Valor, string][]][] = [
  ['nombreMano', 'Nombre de lo que llevás en la mano', [[true, 'Se ve'], [false, 'No se ve']]],
  ['nombreMirada', 'Nombre de la pieza que mirás', [[true, 'Se ve'], [false, 'No se ve']]],
  ['guia', 'Flecha que marca a dónde va', [[true, 'Sí'], [false, 'No']]],
  ['pistas', 'Pistas', [['libres', 'Gratis'], ['cuestan', 'Restan'], ['no', 'Sin pistas']]],
  ['rotulos', 'Cartelitos de los cajones', [['es', 'Castellano'], ['latin', 'Latín']]],
  ['lados', 'Derecha e izquierda', [['no', 'Juntas'], ['algunos', 'Algunas'], ['todos', 'Separadas']]],
  ['revisa', 'Se corrige', [['cerrar', 'Al cerrar'], ['final', 'Al final']]],
];
export const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ingles() ? ',' : '.');
const listar = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`);
export const proximo = (p: PartidaDeposito) => TURNOS.findIndex((t, i) => abierto(p, i) && !(t.id in p.turnos));
/** El turno al azar trae siempre lo mismo antes de aplicar la cantidad. */
const AL_AZAR = 80;
const piezas = (e: EstadoBase, c = e.partida.ajustes.cantidad) => (e.extra ? Math.round(AL_AZAR * c) : cuantasPiezas(TURNOS[e.elegido], c));
const cierre = (i: number) => `Se abre al terminar «${TURNOS[i - 1].titulo}»`;
const mostrarNota = (n: number) => num(n);
const pre = (a: Ajustes) => { const k = presetDe(a); return k ? PRESETS[k].nombre : 'A tu medida'; };
/** Si la partida cuenta para los logros y qué le falta. */
export function cuentan(a: Ajustes): string {
  const n = nivelDe(a);
  if (n < 2) return `Para que cuenten los logros falta ${listar(faltaPara(a, 2))}.`;
  if (a.cantidad < CANTIDAD_MINIMA) return 'Para que cuenten los logros hace falta al menos la mitad de las piezas.';
  return n < 3 ? `Los logros cuentan. Para los de difícil falta ${listar(faltaPara(a, 3))}.` : 'Cuentan todos los logros, también los exclusivos de difícil.';
}

// ---------- los pasos ----------
/** Chapa roja con el número de paso: de lejos se lee el orden. */
export const paso = (n: number, texto: string) => (x: X, W: number, H: number) => {
  chapa(x, W, H); const r = H * 0.33, cx = H * 0.62; x.beginPath(); x.arc(cx, H / 2, r, 0, 7); x.fillStyle = CREMA; x.fill(); escribir(x, String(n), cx, H * 0.525, H * 0.5, { al: 'center', peso: 800, color: ROJO });
  escribir(x, texto, H * 1.2, H * 0.53, H * 0.56, { peso: 800, color: CREMA, max: W - H * 1.45 });
};

// ---------- niveles ----------
/** La ficha de una sala: foto, nombre y un botón grande por turno. El resto se lee al apuntar. */
export const fichaSala = (s: SalaBase, foto: () => HTMLImageElement | null, inclina: number): DefTablero => {
  const propios = TURNOS.map((t, i) => ({ t, i })).filter((q) => q.t.sala === s.id);
  return {
    w: 0.9, h: 1.22, k: 900,
    clave: (e) => JSON.stringify([!!foto(), e.extra === s.id, propios.map(({ t, i }) => [abierto(e.partida, i), !e.extra && e.elegido === i, proximo(e.partida) === i, e.partida.turnos[t.id]?.nota, e.partida.turnos[t.id]?.nivel, cuantasPiezas(t, e.partida.ajustes.cantidad)])]),
    pintar(x, W, H, e) {
      const { partida: p } = e, cerrada = !abierto(p, propios[0].i), z: Zona[] = [], M = 30; hoja(x, W, H, 42);
      // la foto, pegada con cinta y apenas torcida
      const f = foto(), fw = W - M * 2 - 34, fh = (fw * 9) / 16; x.save(); x.translate(W / 2, 34 + fh / 2 + 16); x.rotate(inclina);
      x.save(); x.shadowColor = 'rgba(50,30,10,.45)'; x.shadowBlur = 16; x.shadowOffsetY = 7; x.fillStyle = '#ffffff'; x.fillRect(-fw / 2 - 14, -fh / 2 - 14, fw + 28, fh + 28); x.restore();
      x.fillStyle = '#c9bda6'; x.fillRect(-fw / 2, -fh / 2, fw, fh); if (f) x.drawImage(f, -fw / 2, -fh / 2, fw, fh);
      if (cerrada) { x.fillStyle = 'rgba(34,24,18,.80)'; x.fillRect(-fw / 2, -fh / 2, fw, fh); candado(x, 0, -10, 170, 'rgba(253,248,232,.93)'); }
      for (const [sx, r] of [[-1, -0.7], [1, 0.72]] as const) { x.save(); x.translate((sx * fw) / 2, -fh / 2 - 3); x.rotate(r); x.fillStyle = 'rgba(238,222,164,.82)'; x.fillRect(-52, -17, 104, 34); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(-52, -17, 104, 9); x.restore(); } x.restore();
      const yn = 34 + fh + 32 + 66; parrafo(x, s.nombre, W / 2, yn, s.nombre.length > 20 ? 64 : 84, W - M * 2 - 8, s.nombre.length > 20 ? 2 : 1, { al: 'center', peso: 800, color: cerrada ? TINTA2 : TINTA });
      const y = yn + 78, h = H - y - M, g = 20, w = (W - M * 2 - g) / 2;
      propios.forEach(({ t, i }, j) => {
        const a = M + j * (w + g), cx = a + w / 2, si = abierto(p, i), este = !e.extra && e.elegido === i, hecho = p.turnos[t.id], sigue = proximo(p) === i;
        redondo(x, a, y, w, h, 26); x.fillStyle = este ? ROJO : si ? '#ffffff' : '#ebe3d2'; x.fill(); x.strokeStyle = este ? '#7f1a22' : si ? 'rgba(70,55,45,.42)' : 'rgba(70,55,45,.2)'; x.lineWidth = este ? 7 : 4; redondo(x, a, y, w, h, 26); x.stroke();
        const est = !si ? '' : hecho ? (hecho.nivel === 0 ? 'Practicado' : mostrarNota(hecho.nota)) : sigue ? 'Sigue este' : '', cy = y + h * (est ? 0.4 : 0.5);
        if (si) escribir(x, String(i + 1), cx, cy + 8, 236, { al: 'center', peso: 800, color: este ? CREMA : TINTA, max: w - 60 }); else candado(x, cx, cy - 8, 130, '#94866f');
        if (est) escribir(x, est, cx, y + h * 0.83, hecho && hecho.nivel !== 0 ? 84 : 56, { al: 'center', peso: 750, color: este ? CREMA : hecho && hecho.nivel === 0 ? '#2f7d4f' : ROJO, max: w - 40 });
        const n = `${cuantasPiezas(t, p.ajustes.cantidad)} piezas`;
        z.push({ x: a, y, w, h, accion: { a: 'turno', v: i }, titulo: `${i + 1}. ${t.titulo}`, detalle: !si ? cierre(i) : hecho && hecho.nivel !== 0 ? `${n}. Tu nota: ${mostrarNota(hecho.nota)}` : n, puede: si });
      });
      return z;
    },
  };
};

// ---------- dificultad ----------
export const pizarronDificultad: DefTablero = {
  w: 2.0, h: 1.22, k: 880, tiza: true, clave: (e) => JSON.stringify([e.partida.ajustes]),
  pintar(x, W, H, e) {
    const a = e.partida.ajustes, elegido = presetDe(a), z: Zona[] = [], M = 48, g = 26, w = (W - M * 2 - g) / 2, h = 232; pizarra(x, W, H);
    (Object.keys(PRESETS) as Preset[]).forEach((k, i) => {
      const si = k === elegido, d = PRESETS[k], b = M + (i % 2) * (w + g), y = 44 + Math.floor(i / 2) * (h + g); redondo(x, b, y, w, h, 26); x.fillStyle = si ? 'rgba(255,216,103,.15)' : 'rgba(243,240,226,.05)'; x.fill();
      if (si) rodear(x, b, y, w, h, AMARILLA, 10); else { x.strokeStyle = 'rgba(243,240,226,.36)'; x.lineWidth = 5; redondo(x, b, y, w, h, 26); x.stroke(); }
      escribir(x, d.nombre, b + w / 2, y + h / 2 + 6, 128, { al: 'center', peso: 800, color: si ? AMARILLA : TIZA, max: w - 70 }); z.push({ x: b, y, w, h, accion: { a: 'preset', v: k }, titulo: d.nombre, detalle: d.para, puede: true });
    });
    const y = 44 + 2 * (h + g) + 14, hb = 132; parrafo(x, elegido ? CORTO[elegido] : `A tu medida: vale como ${NOMBRE_NIVEL[nivelDe(a)].toLowerCase()}.`, W / 2, y + 104, 74, W - M * 2 - 20, 2, { al: 'center', color: TIZA, peso: 600 });
    const b = W / 2 - 380, yb = H - hb - 40; opcion(x, 'Más opciones', b, yb, 760, hb, 66, false, true); z.push({ x: b, y: yb, w: 760, h: hb, accion: { a: 'armar' }, titulo: 'Más opciones', detalle: 'Objetivo, cuántas piezas y ayudas', puede: true }); poro(x, W, H); return z;
  },
};
/** Qué cambia con cada dificultad, en una línea que se lee de lejos. */
const CORTO: Record<Preset, string> = { aprender: 'Ves los nombres y una flecha te guía', facil: 'Ves los nombres, el lugar lo buscás vos', medio: 'El nombre aparece al agarrar la pieza', dificil: 'Sin nombres y con rótulos en latín' };

// ---------- mejoras y puntos ----------
export function compra(p: PartidaDeposito, m: DefMejora) {
  const n = p.mejoras[m.id] ?? 0, precio = m.precios[n], alcanza = precio !== undefined && p.puntos >= precio;
  return { n, precio, puede: alcanza, texto: precio === undefined ? 'Al máximo' : alcanza ? `Canjear por ${miles(precio)} puntos` : `Cuesta ${miles(precio)}, te faltan ${miles(precio - p.puntos)}` };
}
export const etiquetaMejora = (id: IdMejora): DefTablero => {
  const m = MEJORAS.find((q) => q.id === id)!;
  return {
    w: 0.51, h: 0.43, k: 1150, alcance: 3.6, clave: (e) => JSON.stringify(compra(e.partida, m)),
    pintar(x, W, H, e) {
      // qué hace se lee al apuntarle: acá, el nombre, cuánto se tiene y cuánto sale
      const c = compra(e.partida, m), M = 26, N = m.precios.length, g = 14, u = Math.min(110, (W - M * 2 - g * (N - 1)) / N); hoja(x, W, H, 38); parrafo(x, m.nombre, W / 2, 118, 80, W - M * 2, 2, { al: 'center', peso: 800 });
      for (let i = 0; i < N; i++) { redondo(x, W / 2 - (N * u + (N - 1) * g) / 2 + i * (u + g), 238, u, 30, 15); x.fillStyle = i < c.n ? ROJO : 'rgba(70,55,45,.2)'; x.fill(); }
      const h = 150, b = H - h - 26, w = W - M * 2, al = c.precio === undefined; redondo(x, M, b, w, h, 16); x.fillStyle = al ? '#e2ecd8' : c.puede ? ROJO : 'rgba(70,55,45,.10)'; x.fill();
      parrafo(x, c.precio === undefined ? c.texto : `${miles(c.precio)} puntos`, W / 2, b + h / 2 + 4, 76, w - 40, 1, { al: 'center', peso: 800, color: al ? '#2f6b45' : c.puede ? CREMA : TINTA2 });
      return [{ x: 0, y: 0, w: W, h: H, accion: { a: 'comprar', v: id }, titulo: m.nombre, detalle: `${m.texto} ${c.texto}.`, puede: c.puede }];
    },
  };
};
export const cartelPuntos: DefTablero = {
  w: 1.98, h: 0.5, k: 760, clave: (e) => e.partida.puntos + ' ' + e.partida.total,
  pintar(x, W, H, e) {
    const r = rango(e.partida.total), va = r.sigue ? (e.partida.total - r.desde) / (r.hasta - r.desde) : 1, M = 44, c = W * 0.45; hoja(x, W, H, 42);
    escribir(x, miles(e.partida.puntos), M, H * 0.42, 190, { peso: 800, color: ROJO, max: c - M * 1.6 }); escribir(x, 'puntos para canjear', M + 4, H * 0.79, 48, { peso: 600, color: TINTA2, max: c - M * 1.6 });
    x.strokeStyle = 'rgba(200,80,70,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(c, 34); x.lineTo(c, H - 34); x.stroke(); const a = c + 38, w = W - a - M;
    escribir(x, 'Tu rango', a, H * 0.18, 38, { color: TINTA2, peso: 600, max: w }); escribir(x, r.nombre, a, H * 0.39, 76, { peso: 800, max: w }); redondo(x, a, H * 0.57, w, 34, 17); x.fillStyle = 'rgba(70,55,45,.16)'; x.fill(); redondo(x, a, H * 0.57, Math.max(34, w * va), 34, 17); x.fillStyle = ROJO; x.fill();
    escribir(x, r.sigue ? `Faltan ${miles(r.hasta - e.partida.total)} para ${r.sigue}` : 'No hay nada más arriba', a, H * 0.82, 42, { color: TINTA, peso: 500, max: w }); return [];
  },
};

// ---------- hallazgos y logros ----------
export const RASTROS = TURNOS.flatMap((t) => t.rastros.map((r) => ({ r, t })));
export const cabezaHallazgos: DefTablero = {
  w: 1.86, h: 0.24, k: 620, clave: (e) => String(RASTROS.filter((q) => e.partida.rastros.includes(q.r.id)).length),
  pintar(x, W, H, e) { suave(x, W, H); escribir(x, 'Cosas olvidadas', H * 0.3, H * 0.53, H * 0.5, { peso: 750, max: W * 0.62 }); escribir(x, `${RASTROS.filter((q) => e.partida.rastros.includes(q.r.id)).length} de ${RASTROS.length}`, W - H * 0.3, H * 0.53, H * 0.42, { al: 'right', peso: 650, color: TINTA2, max: W * 0.24 }); return []; },
};
function medalla(x: X, cx: number, cy: number, r: number, si: boolean, dificil: boolean) {
  if (!si) { x.setLineDash([9, 8]); x.strokeStyle = 'rgba(70,55,45,.42)'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.setLineDash([]); return; }
  for (const s of [-1, 1]) { x.save(); x.translate(cx, cy - r * 0.5); x.rotate(s * 0.34); x.fillStyle = s < 0 ? (dificil ? '#2d5c4c' : ROJO) : dificil ? '#3f7a66' : '#cf4550'; x.fillRect(-r * 0.32, -r * 1.05, r * 0.64, r * 1.2); x.restore(); }
  const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r); g.addColorStop(0, '#fbe6a2'); g.addColorStop(1, '#d59f2f'); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = g; x.fill(); x.strokeStyle = '#9c6d16'; x.lineWidth = r * 0.09; x.stroke(); tilde(x, cx, cy, r * 1.15, '#7a4d0c', r * 0.2);
}
export const panelLogros: DefTablero = {
  w: 1.46, h: 0.86, k: 820, clave: (e) => LOGROS.map((l) => (e.partida.logros[l.id] ? 1 : 0)).join(''),
  pintar(x, W, H, e) {
    const hay = LOGROS.filter((l) => e.partida.logros[l.id]).length, M = 42; hoja(x, W, H, 42); escribir(x, 'Logros', M, 70, 74, { peso: 800, max: W * 0.5 }); escribir(x, `${hay} de ${LOGROS.length}`, W - M, 72, 58, { al: 'right', peso: 700, max: W * 0.4 });
    let y = 176; for (const dificil of [false, true]) {
      const l = LOGROS.filter((q) => !!q.dificil === dificil), col = 9, paso = (W - M * 2) / col; escribir(x, dificil ? 'Solo en difícil' : 'Desde dificultad media', M, y - 28, 34, { color: TINTA2, peso: 600, max: W - M * 2 }); y += 66;
      l.forEach((q, i) => medalla(x, M + paso * ((i % col) + 0.5), y + Math.floor(i / col) * 136, 43, !!e.partida.logros[q.id], dificil)); y += Math.ceil(l.length / col) * 136 - 12;
    }
    return [{ x: 0, y: 0, w: W, h: H, accion: { a: 'logros' }, titulo: 'Logros', detalle: `${hay} de ${LOGROS.length}`, puede: true }];
  },
};

// ---------- la puerta ----------
/** Lo elegido, en palabras. */
export interface Resumen { id: string; sala: string; turno: string; corto: string; como: string; consigna: string; puede: boolean }
export function resumen(e: EstadoBase): Resumen {
  const a = e.partida.ajustes, n = piezas(e), t = TURNOS[e.elegido], sala = SALAS.find((s) => s.id === (e.extra ?? t.sala))!, donde = DONDE.find((d) => d[0] === a.donde)![1].toLowerCase();
  return { id: sala.id, sala: sala.nombre, corto: `${pre(a)}, ${n} piezas`, turno: e.extra ? 'Turno al azar' : `${e.elegido + 1}. ${t.titulo}`, como: `${pre(a)}, ${METAS.find((m) => m[0] === a.meta)![1].toLowerCase()}, ${n} piezas ${donde}`, consigna: e.extra ? 'Nadie te lo pidió, pero acá estás. Otra comisión, otro desorden.' : t.consigna, puede: !!e.extra || abierto(e.partida, e.elegido) };
}
export const cartelPuerta = (foto: (sala: string) => HTMLImageElement | null): DefTablero => ({
  w: 1.24, h: 1.16, k: 880, clave: (e) => { const r = resumen(e); return JSON.stringify([r.id, r.turno, r.corto, r.puede, !!foto(r.id)]); },
  pintar(x, W, H, e) {
    const r = resumen(e), M = 44, f = foto(r.id), fh = 300; hoja(x, W, H, 42);
    x.save(); redondo(x, M, M, W - M * 2, fh, 14); x.clip(); x.fillStyle = '#c9bda6'; x.fillRect(M, M, W - M * 2, fh); if (f) { const k = (W - M * 2) / f.width; x.drawImage(f, M, M - (f.height * k - fh) * 0.55, W - M * 2, f.height * k); }
    const g = x.createLinearGradient(0, M + fh * 0.4, 0, M + fh); g.addColorStop(0, 'rgba(20,10,8,0)'); g.addColorStop(1, 'rgba(20,10,8,.78)'); x.fillStyle = g; x.fillRect(M, M, W - M * 2, fh); x.restore(); escribir(x, r.sala, M + 28, M + fh - 48, 74, { color: CREMA, peso: 800, max: W - M * 2 - 56 });
    let y = M + fh + 72; escribir(x, r.turno, M + 4, y, 78, { peso: 800, max: W - M * 2 - 8 }); y += 76; escribir(x, r.corto, M + 4, y, 54, { peso: 600, color: TINTA2, max: W - M * 2 - 8 });
    const h = 226, b = y + 60, w = W - M * 2; redondo(x, M, b, w, h, 30); x.fillStyle = r.puede ? ROJO : '#a89a88'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 5; redondo(x, M + 14, b + 14, w - 28, h - 28, 20); x.stroke();
    // el triángulo de siempre: se entiende sin leer
    const cy = b + h / 2; x.font = '800 136px Archivo, sans-serif'; const lt = Math.min(w - 260, x.measureText('Jugar').width), x0 = W / 2 - (lt + 116) / 2; x.fillStyle = CREMA; x.beginPath(); x.moveTo(x0, cy - 48); x.lineTo(x0 + 82, cy); x.lineTo(x0, cy + 48); x.closePath(); x.fill(); escribir(x, 'Jugar', x0 + 116, cy + 6, 136, { peso: 800, color: CREMA, max: w - 260 });
    const y2 = b + h + 24, h2 = H - y2 - 36; opcion(x, 'Cambiar la partida', M, y2, w, h2, 58, false, false);
    return [{ x: M, y: b, w, h, accion: { a: 'empezar' }, titulo: 'Jugar', detalle: `${r.sala}, ${r.turno}`, puede: r.puede }, { x: M, y: y2, w, h: h2, accion: { a: 'armar' }, titulo: 'Cambiar la partida', detalle: 'Nivel, dificultad y ayudas', puede: true }];
  },
});
