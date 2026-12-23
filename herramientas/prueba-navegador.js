// Ayudas para probar el juego desde la consola en modo desarrollo: await import('/herramientas/prueba-navegador.js')
const J = () => window.juego, L = document.getElementById('lienzo');
/** Hace avanzar el juego s segundos sin esperar al navegador (sirve con la ventana oculta). */
export const esp = async (s) => { for (let i = 0; i < s * 60; i++) { J().avanzar(1 / 60); if (i % 4 === 0) J().pintar(4 / 60); } await null; };
const scr = (v) => { const p = v.clone().project(J().cam); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]; };
export const ev = (t, [x, y], b = 0) => L.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, button: b, pointerId: 1, bubbles: true }));
export const dP = (id) => { const q = J().piezas.find((k) => k.datos.id === id), p = q.p.clone(); p.y += q.tam.y * 0.45 * q.escala.x; return scr(p); };
export const dC = (i, f) => { const p = J().cajones[i].grupo.position.clone(); p.y = f ? 0.35 : 0.4; p.z += f ? 1.44 : 0.2; return scr(p); };
export async function llevar(id, i, soltar = true) {
  const a = dP(id), b = dC(i);
  ev('pointermove', a); await esp(0.07); ev('pointerdown', dP(id));
  if (J().mano?.datos.id !== id) throw new Error('agarró ' + J().mano?.datos.id + ' en vez de ' + id);
  for (let k = 1; k <= 8; k++) { ev('pointermove', [a[0] + ((b[0] - a[0]) * k) / 8, a[1] + ((b[1] - a[1]) * k) / 8]); await esp(0.03); }
  await esp(0.12); if (soltar) ev('pointerup', b);
}
export const cerrar = async (i) => { const c = dC(i, 1); ev('pointermove', c); await esp(0.08); ev('pointerdown', c); ev('pointerup', c); };
/** Resuelve un nivel entero con eventos de mouse reales. */
export async function resolver() {
  const j = J(), acepta = (d, c) => Object.entries(c.def.pide).every(([k, v]) => (Array.isArray(d[k]) ? d[k].includes(v) : d[k] === v));
  const fallas = [];
  for (const p of [...j.piezas]) {
    const i = j.cajones.findIndex((c) => acepta(p.datos, c));
    try { await llevar(p.datos.id, i); } catch (e) { fallas.push(e.message); if (j.mano) ev('pointerup', dP(j.mano.datos.id)); await esp(0.5); j.piezas.filter((q) => q.estado === 'mesa').length; const c = j.cajones[i]; if (p.cajon < 0) { try { await llevar(p.datos.id, i); } catch (f) { fallas.push('2: ' + f.message); } } }
    await esp(0.15);
  }
  await esp(0.3);
  return fallas;
}
