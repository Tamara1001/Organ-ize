// Baja BodyParts3D (CC BY 4.0, © The Database Center for Life Science) a arte/bodyparts3d
import { createWriteStream, existsSync, statSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
const B = 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/';
for (const f of ['partof_BP3D_4.0_obj_99.zip', 'isa_BP3D_4.0_obj_99.zip', 'partof_element_parts.txt', 'isa_element_parts.txt']) {
  const d = new URL('../arte/bodyparts3d/' + f, import.meta.url);
  if (existsSync(d) && statSync(d).size > 1000) continue;
  const r = await fetch(B + f);
  if (!r.ok) throw new Error(f + ' ' + r.status);
  await pipeline(r.body, createWriteStream(d));
  console.log(f, (statSync(d).size / 1e6).toFixed(1) + ' MB');
}
