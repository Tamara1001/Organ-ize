// Ayudas para probar el modo Depósito desde la consola: Object.assign(window, await import('/herramientas/prueba-deposito.js'))
export const M = () => window.juego.caminar, L = document.getElementById('lienzo');
export const real = (s) => new Promise((r) => setTimeout(r, s * 1000));
/** Avanza el juego s segundos sin esperar al navegador. */
export const paso = (s) => { const m = M(); for (let i = 0; i < Math.round(s * 60); i++) m.avanzar(1 / 60); m.guiar(); m.pintar(1 / 60); };
export const tecla = (k, t = 'keydown') => dispatchEvent(new KeyboardEvent(t, { key: k, bubbles: true }));
export const clic = (b = 0) => { L.dispatchEvent(new PointerEvent('pointerdown', { button: b, bubbles: true, pointerId: 1 })); };
/** Un toque de tecla. */
export const toque = (k) => { tecla(k); tecla(k, 'keyup'); };
export const suelta = (b = 0) => { L.dispatchEvent(new PointerEvent('pointerup', { button: b, bubbles: true, pointerId: 1 })); };
export const boton = (t, raiz = document) => { const b = [...raiz.querySelectorAll('button')].filter((x) => x.offsetParent && x.textContent.trim().startsWith(t))[0]; if (!b) throw new Error('sin botón ' + t + ': ' + [...raiz.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => x.textContent.trim()).join('|')); b.click(); };
/** Apunta la vista a un punto del mundo. */
export function mirarA(p) {
  const m = M(), j = m.jug;
  for (let i = 0; i < 3; i++) { m.pintar(0.5); const c = m.cam.position, dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z; j.yaw = j.yawS = Math.atan2(-dx, -dz); j.pitch = j.pitchS = Math.atan2(dy, Math.hypot(dx, dz)); }
  m.pintar(0.001); m.guiar();
}
/** Se para a d metros de un punto, en un lugar libre y con línea recta, y lo mira. */
export function ir(p, d = 1.2, desde) {
  const m = M(); let mejor = null;
  for (const r of [d, d * 0.8, d * 1.25, d * 1.5, d * 0.6]) for (let k = 0; k < 24 && !mejor; k++) {
    const a = desde !== undefined ? desde + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26 : (k / 24) * 6.283, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
    if (![...m.cajas, m.carroCaja].some((c) => x > c.x0 - 0.3 && x < c.x1 + 0.3 && z > c.z0 - 0.3 && z < c.z1 + 0.3)) mejor = { x, z };
  }
  if (!mejor) return false;
  m.jug.p.set(mejor.x, 0, mejor.z); m.jug.v.set(0, 0); mirarA(p); return true;
}
export const mundo = (o) => { o.updateWorldMatrix(true, false); const v = o.position.clone(); return o.getWorldPosition(v); };
export const acepta = (d, l) => Object.entries(l.def.pide).every(([k, v]) => (Array.isArray(d[k]) ? d[k].includes(v) : d[k] === v));
const FRENTE = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
export const centro = (p) => { const v = p.malla.geometry.boundingBox.max.clone().add(p.malla.geometry.boundingBox.min).multiplyScalar(0.5); p.malla.updateWorldMatrix(true, false); return v.applyMatrix4(p.malla.matrixWorld); };
/** Va hasta la pieza, la mira y la agarra con la E. */
export function agarrar(p, probs) {
  const m = M();
  for (const d of [1.1, 0.8, 1.5]) for (const a of [0, 2.1, 4.2]) { if (!ir(centro(p), d, a)) continue; if (m.blanco?.que === 'pieza' && m.blanco.p === p) { toque('e'); paso(0.3); return m.manos.de(p) >= 0 || m.enCarro.de(p) >= 0; } }
  probs?.push('no se deja apuntar: ' + p.datos.id + ' en ' + p.nodo.position.toArray().map((x) => x.toFixed(1)) + ' ve ' + (m.blanco ? m.blanco.que + (m.blanco.p?.datos.id ?? '') : 'nada'));
  return false;
}
/** Se para frente al lugar y lo mira. */
export function frenteA(l, d = 1.25) {
  const m = M(); if (m.hud.abierto) { (m.trabas ??= []).push(m.hud.panel); m.hud.cerrar(); }
  const b = l.blancos.find((x) => x.layers.test(m.ray.layers)) ?? l.blancos[0], v = mundo(b);
  return ir(v, d, FRENTE[l.mueble.def.giro]) && ((m.blanco?.que === 'lugar' && m.blanco.l === l) || (m.blanco?.que === 'pieza' && m.blanco.p.lugar === l));
}
export function abrir(l, probs) { if (l.abierto) return true; const ok = frenteA(l); if (!ok) { probs?.push('no apunta a ' + l.def.rotulo); return false; } clic(); suelta(); paso(0.8); return l.abierto; }
export function guardar(p, l, probs) {
  const m = M(); abrir(l, probs); if (!frenteA(l)) { probs?.push('abierto, no apunta a ' + l.def.rotulo); return false; }
  m.activa = m.manos.de(p); m.guiar(); toque('e'); paso(0.35); if (p.lugar !== l) probs?.push('no guardó ' + p.datos.id + ' en ' + l.def.rotulo); return p.lugar === l;
}
export function cerrar(l, probs) { if (!frenteA(l)) probs?.push('para cerrar no apunta a ' + l.def.rotulo); tecla('f'); tecla('f', 'keyup'); paso(1.1); return !l.abierto; }
/** Resuelve el turno entero con clics y teclas. */
export function resolver() {
  const m = M(), probs = []; let tapadas = 0, estorbos = 0;
  const destapar = (l) => { if (!frenteA(l)) for (const x of m.lugares) if (x.abierto && x !== l && x.mueble === l.mueble) { cerrar(x, probs); estorbos++; } };
  for (let v = 0; v < 260 && m.estado === 'jugando'; v++) {
    const sueltas = m.piezas.filter((p) => p.donde === 'sala' && !p.viajando); if (!sueltas.length) break;
    const l = m.lugares.find((x) => !x.sellado && sueltas.some((p) => acepta(p.datos, x))), tanda = sueltas.filter((p) => acepta(p.datos, l)).slice(0, m.cupoManos);
    for (const p of tanda) agarrar(p);
    // lo tapado se destapa: se agarra cualquier otra que se deje
    if (!m.manos.cuantas) for (const p of sueltas) if (agarrar(p)) { tapadas++; break; }
    const mano = m.manos.todas; if (!mano.length) { probs.push('traba en ' + l.def.rotulo); break; }
    if (!acepta(mano[0].datos, l)) { const p = mano[0], otro = m.lugares.find((x) => acepta(p.datos, x));
      // un cajón abierto tapa a los de abajo: se cierra, como haría cualquiera
      destapar(otro);
      guardar(p, otro, probs); continue; }
    destapar(l);
    for (const p of mano) guardar(p, l, probs);
    if (m.manos.cuantas) { probs.push('quedó en la mano: ' + m.manos.todas.map((p) => p.datos.id)); break; }
    if (l.abierto && !m.piezas.some((p) => p.donde === 'sala' && acepta(p.datos, l))) cerrar(l, probs);
  }
  if (m.estado === 'jugando') for (const l of m.lugares) if (l.abierto) cerrar(l, probs);
  m.tapadas = tapadas; m.estorbos = estorbos; return probs;
}
/** Lo que se queja: dos piezas en el mismo lugar del carrito o de un cajón, o encimadas a la vista. */
export function encimadas() {
  const m = M(), r = []; m.carro.updateMatrixWorld(true); const inv = m.carro.matrixWorld.clone().invert(), cajas = m.enCarro.todas.map((p) => ({ p, c: p.malla.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(p.malla.matrixWorld)) }));
  for (let i = 0; i < cajas.length; i++) for (let j = 0; j < i; j++) { const a = cajas[i].c, b = cajas[j].c, s = [0, 1, 2].map((k) => Math.min(a.max.getComponent(k), b.max.getComponent(k)) - Math.max(a.min.getComponent(k), b.min.getComponent(k))); if (s.every((x) => x > 0.006)) r.push(`carrito: ${cajas[i].p.datos.id} y ${cajas[j].p.datos.id}`); }
  for (const l of m.lugares) { const h = m.piezas.filter((p) => p.lugar === l).map((p) => p.hueco); if (new Set(h).size !== h.length) r.push('cajón: ' + l.def.rotulo); }
  return r;
}
/** Usa el carrito como cualquiera: lo llena, saca varias seguidas, las guarda y vuelve a cargarlo. */
export function probarCarro() {
  const m = M(), log = [], pasos = (n) => { for (let i = 0; i < n; i++) { toque('e'); paso(0.35); } };
  const verCarro = () => { if (m.jug.carro) { tecla('f'); tecla('f', 'keyup'); paso(0.3); } return ir(mundo(m.carro).setY(0.8), 1.05); };
  verCarro(); tecla('f'); tecla('f', 'keyup'); paso(0.4); log.push('empuja ' + !!m.jug.carro);
  for (const p of m.piezas.filter((x) => x.donde === 'sala')) { if (m.enCarro.lleno) break; agarrar(p); }
  log.push(`cargó ${m.enCarro.cuantas} de ${m.enCarro.cupo}, en la mano ${m.manos.cuantas}`, ...encimadas());
  for (const p of m.manos.todas) { m.activa = m.manos.de(p); tecla('q'); paso(0.3); }
  verCarro(); log.push('mira ' + m.blanco?.que + ' / ' + m.plan.a); const antes = m.enCarro.cuantas; pasos(6);
  log.push(`sacó seguidas ${antes - m.enCarro.cuantas}, tiene ${m.manos.cuantas}`, ...encimadas());
  verCarro(); tecla('q'); paso(0.35); tecla('q'); paso(0.35); log.push(`con Q devolvió ${m.enCarro.cuantas - (antes - 6)}`, ...encimadas());
  pasos(4); log.push(`después de devolver, la E guarda: quedan ${m.manos.cuantas} en la mano`, ...encimadas());
  return log;
}
/** Saca y mete varias de un mismo cajón, y prueba que cada tecla haga solo lo suyo. */
export function probarCajon() {
  const m = M(), log = [], l = m.lugares.filter((x) => !x.sellado).sort((a, b) => m.piezas.filter((p) => acepta(p.datos, b)).length - m.piezas.filter((p) => acepta(p.datos, a)).length)[0], n = () => [...m.piezas, ...m.fijas].filter((p) => p.lugar === l).length;
  if (n() < 4) for (const p of m.piezas.filter((x) => x.donde === 'sala' && acepta(x.datos, l)).slice(0, 5)) if (agarrar(p)) guardar(p, l);
  if (l.abierto) cerrar(l); frenteA(l); toque('e'); paso(0.5); log.push('E con el cajón cerrado: abierto ' + l.abierto); clic(); suelta(); paso(0.8); log.push('clic: abierto ' + l.abierto);
  const adentro = () => { const c = centro([...m.piezas, ...m.fijas].find((p) => p.lugar === l)); return ir(c, 1.1, FRENTE[l.mueble.def.giro]) || mirarA(c); }; adentro(); const a = n(); log.push(`${l.def.rotulo}: ${a} adentro, E ${m.plan.a}, F ${m.plan.m}`);
  const k = Math.min(4, a); for (let i = 0; i < k; i++) { toque('e'); paso(0.35); } log.push(`${k} E: sacó ${a - n()}, tiene ${m.manos.cuantas}`);
  const cuantas = m.manos.cuantas; toque('q'); paso(0.35); for (let i = 1; i < cuantas; i++) { toque('e'); paso(0.35); } log.push(`Q y E: adentro ${n()}, tiene ${m.manos.cuantas}`, ...encimadas());
  toque('e'); paso(0.2); log.push(`una E de más: adentro ${n()}`);
  // al aire, la E no suelta nada; la Q sí
  const p = m.piezas.find((x) => x.donde === 'sala' && agarrar(x)); mirarA(m.jug.p.clone().setY(4)); m.jug.pitch = m.jug.pitchS = 1.2; paso(0.1); const van = m.manos.cuantas; toque('e'); paso(0.3); log.push(`E al aire (mira ${m.blanco?.que}): tenía ${van}, tiene ${m.manos.cuantas}`); m.activa = m.manos.de(p); toque('q'); paso(0.4); log.push('Q: tiene ' + m.manos.cuantas);
  return log;
}
/** Abre uno completo, saca una y la devuelve: no tiene que volver a sumar ni trabar el turno. */
export function probarCompleto() {
  const m = M(), log = []; for (const p of [...m.manos.todas]) { m.activa = m.manos.de(p); mirarA(m.jug.p.clone().setY(0)); toque('q'); paso(0.4); }
  for (const l of [m.lugares.find((x) => x.sellado && !m.pendientes.has(x)), m.lugares.find((x) => x.sellado && m.pendientes.has(x))]) {
    if (!l) { log.push('no hay'); continue; }
    const ve = () => [m.puntos, m.valen.length, m.pendientes.size, [...m.pendientes].filter((x) => x.sellado).length].join('/'), antes = ve(); frenteA(l); clic(); suelta(); paso(0.9);
    const p = [...m.fijas, ...m.piezas].find((x) => x.lugar === l); log.push(`${l.def.rotulo}: abierto ${l.abierto}, sellado ${l.sellado}, se ve ${p.nodo.visible}`);
    ir(centro(p), 1.1, FRENTE[l.mueble.def.giro]); toque('e'); paso(0.4); const q = m.enMano; log.push(`sacó ${q?.datos.id}, sellado ${l.sellado}, ${antes} → ${ve()}`); if (!q) continue;
    paso(2); guardar(q, l); cerrar(l); log.push(`devuelta: sellado ${l.sellado}, abierto ${l.abierto}, ${ve()}`);
  }
  return log;
}
/** Juega entero el turno n con esos ajustes ({ preset, meta, cantidad, ... }). */
export async function jugarTurno(n, aj = {}) {
  const t = performance.now(); await entrar(n, aj); const m = M(); m.trabas = [];
  const total = m.piezas.length, probs = resolver(), final = m.aj.revisa === 'final';
  if (final && m.estado === 'jugando') { ir(mundo(m.sala.planilla), 1.3, Math.PI); if (m.blanco?.que !== 'planilla') probs.push('no apunta a la planilla'); tecla('e'); tecla('e', 'keyup'); await real(0.4); const b = [...document.querySelectorAll('#hud button')].filter((x) => x.offsetParent && /firm/i.test(x.textContent))[0]; if (b) b.click(); else probs.push('sin botón firmar'); }
  paso(12); await real(0.2);
  return { turno: m.turno.id, nivel: m.nivelJuego, total, sueltas: m.piezas.filter((p) => !p.lugar).length, estado: m.estado, panel: m.hud.panel, fallos: m.fallos, tapadas: m.tapadas, estorbos: m.estorbos, trabas: m.trabas, hecho: m.save.turnos[m.turno.id], puntos: m.puntos, racha: m.rachaMax, seg: Math.round((performance.now() - t) / 100) / 10, probs: probs.slice(0, 8), nprobs: probs.length };
}
/** Termina las animaciones de la interfaz: con el panel frenado quedarían a medias en las capturas. */
export const quieta = () => document.getAnimations().forEach((a) => { try { a.finish(); } catch { /* infinita */ } });
/** Empieza un turno desde el código, sin presentación ni tutorial salvo que se pidan, y espera a que se pueda jugar. */
export async function entrar(n, aj = {}) {
  if (!M()?.vivo) { boton('Recorrer'); while (!M()?.vivo) await real(0.2); await real(0.5); }
  const m = M(), t = performance.now(), { preset = 'facil', cine = false, tutorial = false, ...resto } = aj;
  const { PRESETS } = await import('/src/caminar/ajustes.ts'), { TURNOS } = await import('/src/caminar/contenido.ts');
  Object.assign(m.save.ajustes, PRESETS[preset].ajustes, { meta: 'tranquilo', cantidad: 1 }, resto); m.save.presentado = true; m.save.tutorial = !tutorial;
  m.hud.cerrar(); void m.empezar(TURNOS[n - 1], !cine);
  await real(0.8); const listo = cine ? 'cine' : 'jugando'; while (m.estado !== listo && performance.now() - t < 30000) await real(0.1);
  await real(0.7); if (!cine) paso(0.3); return { piezas: m.piezas.length, fijas: m.fijas.length, seg: Math.round((performance.now() - t) / 100) / 10, maniqui: !!m.maniqui };
}
