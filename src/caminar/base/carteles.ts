// Lo que dice cada cartel de la Sala de ayudantes: niveles, dificultad, ayudas, mejoras, puntos, logros y el resumen de la puerta.
import { ingles, num } from '../../idioma';
import { CANTIDADES, faltaPara, NOMBRE_NIVEL, nivelDe, PRESETS, presetDe, type Ajustes, type Meta, type Preset } from '../ajustes';
import { abierto, MEJORAS, SALAS, TURNOS, type SalaBase } from '../contenido';
import { CANTIDAD_MINIMA, LOGROS } from '../logros';
import { cuantasPiezas, rango } from '../reglas';
import type { DefMejora, IdMejora, PartidaDeposito } from '../tipos';
import { AMARILLA, candado, chapa, CREMA, escribir, hoja, opcion, parrafo, pizarra, poro, redondo, rodear, ROJO, tilde, TINTA, TINTA2, TIZA, TIZA2, type DefTablero, type X, type Zona } from './pincel';
import type { EstadoBase } from './tipos';

type Valor = string | number | boolean;
export const METAS: [Meta, string, string][] = [
  ['tranquilo', 'Tranquilo', 'Sin reloj ni marcador: los puntos se suman al final.'],
  ['puntaje', 'Puntaje', 'Cada pieza bien guardada suma, y las rachas valen más. Los errores restan.'],
  ['tiempo', 'Contra reloj', 'Cuenta regresiva: cada lugar completo te devuelve segundos.'],
];
const DONDE: [Ajustes['donde'], string][] = [['mesas', 'Sobre las mesas'], ['todo', 'Por todo el nivel']];
const AYUDAS: [keyof Ajustes, string, [Valor, string][]][] = [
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

// ---------- niveles ----------
export const cabezaNiveles: DefTablero = {
  w: 4.95, h: 0.34, k: 620, clave: (e) => String(e.partida.libre),
  pintar(x, W, H, e) {
    chapa(x, W, H); const { libre } = e.partida, u = H / 100; escribir(x, 'Elegí el nivel', 17 * u, 52 * u, 56 * u, { peso: 800, color: CREMA, max: W * 0.33 });
    const w = W * 0.155, z: Zona[] = [];
    ([[false, 'Campaña', 'Los turnos se abren de a uno.'], [true, 'Modo libre', 'Todos los turnos abiertos, en el orden que quieras.']] as const).forEach(([v, t, d], i) => {
      const a = W - 16 * u - (2 - i) * (w + 8 * u) + 8 * u, b = 21 * u, h = 58 * u, si = v === libre; redondo(x, a, b, w, h, 10 * u); x.fillStyle = si ? CREMA : 'rgba(255,255,255,.08)'; x.fill(); x.strokeStyle = CREMA; x.lineWidth = 2 * u; x.stroke();
      escribir(x, t, a + w / 2, b + h * 0.53, 31 * u, { al: 'center', peso: 700, color: si ? ROJO : CREMA, max: w - 14 * u }); z.push({ x: a, y: b, w, h, accion: { a: 'libre', v }, titulo: t, detalle: d, puede: true });
      if (si) parrafo(x, d, W * 0.365, 52 * u, 23 * u, W * 0.27, 2, { color: 'rgba(253,248,232,.92)' });
    });
    return z;
  },
};
/** La ficha de una sala: foto, nombre y sus turnos. */
export const fichaSala = (s: SalaBase, foto: () => HTMLImageElement | null, inclina: number): DefTablero => {
  const propios = TURNOS.map((t, i) => ({ t, i })).filter((q) => q.t.sala === s.id), cosas = propios.flatMap((q) => q.t.rastros);
  return {
    w: 0.93, h: 1.34, k: 900,
    clave: (e) => JSON.stringify([!!foto(), e.partida.libre, e.extra === s.id, propios.map(({ t, i }) => [abierto(e.partida, i), !e.extra && e.elegido === i, proximo(e.partida) === i, e.partida.turnos[t.id]?.nota, e.partida.turnos[t.id]?.nivel, cuantasPiezas(t, e.partida.ajustes.cantidad)]), cosas.filter((c) => e.partida.rastros.includes(c.id)).length]),
    pintar(x, W, H, e) {
      const { partida: p } = e, cerrada = !abierto(p, propios[0].i), z: Zona[] = [], M = 30; hoja(x, W, H, 42);
      // la foto, pegada con cinta y apenas torcida
      const f = foto(), fw = W - M * 2 - 34, fh = (fw * 9) / 16; x.save(); x.translate(W / 2, 34 + fh / 2 + 16); x.rotate(inclina);
      x.save(); x.shadowColor = 'rgba(50,30,10,.45)'; x.shadowBlur = 16; x.shadowOffsetY = 7; x.fillStyle = '#ffffff'; x.fillRect(-fw / 2 - 14, -fh / 2 - 14, fw + 28, fh + 28); x.restore();
      x.fillStyle = '#c9bda6'; x.fillRect(-fw / 2, -fh / 2, fw, fh); if (f) x.drawImage(f, -fw / 2, -fh / 2, fw, fh);
      if (cerrada) { x.fillStyle = 'rgba(34,24,18,.80)'; x.fillRect(-fw / 2, -fh / 2, fw, fh); candado(x, 0, -6, 128, 'rgba(253,248,232,.93)'); }
      for (const [sx, r] of [[-1, -0.7], [1, 0.72]] as const) { x.save(); x.translate((sx * fw) / 2, -fh / 2 - 3); x.rotate(r); x.fillStyle = 'rgba(238,222,164,.82)'; x.fillRect(-52, -17, 104, 34); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(-52, -17, 104, 9); x.restore(); } x.restore();
      let y = 34 + fh + 32 + 46; escribir(x, s.nombre, M + 4, y, 62, { peso: 800, max: W - M * 2 - 8, color: cerrada ? TINTA2 : TINTA }); y += 54;
      const vistas = cosas.filter((c) => p.rastros.includes(c.id)).length;
      parrafo(x, cerrada ? cierre(propios[0].i) : `Cosas olvidadas: ${vistas} de ${cosas.length}`, M + 4, y, 38, W - M * 2 - 8, 1, { color: cerrada ? ROJO : TINTA2, peso: 600 }); y += 40;
      for (const { t, i } of propios) {
        const si = abierto(p, i), h = 192, w = W - M * 2, este = !e.extra && e.elegido === i, hecho = p.turnos[t.id], sigue = proximo(p) === i; redondo(x, M, y, w, h, 18); x.fillStyle = este ? '#fbe3dc' : si ? '#ffffff' : '#ebe3d2'; x.fill();
        if (este) rodear(x, M, y, w, h, ROJO, 10); else { x.strokeStyle = si ? 'rgba(70,55,45,.42)' : 'rgba(70,55,45,.2)'; x.lineWidth = 3; redondo(x, M, y, w, h, 18); x.stroke(); }
        const cx = M + 66, cy = y + h / 2; if (si) { x.beginPath(); x.arc(cx, cy, 42, 0, 7); x.fillStyle = este ? ROJO : '#f4ead2'; x.fill(); escribir(x, String(i + 1), cx, cy + 3, 50, { al: 'center', peso: 800, color: este ? CREMA : TINTA }); } else candado(x, cx, cy - 6, 70, '#94866f');
        const der = hecho ? 138 : 24, max = w - 126 - der; parrafo(x, t.titulo, M + 126, cy - 26, 50, max, 2, { peso: 700, color: si ? TINTA : '#7d705f' });
        const n = `${cuantasPiezas(t, p.ajustes.cantidad)} piezas`, est = !si ? 'Cerrado' : hecho ? (hecho.nivel === 0 ? 'Practicado' : `${n}, hecho en ${NOMBRE_NIVEL[hecho.nivel ?? 1].toLowerCase()}`) : sigue ? `${n}. Sigue este` : n;
        escribir(x, est, M + 126, y + h - 36, 36, { max, color: sigue ? ROJO : TINTA2, peso: sigue ? 700 : 600 });
        if (hecho) { const nx = M + w - 74; if (hecho.nivel === 0) tilde(x, nx, cy, 74, '#2f7d4f'); else { x.save(); x.translate(nx, cy); x.rotate(-0.09); x.strokeStyle = ROJO; x.lineWidth = 5; x.beginPath(); x.ellipse(0, 0, 57, 47, 0, 0.3, 6.9); x.stroke(); escribir(x, mostrarNota(hecho.nota), 0, 3, 56, { al: 'center', peso: 800, color: ROJO, max: 88 }); x.restore(); } }
        z.push({ x: M, y, w, h, accion: { a: 'turno', v: i }, titulo: `${i + 1}. ${t.titulo}`, detalle: !si ? cierre(i) : hecho && hecho.nivel !== 0 ? `${n}. Tu nota: ${mostrarNota(hecho.nota)}` : n, puede: si }); y += h + 14;
      }
      if (propios.every((q) => abierto(p, q.i))) { const h = 92; opcion(x, 'Turno al azar', M, y, W - M * 2, h, 40, e.extra === s.id, false); z.push({ x: M, y, w: W - M * 2, h, accion: { a: 'extra', v: s.id }, titulo: 'Turno al azar', detalle: s.nombre, puede: true }); }
      else if (!cerrada) escribir(x, 'Turno al azar: con los dos turnos abiertos', W / 2, y + 46, 33, { al: 'center', color: TINTA2, peso: 500, max: W - M * 2 });
      return z;
    },
  };
};

// ---------- dificultad ----------
export const pizarronDificultad: DefTablero = {
  w: 2.34, h: 1.4, k: 880, tiza: true, clave: (e) => JSON.stringify([e.partida.ajustes, e.elegido, e.extra]),
  pintar(x, W, H, e) {
    const a = e.partida.ajustes, elegido = presetDe(a), z: Zona[] = [], M = 44, L = 424; pizarra(x, W, H); let y = 34;
    for (const k of Object.keys(PRESETS) as Preset[]) {
      const si = k === elegido, h = 128, d = PRESETS[k]; redondo(x, M, y, W - M * 2, h, 18); x.fillStyle = si ? 'rgba(255,216,103,.13)' : 'rgba(243,240,226,.045)'; x.fill(); if (si) rodear(x, M, y, W - M * 2, h, AMARILLA, 7);
      x.beginPath(); x.arc(M + 48, y + h / 2, 20, 0, 7); x.strokeStyle = si ? AMARILLA : TIZA2; x.lineWidth = 5; x.stroke(); if (si) tilde(x, M + 50, y + h / 2 - 2, 46, AMARILLA, 9);
      escribir(x, d.nombre, M + 92, y + h / 2 + 2, 60, { peso: 800, color: si ? AMARILLA : TIZA, max: L - 104 }); parrafo(x, d.para, M + L, y + h / 2 + 2, 42, W - M * 2 - L - 26, 2, { color: si ? '#fff8dc' : TIZA2, peso: 500 });
      z.push({ x: M, y, w: W - M * 2, h, accion: { a: 'preset', v: k }, titulo: d.nombre, detalle: d.para, puede: true }); y += h + 10;
    }
    y += 22; const fila = <K extends keyof Ajustes>(nombre: string, k: K, ops: [Ajustes[K], string, string?][], h: number, tam: number) => {
      escribir(x, nombre, M + 8, y + h / 2 + 2, 46, { peso: 700, color: TIZA, max: L - 26 }); const g = 16, w = (W - M * 2 - L - g * (ops.length - 1)) / ops.length;
      ops.forEach(([v, t, d], i) => { const b = M + L + i * (w + g); opcion(x, t, b, y, w, h, tam, a[k] === v, true); z.push({ x: b, y, w, h, accion: { a: 'ajuste', k, v }, titulo: `${nombre}: ${t}`, detalle: d, puede: true }); }); y += h;
    };
    fila('Objetivo', 'meta', METAS, 86, 46); y += 30; escribir(x, METAS.find((m) => m[0] === a.meta)![2], M + L + 4, y, 39, { color: TIZA2, peso: 500, max: W - M * 2 - L - 8 }); y += 34;
    fila('Piezas sueltas', 'cantidad', CANTIDADES.map((c) => [c, String(piezas(e, c))]), 86, 48); y += 20; fila('Dónde están', 'donde', DONDE, 86, 46);
    y += 26; x.strokeStyle = 'rgba(243,240,226,.35)'; x.lineWidth = 3; x.setLineDash([14, 12]); x.beginPath(); x.moveTo(M, y); x.lineTo(W - M, y); x.stroke(); x.setLineDash([]);
    const n = nivelDe(a), vale = n >= 2 && a.cantidad >= CANTIDAD_MINIMA, suelta = elegido ? '' : `A tu medida: vale como ${NOMBRE_NIVEL[n].toLowerCase()}. `;
    parrafo(x, suelta + cuentan(a), M + 8, (y + H) / 2 - 2, 45, W - M * 2 - 16, 2, { color: vale ? '#bfe8c8' : AMARILLA, peso: 600 }); poro(x, W, H); return z;
  },
};
export const hojaAyudas: DefTablero = {
  w: 1.14, h: 1.4, k: 880, clave: (e) => JSON.stringify(e.partida.ajustes),
  pintar(x, W, H, e) {
    const a = e.partida.ajustes, z: Zona[] = [], M = 46; hoja(x, W, H, 42); escribir(x, 'Ayudas, una por una', M, 66, 58, { peso: 800, color: ROJO, max: W - M * 2 });
    const paso = (H - 124 - 14) / AYUDAS.length; let y = 124;
    for (const [k, nombre, ops] of AYUDAS) {
      escribir(x, nombre, M, y + 22, 43, { peso: 600, max: W - M * 2 }); const g = 14, h = paso - 74, w = (W - M * 2 - g * (ops.length - 1)) / ops.length;
      ops.forEach(([v, t], i) => { const b = M + i * (w + g); opcion(x, t, b, y + 48, w, h, 40, a[k] === v, false); z.push({ x: b, y: y + 48, w, h, accion: { a: 'ajuste', k, v }, titulo: `${nombre}: ${t}`, puede: true }); }); y += paso;
    }
    return z;
  },
};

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
      const c = compra(e.partida, m), M = 26; hoja(x, W, H, 38); parrafo(x, m.nombre, M, 58, 48, W - M * 2, 1, { peso: 800 });
      const N = m.precios.length, px = 34; for (let i = 0; i < N; i++) { redondo(x, M + i * (px + 42), 98, 66, 18, 9); x.fillStyle = i < c.n ? ROJO : 'rgba(70,55,45,.18)'; x.fill(); } escribir(x, `Nivel ${c.n} de ${N}`, M + N * (px + 42) + 10, 109, 31, { color: TINTA2, peso: 600, max: W - M * 2 - N * (px + 42) - 10 });
      parrafo(x, m.texto, M, 162, 36, W - M * 2, 4, { arriba: true, color: TINTA, peso: 500 });
      const h = 96, b = H - h - 24, w = W - M * 2, al = c.precio === undefined; redondo(x, M, b, w, h, 16); x.fillStyle = al ? '#e2ecd8' : c.puede ? ROJO : 'rgba(70,55,45,.10)'; x.fill();
      parrafo(x, c.texto, W / 2, b + h / 2 + 2, 40, w - 40, 1, { al: 'center', peso: 700, color: al ? '#2f6b45' : c.puede ? CREMA : TINTA2 });
      return [{ x: 0, y: 0, w: W, h: H, accion: { a: 'comprar', v: id }, titulo: m.nombre, detalle: c.texto, puede: c.puede }];
    },
  };
};
export const cartelPuntos: DefTablero = {
  w: 2.2, h: 0.56, k: 760, clave: (e) => e.partida.puntos + ' ' + e.partida.total,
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
  w: 1.86, h: 0.3, k: 620, clave: (e) => String(RASTROS.filter((q) => e.partida.rastros.includes(q.r.id)).length),
  pintar(x, W, H, e) { chapa(x, W, H); escribir(x, 'Cosas olvidadas', H * 0.24, H * 0.53, H * 0.44, { peso: 800, color: CREMA, max: W * 0.62 }); escribir(x, `${RASTROS.filter((q) => e.partida.rastros.includes(q.r.id)).length} de ${RASTROS.length}`, W - H * 0.24, H * 0.53, H * 0.36, { al: 'right', peso: 700, color: CREMA, max: W * 0.24 }); return []; },
};
function medalla(x: X, cx: number, cy: number, r: number, si: boolean, dificil: boolean) {
  if (!si) { x.setLineDash([9, 8]); x.strokeStyle = 'rgba(70,55,45,.42)'; x.lineWidth = 4; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.setLineDash([]); return; }
  for (const s of [-1, 1]) { x.save(); x.translate(cx, cy - r * 0.5); x.rotate(s * 0.34); x.fillStyle = s < 0 ? (dificil ? '#2d5c4c' : ROJO) : dificil ? '#3f7a66' : '#cf4550'; x.fillRect(-r * 0.32, -r * 1.05, r * 0.64, r * 1.2); x.restore(); }
  const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.1, cx, cy, r); g.addColorStop(0, '#fbe6a2'); g.addColorStop(1, '#d59f2f'); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = g; x.fill(); x.strokeStyle = '#9c6d16'; x.lineWidth = r * 0.09; x.stroke(); tilde(x, cx, cy, r * 1.15, '#7a4d0c', r * 0.2);
}
export const panelLogros: DefTablero = {
  w: 1.46, h: 0.86, k: 820, clave: (e) => LOGROS.map((l) => (e.partida.logros[l.id] ? 1 : 0)).join(''),
  pintar(x, W, H, e) {
    const hay = LOGROS.filter((l) => e.partida.logros[l.id]).length, M = 42; hoja(x, W, H, 42); escribir(x, 'Logros', M, 70, 74, { peso: 800, color: ROJO, max: W * 0.5 }); escribir(x, `${hay} de ${LOGROS.length}`, W - M, 72, 58, { al: 'right', peso: 700, max: W * 0.4 });
    let y = 176; for (const dificil of [false, true]) {
      const l = LOGROS.filter((q) => !!q.dificil === dificil), col = 9, paso = (W - M * 2) / col; escribir(x, dificil ? 'Solo en difícil' : 'Desde dificultad media', M, y - 28, 34, { color: TINTA2, peso: 600, max: W - M * 2 }); y += 66;
      l.forEach((q, i) => medalla(x, M + paso * ((i % col) + 0.5), y + Math.floor(i / col) * 136, 43, !!e.partida.logros[q.id], dificil)); y += Math.ceil(l.length / col) * 136 - 12;
    }
    return [{ x: 0, y: 0, w: W, h: H, accion: { a: 'logros' }, titulo: 'Logros', detalle: `${hay} de ${LOGROS.length}`, puede: true }];
  },
};

// ---------- la puerta ----------
/** Lo elegido, en palabras. */
export function resumen(e: EstadoBase): { sala: string; turno: string; como: string; consigna: string; puede: boolean } {
  const a = e.partida.ajustes, n = piezas(e), t = TURNOS[e.elegido], sala = SALAS.find((s) => s.id === (e.extra ?? t.sala))!, donde = DONDE.find((d) => d[0] === a.donde)![1].toLowerCase();
  return { sala: sala.nombre, turno: e.extra ? 'Turno al azar' : `${e.elegido + 1}. ${t.titulo}`, como: `${pre(a)}, ${METAS.find((m) => m[0] === a.meta)![1].toLowerCase()}, ${n} piezas ${donde}`, consigna: e.extra ? 'Nadie te lo pidió, pero acá estás. Otra comisión, otro desorden.' : t.consigna, puede: !!e.extra || abierto(e.partida, e.elegido) };
}
export const cartelPuerta: DefTablero = {
  w: 1.24, h: 0.94, k: 880, clave: (e) => JSON.stringify(resumen(e)),
  pintar(x, W, H, e) {
    const r = resumen(e), M = 48; hoja(x, W, H, 42); escribir(x, r.sala, M, 66, 46, { color: ROJO, peso: 700, max: W - M * 2 }); parrafo(x, r.turno, M, 146, 76, W - M * 2, 1, { peso: 800 });
    parrafo(x, r.como, M, 232, 42, W - M * 2, 2, { peso: 600 }); x.strokeStyle = 'rgba(200,80,70,.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(M, 298); x.lineTo(W - M, 298); x.stroke();
    parrafo(x, r.consigna, M, 418, 38, W - M * 2, 5, { color: TINTA2, peso: 500 });
    const h = 210, y = H - h - 40; redondo(x, M, y, W - M * 2, h, 30); x.fillStyle = r.puede ? ROJO : '#a89a88'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 5; redondo(x, M + 14, y + 14, W - M * 2 - 28, h - 28, 20); x.stroke(); escribir(x, 'Empezar', W / 2, y + h / 2 + 5, 122, { al: 'center', peso: 800, color: CREMA, max: W - M * 4 });
    return [{ x: M, y, w: W - M * 2, h, accion: { a: 'empezar' }, titulo: 'Empezar', detalle: `${r.sala}, ${r.turno}`, puede: r.puede }];
  },
};
