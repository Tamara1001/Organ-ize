// Arma la banda sonora: los efectos que el juego hizo en cada toma, y la música tocada con sus mismos instrumentos.
// Corre adentro de una página y devuelve el wav en base64. Los volúmenes y el arreglo se tocan acá.
import { Sonido } from '/src/sonido.ts';
const HZ = (m) => 440 * 2 ** ((m - 69) / 12), SR = 48000;
// Sin los efectos que traen nota propia: encima de la música suenan a melodía desafinada.
const CALLA = new Set(['musica', 'ambiente', 'iniciar', 'hover', 'maullido', 'nota', 'pista', 'compra', 'victoria']);
// En estas tomas pasan decenas de cosas por segundo: los efectos se acomodan al pulso y queda uno de cada uno.
const AL_PULSO = new Set(['ordena', 'sello1', 'sello2', 'sello3', 'sello4', 'mesa']), AL_PULSO_CORTO = new Set([...AL_PULSO, 'lluvia', 'agarra', 'guarda']);
/** Los acordes del juego, uno por compás, y una frase corta encima de algunos: [corchea, nota]. */
const TEMA = [[41, 57, 60, 64, 67], [40, 55, 59, 62, 66], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62], [45, 55, 60, 64, 71], [38, 53, 57, 60, 64], [43, 53, 57, 60, 64], [36, 52, 55, 59, 64]];
const FRASE = [[[0, 76], [3, 79], [6, 76]], [[0, 74], [3, 71]], [[0, 72], [3, 76], [6, 74]], [[0, 71], [4, 67]], [[0, 72], [3, 76], [6, 79]], [[0, 77], [3, 76], [6, 72]], [[0, 74], [3, 77], [6, 74]], [[0, 76], [4, 72]]];

// Se calcula de a ventanas de unos segundos y se suman: con todas las notas juntas en un solo contexto tarda minutos.
const VENTANA = 5, COLA = 4;
async function ventana(v, { escenas, bpm, corto, fx = 0.3, mus = 0.8 }) {
  const desde = v * VENTANA, hasta = desde + VENTANA, dentro = (t) => t >= desde && t < hasta;
  let sem = 20261224 + v * 7919; Math.random = () => ((sem = (Math.imul(sem, 1664525) + 1013904223) >>> 0) / 4294967296);
  const ctx = new OfflineAudioContext(2, (VENTANA + COLA) * SR, SR); let ahora = 0;
  Object.defineProperty(ctx, 'currentTime', { get: () => ahora }); Object.defineProperty(ctx, 'state', { get: () => 'running' }); ctx.resume = async () => {};
  // el compresor va al final, sobre la mezcla entera
  ctx.createDynamicsCompressor = () => { const g = ctx.createGain(); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) Object.defineProperty(g, k, { value: { value: 0 } }); return g; };
  // el eco del juego cae a destiempo del trailer: acá dura una negra justa
  let eco; ctx.createDelay = () => (eco = OfflineAudioContext.prototype.createDelay.call(ctx, 2));
  window.AudioContext = function () { return ctx; };
  const s = new Sonido(); s.volumenEfectos = fx; s.iniciar(); eco.delayTime.value = 120 / bpm; s.busMus.gain.cancelScheduledValues(0); s.busMus.gain.value = mus;

  // ---- efectos, tal como sonaron en cada toma
  const C = 60 / bpm, cae = (b) => b * C + (!corto && b % 2 ? C * 0.14 : 0), paso = corto ? 0.5 : 1, ev = [], usado = new Set();
  for (const e of escenas) for (const [t, m, a] of e.sonidos ?? []) {
    let k = e.ini + (t - e.desde); if (CALLA.has(m) || k < e.ini - 0.001 || k >= e.ini + e.dur) continue;
    if ((corto ? AL_PULSO_CORTO : AL_PULSO).has(e.id)) { k = cae(Math.round(k / C / paso) * paso); const q = k.toFixed(2) + m; if (usado.has(q)) continue; usado.add(q); }
    ev.push([k, m, a]);
  }
  ev.sort((a, b) => a[0] - b[0]); const ult = {}; let n = 0;
  for (const [t, m, a] of ev) { if (t - (ult[m] ?? -1) < (m === 'paso' ? 0.2 : m === 'ruedas' ? 0 : 0.08)) continue; ult[m] = t; if (!dentro(t)) continue; ahora = t - desde; try { s[m](...a); n++; } catch (x) { console.error(m, x.message); } }
  for (const e of escenas) if (s.carro) { ahora = Math.min(VENTANA, e.id === 'carro' ? e.ini + e.dur - desde : VENTANA); s.soltarRuedas(); }

  // ---- música: el mismo arreglo que suena jugando, un poco más rápido y con todo en la misma grilla.
  // Un pulso del plan es una corchea y ocho hacen un compás, que cambia de acorde. Las corcheas impares se atrasan apenas (swing), todas igual.
  const fx0 = s.busFx, en = Object.fromEntries(escenas.map((e) => [e.id, Math.round(e.ini / C)])); s.busFx = s.busMus; ahora = 0;
  const toca = (b, f) => { const t = cae(b); if (dentro(t)) f(t - desde); };
  const acorde = (b, ac, v, d) => toca(b, (t) => ac.slice(1).forEach((m, i) => s.tono(HZ(m), t + i * 0.014, v, d, true)));
  const bajo = (b, m, v = 0.17, d = 1) => toca(b, (t) => s.tono(HZ(m), t, v, d, false)), canto = (b, m, v = 0.13) => toca(b, (t) => s.marimba(HZ(m), t, v, 0.7));
  const bombo = (b, v = 0.2) => toca(b, (t) => s.golpe(t, 95, 42, v, 0.16)), escoba = (b, fuerte, v = 1) => toca(b, (t) => (fuerte ? s.escobilla(t, 0.035 * v, 0.13, 1800) : s.escobilla(t, 0.01 * v, 0.035, 6000)));
  /** Toca de `a` a `b`. ritmo: 0 nada, 1 escobillas, 2 con bombo. frase: qué compases de cada cuatro llevan melodía. */
  const tema = (a, b, { ritmo = 2, frase = [1, 1, 0, 0], desde: d0 = 0, v = 1 } = {}) => {
    for (let p = a; p < b; p++) {
      const c = (p - a) % 8, i = Math.floor((p - a) / 8), k = (i + d0) % 8, ac = TEMA[k];
      if (c === 0) acorde(p, ac, 0.07 * v, 2.4); if (c === 5 && ritmo && i % 2) acorde(p, ac, 0.036 * v, 1);
      if (c === 0 || (c === 4 && ritmo)) bajo(p, ac[0], 0.17 * v); if (c === 7 && ritmo > 1 && b - p > 1) bajo(p, ac[0] + 7, 0.09 * v, 0.35);
      if (ritmo > 1 && c % 4 === 0) bombo(p, 0.2 * v); if (ritmo) escoba(p, c === 2 || c === 6, v);
      if (frase[i % 4]) for (const [q, m] of FRASE[k]) if (q === c) canto(p, m, (c ? 0.11 : 0.14) * v);
    }
  };
  // el corto tiene su propia música, en epica.js: de acá salen solo los efectos
  if (corto) { s.busFx = fx0; return { buf: ctx.startRendering(), n }; }
  // 1. el lío: acordes solos, con aire; el último compás empuja hacia el logo
  tema(en.lluvia, en.titulo - 8, { ritmo: 0, frase: [1, 0, 1, 0], desde: 2, v: 0.85 });
  for (const [q, v] of [[0, 0.12], [2, 0.14], [4, 0.2]]) bombo(en.titulo - 8 + q, v); acorde(en.titulo - 8, TEMA[6], 0.07, 2.2); bajo(en.titulo - 8, 43, 0.16); bajo(en.titulo - 4, 43, 0.19);
  // 2. logo y cómo se juega · 3. el cuaderno, más quieto · 4. las salas · 5. detalles · 6. otros modos · 7. a ordenar
  tema(en.titulo, en.examina); tema(en.examina, en.s1, { ritmo: 1, frase: [1, 0, 0, 0], desde: 4, v: 0.92 });
  tema(en.s1, en.olvidos, { frase: [1, 1, 1, 0] }); tema(en.olvidos, en.menu, { ritmo: 1, frase: [0, 1, 0, 0], v: 0.92 });
  tema(en.menu, en.sello1, { frase: [1, 0, 0, 0], desde: 4 }); tema(en.sello1, en.fin, { frase: [1, 1, 1, 1], desde: 0, v: 1.08 });
  // 8. el último cajón resuelve y se queda sin música, hasta que algo se cae
  acorde(en.fin, TEMA[7], 0.09, 3.4); bajo(en.fin, 36, 0.2, 2.6); bombo(en.fin, 0.24); canto(en.fin, 76, 0.13); canto(en.fin + 2, 79, 0.11); canto(en.fin + 4, 84, 0.1);
  // 9. cierre
  const z = en.cierre; tema(z, z + 8, { frase: [1, 0, 0, 0] });
  acorde(z + 8, TEMA[7], 0.09, 2.2); bajo(z + 8, 36, 0.2, 2); bombo(z + 8, 0.22); canto(z + 8, 72, 0.14); s.busFx = fx0;

  return { buf: ctx.startRendering(), n };
}

export async function mezclar(o) {
  const N = Math.ceil(o.dur * SR), c = [new Float32Array(N), new Float32Array(N)], azar = Math.random; let n = 0;
  const cola = [...Array(Math.ceil(o.dur / VENTANA)).keys()], hilo = async () => { for (let v; (v = cola.shift()) !== undefined; ) { const x = await ventana(v, o), b = await x.buf; n += x.n; for (const k of [0, 1]) { const d = b.getChannelData(k), a = v * VENTANA * SR; for (let i = 0; i < d.length && a + i < N; i++) c[k][a + i] += d[i]; } } };
  await Promise.all([hilo(), hilo(), hilo()]); Math.random = azar;
  if (o.corto) { const f = new Float32Array(N * 2); for (let i = 0; i < N; i++) { f[i * 2] = c[0][i]; f[i * 2 + 1] = c[1][i]; } const u = new Uint8Array(f.buffer), p = []; for (let i = 0; i < u.length; i += 32766) p.push(btoa(String.fromCharCode(...u.subarray(i, i + 32766)))); return { crudo: p.join(''), n }; }
  // compresor suave: baja lo que pasa de 0,45 y deja respirar el resto
  let env = 0, pico = 0; const at = Math.exp(-1 / (SR * 0.006)), re = Math.exp(-1 / (SR * 0.16));
  for (let i = 0; i < N; i++) { const x = Math.max(Math.abs(c[0][i]), Math.abs(c[1][i])); env = x > env ? x + (env - x) * at : x + (env - x) * re; const g = env > 0.45 ? (0.45 * (env / 0.45) ** 0.5) / env : 1; c[0][i] *= g; c[1][i] *= g; pico = Math.max(pico, Math.abs(c[0][i]), Math.abs(c[1][i])); }
  const i16 = new Int16Array(N * 2), fin = SR * 0.5; for (let i = 0; i < N; i++) { const f = Math.min(1, (N - i) / fin) * (0.89 / pico) * 32767; i16[i * 2] = c[0][i] * f; i16[i * 2 + 1] = c[1][i] * f; }
  const u = new Uint8Array(i16.buffer), p = []; for (let i = 0; i < u.length; i += 32766) p.push(btoa(String.fromCharCode(...u.subarray(i, i + 32766)))); return { pcm: p.join(''), n, pico };
}
