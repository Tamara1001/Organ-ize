// Los sonidos de las cosas que están sobre el mueble del menú. Salen por el canal de efectos, así que respetan su volumen.
import type { Sonido } from '../sonido';

/** Corre `f` con el audio andando: el primer clic lo despierta y puede tardar un instante. */
function con(s: Sonido, f: (c: AudioContext, a: AudioNode, t: number) => void) {
  s.iniciar();
  const c = s['ctx'], a = s['busFx']; if (!c || !a) return;
  if (c.state === 'running') f(c, a, c.currentTime); else void c.resume().then(() => f(c, a, c.currentTime), () => {});
}
function tono(c: AudioContext, a: AudioNode, t: number, onda: OscillatorType, f0: number, f1: number, vol: number, dur: number) {
  const o = c.createOscillator(), g = c.createGain(); o.type = onda;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a); o.start(t); o.stop(t + dur + 0.02);
}
let siseo: AudioBuffer | null = null;
function soplo(c: AudioContext, a: AudioNode, t: number, tipo: BiquadFilterType, f: number, q: number, vol: number, dur: number) {
  if (!siseo || siseo.sampleRate !== c.sampleRate) { siseo = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = siseo.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = siseo; b.type = tipo; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b).connect(g).connect(a); s.start(t, Math.random() * 0.6); s.stop(t + dur + 0.02);
}
/** Los dientes, uno por cada mordida: `cuando` son los segundos en que se cierra la mandíbula. */
export const castaneteo = (s: Sonido, cuando: number[]) => con(s, (c, a, t) => cuando.forEach((d, i) => {
  const f = 1500 + ((i * 7) % 3) * 160;
  tono(c, a, t + d, 'triangle', f, f * 0.62, 0.3, 0.045); tono(c, a, t + d, 'square', f * 0.41, f * 0.3, 0.07, 0.03); soplo(c, a, t + d, 'bandpass', 2600, 2.2, 0.34, 0.03);
}));
/** Dos golpes sordos por latido. */
export const latido = (s: Sonido, cuando: number[]) => con(s, (c, a, t) => cuando.forEach((d) => {
  for (const [k, f, v] of [[0, 96, 0.75], [0.17, 122, 0.5]]) { tono(c, a, t + d + k, 'sine', f, 42, v, 0.17); tono(c, a, t + d + k, 'triangle', f * 2.1, 80, v * 0.22, 0.08); soplo(c, a, t + d + k, 'lowpass', 260, 0.7, v * 0.35, 0.07); }
}));
export const hojas = (s: Sonido) => con(s, (c, a, t) => { for (let i = 0; i < 6; i++) soplo(c, a, t + i * 0.075 + Math.random() * 0.03, 'bandpass', 3200 + Math.random() * 2600, 0.8, 0.13 * (1 - i * 0.11), 0.1); });
/** Un hueso que pega contra la madera, cada vez más despacio. */
export const huesazo = (s: Sonido, cuando: number[]) => con(s, (c, a, t) => cuando.forEach((d, i) => { const v = 0.55 ** i; tono(c, a, t + d, 'triangle', 740, 430, 0.4 * v, 0.09); tono(c, a, t + d, 'sine', 190, 120, 0.4 * v, 0.1); soplo(c, a, t + d, 'bandpass', 1700, 1.6, 0.25 * v, 0.03); }));
