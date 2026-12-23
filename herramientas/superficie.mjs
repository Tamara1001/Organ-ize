// "surface nets": superficie donde f = 0 (f > 0 es adentro)
export function redes(f, [nx, ny, nz], o, H) {
  const at = (x, y, z) => x + nx * (y + ny * z), id = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let c = 0, px = 0, py = 0, pz = 0;
    for (let a = 0; a < 8; a++) for (const d of [1, 2, 4]) {
      if (a & d) continue;
      const b = a | d, va = f[at(x + (a & 1), y + ((a >> 1) & 1), z + (a >> 2))], vb = f[at(x + (b & 1), y + ((b >> 1) & 1), z + (b >> 2))];
      if (va > 0 === vb > 0) continue;
      const t = va / (va - vb);
      px += (a & 1) + (d === 1 ? t : 0); py += ((a >> 1) & 1) + (d === 2 ? t : 0); pz += (a >> 2) + (d === 4 ? t : 0); c++;
    }
    if (c) { id[at(x, y, z)] = pos.length / 3; pos.push(o[0] + (x + px / c) * H, o[1] + (y + py / c) * H, o[2] + (z + pz / c) * H); }
  }
  const S = [1, nx, nx * ny];
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = at(x, y, z);
    for (let d = 0; d < 3; d++) {
      const s = f[i] > 0, t = f[i + S[d]] > 0;
      if (s === t) continue;
      const u = S[(d + 1) % 3], v = S[(d + 2) % 3], q = [id[i], id[i - u], id[i - u - v], id[i - v]];
      if (q.some((k) => k < 0)) continue;
      if (s) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}
