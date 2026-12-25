// Herramientas para filmar el juego por dentro: cámaras de cine, y una persona que camina, mira, agarra y guarda de verdad.
import * as THREE from 'three';
export const V = (x, y, z) => (Array.isArray(x) ? new THREE.Vector3(...x) : new THREE.Vector3(x, y, z));
const E = window.E, lim = (v, a, b) => Math.min(b, Math.max(a, v)), corto = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const curva = { lineal: (t) => t, suave: (t) => t * t * (3 - 2 * t), frena: (t) => 1 - (1 - t) ** 3, arranca: (t) => t * t, mano: (t) => { const e = t * t * t * (10 - 15 * t + 6 * t * t); return e + Math.sin(Math.PI * lim((t - 0.55) / 0.45, 0, 1)) * 0.022; } };
export const esperar = E.esperar;
export const animar = (dur, f, c = curva.suave) => new Promise((ok) => { let t = 0; const g = (dt) => { t = Math.min(1, t + dt / dur); f(c(t), t); if (t >= 1) { E.cada.delete(g); ok(); } }; E.cada.add(g); });

export const S = { dep: null, juego: null, camina: null, mira: null, cine: null, forzar: null };
let T; // módulos del juego
export async function abrirDeposito() {
  const j = (S.juego = window.juego); j.calidad = () => {};
  // el trailer se graba con todos los efectos; la resolución la pone la grabación
  j.partida.imagen = { ...(await import('/src/escena/imagen.ts')).conPreajuste('ultra'), preajuste: 'medida', resolucion: 2, resplandor: 1 }; j.aplicarOpciones(); await j.post.espera;
  for (const m of new Set(Object.getOwnPropertyNames(Object.getPrototypeOf(j.son)))) if (typeof Object.getOwnPropertyDescriptor(Object.getPrototypeOf(j.son), m).value === 'function' && m !== 'constructor') j.son[m] = (...a) => { E.log.push([+E.t.toFixed(3), m, a]); };
  T = { ...(await import('/src/caminar/contenido.ts')), ...(await import('/src/reglas/clasificar.ts')), ...(await import('/src/idioma/index.ts')) };
}
export async function entrar() {
  const j = S.juego; if (S.dep) return;
  await j.alDeposito(); const d = (S.dep = j.caminar); d.cuidar = () => {}; d.automatica = false; d.pasoEcoOriginal = d.pasoEco;
  Object.assign(d.save, { presentado: true, tutorial: true, sala: true, mapita: true }); for (const k of ['caminar', 'agarrar', 'abrir', 'guardar', 'cerrar', 'cuaderno', 'mapa', 'empujar', 'cerca', 'pista', 'otra', 'sacar', 'cargar', 'elegir', 'soltar', 'agacharse', 'conE', 'leer', 'v4']) d.save.sabe[k] = 9;
  const buscar = d.buscar.bind(d); d.buscar = () => (S.cine ? null : S.forzar === 'nada' ? null : S.forzar ? entero(S.forzar) : buscar());
  const jug = d.jug, av = jug.avanzar.bind(jug), cam = jug.camara.bind(jug);
  jug.avanzar = (dt, cajas, libre) => {
    mirando(dt); const c = S.camina, y = jug.yaw; jug.teclas.delete('w'); jug.teclas.delete('shift');
    if (c) {
      const dx = c.x - jug.p.x, dz = c.z - jug.p.z, lejos = Math.hypot(dx, dz);
      if (lejos < 0.05 + jug.v.length() * 0.09) { S.camina = null; c.ok(); } else { jug.teclas.add('w'); if (c.corre) jug.teclas.add('shift'); if (!jug.carro) jug.yaw = Math.atan2(-dx, -dz); }
    }
    av(dt, cajas, libre); if (!jug.carro) jug.yaw = y;
  };
  jug.camara = (c, dt, quieta, temblor, hora) => { if (!S.cine) return cam(c, dt, quieta, temblor, hora); S.cine(c, hora); };
}
/** En un lugar abierto con algo en la mano se mira adentro; si no, el frente. */
const entero = (b) => (b.que !== 'lugar' ? b : { justa: null, parte: b.l.abierto && S.dep.enMano ? 'adentro' : 'frente', ...b });
/** Deja la mirada puesta en un punto, con el recorrido y el pulso de una mano. */
function mirando(dt) {
  const m = S.mira, j = S.dep.jug; if (!m) return; m.t += dt;
  const q = m.a(), ojo = V(j.p.x, j.agachado ? 0.86 : 1.62, j.p.z), d = q.clone().sub(ojo), y = Math.atan2(-d.x, -d.z), p = Math.atan2(d.y, Math.hypot(d.x, d.z)), e = curva.mano(lim(m.t / m.dur, 0, 1)), h = S.dep.hora;
  j.yaw = m.y0 + corto(y - m.y0) * e + (Math.sin(h * 1.7) + Math.sin(h * 2.9 + 1)) * 0.0016; j.pitch = lim(m.p0 + (p - m.p0) * e + (Math.sin(h * 1.3 + 2) + Math.sin(h * 3.1)) * 0.0013, -1.35, 1.2);
}
export const mirar = (a, dur = 0.5) => { const j = S.dep.jug, f = typeof a === 'function' ? a : () => a; S.mira = { a: f, t: 0, dur, y0: j.yaw, p0: j.pitch }; return esperar(dur); };
export const ir = (x, z, o = {}) => new Promise((ok) => { S.camina = { x, z, ok, ...o }; });
export function parado(x, z, a) { const j = S.dep.jug; j.colocar(x, z, 0); S.camina = null; S.mira = { a: () => a, t: 9, dur: 1, y0: 0, p0: 0 }; mirando(0); j.yawS = j.yaw; j.pitchS = j.pitch; }

// ---------- sala, piezas y lugares ----------
export async function turno(id, o = {}) {
  const d = S.dep; S.cine = S.camina = S.mira = S.forzar = null; d.hud.cerrar(); d.save.ajustes = { ...d.save.ajustes, ...(o.ajustes ?? {}) };
  await d.empezar(T.TURNOS.find((t) => t.id === id), true); await d.trayendo; d.musicaSi = true; quitarOlvidos(); document.querySelectorAll('.aviso').forEach((x) => x.remove());
}
export const deTurno = () => S.dep.piezas;
/** Un nombre escrito en español, como se dice en el idioma en el que se está grabando. */
export const dicho = (n) => { if (!T.ingles()) return n; const m = /^(.*) (derech|izquierd)[oa]$/.exec(n), x = T.t(m ? m[1] : n); return m ? `${m[2] === 'derech' ? 'Right' : 'Left'} ${x[0].toLowerCase()}${x.slice(1)}` : x; };
export const pieza = (nombre, cerca, lado) => { const q = S.dep.piezas.filter((p) => p.donde === 'sala' && p.datos.nombre === dicho(nombre) && (!lado || p.datos.lado === lado)); if (!q.length) throw Error('no hay ' + nombre); return cerca ? q.sort((a, b) => a.nodo.position.distanceTo(cerca) - b.nodo.position.distanceTo(cerca))[0] : q[0]; };
export const lugar = (rotulo) => { const l = S.dep.lugares.find((x) => x.def.rotulo === dicho(rotulo)); if (!l) throw Error(`no hay lugar ${rotulo}: ${S.dep.lugares.map((x) => x.def.rotulo)}`); return l; };
export const suLugar = (p) => S.dep.destino(p);
export const centro = (l) => S.dep.centro(l);
export const mueble = (id) => S.dep.muebles.find((m) => m.def.id === id);
/** Un punto respecto de un mueble: hacia el frente, al costado (derecha de quien lo mira) y de alto. */
export const frente = (id, lejos, lado, alto) => { const m = mueble(id).def, a = (m.giro * Math.PI) / 2; return V(m.x + Math.sin(a) * lejos + Math.cos(a) * lado, alto, m.z + Math.cos(a) * lejos - Math.sin(a) * lado); };
const seco = (f) => { const n = E.log.length; f(); E.log.length = n; };
/** Guarda sin animación ni sonido. */
export function guardarYa(p) {
  const d = S.dep, l = d.destino(p); if (!l) return; seco(() => { d.guardarEn(p, l); });
  const v = p.viaje; if (v) { p.nodo.position.copy(v.p1); p.nodo.quaternion.copy(v.q1); p.nodo.scale.setScalar(v.s1); p.viaje = null; } p.nodo.visible = l.abierto || l.mueble.def.tipo !== 'cajonera';
}
/** Todo en su lugar, menos lo que diga el filtro. */
export function ordenada(menos = () => false) {
  const d = S.dep; for (const p of [...d.piezas]) if (p.donde === 'sala' && !menos(p)) guardarYa(p);
  for (const l of d.lugares) if (!d.faltanEn(l)) { l.sellar(true); d.cobrados.add(l); for (const p of d.piezas) if (p.lugar === l) d.contadas.add(p); }
  d.flujo = null; d.refrescar(); d.anotar(); d.sombras = true;
}
export const quitarOlvidos = () => { for (const o of S.dep.olvidos) o.o.visible = false; S.dep.olvidos = []; };
/** Las piezas que cumplen caen de a poco sobre su lugar. */
export function llueven(filtro, dur, alto = 1.5) {
  const d = S.dep, q = d.piezas.filter((p) => p.donde === 'sala' && filtro(p)).sort((a, b) => a.nodo.position.y - b.nodo.position.y); let sono = -1; for (const p of q) p.nodo.visible = false;
  q.forEach((p, i) => { void esperar((i / q.length) * dur + Math.random() * 0.12).then(() => { const a = p.nodo.position.clone(), g = p.nodo.quaternion.clone(); p.nodo.visible = true; p.nodo.position.y += alto; p.nodo.rotateX(1.2 * (Math.random() - 0.5)); p.irA(d.escena, a, g, p.nodo.scale.x, 0.36, 0, () => { p.golpe(-4); if (E.t - sono > 0.06) { sono = E.t; d.d.son.soltarMesa(p.material, 0.5 + Math.random() * 0.3); } }); }); });
}

// ---------- acciones en primera persona ----------
const pos = (p) => p.nodo.getWorldPosition(V(0, 0, 0)).add(V(0, p.tam.y * 0.4, 0));
export async function tomar(p, dur = 0.42) { const q = pos(p); await mirar(q, dur); S.forzar = { que: 'pieza', p }; await esperar(0.13); clic(); S.forzar = 'nada'; await esperar(0.1); }
export async function apuntar(l, dur = 0.45, dy = 0) { await mirar(() => centro(l).add(V(0, dy, 0)), dur); S.forzar = { que: 'lugar', l }; await esperar(0.12); }
export function clic() { S.dep.principal(); S.dep.apretado = false; }
export const e = clic;
/** Lo cierra como se juega: mirando el frente, la parte de afuera. */
export async function cerrar(l, dur = 0.3) { const b = l.blancos.find((x) => x.userData.parte === 'frente'); await mirar(() => b.getWorldPosition(V(0, 0, 0)), dur); S.forzar = { que: 'lugar', l, parte: 'frente' }; await esperar(0.14); clic(); S.forzar = 'nada'; }

// ---------- la sala de ayudantes ----------
export function sala(x, z) { const d = S.dep; S.cine = S.camina = S.mira = S.forzar = null; d.hud.cerrar(); d.extra = null; d.armarBase(); interfaz(true); d.jug.colocar(x, z, 0); return d.base.listo; }
/** Dónde hay que mirar, parado en (x, z), para señalar una cosa de los carteles. */
export function enSala(x, z, si) {
  const d = S.dep, ojo = V(x, 1.62, z), v = V(0, 0, 0), q = [];
  for (let a = 0; a < 6.28; a += 0.02) for (let p = -0.7; p < 0.35; p += 0.02) { v.set(-Math.sin(a) * Math.cos(p), Math.sin(p), -Math.cos(a) * Math.cos(p)); d.ray.set(ojo, v); d.ray.far = 7; const r = d.base.apuntar(d.ray); if (r && si(r.accion, r)) q.push(v.clone()); }
  if (!q.length) throw Error('no se ve en la sala: ' + si);
  // si es un cartel y además un objeto, el promedio cae en el medio: se busca el punto con más vecinos
  const cerca = (a) => q.filter((b) => a.distanceTo(b) < 0.12).length; return q.reduce((a, b) => (cerca(b) > cerca(a) ? b : a)).clone().multiplyScalar(2.4).add(ojo);
}
export const llevar = (ps) => { const d = S.dep; seco(() => { for (const p of ps) { d.aManos(p); const v = p.viaje; if (v) { p.nodo.position.copy(v.p1); p.nodo.quaternion.copy(v.q1); p.nodo.scale.setScalar(v.s1); p.viaje = null; } } }); d.activa = 0; d.refrescar(); };

// ---------- cámara de cine ----------
/** Recorre poses { p: [x,y,z], m: [x,y,z], f: campo de visión }. Sin interfaz. */
export function cine(poses, dur, o = {}) {
  interfaz(false); const c = o.curva ?? curva.suave, P = poses.map((x) => ({ p: V(...(x.p.toArray?.() ?? x.p)), m: V(...(x.m.toArray?.() ?? x.m)), f: x.f ?? o.f ?? 42 })); let t = 0; const pulso = o.pulso ?? 0.004;
  const cp = P.length > 2 && new THREE.CatmullRomCurve3(P.map((x) => x.p)), cm = P.length > 2 && new THREE.CatmullRomCurve3(P.map((x) => x.m)), a = V(0, 0, 0), b = V(0, 0, 0);
  const g = (dt) => { t += dt; if (t > dur + 9) E.cada.delete(g); }; E.cada.add(g);
  S.cine = (cam, h) => {
    const k = c(lim(t / dur, 0, 1)), n = P.length - 1, i = Math.min(n - 1, Math.floor(k * n)), u = k * n - i;
    if (cp) { cp.getPoint(k, a); cm.getPoint(k, b); } else { a.lerpVectors(P[0].p, P[n].p, k); b.lerpVectors(P[0].m, P[n].m, k); }
    a.x += Math.sin(h * 0.9) * pulso; a.y += Math.sin(h * 1.3 + 1) * pulso; cam.position.copy(a); cam.up.set(0, 1, 0); cam.rotation.order = 'YXZ'; cam.lookAt(b);
    const f = P[i].f + (P[Math.min(n, i + 1)].f - P[i].f) * u; if (Math.abs(cam.fov - f) > 1e-3) { cam.fov = f; cam.updateProjectionMatrix(); }
  };
}
export function interfaz(si, nota = false) { document.body.classList.toggle('sin-hud', !si); document.body.classList.toggle('con-nota', nota); S.dep.manosG.visible = si; if (si) { S.cine = null; S.dep.tamano(); } }
