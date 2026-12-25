// La música del video largo: hermana de la del corto, con la misma melodía y los mismos instrumentos, pero más luminosa y con lugar para leer.
// Va atada a las escenas de plan.json por su nombre: si una escena cambia de lugar o de largo, la música la sigue.
// Para oírla sola:  SIN_EFECTOS=1 node Trailer/trailer.mjs musica
import { instrumentos } from './instrumentos.js';

export function componer(pedido) {
  const { dur, escenas } = pedido, { C, en, pasa, cuerda, metal, coro, brilla, pulsa, voz, bajo, bombo, caja, palmas, platillo, choque, parche, golpazo, sube, alReves, redoble, quiebra, AC, pared, machaca, camina, fanfarria, canta, mezclar } = instrumentos(pedido);
  const fin = Math.round(dur / C), GANCHO = [[0, 81, 1], [1, 84, 0.5], [1.5, 82, 0.5], [2, 81, 0.5], [2.5, 77, 1.5], [4, 79, 1], [5, 76, 0.5], [5.5, 79, 0.5], [6, 84, 1], [7, 82, 1], [8, 81, 1.5], [9.5, 77, 0.5], [10, 74, 1], [11, 77, 0.5], [11.5, 81, 0.5], [12, 82, 1.5], [13.5, 81, 0.5], [14, 79, 0.5], [14.5, 77, 0.5], [15, 79, 1]];
  const VUELTA = [[0, 86, 1.5], [1.5, 84, 0.5], [2, 81, 2], [4, 84, 1.5], [5.5, 82, 0.5], [6, 79, 2], [8, 77, 0.5], [8.5, 81, 0.5], [9, 86, 1], [10, 84, 1], [11, 81, 1], [12, 82, 1], [13, 84, 1], [14, 86, 1], [15, 88, 1]];
  /** Recorre `a`–`b` de a compases de 4: `f(pulso, largo, acorde, número)`. */
  const compases = (a, b, ac, f) => { for (let p = a, i = 0; p < b - 0.01; p += 4, i++) f(p, Math.min(4, b - p), ac[i % ac.length], i); };
  /** La melodía repetida de `a` a `b`, cortada donde termina. */
  const canto = (a, b, frase, mas = 0, v = 0.13) => { for (let p = a; p < b; p += 16) canta(p, frase.filter(([x]) => p + x < b - 0.2), mas, v); };
  const arpegio = (p, d, k, v, abre) => { const n = AC[k], r = [n[1], n[3], n[4], n[2] + 12, n[3] + 12, n[2] + 12, n[4], n[3]]; for (let s = 0; s < d * 4 - 0.01; s++) pulsa(p + s * 0.25, r[s % 8] + 12, v * (s % 4 ? 0.72 : 1), s % 2 ? 0.5 : -0.5, abre); };
  /** Ritmo liviano, para los momentos de leer: bombo, una palma y platillos. */
  const liviano = (a, b, v = 1) => { for (let p = a; p < b - 0.01; p += 0.5) { const c = (p - a) % 4; if (c === 0 || c === 2.5) bombo(p, 0.85 * v); if (c === 2) { caja(p, 0.6 * v); palmas(p, 0.9 * v); } platillo(p, (p % 1 ? 0.9 : 0.45) * v, c === 3.5); } };
  /** Todo junto: es lo que suena en las caídas. */
  const lleno = (a, b, ac, { muro = 0.055, cuerdas = 0.055 } = {}) => { quiebra(a, b); compases(a, b, ac, (p, d, k, i) => { pared(p, d, k, muro); camina(p, p + d, k); machaca(p, p + d, k, cuerdas); if (i % 4 === 0) choque(p, 0.6); }); };

  // 1. el lío: cuerdas al galope y parches, crece con cada sala que se da vuelta
  const l0 = en.lluvia, ord = en.orden, va = en.vacia, fe = en.femur, ti = en.titulo;
  golpazo(l0, 0.9); fanfarria(l0, 3, 'Dm', 0.11);
  compases(l0, va, ['Dm', 'Bb', 'F', 'C'], (p, d, k, i) => { machaca(p, p + d, k, 0.07 + i * 0.004); bajo(p, d * 0.95, AC[k][0], 0.22, 0.3 + i * 0.06); if (i > 1) pared(p, d, k, 0.02 + i * 0.003, 0.4 + i * 0.05); });
  for (let p = l0; p < va; p += 0.5) { const c = (p - l0) % 4; if ([0, 1.5, 3].includes(c)) parche(p, 0.7, c === 3 ? 4 : 0); if (p >= 8) { platillo(p, p % 1 ? 1 : 0.5); if (c === 2) palmas(p, 0.9); } if (p >= en.caos && (c === 0 || c === 2.5)) bombo(p, 0.75); }
  for (const id of ['caos', 'organos', 'orden']) { golpazo(en[id], 0.6); fanfarria(en[id], 1.4, id === 'orden' ? 'F' : 'Dm', 0.09); }
  canto(l0 + 4, ord, [[0, 74, 0.5], [1, 74, 0.3], [1.5, 77, 0.6], [2.5, 76, 0.4], [3, 74, 0.8], [4, 69, 0.6], [5, 72, 1], [8, 74, 0.5], [9, 77, 0.3], [9.5, 81, 0.6], [10.5, 79, 0.4], [11, 77, 0.8], [12, 76, 0.6], [13, 72, 1]], 0, 0.085);
  canto(ord, va, [[0, 81, 1], [1, 84, 0.5], [1.5, 82, 0.5], [2, 81, 0.5], [2.5, 77, 1.3], [4, 79, 1], [5, 76, 0.5], [5.5, 79, 0.5], [6, 84, 2.5]], 0, 0.1);
  // «¿Quién lo ordena? ¡Vos!»: se vacía, y sube hasta el logo
  golpazo(va, 0.6); for (const m of AC.Dm.slice(1, 4)) coro(va, fe - va, m, 0.05); for (let p = va; p < fe; p++) { bombo(p, 0.55); bombo(p + 0.25, 0.32); } alReves(fe, 3, 0.9);
  golpazo(fe, 0.9); compases(fe, ti, ['Bb', 'C', 'C'], (p, d, k, i) => { machaca(p, p + d, k, 0.085); arpegio(p, d, k, 0.06, 0.4 + i * 0.25); bajo(p, d * 0.95, AC[k][0], 0.24, 0.5); }); for (let p = fe; p < ti - 0.5; p++) bombo(p, 0.8);
  sube(ti - 8, ti - 0.25, 1); redoble(ti - 4, ti - 0.25, 0.9);

  // 2. primera caída: el logo y cómo se juega
  const mal = en.mal, ex = en.examina, luz = ['F', 'C', 'Dm', 'Bb'], falla = pasa('mal', 'error')[0] ?? mal + 5; golpazo(ti, 1.15); fanfarria(ti, 2, 'F', 0.12);
  lleno(ti, falla, luz); canto(ti, en.guarda, GANCHO); canto(en.guarda, mal, VUELTA, 0, 0.115); choque(en.guarda, 0.8);
  for (const id of ['junta', 'guarda', 'adentro']) { [81, 84, 86, 88, 89, 91].forEach((m, i) => { const p = [...pasa(id, 'agarrar'), ...pasa(id, 'encastrar')].sort((a, b) => a - b)[i]; if (p !== undefined) brilla(p, m, 0.1, 0.6); }); for (const p of pasa(id, 'sello')) { brilla(p, 89, 0.13); brilla(p + 0.25, 93, 0.11); } }
  // te equivocaste: se corta en seco y vuelve con un redoble
  parche(falla, 1); for (const m of [36, 42, 48]) metal(falla, 0.7, m, 0.11); for (const [x, m] of [[1.25, 7], [1.75, 5], [2.25, 2], [2.75, 0]]) if (falla + x < ex - 0.2) parche(falla + x, 0.6, m); alReves(ex, 2, 0.9);

  // 3. mirar de cerca y el cuaderno: la misma idea con aire, que crece hasta las salas
  const s1 = en.s1, largo = s1 - ex; golpazo(ex, 0.7);
  compases(ex, s1, ['Bb', 'C', 'Dm', 'F'], (p, d, k, i) => { const x = (p - ex) / largo; for (const m of AC[k].slice(1, 4)) coro(p, d, m, 0.045); pared(p, d, k, 0.018 + x * 0.018, 0.3 + x * 0.6); bajo(p, d * 0.93, AC[k][0], 0.25, 0.25 + x * 0.6); arpegio(p, d, k, 0.05 + x * 0.015, 0.35 + x * 0.6); if (x > 0.5) machaca(p, p + d, k, 0.055); });
  liviano(ex, s1 - 4); canto(en.cuaderno, s1 - 4, [[0, 77, 1.5], [1.5, 79, 0.5], [2, 82, 2], [4, 79, 1.5], [5.5, 81, 0.5], [6, 84, 2], [8, 81, 1.5], [9.5, 77, 0.5], [10, 86, 2], [12, 84, 1.5], [13.5, 81, 0.5], [14, 81, 1.5]], 0, 0.075);
  for (const id of ['cuaderno', 'cuaderno2', 'cuaderno3']) { choque(en[id], 0.45); for (let i = 0; i < 5; i++) brilla(en[id] + i * 0.25, [81, 84, 86, 89, 93][i], 0.06, 0.7, i % 2 ? 0.5 : -0.5); }
  for (let p = s1 - 8; p < s1 - 0.5; p++) bombo(p, 0.7); sube(s1 - 8, s1 - 0.25, 1); redoble(s1 - 4, s1 - 0.25, 0.9);

  // 4. segunda caída: un golpe por sala, un tono más arriba
  const cr = en.carrito, alta = ['G', 'D', 'Em', 'CM']; lleno(s1, cr, alta, { muro: 0.058 }); canto(s1, cr, [...GANCHO.map(([p, m, d]) => [p, m + 2, d])], 0, 0.135);
  for (const id of ['s1', 's2', 's3', 'maniqui', 's4', 's5']) if (id in en) { golpazo(en[id], 0.85); fanfarria(en[id], 1.3, 'G', 0.08); }
  for (const id of ['s1b', 's1c', 's2b', 's2c', 's3b', 's4b', 's4c', 's5b', 's5c']) if (id in en) { choque(en[id], 0.35); parche(en[id], 0.7, 5); brilla(en[id], 91, 0.07, 0.6); }

  // 5. carrito, campanita, la sala de ayudantes y los otros modos: ritmo liviano y bajo saltarín, que vuelve a crecer
  const sello = en.sello1, me = en.menu ?? sello - 24; golpazo(cr, 0.7);
  compases(cr, sello, ['Em', 'CM', 'G', 'D'], (p, d, k, i) => { const x = (p - cr) / (sello - cr); camina(p, p + d, k, 0.26); arpegio(p, d, k, 0.05 + x * 0.02, 0.4 + x * 0.6); pared(p, d, k, p >= me ? 0.036 : 0.014 + x * 0.01, 0.4 + x * 0.6); if (p >= me) machaca(p, p + d, k, 0.05); if (i % 4 === 0) choque(p, 0.35); });
  liviano(cr, me); quiebra(me, sello - 4, { llena: 0 });
  canto(cr + 8, me, [[0, 83, 0.5], [0.5, 86, 0.5], [1.5, 88, 1], [4, 84, 0.5], [4.5, 86, 0.5], [5.5, 83, 1], [8, 79, 0.5], [8.5, 83, 0.5], [9.5, 86, 1], [12, 86, 0.5], [12.5, 90, 0.5], [13.5, 86, 1]], 0, 0.07);
  canto(me, sello - 4, [...GANCHO.map(([p, m, d]) => [p, m + 2, d])], 0, 0.1);
  for (const p of pasa('campana', 'campana')) for (let i = 0; i < 8; i++) brilla(p + i * 0.25, [79, 83, 86, 88, 91, 95, 98, 100][i], 0.09, 1.2, i % 2 ? 0.6 : -0.6);
  for (const e of escenas) if (en[e.id] > cr && en[e.id] < sello) { choque(en[e.id], 0.4); parche(en[e.id], 0.6); } for (const p of pasa('quiz', 'nota')) { brilla(p, 91, 0.12); brilla(p + 0.25, 95, 0.12); }
  sube(sello - 8, sello - 0.25, 1.1); redoble(sello - 4, sello - 0.25, 1);

  // 6. todo a su lugar: coro, metales y melodía juntos; el último cajón corta de golpe
  const oro = en.ordena, li = en.fin; quiebra(sello, li - 4); redoble(li - 4, li - 0.25, 1.05); sube(li - 6, li - 0.1, 0.9);
  compases(sello, li, ['CM', 'D', 'Em', 'G', 'CM', 'D'], (p, d, k) => { golpazo(p, 0.8); pared(p, d, k, 0.056); camina(p, p + d, k); machaca(p, p + d, k, 0.06); fanfarria(p, d * 0.6, k, 0.1); for (const n of AC[k].slice(1, 4)) coro(p, d, n + 12, 0.04); });
  canto(sello, li - 0.3, [[0, 88, 1], [1, 91, 1], [2, 88, 1], [3, 86, 1], [4, 90, 1.5], [5.5, 86, 0.5], [6, 93, 2], [8, 95, 1.5], [9.5, 91, 0.5], [10, 88, 1], [11, 91, 1], [12, 95, 1], [13, 91, 1], [14, 98, 2]], 0, 0.13);
  ['sello1', 'sello2', 'sello3', 'sello4'].forEach((id, i) => { for (const p of pasa(id, 'sello')) { brilla(p, [83, 86, 88, 91][i], 0.13, 0.9); brilla(p, [91, 95, 98, 100][i], 0.1, 0.9); } });
  pasa('ordena', 'sello').filter((_, i) => i % 2 === 0).forEach((p, i) => brilla(p, [83, 86, 88, 91, 95, 98][i % 6], 0.07, 0.6, i % 2 ? 0.5 : -0.5));
  golpazo(li, 1.2); pared(li, 1.4, 'G', 0.05); fanfarria(li, 1.8, 'G', 0.14); bajo(li, 1.6, AC.G[0] - 12, 0.3, 0.5); for (const m of [83, 86, 91, 95]) brilla(li, m, 0.09, 1.6);

  // 7. silencio… se cae algo, y el cierre
  for (const p of pasa('otravez', 'soltarMesa')) { parche(p, 0.7, 5); parche(p + 0.5, 0.25, 7); }
  const ci = en.cierre; alReves(ci, 3, 1.2); sube(ci - 3, ci - 0.05, 0.7); quiebra(ci, ci + 7); redoble(ci + 6, ci + 7.75, 0.9);
  for (const [x, k, m] of [[0, 'CM', [[0, 88, 0.5], [0.5, 91, 0.5], [1, 95, 1], [2, 91, 1], [3, 88, 1]]], [4, 'D', [[0, 90, 0.5], [0.5, 93, 0.5], [1, 98, 1], [2, 93, 1], [3, 90, 0.7]]]]) { const p = ci + x; golpazo(p, 1); pared(p, 4, k, 0.056); camina(p, p + 4, k); machaca(p, p + 4, k, 0.06); fanfarria(p, 2.4, k, 0.11); for (const n of AC[k].slice(1, 4)) coro(p, 4, n + 12, 0.045); canta(p, m, 0, 0.13); }
  const u = ci + 8; golpazo(u, 1.15); pared(u, 2, 'G', 0.05); fanfarria(u, 2, 'G', 0.13); bajo(u, 2, AC.G[0] - 12, 0.3, 0.6); voz(u, 1.6, 91, 0.12); [79, 83, 86, 91, 95, 98].forEach((m, i) => brilla(u + i * 0.125, m, 0.08, 1.8, i / 3 - 0.8));

  // el volumen de cada tramo: donde hay que leer, baja
  return mezclar([[0, 0.8], [ord, 0.95], [va - 0.05, 0.95], [va, 0.7], [ti - 0.05, 0.92], [ti, 1], [falla, 1], [ex - 0.05, 0.85], [ex, 0.62], [s1 - 8, 0.74], [s1 - 0.05, 0.9], [s1, 1.03], [cr - 0.05, 1.03], [cr, 0.72], [me, 0.86], [sello - 0.05, 0.95], [sello, 1.06], [fin + 1, 1.06]], [falla, ex]);
}
