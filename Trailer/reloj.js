// Se inyecta antes que el juego: azar con semilla y un reloj que, al grabar, avanza de a un cuadro. Así todo sale fluido aunque la PC tarde.
(() => {
  const R = { raf: requestAnimationFrame.bind(window), st: setTimeout.bind(window), ct: clearTimeout.bind(window), si: setInterval.bind(window), ci: clearInterval.bind(window), now: performance.now.bind(performance) };
  let s = 1, id = 1e8, corre = 0, base = 0; const canal = new MessageChannel(), esperan = []; canal.port1.onmessage = () => esperan.shift()?.();
  const respiro = () => new Promise((ok) => { esperan.push(ok); canal.port2.postMessage(0); });
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const E = (window.E = { virtual: false, t: 0, cola: [], raf: [], cada: new Set(), log: [], semilla(n) { s = n | 0; } });
  const ahora = () => (E.virtual ? base + E.t * 1000 : R.now() + corre);
  performance.now = ahora;
  window.requestAnimationFrame = (f) => { if (E.virtual) { E.raf.push(f); return ++id; } return R.raf(() => (E.virtual ? E.raf.push(f) : f(ahora()))); };
  window.setTimeout = (f, ms = 0, ...a) => { if (!E.virtual) return R.st(f, ms, ...a); E.cola.push({ id: ++id, t: E.t + ms / 1000, f: () => f(...a) }); return id; };
  window.clearTimeout = (n) => { if (n > 1e8) E.cola = E.cola.filter((x) => x.id !== n); else R.ct(n); };
  // los intervalos virtuales se vuelven a anotar solos
  window.setInterval = (f, ms = 0, ...a) => { if (!E.virtual) return R.si(f, ms, ...a); const n = ++id, x = () => { f(...a); if (vivos.has(n)) E.cola.push({ id: n, t: E.t + Math.max(ms, 10) / 1000, f: x }); }; vivos.add(n); E.cola.push({ id: n, t: E.t + ms / 1000, f: x }); return n; };
  window.clearInterval = (n) => { if (n > 1e8) { vivos.delete(n); E.cola = E.cola.filter((x) => x.id !== n); } else R.ci(n); };
  const vivos = new Set(), vistas = new Map();
  E.grabar = (si) => {
    if (si === E.virtual) return;
    if (si) { base = R.now() + corre; E.t = 0; E.virtual = true; return; }
    corre = ahora() - R.now(); E.virtual = false; const q = E.raf; E.raf = []; for (const f of q) requestAnimationFrame(f); for (const x of E.cola) R.st(x.f, Math.max(0, x.t - E.t) * 1000); E.cola = []; E.cada.clear();
    for (const [a, v] of vistas) try { if (v === 1) a.play(); } catch { /* ya no está */ } vistas.clear();
  };
  E.dormir = (seg) => new Promise((ok) => R.st(ok, seg * 1000)); // tiempo real, para preparar
  E.esperar = (seg) => new Promise((ok) => E.cola.push({ id: ++id, t: E.t + seg - 1e-6, f: ok }));
  E.paso = async (dt) => {
    E.t += dt;
    for (;;) { const ya = E.cola.filter((x) => x.t <= E.t).sort((a, b) => a.t - b.t); if (!ya.length) break; E.cola = E.cola.filter((x) => x.t > E.t); for (const x of ya) x.f(); await respiro(); }
    for (const f of [...E.cada]) f(dt);
    await respiro(); const q = E.raf; E.raf = []; for (const f of q) f(ahora());
    // las transiciones de la interfaz también van con este reloj
    for (const a of document.getAnimations()) {
      if (vistas.get(a) === 2) continue;
      if (!vistas.has(a)) { a.pause(); a.currentTime = 0; vistas.set(a, 1); continue; }
      const c = (Number(a.currentTime) || 0) + dt * 1000, fin = a.effect?.getComputedTiming().endTime ?? Infinity; if (c >= fin) { a.finish(); vistas.set(a, 2); } else a.currentTime = c;
    }
    await new Promise((ok) => R.raf(ok));
  };
})();
