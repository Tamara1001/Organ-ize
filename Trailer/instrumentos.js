// Los instrumentos de la música de los trailers, sintetizados nota por nota: cuerdas, metales, coro, bajo y batería. Los usan epica.js y movida.js.
export const SR = 48000, TAU = Math.PI * 2, hz = (m) => 440 * 2 ** ((m - 69) / 12), lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));


/** Deja todo listo para un video: los instrumentos, los pulsos en los que empieza cada escena (`en`) y la mezcla final. */
export function instrumentos({ escenas, dur, bpm, solo }) {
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

  // ---------- mezcla ----------
  /** `tramo`: el volumen a lo largo del tema, [[pulso, volumen], ...]. `salta`: dónde el bombo no empuja a los demás. */
  const mezclar = (tramo, salta) => {
    const nivel = (p) => { const i = tramo.findLastIndex(([x]) => x <= p + 1e-9), [x, v] = tramo[Math.max(0, i)], [x2, v2] = tramo[Math.min(tramo.length - 1, i + 1)]; return x2 > x ? v + ((v2 - v) * (p - x)) / (x2 - x) : v; };
  // cada bombo empuja a los demás para abajo: es lo que hace que «respire» con el ritmo
  const hunde = new Float32Array(N).fill(1); for (const [t, v] of bombos) { const i0 = Math.round(t * SR); if (salta && i0 >= salta[0] * C * SR && i0 < salta[1] * C * SR) continue; for (let i = 0; i < 0.26 * SR && i0 + i < N; i++) { const g = 1 - 0.62 * Math.min(1, v) * Math.exp(-i / SR / 0.075); if (g < hunde[i0 + i]) hunde[i0 + i] = g; } }
  const V = { bateria: 0.98, bajo: 0.7, armonia: 1.75, canto: 1.75, extra: 1.05 };
  if (solo) for (const k in V) if (k !== solo) V[k] = 0; // para medir una sola parte
  const sala = solo ? bus() : reverbera(eco, N), sale = bus();
  for (const c of [0, 1]) { const grave = filtro(), medio = filtro(), aire = filtro(); let nv = 1; for (let i = 0; i < N; i++) { const h1 = hunde[i], n = i % 64 ? nv : (nv = nivel(i / SR / C)), x = B.bateria[c][i] * V.bateria + B.extra[c][i] * V.extra + (B.bajo[c][i] * V.bajo + B.armonia[c][i] * V.armonia + B.canto[c][i] * V.canto) * h1 + sala[c][i] * 0.5 * (0.45 + 0.55 * h1), y = grave(x * n, 34, 0.7)[2]; sale[c][i] = Math.tanh((y - medio(y, 3300, 1)[1] * 0.04 + aire(y, 6000, 0.7)[2] * 0.2) * 0.92); } }
  return sale;
  };
  return { N, C, B, eco, en, pasa, hz, pone, filtro, sierra, env, sierras, cuerda, metal, coro, brilla, pulsa, voz, bajo, bombo, caja, palmas, platillo, choque, parche, golpazo, sube, alReves, redoble, quiebra, AC, pared, machaca, camina, fanfarria, canta, mezclar };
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
