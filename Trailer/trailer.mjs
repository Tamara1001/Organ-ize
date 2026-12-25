// El trailer de punta a punta. Todo sale de plan.json (qué se ve, cuánto dura, qué dice) y de tomas.js (cómo se graba).
//   node Trailer/trailer.mjs                      graba todo, hace la música y arma el MP4
//   node Trailer/trailer.mjs grabar guarda,mal    vuelve a grabar solo esas tomas
//   node Trailer/trailer.mjs musica               rehace la banda sonora
//   IDIOMA=en node Trailer/trailer.mjs ...        lo mismo en inglés: sale de plan.json y carteles-en.json
//   node Trailer/trailer.mjs hoja|animatic|final|guion|revisar     lo hace el motor de montaje
// El montaje usa la skill «trailers»; si está en otra carpeta, definir TRAILERS.
import { execFileSync } from 'node:child_process'; import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { homedir } from 'node:os'; import { join } from 'node:path'; import { pathToFileURL } from 'node:url';
import { grabar, servidor, LANG } from './grabar.mjs'; import { abrir } from '../herramientas/promo/chrome.mjs';
const AQUI = import.meta.dirname, MOTOR = join(process.env.TRAILERS ?? join(homedir(), '.claude/skills/trailers'), 'motor'), EN = LANG === 'en', PLAN = join(AQUI, EN ? 'plan-en.json' : 'plan.json'), MUSICA = EN ? 'salida/musica-en.wav' : 'salida/musica.wav', COPIA = EN ? 'salida/organ-ize-trailer-en.mp4' : 'salida/organ-ize-trailer.mp4';
// el plan en inglés se arma cada vez: hay un solo plan para corregir
if (EN) {
  const dic = JSON.parse(readFileSync(join(AQUI, 'carteles-en.json'), 'utf8')), p = JSON.parse(readFileSync(join(AQUI, 'plan.json'), 'utf8').replaceAll('"tomas/', '"tomas-en/').replaceAll('"vos.html"', '"you.html"').replaceAll('salida/musica.wav', MUSICA));
  p.titulo = 'Organ-ize: who tidies up?'; for (const e of p.escenas) for (const x of e.textos ?? []) { if (!dic[x.texto]) throw Error('falta en carteles-en.json: ' + x.texto); x.texto = dic[x.texto]; }
  writeFileSync(PLAN, JSON.stringify(p, null, 1));
}
// «¡Vos!» es una página que dibuja encima de una toma: suena esa toma
const oir = (f) => { const j = join(AQUI, (typeof f.toma === 'string' ? f.toma : f.archivo) ?? '-', 'toma.json'); return existsSync(j) ? JSON.parse(readFileSync(j, 'utf8')).sonidos : []; };
export async function musica() {
  mkdirSync(join(AQUI, 'salida'), { recursive: true });
  const { cargar } = await import(pathToFileURL(join(MOTOR, 'plan.mjs'))), plan = JSON.parse(readFileSync(PLAN, 'utf8')), L = cargar(PLAN, 'h');
  const escenas = L.escenas.map((e) => ({ id: e.id, ini: e.ini, dur: e.dur, desde: e.fuente.desde ?? 0, sonidos: oir(e.fuente) }));
  const s = await servidor(), c = await abrir(640, 360); await c.ir(s.url + '/herramientas/promo/index.html');
  const r = await c.js(`const m = await import('/Trailer/mezcla.js'); return await m.mezclar(${JSON.stringify({ escenas, dur: L.dur, bpm: plan.musica.bpm, ...(process.env.SIN_EFECTOS ? { fx: 0 } : {}) })})`); if (c.errores.length) console.log([...new Set(c.errores)].join('\n')); await c.cerrar(); await s.cerrar();
  // los pedazos se codificaron por separado, pero cada uno es múltiplo de 3 bytes: se pueden pegar
  const pcm = Buffer.from(r.pcm, 'base64'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(48000, 24); h.writeUInt32LE(192000, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  writeFileSync(join(AQUI, MUSICA), Buffer.concat([h, pcm])); console.log(`música: ${L.dur} s, ${r.n} efectos del juego, pico ${r.pico.toFixed(2)}`);
}
const motor = (...a) => execFileSync(process.execPath, [join(MOTOR, 'render.mjs'), a[0], PLAN, ...a.slice(1)], { stdio: 'inherit' });
// el del motor sale en calidad de archivo (más de 200 MB); esta copia es para subir, con el sonido un poco más bajo
const liviana = () => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(AQUI, EN ? 'salida/plan-en-h.mp4' : 'salida/Trailer-h.mp4'), '-c:v', 'libx264', '-crf', '22', '-preset', 'medium', '-af', 'volume=-3dB', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', join(AQUI, COPIA)], { stdio: 'inherit' });
const [, , orden = 'todo', ...resto] = process.argv;
if (orden === 'grabar') process.exitCode = (await grabar(resto[0]?.split(','))) ? 0 : 1;
else if (orden === 'musica') await musica();
else if (orden === 'todo') { if (!(await grabar())) process.exit(1); await musica(); motor('final', '--formato', 'h'); liviana(); }
else { motor(orden, ...resto); if (orden === 'final') liviana(); }
process.exit();
