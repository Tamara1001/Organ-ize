// La música del corto vertical: épica y a 200 pulsos por minuto, con batería quebrada, metales, cuerdas y dos caídas grandes.
// Está todo sintetizado acá, nota por nota, y atado a las escenas de plan-corto.json: cada golpe cae en un corte.
// Para oírla sola:  FORMA=v SIN_EFECTOS=1 node Trailer/trailer.mjs musica
import { instrumentos, lim, SR } from './instrumentos.js';

export function componer(pedido) {
  const { dur } = pedido, { C, B, eco, en, pasa, cuerda, metal, coro, brilla, pulsa, voz, bajo, bombo, caja, palmas, platillo, choque, parche, golpazo, sube, alReves, redoble, quiebra, AC, pared, machaca, camina, fanfarria, canta, mezclar } = instrumentos(pedido);
  const GANCHO = [[0, 74, 1], [1, 77, 0.5], [1.5, 76, 0.5], [2, 74, 0.5], [2.5, 81, 1.5], [4, 77, 1], [5, 74, 0.5], [5.5, 77, 0.5], [6, 82, 1], [7, 81, 1], [8, 81, 1.5], [9.5, 79, 0.5], [10, 77, 1], [11, 79, 0.5], [11.5, 81, 0.5], [12, 79, 1.5], [13.5, 76, 0.5], [14, 79, 0.5], [14.5, 81, 0.5], [15, 84, 1]];

  // ==================== el arreglo ====================
  // 1. «¿Estudiás anatomía?»: entra de un golpe, con cuerdas al galope y parches
  const z0 = en.lluvia, h = en.huesos, o = en.ojos, j = en.femur;
  golpazo(z0); fanfarria(z0, 3, 'Dm', 0.15); metal(z0, 4, 26, 0.16); machaca(z0, h, 'Dm'); golpazo(h, 0.8); fanfarria(h, 3, 'Bb', 0.13); machaca(h, o, 'Bb', 0.095);
  for (let p = z0; p < o; p += 0.5) { const c = (p - z0) % 4; if ([0, 1.5, 3].includes(c)) parche(p, 0.8, c === 3 ? 4 : 0); if (c === 1 || c === 3) palmas(p, 0.8); platillo(p, p % 1 ? 1 : 0.6); if (c === 0 || c === 2.5) bombo(p, 0.8); bajo(p, 0.4, p < h ? 38 : 34, 0.2, 0.5); }
  canta(z0, [[0, 74, 0.5], [1, 74, 0.3], [1.5, 77, 0.6], [2.5, 76, 0.4], [3, 74, 0.6], [4, 69, 0.6], [5, 72, 0.6]], 0, 0.1); canta(h, [[0, 74, 0.5], [1, 74, 0.3], [1.5, 77, 0.6], [2.5, 81, 0.4], [3, 82, 0.9]], 0, 0.11);
  // los ojos: se vacía y sube
  golpazo(o, 0.55); machaca(o, j, 'A', 0.075); for (let p = o; p < j; p++) { bombo(p, 0.6); bombo(p + 0.25, 0.4); } sube(o, j, 0.9); alReves(j, 3, 1); metal(o, 3.6, 33, 0.12);
  // 2. «¡Jugando!»: una nota por letra, y todo se junta
  golpazo(j); fanfarria(j, 1.2, 'Dm', 0.12); [62, 65, 69, 74, 77, 81, 86, 89, 93].forEach((m, i) => { const p = j + (0.25 + i * 0.075) / C; brilla(p, m, 0.13, 0.6, i / 5 - 0.8); pulsa(p, m - 12, 0.12); });
  const jj = j + 3; golpazo(jj, 0.8); pared(jj, 1.4, 'Dm', 0.05); sube(jj, jj + 2.5, 1.1); redoble(jj, jj + 2.5, 0.9);
  // 3. primera caída: reconocé, ubicá, aprendé
  const a = en.agarra, mal = en.mal, l1 = ['Dm', 'Bb', 'F', 'C']; golpazo(a, 1.1); golpazo(en.guarda, 0.8);
  for (let p = a, i = 0; p < mal; p += 4, i++) { const k = l1[i % 4], f = Math.min(p + 4, mal); pared(p, f - p, k, 0.062); camina(p, f, k); machaca(p, f, k, 0.05); if (i % 2 === 0) choque(p, 0.6); }
  quiebra(a, mal); canta(a, GANCHO); canta(a + 16, [[0, 86, 1.5], [1.5, 84, 0.5], [2, 81, 1], [3, 77, 1], [4, 82, 1.5], [5.5, 81, 0.5]]);
  [74, 77, 81, 84, 86].forEach((m, i) => { const p = pasa('agarra', 'agarrar')[i]; if (p) brilla(p, m, 0.11, 0.5); }); [77, 81, 84, 89].forEach((m, i) => { const p = pasa('guarda', 'encastrar')[i]; if (p) brilla(p, m, 0.11, 0.5); });
  ['sello1', 'sello2', 'sello3', 'sello4'].forEach((id, i) => { golpazo(en[id], 0.5); for (const p of pasa(id, 'sello')) { brilla(p, [86, 89, 91, 94][i], 0.14, 0.9); brilla(p, [81, 84, 86, 89][i], 0.1, 0.9); } });
  // 4. «¿Mal?»: el disco se frena (ver más abajo), un acorde feo, y a empezar de nuevo
  const falla = pasa('mal', 'error')[0] ?? mal + 2.25; pared(mal, falla - mal + 1, 'C', 0.044); camina(mal, falla + 1, 'C'); quiebra(mal, falla);
  const vuelve = en.indice;
  // 5. el cuaderno: la misma idea en grande y con aire, que crece hasta el quiz
  const q = en.indice, fi = en.ficha, qz = en.quiz, l2 = ['Bb', 'C', 'Dm', 'F', 'Bb', 'C']; golpazo(q, 1); choque(fi, 0.7); parche(fi, 0.8);
  for (let p = q, i = 0; p < qz; p += 4, i++) {
    const k = l2[i % 6], n = AC[k], x = (p - q) / (qz - q); for (const m of n.slice(1, 4)) coro(p, 4, m, 0.05); pared(p, 4, k, 0.026, 0.35 + x * 0.6); bajo(p, 3.7, n[0], 0.27, 0.25 + x * 0.6); if (i > 2) machaca(p, p + 4, k, 0.06);
    const ar = [n[1], n[3], n[4], n[2] + 12, n[3] + 12, n[2] + 12, n[4], n[3]]; for (let s = 0; s < 16; s++) pulsa(p + s * 0.25, ar[s % 8], 0.075 + (s % 4 ? 0 : 0.03), s % 2 ? 0.5 : -0.5, 0.4 + x * 0.7);
    bombo(p, 0.9); if (i) bombo(p + 2.5, 0.6); caja(p + 2, 0.75); palmas(p + 2, 0.9); for (let s = 0; s < 8; s++) platillo(p + s / 2, s % 2 ? 0.9 : 0.45);
  }
  canta(q, [[0, 74, 1.5], [1.5, 77, 0.5], [2, 82, 2], [4, 79, 1.5], [5.5, 81, 0.5], [6, 84, 2], [8, 81, 1.5], [9.5, 77, 0.5], [10, 86, 2], [12, 84, 1.5], [13.5, 81, 0.5], [14, 84, 2], [16, 86, 1.5], [17.5, 82, 0.5], [18, 81, 1], [19, 82, 1]], 0, 0.085); golpazo(en.menu, 0.7); brilla(en.menu, 86, 0.1, 0.8);
  // el resaltador pasa por las fuentes
  const marca = fi + 2.15 / C; for (let i = 0; i < 10; i++) brilla(marca + i * 0.25, [77, 79, 81, 84, 86, 89, 91, 93, 96, 98][i], 0.075, 0.7, i % 2 ? 0.6 : -0.6);
  for (let p = qz - 8; p < qz; p++) bombo(p, 0.75); sube(qz - 6, qz - 0.5, 0.9); redoble(qz - 4, qz - 0.5, 0.75);
  // 6. el quiz: un reloj, una nota por letra tecleada, y el acierto
  const s1 = en.s1, bien = pasa('quiz', 'nota')[0] ?? qz + 3.75; golpazo(qz, 0.9); metal(qz, 3.2, 38, 0.15); metal(qz, 3.2, 45, 0.1);
  for (let p = qz; p < qz + 3.5; p += 0.5) { platillo(p, 1.2); bajo(p, 0.3, 38, 0.24, 0.5); brilla(p, p % 1 ? 86 : 91, 0.03, 0.12); if (p % 1 === 0) bombo(p, 0.6); }
  [74, 76, 77, 79, 81, 82, 85].forEach((m, i) => pulsa(qz + (0.25 + i * 0.075) / C, m, 0.13)); for (const [i, m] of [71, 78, 83, 87, 90, 95].entries()) brilla(bien + i * 0.125, m, 0.12, 1.1, i / 3 - 0.8);
  golpazo(qz + 4, 0.8); pared(qz + 4, 3.4, 'B', 0.042, 0.9); machaca(qz + 4, s1 - 0.5, 'B', 0.08); bajo(qz + 4, 3.3, 35, 0.27, 0.8); sube(qz + 4, s1 - 0.5, 1.2); redoble(qz + 4, s1 - 0.5, 1); for (let p = qz + 4; p < s1 - 0.5; p++) bombo(p, 0.8);
  // 7. segunda caída, un tono más arriba: un golpe y un acorde por sala
  const salas = [['s1', 'Em', [[0, 88, 1], [1, 83, 0.5], [1.5, 79, 0.5], [2, 83, 1]]], ['s2', 'CM', [[0, 84, 1], [1, 79, 0.5], [1.5, 84, 0.5], [2, 88, 1]]], ['s3', 'G', [[0, 86, 1], [1, 83, 0.5], [1.5, 79, 0.5], [2, 86, 1]]], ['s4', 'D', [[0, 90, 1], [1, 86, 0.5], [1.5, 81, 0.5], [2, 90, 1]]]];
  for (const [id, k, m] of salas) { const p = en[id]; golpazo(p, 1); pared(p, 3, k, 0.056); fanfarria(p, 1.3, k, 0.1); machaca(p, p + 3, k, 0.055); for (const [x, d] of [[0, 0.7], [0.75, 0.45], [1.5, 0.45], [2, 0.45], [2.5, 0.45]]) bajo(p + x, d, AC[k][0], 0.3); canta(p, m, 0, 0.14); for (const x of [1.5]) bombo(p + x, 0.9); for (const x of [1, 2.5]) { caja(p + x, 1); palmas(p + x, 0.5); } caja(p + 1.75, 0.2); for (let x = 0; x < 3; x += 0.25) platillo(p + x, x % 0.5 ? 0.4 : 1, x % 1 === 0.5); }
  const s5 = en.s5, ca = en.carro, or = en.ordena, li = en.listo;
  golpazo(s5, 1.1); pared(s5, 4, 'Em', 0.046); fanfarria(s5, 2, 'Em', 0.11); camina(s5, s5 + 4, 'Em'); quiebra(s5, ca); machaca(s5, s5 + 4, 'Em', 0.055); canta(s5, [[0, 91, 1.5], [1.5, 90, 0.5], [2, 88, 1], [3, 83, 1]], 0, 0.14);
  // la sala de ayudantes: un acorde por cartel y un brillo por cada cosa elegida
  for (const [id, k, m] of [['nivel', 'G', [[0, 91, 1], [1, 86, 0.5], [1.5, 83, 0.5], [2, 91, 1.5]]], ['nivel2', 'D', [[0, 93, 1], [1, 90, 0.5], [1.5, 86, 0.5], [2, 93, 1.5]]]]) { const p = en[id]; golpazo(p, 0.9); pared(p, 4, k, 0.046); fanfarria(p, 1.6, k, 0.1); camina(p, p + 4, k); machaca(p, p + 4, k, 0.05); canta(p, m, 0, 0.13); }
  golpazo(ca, 0.8); pared(ca, 2, 'CM', 0.046); pared(ca + 2, 1.5, 'D', 0.046); camina(ca, ca + 2, 'CM'); camina(ca + 2, or - 0.5, 'D'); quiebra(ca, ca + 2); redoble(ca + 2, or - 0.5, 1.1); sube(ca, or - 0.5, 1.1); canta(ca, [[0, 84, 0.5], [0.5, 86, 0.5], [1, 88, 0.5], [1.5, 91, 0.5], [2, 90, 0.5], [2.5, 91, 0.5], [3, 93, 0.5]], 0, 0.14);
  // 8. todo a su lugar: coro, metales y melodía juntos; el último cajón corta de golpe
  for (const [x, d, k, m] of [[0, 2, 'CM', [[0, 91, 1], [1, 88, 1]]], [2, 2, 'D', [[0, 90, 1], [1, 93, 1]]], [4, 2, 'Em', [[0, 95, 1.5], [1.5, 91, 0.5]]], [6, 2, 'G', [[0, 95, 1], [1, 98, 1]]], [8, 2, 'D', [[0, 98, 0.5], [0.5, 97, 0.5], [1, 98, 0.75]]]]) { const p = or + x; golpazo(p, x % 4 ? 0.7 : 1.1); pared(p, d, k, 0.043); fanfarria(p, d * 0.9, k, 0.12); for (const n of AC[k].slice(1, 4)) coro(p, d, n + 12, 0.05); canta(p, m, -12, 0.17); canta(p, m, 0, 0.075); machaca(p, p + d, k, 0.06); for (const y of [0, 0.75, 1.5]) bajo(p + y, 0.45, AC[k][0], 0.3); }
  quiebra(or, or + 8); redoble(or + 8, li - 0.25, 1.1); sube(or + 6, li, 0.9); pasa('ordena', 'sello').forEach((p, i) => brilla(p, [83, 86, 88, 91, 95, 98, 100, 103][i % 8], 0.09, 0.6, i % 2 ? 0.5 : -0.5));
  golpazo(li, 1.2); pared(li, 0.5, 'Em', 0.05); fanfarria(li, 1, 'Em', 0.15); for (const n of [64, 71, 76]) coro(li, 1, n, 0.06);
  // 9. silencio… y se cae un fémur
  for (const p of pasa('listo', 'soltarMesa')) { parche(p, 0.7, 5); parche(p + 0.5, 0.25, 7); } const ci = en.cierre; alReves(ci, 2.5, 1.3); sube(ci - 2, ci, 0.7);
  // 10. el logo: sube, sube y termina en mayor
  for (const [x, d, k, m] of [[0, 2, 'CM', [[0, 88, 0.5], [0.5, 91, 0.5], [1, 96, 1]]], [2, 2, 'D', [[0, 90, 0.5], [0.5, 93, 0.5], [1, 98, 1]]], [4, 4, 'E', [[0, 95, 0.5], [0.5, 92, 0.5], [1, 95, 0.5], [1.5, 100, 2.5]]]]) { const p = ci + x; golpazo(p, 1.1); pared(p, d, k, 0.043); fanfarria(p, d * 0.8, k, 0.13); for (const n of AC[k].slice(1, 4)) coro(p, d, n + 12, 0.05); canta(p, m, -12, 0.17); canta(p, m, 0, 0.07); machaca(p, p + d, k, 0.06); camina(p, p + d, k); }
  quiebra(ci, ci + 7); redoble(ci + 7, ci + 8, 1); [76, 80, 83, 88, 92, 95, 100].forEach((m, i) => brilla(ci + 4 + i * 0.25, m, 0.09, 1.2, i / 4 - 0.8));
  golpazo(ci + 8, 1.2); pared(ci + 8, 1.2, 'E', 0.05); fanfarria(ci + 8, 1.4, 'E', 0.14); bajo(ci + 8, 1.6, 28 + 12, 0.3, 0.6); voz(ci + 8, 1.2, 88, 0.12); for (const m of [88, 92, 95, 100]) brilla(ci + 8, m, 0.08, 1.6);

  // ---------- el disco que se frena en «¿Mal?» ----------
  {
    const i0 = Math.round((falla - 1) * C * SR), i1 = Math.round(falla * C * SR), i2 = Math.round(vuelve * C * SR), ap = Math.round(0.03 * SR);
    for (const b of [...Object.values(B), eco]) for (const c of b) { const x = c.slice(i0, i1 + 1); let r = 0; for (let i = 0; i < i1 - i0; i++) { const k = i / (i1 - i0), u = Math.floor(r); c[i0 + i] = (x[u] + (x[u + 1] - x[u]) * (r - u)) * lim((1 - k) * 5); r += 1 - k; } for (let i = i1; i < i2 - ap; i++) c[i] = 0; }
    parche(falla, 1.1); for (const m of [38, 44, 50]) metal(falla, 0.7, m, 0.13); for (const [x, m] of [[1.25, 7], [1.75, 5], [2.25, 2], [2.75, 0], [3, 7], [3.25, 4]]) if (falla + x < vuelve - 0.2) parche(falla + x, 0.75, m); redoble(vuelve - 1.5, vuelve - 0.25, 0.8); sube(falla + 0.75, vuelve, 0.9); alReves(vuelve, 1.5, 1);
  }

  // el volumen de cada tramo: las caídas pegan porque lo de antes es más chico
  return mezclar([[z0, 1], [o - 0.1, 1], [o, 0.75], [j, 0.95], [a - 0.05, 0.85], [a, 1.06], [mal, 1.06], [vuelve - 0.05, 0.9], [vuelve, 0.62], [fi, 0.66], [qz - 6, 0.82], [qz, 0.9], [s1 - 0.05, 0.86], [s1, 1.06], [or - 0.05, 1], [or, 1.08], [dur / C + 1, 1.08]], [falla, vuelve]);
}
