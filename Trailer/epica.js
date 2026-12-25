// La música del corto vertical: épica y a 200 pulsos por minuto, con batería quebrada, metales, cuerdas y dos caídas grandes.
// Está todo sintetizado acá, nota por nota, y atado a las escenas de plan-corto.json: cada golpe cae en un corte.
// Para oírla sola:  FORMA=v SIN_EFECTOS=1 node Trailer/trailer.mjs musica
const SR = 48000, TAU = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export function componer({ escenas, dur, bpm, solo }) {
  const N = Math.ceil(dur * SR), C = 60 / bpm, bus = () => [new Float32Array(N), new Float32Array(N)];
  const B = { bateria: bus(), bajo: bus(), armonia: bus(), canto: bus(), extra: bus() }, eco = bus(), bombos = [];
  let semilla = 1225; const azar = () => ((semilla = (Math.imul(semilla, 1664525) + 1013904223) >>> 0) / 2147483648 - 1);
  const en = Object.fromEntries(escenas.map((e) => [e.id, Math.round(e.ini / C)]));
  /** Cuándo pasó algo adentro de una escena, llevado a la semicorchea más cercana. */
  const pasa = (id, que) => { const e = escenas.find((x) => x.id === id); return e.sonidos.filter(([t, m]) => m === que && t >= e.desde && t < e.desde + e.dur).map(([t]) => Math.round(((e.ini + t - e.desde) / C) * 4) / 4); };

  // ---------- piezas del sintetizador ----------
  /** Suma `f(i, t)` en un canal: devuelve [izq, der]. `ec` es cuánto va a la reverberación. */
  const pone = (b, p, seg, ec, f) => { const a = Math.round(p * C * SR), n = Math.min(Math.round(seg * SR), N - a), [L, R] = B[b], [EL, ER] = eco; for (let i = Math.max(0, -a); i < n; i++) { const [l, r] = f(i / SR, i); L[a + i] += l; R[a + i] += r; if (ec) { EL[a + i] += l * ec; ER[a + i] += r * ec; } } };
  const filtro = () => { let a = 0, b = 0; return (x, fc, q = 0.8) => { const g = Math.tan((Math.PI * Math.min(fc, 20000)) / SR), k = 1 / q, h = (x - (g + k) * a - b) / (1 + g * (g + k)), v = g * h + a, l = g * v + b; a = g * h + v; b = g * v + l; return [l, v, h]; }; };
  const sierra = (f, fase = (azar() + 1) / 2) => { const d = f / SR; let p = fase; return (mul = 1) => { const e = d * mul; p += e; if (p >= 1) p -= 1; let y = 2 * p - 1; if (p < e) { const t = p / e; y -= t + t - t * t - 1; } else if (p > 1 - e) { const t = (p - 1) / e; y -= t * t + t + t + 1; } return y; }; };
  const env = (t, d, a, r) => (t < a ? t / a : t < d ? 1 : Math.max(0, 1 - (t - d) / r) ** 2);
  /** Muchas sierras apenas desafinadas, abiertas a los costados. `brillo(t)` mueve el filtro. */
  const sierras = (b, p, d, m, v, { n = 5, des = 0.0065, a = 0.006, r = 0.12, brillo = () => 5000, ec = 0.2, golpe = 0 } = {}) => {
    const vs = Array.from({ length: n }, (_, i) => { const x = n > 1 ? (i / (n - 1)) * 2 - 1 : 0; return [sierra(hz(m) * (1 + x * des)), 0.5 - x * 0.42, 0.5 + x * 0.42]; }), fl = filtro(), fr = filtro(), g = v / Math.sqrt(n), D = d * C;
    pone(b, p, D + r, ec, (t) => { let l = 0, q = 0; for (const [s, i, j] of vs) { const y = s(); l += y * i; q += y * j; } const e = env(t, D, a, r) * g * (golpe ? 1 - golpe + golpe * Math.exp(-t / 0.09) : 1), fc = brillo(t); return [fl(l, fc)[0] * e, fr(q, fc)[0] * e]; });
  };
  const cuerda = (p, m, v = 0.1, d = 0.3) => sierras('armonia', p, d, m, v, { n: 3, des: 0.004, a: 0.004, r: 0.07, brillo: (t) => 900 + 2800 * Math.exp(-t / 0.06), ec: 0.32 });
  const metal = (p, d, m, v = 0.14) => sierras('armonia', p, d, m, v, { n: 4, des: 0.005, a: 0.018, r: 0.2, brillo: (t) => 260 + 2300 * lim(t / 0.05) * Math.exp(-t / 0.45), ec: 0.35 });
  const coro = (p, d, m, v = 0.06) => { const F = [filtro(), filtro(), filtro(), filtro()], s = [sierra(hz(m) * 0.996), sierra(hz(m) * 1.004), sierra(hz(m))]; pone('armonia', p, d * C + 0.35, 0.6, (t) => { const w = 1 + Math.sin(t * 34) * 0.004, x = s[0](w) + s[2](w), y = s[1](w) + s[2](w), e = env(t, d * C, 0.07, 0.35) * v * 0.42; return [(F[0](x, 720, 5)[1] + F[1](x, 1150, 6)[1] * 0.6) * e, (F[2](y, 740, 5)[1] + F[3](y, 1180, 6)[1] * 0.6) * e]; }); };
  /** Campanita con cuerpo: marca cada cosa que sale bien. */
  const brilla = (p, m, v = 0.12, seg = 0.9, x = 0) => { const f = hz(m); pone('extra', p, seg, 0.4, (t) => { const y = Math.sin(TAU * f * t + 1.6 * Math.exp(-t / 0.05) * Math.sin(TAU * f * 3.01 * t)) * Math.exp(-t / (seg * 0.24)) * v * lim(t / 0.002); return [y * (1 - x) * 0.7, y * (1 + x) * 0.7]; }); };
  const pulsa = (p, m, v = 0.09, x = 0, abre = 1) => { const s = sierra(hz(m)), s2 = sierra(hz(m) * 1.005), F = filtro(); pone('canto', p, 0.32, 0.35, (t) => { const y = F(s() + s2(), 300 + 4200 * abre * Math.exp(-t / 0.05), 1.4)[0] * Math.exp(-t / 0.085) * v; return [y * (1 - x), y * (1 + x)]; }); };
  /** La melodía: sierras anchas y, una octava abajo, algo de cuerpo. */
  const voz = (p, d, m, v = 0.15) => { sierras('canto', p, d * 0.94, m, v, { n: 7, des: 0.008, a: 0.008, r: 0.1, brillo: (t) => 2400 + 2600 * Math.exp(-t / 0.18), ec: 0.3 }); sierras('canto', p, d * 0.94, m - 12, v * 0.62, { n: 3, des: 0.005, r: 0.08, brillo: () => 2200, ec: 0.15 }); };
  /** Bajo gordo: dos sierras que se pelean, y un seno abajo que no se mueve. */
  const bajo = (p, d, m, v = 0.3, ronca = 1) => { const f = hz(m), a = sierra(f * 1.993), b = sierra(f * 2.012), F = filtro(), D = d * C; pone('bajo', p, D + 0.04, 0, (t) => { const e = env(t, D, 0.004, 0.04), w = F((a() + b()) * 0.5, 240 + 1100 * ronca * (0.35 + 0.65 * Math.abs(Math.sin(Math.PI * (t / (C * 0.75) + 0.2)))), 1.6)[0], s = Math.sin(TAU * f * t), g = Math.tanh(w * 2.1) * 0.42 * ronca; return [(s * 0.42 + g * 2.3) * e * v, (s * 0.42 + g * 2.3) * e * v]; }); };

  // ---------- batería ----------
  const bombo = (p, v = 1) => { bombos.push([p * C, v]); let f = 0; pone('bateria', p, 0.42, 0, (t) => { f += (47 + 170 * Math.exp(-t / 0.022)) / SR; const y = Math.tanh(Math.sin(TAU * f) * 1.9 * Math.exp(-t / 0.105)) * 0.5 * v + azar() * Math.exp(-t / 0.004) * 0.22 * v; return [y, y]; }); };
  const caja = (p, v = 1) => { const F = filtro(), G = filtro(); pone('bateria', p, 0.34, 0.16, (t) => { const r = azar(), n = F(r, 5200, 0.7)[0] - G(r, 900, 0.7)[0], c = Math.sin(TAU * (182 * t - 1.2 * Math.exp(-t / 0.02))) * Math.exp(-t / 0.07) * 0.5 + Math.sin(TAU * 335 * t) * Math.exp(-t / 0.035) * 0.22, y = Math.tanh((c + n * (Math.exp(-t / 0.055) * 0.62 + Math.exp(-t / 0.16) * 0.12)) * 1.7) * 0.5 * v; return [y, y]; }); };
  const palmas = (p, v = 1) => { const F = [filtro(), filtro()]; pone('bateria', p, 0.3, 0.4, (t) => { const e = [0, 0.011, 0.023].reduce((s, o) => s + (t > o ? Math.exp(-(t - o) / 0.007) : 0), 0) * 0.5 + (t > 0.023 ? Math.exp(-(t - 0.023) / 0.07) * 0.6 : 0); return F.map((f) => f(azar(), 1500, 1.3)[1] * e * 0.36 * v); }); };
  const platillo = (p, v = 1, abierto = false) => { const F = filtro(), G = filtro(), x = azar() * 0.25; pone('bateria', p, abierto ? 0.22 : 0.06, 0, (t) => { const y = G(F(azar(), 6800, 0.7)[2], 12500, 0.7)[0] * Math.exp(-t / (abierto ? 0.055 : 0.014)) * 0.2 * v; return [y * (1 - x), y * (1 + x)]; }); };
  const choque = (p, v = 1, seg = 1.7) => { const F = [filtro(), filtro()], q = [317, 431, 563, 787, 1021]; pone('bateria', p, seg, 0.25, (t) => { const m = q.reduce((s, f) => s + Math.sign(Math.sin(TAU * f * 5.1 * t)), 0) * 0.07, e = (Math.exp(-t / (seg * 0.2)) * 0.8 + Math.exp(-t / 0.03) * 0.5) * 0.2 * v; return F.map((f) => f(azar() + m, 4300, 0.7)[2] * e); }); };
  const parche = (p, v = 1, m = 0) => { const F = filtro(), k = 2 ** (m / 12); let f = 0; pone('bateria', p, 0.7, 0.45, (t) => { f += ((58 + 44 * Math.exp(-t / 0.05)) * k) / SR; const y = (Math.sin(TAU * f) * Math.exp(-t / 0.19) + Math.sin(TAU * f * 1.62) * Math.exp(-t / 0.07) * 0.4 + F(azar(), 1300, 0.7)[0] * Math.exp(-t / 0.018) * 1.1) * 0.34 * v; return [y, y]; }); };
  /** El golpe grande de los cortes: sub que baja, parche, platillo y bombo. */
  const golpazo = (p, v = 1) => { let f = 0; pone('extra', p, 1.5, 0.12, (t) => { f += (31 + 40 * Math.exp(-t / 0.16)) / SR; const y = Math.tanh(Math.sin(TAU * f) * 1.5) * Math.exp(-t / 0.38) * 0.19 * v; return [y, y]; }); parche(p, v); choque(p, v); bombo(p, v); };
  const sube = (a, b, v = 1) => { const F = [filtro(), filtro()], s = sierra(110), s2 = sierra(110.9), G = filtro(), D = (b - a) * C; pone('extra', a, D, 0.35, (t) => { const k = t / D, e = k * k * v, fc = 380 * 17 ** k, z = G(s(1 + 3 * k * k) + s2(1 + 3 * k * k), fc, 1)[0] * 0.07 * e; return F.map((f) => f(azar(), fc, 1.7)[1] * 0.17 * e + z); }); };
  const alReves = (b, d = 2, v = 1) => { const F = [filtro(), filtro()], D = d * C; pone('extra', b - d, D, 0.2, (t) => F.map((f) => f(azar(), 3600, 0.7)[2] * Math.exp((t - D) / (D * 0.26)) * 0.15 * v)); };
  /** Redoble que se va cerrando. */
  const redoble = (a, b, v = 1) => { for (let p = a; p < b - 0.01; ) { const k = (p - a) / (b - a); caja(p, (0.22 + 0.6 * k) * v); p += k < 0.5 ? 0.5 : 0.25; } };
  /** El ritmo quebrado: bombo, caja, y la caja fantasma en el medio. */
  const quiebra = (a, b, { llena = 1 } = {}) => { for (let p = a; p < b; p += 0.25) { const c = (p - a) % 4, i = Math.floor((p - a) / 4); if (c === 0 || c === 2.5 || (i % 2 && c === 1.75)) bombo(p, c ? 0.88 : 1); if (c === 1 || c === 3) { caja(p, 1); palmas(p, 0.5); } if (c === 1.75 || c === 2.25 || c === 3.75) caja(p, 0.17); if (c % 0.5 === 0) platillo(p, c % 1 ? 1 : 0.6, c % 1 === 0.5 && llena > 0.9); else platillo(p, 0.36); } };

  // ---------- armonía ----------
  const AC = { Dm: [38, 62, 65, 69, 74], Bb: [34, 58, 62, 65, 70], F: [41, 60, 65, 69, 72], C: [36, 60, 64, 67, 72], Gm: [43, 58, 62, 67, 70], A: [45, 61, 64, 69, 73], Em: [40, 59, 64, 67, 71], CM: [36, 60, 64, 67, 72], G: [43, 59, 62, 67, 71], D: [38, 62, 66, 69, 74], Bm: [35, 59, 62, 66, 71], B: [35, 59, 63, 66, 71], E: [40, 59, 64, 68, 71] };
  const pared = (p, d, k, v = 0.05, abre = 1) => AC[k].slice(1).forEach((m) => sierras('armonia', p, d * 0.97, m, v, { n: 7, des: 0.009, a: 0.006, r: 0.09, brillo: (t) => (700 + 3300 * Math.exp(-t / 0.35)) * abre + 500, ec: 0.25 }));
  const machaca = (a, b, k, v = 0.085) => { const base = AC[k][0] + 24, q = [0, 0, 0, 0, 7, 0, 12, 7]; for (let p = a, i = 0; p < b - 0.01; p += 0.5, i++) cuerda(p, (i % 8 === 2 ? AC[k][2] : base + q[i % 8]) , v * (i % 2 ? 0.75 : 1)); };
  const camina = (a, b, k, v = 0.3) => { const m = AC[k][0], r = [[0, 0.7], [0.75, 0.45], [1.5, 0.9], [2.5, 0.45], [3, 0.45], [3.5, 0.45]]; for (let p = a; p < b; p += 4) for (const [q, d] of r) if (p + q < b - 0.01) bajo(p + q, Math.min(d, b - p - q), m + (q === 3.5 ? 12 : 0), v); };
  const fanfarria = (p, d, k, v = 0.12) => { const [r, , , q5] = AC[k]; for (const m of [r + 12, r + 19, q5 - 0]) metal(p, d, m, v); };
  const canta = (a, notas, sube = 0, v) => { for (const [p, m, d] of notas) voz(a + p, d, m + sube, v); };
  const GANCHO = [[0, 74, 1], [1, 77, 0.5], [1.5, 76, 0.5], [2, 74, 0.5], [2.5, 81, 1.5], [4, 77, 1], [5, 74, 0.5], [5.5, 77, 0.5], [6, 82, 1], [7, 81, 1], [8, 81, 1.5], [9.5, 79, 0.5], [10, 77, 1], [11, 79, 0.5], [11.5, 81, 0.5], [12, 79, 1.5], [13.5, 76, 0.5], [14, 79, 0.5], [14.5, 81, 0.5], [15, 84, 1]];

  // ==================== el arreglo ====================
  // 1. «¿Estudiás anatomía?»: entra de un golpe, con cuerdas al galope y parches
  const z0 = en.lluvia, h = en.huesos, o = en.ojos, j = en.femur;
  golpazo(z0); fanfarria(z0, 3, 'Dm', 0.15); metal(z0, 4, 26, 0.16); machaca(z0, h, 'Dm'); golpazo(h, 0.8); fanfarria(h, 3, 'Bb', 0.13); machaca(h, o, 'Bb', 0.095);
  for (let p = z0; p < o; p += 0.5) { const c = (p - z0) % 4; if ([0, 1.5, 3].includes(c)) parche(p, 0.8, c === 3 ? 4 : 0); if (c === 1 || c === 3) palmas(p, 0.8); platillo(p, p % 1 ? 1 : 0.6); if (c === 0 || c === 2.5) bombo(p, 0.8); bajo(p, 0.4, p < h ? 38 : 34, 0.2, 0.5); }
  canta(z0, [[0, 74, 0.5], [1, 74, 0.3], [1.5, 77, 0.6], [2.5, 76, 0.4], [3, 74, 0.6], [4, 69, 0.6], [5, 72, 0.6]], 0, 0.1); canta(h, [[0, 74, 0.5], [1, 74, 0.3], [1.5, 77, 0.6], [2.5, 81, 0.4], [3, 82, 0.9]], 0, 0.11);
  // los ojos: se vacía y sube
  golpazo(o, 0.55); machaca(o, j, 'A', 0.075); for (let p = o; p < j; p++) { bombo(p, 0.6); bombo(p + 0.25, 0.4); } sube(o, j, 0.9); alReves(j, 3, 1); metal(o, 3.6, 33, 0.12);
  // 2. «¡Jugando!»: una nota por letra, y todo se junta
  golpazo(j); fanfarria(j, 1.2, 'Dm', 0.12); [62, 65, 69, 74, 77, 81, 86, 89, 93].forEach((m, i) => { const p = j + (0.25 + i * 0.075) / C; brilla(p, m, 0.13, 0.6, i / 5 - 0.8); pulsa(p, m - 12, 0.12); });
  const jj = j + 3; golpazo(jj, 0.8); pared(jj, 1.4, 'Dm', 0.05); sube(jj, jj + 2.5, 1.1); redoble(jj, jj + 2.5, 0.9);
  // 3. primera caída: reconocé, ubicá, aprendé
  const a = en.agarra, mal = en.mal, l1 = ['Dm', 'Bb', 'F', 'C']; golpazo(a, 1.1); golpazo(en.guarda, 0.8);
  for (let p = a, i = 0; p < mal; p += 4, i++) { const k = l1[i % 4], f = Math.min(p + 4, mal); pared(p, f - p, k, 0.062); camina(p, f, k); machaca(p, f, k, 0.05); if (i % 2 === 0) choque(p, 0.6); }
  quiebra(a, mal); canta(a, GANCHO); canta(a + 16, [[0, 86, 1.5], [1.5, 84, 0.5], [2, 81, 1], [3, 77, 1], [4, 82, 1.5], [5.5, 81, 0.5]]);
  [74, 77, 81, 84, 86].forEach((m, i) => { const p = pasa('agarra', 'agarrar')[i]; if (p) brilla(p, m, 0.11, 0.5); }); [77, 81, 84, 89].forEach((m, i) => { const p = pasa('guarda', 'encastrar')[i]; if (p) brilla(p, m, 0.11, 0.5); });
  ['sello1', 'sello2', 'sello3', 'sello4'].forEach((id, i) => { golpazo(en[id], 0.5); for (const p of pasa(id, 'sello')) { brilla(p, [86, 89, 91, 94][i], 0.14, 0.9); brilla(p, [81, 84, 86, 89][i], 0.1, 0.9); } });
  // 4. «¿Mal?»: el disco se frena (ver más abajo), un acorde feo, y a empezar de nuevo
  const falla = pasa('mal', 'error')[0] ?? mal + 2.25; pared(mal, falla - mal + 1, 'C', 0.044); camina(mal, falla + 1, 'C'); quiebra(mal, falla);
  const vuelve = en.indice;
  // 5. el cuaderno: la misma idea en grande y con aire, que crece hasta el quiz
  const q = en.indice, fi = en.ficha, qz = en.quiz, l2 = ['Bb', 'C', 'Dm', 'F', 'C']; golpazo(q, 1); choque(fi, 0.7); parche(fi, 0.8);
  for (let p = q, i = 0; p < qz; p += 4, i++) {
    const k = l2[i % 5], n = AC[k], x = (p - q) / (qz - q); for (const m of n.slice(1, 4)) coro(p, 4, m, 0.05); pared(p, 4, k, 0.026, 0.35 + x * 0.6); bajo(p, 3.7, n[0], 0.27, 0.25 + x * 0.6); if (i > 2) machaca(p, p + 4, k, 0.06);
    const ar = [n[1], n[3], n[4], n[2] + 12, n[3] + 12, n[2] + 12, n[4], n[3]]; for (let s = 0; s < 16; s++) pulsa(p + s * 0.25, ar[s % 8], 0.075 + (s % 4 ? 0 : 0.03), s % 2 ? 0.5 : -0.5, 0.4 + x * 0.7);
    bombo(p, 0.9); if (i) bombo(p + 2.5, 0.6); caja(p + 2, 0.75); palmas(p + 2, 0.9); for (let s = 0; s < 8; s++) platillo(p + s / 2, s % 2 ? 0.9 : 0.45);
  }
  canta(q, [[0, 74, 1.5], [1.5, 77, 0.5], [2, 82, 2], [4, 79, 1.5], [5.5, 81, 0.5], [6, 84, 2], [8, 81, 1.5], [9.5, 77, 0.5], [10, 86, 2], [12, 84, 1.5], [13.5, 81, 0.5], [14, 84, 2]], 0, 0.085);
  // el resaltador pasa por las fuentes
  const marca = fi + 2.15 / C; for (let i = 0; i < 10; i++) brilla(marca + i * 0.25, [77, 79, 81, 84, 86, 89, 91, 93, 96, 98][i], 0.075, 0.7, i % 2 ? 0.6 : -0.6);
  for (let p = qz - 8; p < qz; p++) bombo(p, 0.75); sube(qz - 6, qz - 0.5, 0.9); redoble(qz - 4, qz - 0.5, 0.75);
  // 6. el quiz: un reloj, una nota por letra tecleada, y el acierto
  const s1 = en.s1, bien = pasa('quiz', 'nota')[0] ?? qz + 3.75; golpazo(qz, 0.9); metal(qz, 3.2, 38, 0.15); metal(qz, 3.2, 45, 0.1);
  for (let p = qz; p < qz + 3.5; p += 0.5) { platillo(p, 1.2); bajo(p, 0.3, 38, 0.24, 0.5); brilla(p, p % 1 ? 86 : 91, 0.03, 0.12); if (p % 1 === 0) bombo(p, 0.6); }
  [74, 76, 77, 79, 81, 82, 85].forEach((m, i) => pulsa(qz + (0.25 + i * 0.075) / C, m, 0.13)); for (const [i, m] of [71, 78, 83, 87, 90, 95].entries()) brilla(bien + i * 0.125, m, 0.12, 1.1, i / 3 - 0.8);
  golpazo(qz + 4, 0.8); pared(qz + 4, 3.4, 'B', 0.042, 0.9); machaca(qz + 4, s1 - 0.5, 'B', 0.08); bajo(qz + 4, 3.3, 35, 0.27, 0.8); sube(qz + 4, s1 - 0.5, 1.2); redoble(qz + 4, s1 - 0.5, 1); for (let p = qz + 4; p < s1 - 0.5; p++) bombo(p, 0.8);
  // 7. segunda caída, un tono más arriba: un golpe y un acorde por sala
  const salas = [['s1', 'Em', [[0, 88, 1], [1, 83, 0.5], [1.5, 79, 0.5], [2, 83, 1]]], ['s2', 'CM', [[0, 84, 1], [1, 79, 0.5], [1.5, 84, 0.5], [2, 88, 1]]], ['s3', 'G', [[0, 86, 1], [1, 83, 0.5], [1.5, 79, 0.5], [2, 86, 1]]], ['s4', 'D', [[0, 90, 1], [1, 86, 0.5], [1.5, 81, 0.5], [2, 90, 1]]]];
  for (const [id, k, m] of salas) { const p = en[id]; golpazo(p, 1); pared(p, 3, k, 0.056); fanfarria(p, 1.3, k, 0.1); machaca(p, p + 3, k, 0.055); for (const [x, d] of [[0, 0.7], [0.75, 0.45], [1.5, 0.45], [2, 0.45], [2.5, 0.45]]) bajo(p + x, d, AC[k][0], 0.3); canta(p, m, 0, 0.14); for (const x of [1.5]) bombo(p + x, 0.9); for (const x of [1, 2.5]) { caja(p + x, 1); palmas(p + x, 0.5); } caja(p + 1.75, 0.2); for (let x = 0; x < 3; x += 0.25) platillo(p + x, x % 0.5 ? 0.4 : 1, x % 1 === 0.5); }
  const s5 = en.s5, ca = en.carro, or = en.ordena, li = en.listo;
  golpazo(s5, 1.1); pared(s5, 4, 'Em', 0.046); fanfarria(s5, 2, 'Em', 0.11); camina(s5, ca, 'Em'); quiebra(s5, ca); machaca(s5, ca, 'Em', 0.055); canta(s5, [[0, 91, 1.5], [1.5, 90, 0.5], [2, 88, 1], [3, 83, 1]], 0, 0.14);
  golpazo(ca, 0.8); pared(ca, 2, 'CM', 0.046); pared(ca + 2, 1.5, 'D', 0.046); camina(ca, ca + 2, 'CM'); camina(ca + 2, or - 0.5, 'D'); quiebra(ca, ca + 2); redoble(ca + 2, or - 0.5, 1.1); sube(ca, or - 0.5, 1.1); canta(ca, [[0, 84, 0.5], [0.5, 86, 0.5], [1, 88, 0.5], [1.5, 91, 0.5], [2, 90, 0.5], [2.5, 91, 0.5], [3, 93, 0.5]], 0, 0.14);
  // 8. todo a su lugar: coro, metales y melodía juntos; el último cajón corta de golpe
  for (const [x, d, k, m] of [[0, 2, 'CM', [[0, 91, 1], [1, 88, 1]]], [2, 2, 'D', [[0, 90, 1], [1, 93, 1]]], [4, 2, 'Em', [[0, 95, 1.5], [1.5, 91, 0.5]]], [6, 2, 'G', [[0, 95, 1], [1, 98, 1]]], [8, 2, 'D', [[0, 98, 0.5], [0.5, 97, 0.5], [1, 98, 0.75]]]]) { const p = or + x; golpazo(p, x % 4 ? 0.7 : 1.1); pared(p, d, k, 0.043); fanfarria(p, d * 0.9, k, 0.12); for (const n of AC[k].slice(1, 4)) coro(p, d, n + 12, 0.05); canta(p, m, -12, 0.17); canta(p, m, 0, 0.075); machaca(p, p + d, k, 0.06); for (const y of [0, 0.75, 1.5]) bajo(p + y, 0.45, AC[k][0], 0.3); }
  quiebra(or, or + 8); redoble(or + 8, li - 0.25, 1.1); sube(or + 6, li, 0.9); pasa('ordena', 'sello').forEach((p, i) => brilla(p, [83, 86, 88, 91, 95, 98, 100, 103][i % 8], 0.09, 0.6, i % 2 ? 0.5 : -0.5));
  golpazo(li, 1.2); pared(li, 0.5, 'Em', 0.05); fanfarria(li, 1, 'Em', 0.15); for (const n of [64, 71, 76]) coro(li, 1, n, 0.06);
  // 9. silencio… y se cae un fémur
  for (const p of pasa('listo', 'soltarMesa')) { parche(p, 0.7, 5); parche(p + 0.5, 0.25, 7); } const ci = en.cierre; alReves(ci, 2.5, 1.3); sube(ci - 2, ci, 0.7);
  // 10. el logo: sube, sube y termina en mayor
  for (const [x, d, k, m] of [[0, 2, 'CM', [[0, 88, 0.5], [0.5, 91, 0.5], [1, 96, 1]]], [2, 2, 'D', [[0, 90, 0.5], [0.5, 93, 0.5], [1, 98, 1]]], [4, 4, 'E', [[0, 95, 0.5], [0.5, 92, 0.5], [1, 95, 0.5], [1.5, 100, 2.5]]]]) { const p = ci + x; golpazo(p, 1.1); pared(p, d, k, 0.043); fanfarria(p, d * 0.8, k, 0.13); for (const n of AC[k].slice(1, 4)) coro(p, d, n + 12, 0.05); canta(p, m, -12, 0.17); canta(p, m, 0, 0.07); machaca(p, p + d, k, 0.06); camina(p, p + d, k); }
  quiebra(ci, ci + 7); redoble(ci + 7, ci + 8, 1); [76, 80, 83, 88, 92, 95, 100].forEach((m, i) => brilla(ci + 4 + i * 0.25, m, 0.09, 1.2, i / 4 - 0.8));
  golpazo(ci + 8, 1.2); pared(ci + 8, 1.2, 'E', 0.05); fanfarria(ci + 8, 1.4, 'E', 0.14); bajo(ci + 8, 1.6, 28 + 12, 0.3, 0.6); voz(ci + 8, 1.2, 88, 0.12); for (const m of [88, 92, 95, 100]) brilla(ci + 8, m, 0.08, 1.6);

  // ---------- el disco que se frena en «¿Mal?» ----------
  {
    const i0 = Math.round((falla - 1) * C * SR), i1 = Math.round(falla * C * SR), i2 = Math.round(vuelve * C * SR), ap = Math.round(0.03 * SR);
    for (const b of [...Object.values(B), eco]) for (const c of b) { const x = c.slice(i0, i1 + 1); let r = 0; for (let i = 0; i < i1 - i0; i++) { const k = i / (i1 - i0), u = Math.floor(r); c[i0 + i] = (x[u] + (x[u + 1] - x[u]) * (r - u)) * lim((1 - k) * 5); r += 1 - k; } for (let i = i1; i < i2 - ap; i++) c[i] = 0; }
    parche(falla, 1.1); for (const m of [38, 44, 50]) metal(falla, 0.7, m, 0.13); for (const [x, m] of [[1.25, 7], [1.75, 5], [2.25, 2], [2.75, 0], [3, 7], [3.25, 4]]) if (falla + x < vuelve - 0.2) parche(falla + x, 0.75, m); redoble(vuelve - 1.5, vuelve - 0.25, 0.8); sube(falla + 0.75, vuelve, 0.9); alReves(vuelve, 1.5, 1);
  }

  // ---------- mezcla ----------
  // el volumen de cada tramo: las caídas pegan porque lo de antes es más chico
  const tramo = [[z0, 1], [o - 0.1, 1], [o, 0.75], [j, 0.95], [a - 0.05, 0.85], [a, 1.06], [mal, 1.06], [vuelve - 0.05, 0.9], [vuelve, 0.62], [fi, 0.66], [qz - 6, 0.82], [qz, 0.9], [s1 - 0.05, 0.86], [s1, 1.06], [or - 0.05, 1], [or, 1.08], [dur / C + 1, 1.08]], nivel = (p) => { const i = tramo.findLastIndex(([x]) => x <= p + 1e-9), [x, v] = tramo[Math.max(0, i)], [x2, v2] = tramo[Math.min(tramo.length - 1, i + 1)]; return x2 > x ? v + ((v2 - v) * (p - x)) / (x2 - x) : v; };
  // cada bombo empuja a los demás para abajo: es lo que hace que «respire» con el ritmo
  const hunde = new Float32Array(N).fill(1); for (const [t, v] of bombos) { const i0 = Math.round(t * SR); if (i0 >= falla * C * SR && i0 < vuelve * C * SR) continue; for (let i = 0; i < 0.26 * SR && i0 + i < N; i++) { const g = 1 - 0.62 * Math.min(1, v) * Math.exp(-i / SR / 0.075); if (g < hunde[i0 + i]) hunde[i0 + i] = g; } }
  const V = { bateria: 0.98, bajo: 0.7, armonia: 1.75, canto: 1.75, extra: 1.05 };
  if (solo) for (const k in V) if (k !== solo) V[k] = 0; // para medir una sola parte
  const sala = solo ? bus() : reverbera(eco, N), sale = bus();
  for (const c of [0, 1]) { const grave = filtro(), medio = filtro(), aire = filtro(); let nv = 1; for (let i = 0; i < N; i++) { const h1 = hunde[i], n = i % 64 ? nv : (nv = nivel(i / SR / C)), x = B.bateria[c][i] * V.bateria + B.extra[c][i] * V.extra + (B.bajo[c][i] * V.bajo + B.armonia[c][i] * V.armonia + B.canto[c][i] * V.canto) * h1 + sala[c][i] * 0.5 * (0.45 + 0.55 * h1), y = grave(x * n, 34, 0.7)[2]; sale[c][i] = Math.tanh((y - medio(y, 3300, 1)[1] * 0.04 + aire(y, 6000, 0.7)[2] * 0.2) * 0.92); } }
  return sale;
}

/** Reverberación de sala grande: ocho ecos realimentados por canal y cuatro que los desparraman. */
function reverbera([L, R], N) {
  const P = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116], T = [225, 556, 441, 341], e = SR / 44100;
  return [L, R].map((x, c) => {
    const s = new Float32Array(N), pre = Math.round(0.018 * SR); let hp = 0;
    const pb = P.map((n) => [new Float32Array(Math.round((n + c * 23) * e * 1.25)), 0, 0]), ab = T.map((n) => [new Float32Array(Math.round((n + c * 23) * e)), 0]);
    for (let i = 0; i < N; i++) {
      const u = i >= pre ? x[i - pre] : 0; hp += (u - hp) * 0.035; const v = (u - hp) * 0.06; let y = 0;
      for (const p of pb) { const o = p[0][p[1]]; p[2] = o * 0.68 + p[2] * 0.32; p[0][p[1]] = v + p[2] * 0.83; if (++p[1] === p[0].length) p[1] = 0; y += o; }
      for (const p of ab) { const o = p[0][p[1]]; p[0][p[1]] = y + o * 0.5; y = o - y; if (++p[1] === p[0].length) p[1] = 0; }
      s[i] = y;
    }
    return s;
  });
}
