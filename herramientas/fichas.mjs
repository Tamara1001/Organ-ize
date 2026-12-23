// Pasa docs/fichas/*.json (la investigación, con notas internas) a src/contenido/mas/*.json (lo que muestra el juego).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const ENLACES = { // versión para leer en lugar del archivo que se consultó
  'https://www.ebi.ac.uk/europepmc/webservices/rest/PMC13474541/fullTextXML': 'https://europepmc.org/article/PMC/PMC13474541',
};
const leer = (n) => JSON.parse(readFileSync(`docs/fichas/${n}.json`, 'utf8').replace(/[«»]/g, '\\"'));
const arreglar = (a) => {
  delete a.correcciones;
  for (const f of a.fuentes) { delete f.para; f.url = ENLACES[f.url] ?? f.url; if (/\.docx$/.test(f.url)) f.titulo += ' (archivo de Word)'; }
  return a;
};
const escribir = (n, j) => { writeFileSync(`src/contenido/mas/${n}.json`, JSON.stringify(j, null, 1) + '\n'); console.log(n, Object.keys(j).length); };
for (const n of ['huesos', 'organos']) { const j = leer(n); Object.values(j).forEach(arreglar); escribir(n, j); }

// Piezas nuevas: solo entran las que tienen modelo. Las demás esperan a que aparezca una malla buena.
const glb = readFileSync('public/modelos/piezas.glb'), modelos = new Set(JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8')).nodes.map((n) => n.name));
const nuevas = {}, esperan = [];
for (const n of ['cabeza', 'extremidades', 'organos']) {
  if (!existsSync(`docs/fichas/nuevas-${n}.json`)) { console.warn('Falta nuevas-' + n); continue; }
  for (const [id, a] of Object.entries(leer('nuevas-' + n))) if (modelos.has(id)) nuevas[id] = arreglar(a); else esperan.push(id);
}
escribir('nuevas', nuevas);
if (esperan.length) console.log('Sin modelo todavía:', esperan.join(', '));
