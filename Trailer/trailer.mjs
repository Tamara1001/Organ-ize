// El trailer de punta a punta. Todo sale de plan.json (qué se ve, cuánto dura, qué dice) y de tomas.js (cómo se graba).
//   node Trailer/trailer.mjs                      graba todo, hace la música y arma el MP4
//   node Trailer/trailer.mjs grabar guarda,mal    vuelve a grabar solo esas tomas
//   node Trailer/trailer.mjs musica               rehace la banda sonora
//   IDIOMA=en node Trailer/trailer.mjs ...        lo mismo en inglés: sale de plan.json y carteles-en.json
//   FORMA=v node Trailer/trailer.mjs ...         el corto vertical: sale de plan-corto.json y tomas-v.js. Con IDIOMA=en además, el corto en inglés
//   node Trailer/trailer.mjs hoja|animatic|final|guion|revisar     lo hace el motor de montaje
// El montaje usa la skill «trailers»; si está en otra carpeta, definir TRAILERS.
import { execFileSync } from 'node:child_process'; import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { homedir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
import { grabar, servidor, LANG } from './grabar.mjs'; import { componer as epica } from './epica.js'; import { componer as movida } from './movida.js'; import { abrir } from '../herramientas/promo/chrome.mjs';
const AQUI = import.meta.dirname, MOTOR = join(process.env.TRAILERS ?? join(homedir(), '.claude/skills/trailers'), 'motor'), CORTO = process.env.FORMA === 'v', EN = LANG === 'en', FORMATO = CORTO ? 'v' : 'h';
const [NOMBRE, MUSICA, SALIO, COPIA] = CORTO && EN ? ['plan-corto-en.json', 'salida/musica-corto-en.wav', 'salida/plan-corto-en-v.mp4', 'salida/organ-ize-corto-en.mp4'] : CORTO ? ['plan-corto.json', 'salida/musica-corto.wav', 'salida/plan-corto-v.mp4', 'salida/organ-ize-corto.mp4'] : EN ? ['plan-en.json', 'salida/musica-en.wav', 'salida/plan-en-h.mp4', 'salida/organ-ize-trailer-en.mp4'] : ['plan.json', 'salida/musica.wav', 'salida/Trailer-h.mp4', 'salida/organ-ize-trailer.mp4'], PLAN = join(AQUI, NOMBRE);
// los planes en inglés se arman cada vez: hay un solo plan de cada formato para corregir
if (EN) {
  const dic = JSON.parse(readFileSync(join(AQUI, 'carteles-en.json'), 'utf8')), p = JSON.parse(readFileSync(join(AQUI, CORTO ? 'plan-corto.json' : 'plan.json'), 'utf8').replaceAll('"tomas/', '"tomas-en/').replaceAll('"tomas-v/', '"tomas-v-en/').replaceAll('"vos.html"', '"you.html"').replaceAll('"jugando-v.html"', '"playing-v.html"').replaceAll('salida/musica.wav', MUSICA).replaceAll('salida/musica-corto.wav', MUSICA));
  p.titulo = CORTO ? 'Organ-ize: learn by playing' : 'Organ-ize: who tidies up?'; for (const e of p.escenas) for (const x of e.textos ?? []) { if (!dic[x.texto]) throw Error('falta en carteles-en.json: ' + x.texto); x.texto = dic[x.texto]; }
  writeFileSync(PLAN, JSON.stringify(p, null, 1));
}
// «¡Vos!» es una página que dibuja encima de una toma: suena esa toma
const oir = (f) => { const j = join(AQUI, (typeof f.toma === 'string' ? f.toma : f.archivo) ?? '-', 'toma.json'); return existsSync(j) ? JSON.parse(readFileSync(j, 'utf8')).sonidos : []; };
/** La música más los efectos del juego, que la bajan un poco cuando suenan. Un limitador cuida el tope. */
function junta([a, b], crudo, r) {
  const f = new Float32Array(crudo.buffer.slice(crudo.byteOffset, crudo.byteOffset + crudo.length)), n = a.length, sale = Buffer.alloc(n * 4), g = new Float32Array(n), VE = process.env.SIN_EFECTOS ? 0 : +(process.env.EFECTOS ?? 3.4), mira = 240; let e = 0, pico = 0, lim = 1; const x = [new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) { const l = (f[i * 2] ?? 0) * VE, d = (f[i * 2 + 1] ?? 0) * VE, q = Math.max(Math.abs(l), Math.abs(d)); e += (q - e) * (q > e ? 0.01 : 0.00015); const baja = 1 / (1 + e * 1.4); x[0][i] = a[i] * baja + l; x[1][i] = b[i] * baja + d; }
  for (let i = 0; i < n; i++) g[i] = Math.min(1, 0.89 / Math.max(1e-6, Math.abs(x[0][i]), Math.abs(x[1][i])));
  for (let i = n - 2; i >= 0; i--) g[i] = Math.min(g[i], g[i + 1] + 1 / mira);
  for (let i = 0; i < n; i++) { lim = Math.min(g[i], lim + 1 / (48000 * 0.12)); const z = Math.min(1, (n - i) / 24000) * lim; for (const c of [0, 1]) { const y = x[c][i] * z; pico = Math.max(pico, Math.abs(y)); sale.writeInt16LE(Math.round(y * 32767), (i * 2 + c) * 2); } }
  r.pico = pico; return sale;
}
export async function musica() {
  mkdirSync(join(AQUI, 'salida'), { recursive: true });
  const { cargar } = await import(pathToFileURL(join(MOTOR, 'plan.mjs'))), plan = JSON.parse(readFileSync(PLAN, 'utf8')), L = cargar(PLAN, FORMATO);
  const escenas = L.escenas.map((e) => ({ id: e.id, ini: e.ini, dur: e.dur, desde: e.fuente.desde ?? 0, sonidos: oir(e.fuente) }));
  const s = await servidor(), c = await abrir(640, 360); await c.ir(s.url + '/herramientas/promo/index.html');
  const r = await c.js(`const m = await import('/Trailer/mezcla.js'); return await m.mezclar(${JSON.stringify({ escenas, dur: L.dur, bpm: plan.musica.bpm, corto: CORTO, ...(process.env.SIN_EFECTOS ? { fx: 0 } : {}) })})`); if (c.errores.length) console.log([...new Set(c.errores)].join('\n')); await c.cerrar(); await s.cerrar();
  // los pedazos se codificaron por separado, pero cada uno es múltiplo de 3 bytes: se pueden pegar
  const pcm = junta((CORTO ? epica : movida)({ escenas, dur: L.dur, bpm: plan.musica.bpm }), Buffer.from(r.crudo, 'base64'), r), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(192000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  writeFileSync(join(AQUI, MUSICA), Buffer.concat([h, pcm])); console.log(`música: ${L.dur} s, ${r.n} efectos del juego, pico ${r.pico.toFixed(2)}`);
}
const motor = (...a) => execFileSync(process.execPath, [join(MOTOR, 'render.mjs'), a[0], PLAN, ...a.slice(1)], { stdio: 'inherit' });
// el del motor sale en calidad de archivo (más de 200 MB); esta copia es para subir, con el sonido un poco más bajo
const liviana = () => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(AQUI, SALIO), '-c:v', 'libx264', '-crf', '22', '-preset', 'medium', '-af', CORTO ? 'volume=-1dB' : 'volume=-3dB', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', join(AQUI, COPIA)], { stdio: 'inherit' });
const [, , orden = 'todo', ...resto] = process.argv;
if (orden === 'grabar') process.exitCode = (await grabar(resto[0]?.split(','))) ? 0 : 1;
else if (orden === 'musica') await musica();
else if (orden === 'todo') { if (!(await grabar())) process.exit(1); await musica(); motor('final', '--formato', FORMATO); liviana(); }
else { motor(orden, ...(resto.includes('--formato') ? [] : ['--formato', FORMATO]), ...resto); if (orden === 'final') liviana(); }
process.exit();
