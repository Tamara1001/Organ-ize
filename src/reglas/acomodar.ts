// Acomoda rectángulos en columnas dentro de un cajón. Si no entran, los achica a todos por igual.
export interface Caja { w: number; d: number }
export interface Lugar { x: number; z: number; s: number }

export function acomodar(cajas: Caja[], W: number, D: number, aire = 0.1): Lugar[] {
  if (!cajas.length) return [];
  const orden = cajas.map((_, i) => i).sort((a, b) => cajas[b].d - cajas[a].d || a - b);
  for (let s = 1; ; s *= 0.95) {
    const cols: { w: number; d: number; it: number[] }[] = [];
    for (const i of orden) {
      const w = cajas[i].w * s + aire, d = cajas[i].d * s + aire;
      const c = cols.find((q) => q.d + d <= D && w <= q.w * 1.6);
      if (c) { c.it.push(i); c.d += d; c.w = Math.max(c.w, w); } else cols.push({ w, d, it: [i] });
    }
    const ancho = cols.reduce((t, c) => t + c.w, 0);
    if ((ancho > W || cols.some((c) => c.d > D)) && s > 0.2) continue;
    const lugares: Lugar[] = new Array(cajas.length);
    const sobra = Math.max(0, W - ancho) / (cols.length + 1);
    let x = -W / 2 + sobra;
    for (const c of cols) {
      const hueco = Math.max(0, D - c.d) / (c.it.length + 1);
      let z = -D / 2 + hueco;
      for (const i of c.it) {
        const d = cajas[i].d * s + aire;
        lugares[i] = { x: x + c.w / 2, z: z + d / 2, s };
        z += d + hueco;
      }
      x += c.w + sobra;
    }
    return lugares;
  }
}
