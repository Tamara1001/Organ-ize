// Los efectos que el juego hizo en cada toma, tocados por el propio juego. La música está aparte: movida.js (el largo) y epica.js (el corto).
// Corre adentro de una página y devuelve los dos canales, sin comprimir y en base64.
import { Sonido } from '/src/sonido.ts';
const SR = 48000;
// Sin los efectos que traen nota propia: encima de la música suenan a melodía desafinada.
const CALLA = new Set(['musica', 'ambiente', 'iniciar', 'hover', 'maullido', 'nota', 'pista', 'compra', 'victoria']);
// En estas tomas pasan decenas de cosas por segundo: los efectos se acomodan al pulso y queda uno de cada uno.
const AL_PULSO = new Set(['ordena', 'sello1', 'sello2', 'sello3', 'sello4', 'mesa']), AL_PULSO_CORTO = new Set([...AL_PULSO, 'lluvia', 'agarra', 'guarda']);
// Se calcula de a ventanas de unos segundos y se suman: con todas las notas juntas en un solo contexto tarda minutos.
const VENTANA = 5, COLA = 4;
async function ventana(v, { escenas, bpm, corto, fx = 0.3 }) {
  const desde = v * VENTANA, hasta = desde + VENTANA, dentro = (t) => t >= desde && t < hasta;
  let sem = 20261224 + v * 7919; Math.random = () => ((sem = (Math.imul(sem, 1664525) + 1013904223) >>> 0) / 4294967296);
  const ctx = new OfflineAudioContext(2, (VENTANA + COLA) * SR, SR); let ahora = 0;
  Object.defineProperty(ctx, 'currentTime', { get: () => ahora }); Object.defineProperty(ctx, 'state', { get: () => 'running' }); ctx.resume = async () => {};
  // el compresor va al final, sobre la mezcla entera
  ctx.createDynamicsCompressor = () => { const g = ctx.createGain(); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) Object.defineProperty(g, k, { value: { value: 0 } }); return g; };
  // el eco del juego cae a destiempo del trailer: acá dura una negra justa
  let eco; ctx.createDelay = () => (eco = OfflineAudioContext.prototype.createDelay.call(ctx, 2));
  window.AudioContext = function () { return ctx; };
  const s = new Sonido(); s.volumenEfectos = fx; s.iniciar(); eco.delayTime.value = 120 / bpm; s.busMus.gain.cancelScheduledValues(0); s.busMus.gain.value = 0;

  // ---- efectos, tal como sonaron en cada toma
  const C = 60 / bpm, cae = (b) => b * C, paso = corto ? 0.5 : 1, ev = [], usado = new Set();
  for (const e of escenas) for (const [t, m, a] of e.sonidos ?? []) {
    let k = e.ini + (t - e.desde); if (CALLA.has(m) || k < e.ini - 0.001 || k >= e.ini + e.dur) continue;
    if ((corto ? AL_PULSO_CORTO : AL_PULSO).has(e.id)) { k = cae(Math.round(k / C / paso) * paso); const q = k.toFixed(2) + m; if (usado.has(q)) continue; usado.add(q); }
    ev.push([k, m, a]);
  }
  ev.sort((a, b) => a[0] - b[0]); const ult = {}; let n = 0;
  for (const [t, m, a] of ev) { if (t - (ult[m] ?? -1) < (m === 'paso' ? 0.2 : m === 'ruedas' ? 0 : 0.08)) continue; ult[m] = t; if (!dentro(t)) continue; ahora = t - desde; try { s[m](...a); n++; } catch (x) { console.error(m, x.message); } }
  for (const e of escenas) if (s.carro) { ahora = Math.min(VENTANA, e.id === 'carro' ? e.ini + e.dur - desde : VENTANA); s.soltarRuedas(); }

  return { buf: ctx.startRendering(), n };
}

export async function mezclar(o) {
  const N = Math.ceil(o.dur * SR), c = [new Float32Array(N), new Float32Array(N)], azar = Math.random; let n = 0;
  const cola = [...Array(Math.ceil(o.dur / VENTANA)).keys()], hilo = async () => { for (let v; (v = cola.shift()) !== undefined; ) { const x = await ventana(v, o), b = await x.buf; n += x.n; for (const k of [0, 1]) { const d = b.getChannelData(k), a = v * VENTANA * SR; for (let i = 0; i < d.length && a + i < N; i++) c[k][a + i] += d[i]; } } };
  await Promise.all([hilo(), hilo(), hilo()]); Math.random = azar;
  const f = new Float32Array(N * 2); for (let i = 0; i < N; i++) { f[i * 2] = c[0][i]; f[i * 2 + 1] = c[1][i]; } const u = new Uint8Array(f.buffer), p = []; for (let i = 0; i < u.length; i += 32766) p.push(btoa(String.fromCharCode(...u.subarray(i, i + 32766)))); return { crudo: p.join(''), n };
}
