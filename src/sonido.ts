import type { IdSala, SonidoDeposito } from './caminar/tipos';

export type Material = 'hueso' | 'organo';

interface Ruedas { salida: GainNode; filtro: BiquadFilterNode; lfo: OscillatorNode; fuentes: AudioScheduledSourceNode[] }
/** Fondo de una sala: lo continuo y, aparte, los ruiditos sueltos (`tic` y `evento` son la hora del próximo). */
interface Fondo { sala: IdSala; salida: GainNode; fuentes: AudioScheduledSourceNode[]; planificador: number; tic: number; par: boolean; evento: number }

// Módulo de audio sintetizado para juego cozy de maquetas anatómicas de madera.
export class Sonido implements SonidoDeposito {
  private ctx: AudioContext | null = null;
  private busFx: GainNode | null = null;
  private busMus: GainNode | null = null;
  private ruidoBuf: AudioBuffer | null = null;

  private _volFx = 0.8;
  private _volMus = 0.45;
  private iniciado = false;

  // Música
  private planificador: number | null = null;
  private musOn = false;
  private siguienteNota = 0;
  private pasoGlobal = 0;

  private readonly corchea = 60 / 72 / 2;

  get volumenEfectos(): number {
    return this._volFx;
  }
  set volumenEfectos(v: number) {
    this._volFx = Math.max(0, Math.min(1, v));
    if (this.busFx && this.ctx) {
      this.busFx.gain.setTargetAtTime(this._volFx, this.ctx.currentTime, 0.02);
    }
  }

  get volumenMusica(): number {
    return this._volMus;
  }
  set volumenMusica(v: number) {
    this._volMus = Math.max(0, Math.min(1, v));
    if (this.busMus && this.ctx && this.musOn) {
      this.busMus.gain.setTargetAtTime(this._volMus, this.ctx.currentTime, 0.05);
    }
  }

  // Crea o reanuda el contexto tras un gesto. Idempotente.
  iniciar(): void {
    if (this.iniciado && this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctor = (globalThis as unknown as { AudioContext: typeof AudioContext }).AudioContext;
      this.ctx = new Ctor();
    } catch {
      return;
    }
    const ctx = this.ctx;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 24;
    comp.ratio.value = 4;
    comp.attack.value = 0.01;
    comp.release.value = 0.25;
    comp.connect(ctx.destination);

    const master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(comp);

    // Reverb corta por convolución con impulso generado.
    const conv = ctx.createConvolver();
    conv.buffer = this.crearImpulso(0.9);
    const reverbMix = ctx.createGain();
    reverbMix.gain.value = 0.14;
    const dry = ctx.createGain();
    dry.gain.value = 1;
    const busFx = ctx.createGain();
    busFx.gain.value = this._volFx;
    busFx.connect(dry);
    dry.connect(master);
    busFx.connect(conv);
    conv.connect(reverbMix);
    reverbMix.connect(master);

    const busMus = ctx.createGain();
    busMus.gain.value = 0;
    const musFiltro = ctx.createBiquadFilter();
    musFiltro.type = 'lowpass';
    musFiltro.frequency.value = 2600;
    const eco = ctx.createDelay(0.5);
    eco.delayTime.value = 0.28;
    const ecoGan = ctx.createGain();
    ecoGan.gain.value = 0.18;
    busMus.connect(musFiltro);
    musFiltro.connect(master);
    musFiltro.connect(eco);
    eco.connect(ecoGan);
    ecoGan.connect(master);

    this.busFx = busFx;
    this.busMus = busMus;
    this.ruidoBuf = this.crearRuido(2);
    this.iniciado = true;
    if (ctx.state === 'suspended') void ctx.resume();
  }

  private crearImpulso(seg: number): AudioBuffer {
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const n = Math.floor(sr * seg);
    const buf = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < n; i++) {
        const t = i / n;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2);
      }
    }
    return buf;
  }

  private crearRuido(seg: number): AudioBuffer {
    const ctx = this.ctx!;
    const sr = ctx.sampleRate;
    const n = Math.floor(sr * seg);
    const buf = ctx.createBuffer(1, n, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  private get listo(): boolean {
    return this.iniciado && !!this.ctx && this.ctx.state === 'running';
  }

  private varPitch(): number {
    return 1 + (Math.random() * 0.08 - 0.04);
  }

  private fuenteRuido(): AudioBufferSourceNode {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.ruidoBuf;
    src.loop = true;
    return src;
  }

  private env(
    g: GainNode,
    t0: number,
    ataque: number,
    pico: number,
    caida: number,
  ): void {
    g.gain.cancelScheduledValues(t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t0 + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + ataque + caida);
  }

  // ---- Efectos ----

  hover(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 1400 * this.varPitch();
    const g = ctx.createGain();
    this.env(g, t, 0.003, 0.06, 0.03);
    osc.connect(g);
    g.connect(this.busFx!);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  agarrar(m: Material): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    if (m === 'hueso') {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 2200 * this.varPitch();
      const g = ctx.createGain();
      this.env(g, t, 0.002, 0.22, 0.06);
      const f = ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 1200;
      osc.connect(f);
      f.connect(g);
      g.connect(this.busFx!);
      osc.start(t);
      osc.stop(t + 0.12);
    } else {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const f0 = 260;
      osc.frequency.setValueAtTime(f0 * this.varPitch(), t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.09);
      const g = ctx.createGain();
      this.env(g, t, 0.004, 0.28, 0.11);
      osc.connect(g);
      g.connect(this.busFx!);
      osc.start(t);
      osc.stop(t + 0.18);
    }
  }

  soltarMesa(m: Material, fuerza: number): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const f = Math.max(0.1, Math.min(1, fuerza));
    if (m === 'hueso') {
      // Click seco
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 1800 * this.varPitch();
      const g = ctx.createGain();
      this.env(g, t, 0.001, 0.15 * f, 0.03);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1500;
      osc.connect(hp);
      hp.connect(g);
      g.connect(this.busFx!);
      osc.start(t);
      osc.stop(t + 0.06);

      // Dos resonancias de madera
      for (let i = 0; i < 2; i++) {
        const o2 = ctx.createOscillator();
        o2.type = 'sine';
        const freqs = [320, 520];
        o2.frequency.value = freqs[i] * this.varPitch();
        const g2 = ctx.createGain();
        this.env(g2, t + i * 0.006, 0.004, 0.32 * f, 0.09 + i * 0.02);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = o2.frequency.value;
        bp.Q.value = 6;
        o2.connect(bp);
        bp.connect(g2);
        g2.connect(this.busFx!);
        o2.start(t + i * 0.006);
        o2.stop(t + 0.2 + i * 0.02);
      }
    } else {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180 * this.varPitch(), t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.12);
      const g = ctx.createGain();
      this.env(g, t, 0.005, 0.35 * f, 0.14);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 600;
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.busFx!);
      osc.start(t);
      osc.stop(t + 0.22);
    }
  }

  encastrar(m: Material): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;

    // Click
    const click = ctx.createOscillator();
    click.type = 'square';
    click.frequency.value = (m === 'hueso' ? 1600 : 1100) * this.varPitch();
    const gc = ctx.createGain();
    this.env(gc, t, 0.001, 0.2, 0.03);
    click.connect(gc);
    gc.connect(this.busFx!);
    click.start(t);
    click.stop(t + 0.06);

    // Cuerpo de madera grave
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(240 * this.varPitch(), t);
    body.frequency.exponentialRampToValueAtTime(180, t + 0.1);
    const gb = ctx.createGain();
    this.env(gb, t, 0.004, 0.3, 0.12);
    body.connect(gb);
    gb.connect(this.busFx!);
    body.start(t);
    body.stop(t + 0.2);

    // Chispa tonal
    const chispa = ctx.createOscillator();
    chispa.type = 'sine';
    chispa.frequency.value = (m === 'hueso' ? 2600 : 2100) * this.varPitch();
    const gch = ctx.createGain();
    this.env(gch, t + 0.01, 0.002, 0.15, 0.08);
    chispa.connect(gch);
    gch.connect(this.busFx!);
    chispa.start(t + 0.01);
    chispa.stop(t + 0.12);
  }

  girar(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const src = this.fuenteRuido();
    src.playbackRate.value = this.varPitch();
    const g = ctx.createGain();
    this.env(g, t, 0.02, 0.12, 0.14);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 1.5;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.busFx!);
    src.start(t);
    src.stop(t + 0.2);
  }

  cajonDesliza(abre: boolean): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const dur = 0.35;
    const src = this.fuenteRuido();
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.5;
    const f0 = abre ? 500 : 900;
    const f1 = abre ? 1400 : 500;
    bp.frequency.setValueAtTime(f0 * this.varPitch(), t);
    bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.busFx!);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  cajonCierra(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;

    // THUNK
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110 * this.varPitch(), t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
    const g = ctx.createGain();
    this.env(g, t, 0.005, 0.45, 0.4);
    osc.connect(g);
    g.connect(this.busFx!);
    osc.start(t);
    osc.stop(t + 0.5);

    // Golpe de madera
    const mad = ctx.createOscillator();
    mad.type = 'triangle';
    mad.frequency.value = 420 * this.varPitch();
    const gm = ctx.createGain();
    this.env(gm, t, 0.002, 0.25, 0.08);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 420;
    bp.Q.value = 5;
    mad.connect(bp);
    bp.connect(gm);
    gm.connect(this.busFx!);
    mad.start(t);
    mad.stop(t + 0.14);

    // Tintineo metálico
    const tin = ctx.createOscillator();
    tin.type = 'sine';
    tin.frequency.value = 4200 * this.varPitch();
    const gt = ctx.createGain();
    this.env(gt, t + 0.005, 0.002, 0.08, 0.06);
    tin.connect(gt);
    gt.connect(this.busFx!);
    tin.start(t + 0.005);
    tin.stop(t + 0.1);
  }

  // Escala pentatónica mayor de Do.
  private static readonly pentatonica = [0, 2, 4, 7, 9];
  private static readonly raiz = 261.63;

  private freqPaso(paso: number): number {
    if (paso > 11) paso = 7 + ((paso - 12) % 5); // en una racha larga repite la octava de arriba en vez de seguir subiendo
    const oct = Math.floor(paso / 5);
    const idx = paso % 5;
    const semi = Sonido.pentatonica[idx] + 12 * oct;
    return Sonido.raiz * Math.pow(2, semi / 12);
  }

  nota(paso: number): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const f = this.freqPaso(paso);
    this.marimba(f, t, 0.35, 0.5);
  }

  private marimba(freq: number, t: number, vol: number, dur: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    this.env(g, t, 0.006, vol, dur);

    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq * 4;
    const g2 = ctx.createGain();
    this.env(g2, t, 0.005, vol * 0.25, dur * 0.6);

    osc.connect(g);
    o2.connect(g2);
    g.connect(this.busFx!);
    g2.connect(this.busFx!);
    osc.start(t);
    o2.start(t);
    osc.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  error(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    this.marimba(311.13 * this.varPitch(), t, 0.22, 0.5);
    this.marimba(277.18 * this.varPitch(), t + 0.18, 0.2, 0.55);
  }

  sello(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 * this.varPitch(), t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.1);
    const g = ctx.createGain();
    this.env(g, t, 0.003, 0.32, 0.1);
    osc.connect(g);
    g.connect(this.busFx!);
    osc.start(t);
    osc.stop(t + 0.15);

    const src = this.fuenteRuido();
    const gn = ctx.createGain();
    this.env(gn, t, 0.002, 0.14, 0.06);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2500;
    src.connect(lp);
    lp.connect(gn);
    gn.connect(this.busFx!);
    src.start(t);
    src.stop(t + 0.1);
  }

  papel(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t0 = t + i * 0.09 + Math.random() * 0.02;
      const dur = 0.06 + Math.random() * 0.05;
      const src = this.fuenteRuido();
      src.playbackRate.value = this.varPitch();
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.12 + Math.random() * 0.06, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2500;
      src.connect(hp);
      hp.connect(g);
      g.connect(this.busFx!);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }
  }

  pista(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const f1 = 1046.5;
    const f2 = 1318.5;
    this.campanita(f1, t, 0.18);
    this.campanita(f2, t + 0.16, 0.18);
  }

  private campanita(f: number, t: number, vol: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    const g = ctx.createGain();
    this.env(g, t, 0.003, vol, 0.4);
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f * 2.01;
    const g2 = ctx.createGain();
    this.env(g2, t, 0.002, vol * 0.3, 0.3);
    osc.connect(g);
    o2.connect(g2);
    g.connect(this.busFx!);
    g2.connect(this.busFx!);
    osc.start(t);
    o2.start(t);
    osc.stop(t + 0.5);
    o2.stop(t + 0.5);
  }

  victoria(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    // Arpegio mayor Do: C E G C E G
    const notas = [261.63, 329.63, 392.0, 523.25, 659.26, 783.99];
    for (let i = 0; i < notas.length; i++) {
      this.marimba(notas[i], t + i * 0.11, 0.22, 0.5);
    }
    // Acorde final cálido
    const acorde = [261.63, 329.63, 392.0, 523.25];
    const tAc = t + 6 * 0.11 + 0.15;
    for (const f of acorde) {
      this.marimba(f, tAc, 0.12, 1.2);
    }
  }

  cotillon(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const n = 6 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const t0 = t + Math.random() * 0.3;
      const src = this.fuenteRuido();
      src.playbackRate.value = this.varPitch() * 1.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.2, t0 + 0.001);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.015);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;
      src.connect(hp);
      hp.connect(g);
      g.connect(this.busFx!);
      src.start(t0);
      src.stop(t0 + 0.03);
    }
  }

  maullido(): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const dur = 0.45;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(500, t);
    osc.frequency.linearRampToValueAtTime(750, t + dur * 0.45);
    osc.frequency.linearRampToValueAtTime(450, t + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.12, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    // Dos filtros formantes
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = 800;
    f1.Q.value = 8;
    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.value = 1200;
    f2.Q.value = 10;

    const mezcla = ctx.createGain();
    mezcla.gain.value = 1;

    osc.connect(f1);
    osc.connect(f2);
    f1.connect(mezcla);
    f2.connect(mezcla);
    mezcla.connect(g);
    g.connect(this.busFx!);

    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // ---- Música generativa ----

  private static readonly acordes: number[][] = [
    [41, 57, 60, 64, 67], [40, 55, 59, 62, 66], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62],
    [45, 55, 60, 64, 71], [38, 53, 57, 60, 64], [43, 53, 57, 60, 64], [36, 52, 55, 59, 64],
  ];

  musica(encendida: boolean): void {
    if (!this.ctx || !this.busMus || encendida === this.musOn) return;
    this.musOn = encendida;
    const t = this.ctx.currentTime;
    this.busMus.gain.cancelScheduledValues(t);
    this.busMus.gain.setTargetAtTime(encendida ? this._volMus : 0, t, 0.5);
    if (this.planificador !== null) clearInterval(this.planificador);
    if (encendida) {
      this.siguienteNota = t + 0.15;
      this.planificador = window.setInterval(() => this.planificar(), 100);
    } else {
      this.planificador = window.setInterval(() => {
        if (this.planificador !== null) clearInterval(this.planificador);
        this.planificador = null;
      }, 1600);
    }
  }

  private planificar(): void {
    const ctx = this.ctx!;
    if (ctx.state !== 'running') return;
    // si la pestaña estuvo oculta, saltar al presente
    if (this.siguienteNota < ctx.currentTime - 0.2) this.siguienteNota = ctx.currentTime + 0.05;
    while (this.siguienteNota < ctx.currentTime + 0.3) {
      this.compas(this.pasoGlobal++, this.siguienteNota);
      this.siguienteNota += this.corchea;
    }
  }

  private compas(paso: number, t0: number): void {
    const c = paso % 8;
    const acorde = Sonido.acordes[Math.floor(paso / 8) % 8];
    const t = t0 + (c % 2 ? this.corchea * 0.14 : 0); // swing
    const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
    if (c === 0 || (c === 5 && Math.random() < 0.55)) {
      acorde.slice(1).forEach((m, i) => this.tono(hz(m), t + i * 0.022 + Math.random() * 0.012, c === 0 ? 0.075 : 0.045, c === 0 ? 2.6 : 1.2, true));
    }
    if (c === 0 || c === 4) this.tono(hz(acorde[0]), t, 0.17, 1.1, false);
    if (Math.random() < (c % 2 ? 0.22 : 0.34) && Math.floor(paso / 16) % 4 !== 3) {
      this.tono(hz(acorde[1 + Math.floor(Math.random() * 4)] + 12), t + Math.random() * 0.015, 0.06, 0.7, true);
    }
    if (c === 0 || c === 4) {
      const o = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      o.frequency.setValueAtTime(95, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      this.env(g, t, 0.004, 0.2, 0.16);
      o.connect(g).connect(this.busMus!);
      o.start(t);
      o.stop(t + 0.25);
    }
    if (c === 2 || c === 6) this.escobilla(t, 0.035, 0.13, 1800);
    else this.escobilla(t, 0.01, 0.035, 6000);
  }

  private tono(f: number, t: number, vol: number, dur: number, brillo: boolean): void {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    this.env(g, t, 0.01, vol, dur);
    g.connect(this.busMus!);
    for (const [mult, peso] of brillo ? [[1, 1], [2, 0.22], [4, 0.07]] : [[1, 1]]) {
      const o = ctx.createOscillator();
      const go = ctx.createGain();
      o.frequency.value = f * mult;
      o.detune.value = Math.random() * 8 - 4;
      go.gain.value = peso;
      o.connect(go).connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }

  private escobilla(t: number, vol: number, dur: number, corte: number): void {
    const src = this.fuenteRuido();
    const f = this.ctx!.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = corte;
    const g = this.ctx!.createGain();
    this.env(g, t, 0.008, vol, dur);
    src.connect(f).connect(g).connect(this.busMus!);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  // ---- Depósito (primera persona) ----

  private pie = 0;
  private carro: Ruedas | null = null;
  private fondo: Fondo | null = null;
  private salaPedida: IdSala | null = null;

  /** Ráfaga de ruido filtrado, con el filtro barriendo de f0 a f1. */
  private soplo(t: number, dur: number, vol: number, tipo: BiquadFilterType, f0: number, f1 = f0, q = 1, ataque = 0.006, a = this.busFx!): void {
    const src = this.fuenteRuido();
    const f = this.ctx!.createBiquadFilter();
    f.type = tipo;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = this.ctx!.createGain();
    g.gain.value = 0;
    this.env(g, t, ataque, vol, Math.max(0.01, dur - ataque));
    src.connect(f).connect(g).connect(a);
    src.start(t, Math.random() * 1.4);
    src.stop(t + dur + 0.02);
  }

  /** Tono corto que se desliza de f0 a f1. */
  private golpe(t: number, f0: number, f1: number, vol: number, dur: number, onda: OscillatorType = 'sine', a = this.busFx!): void {
    const o = this.ctx!.createOscillator();
    o.type = onda;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = this.ctx!.createGain();
    g.gain.value = 0;
    this.env(g, t, 0.004, vol, dur);
    o.connect(g).connect(a);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  paso(piso: 'madera' | 'baldosa', corriendo: boolean): void {
    this.ambienteAlDia();
    if (!this.listo) return;
    const t = this.ctx!.currentTime + 0.001;
    this.pie ^= 1;
    const v = (0.85 + Math.random() * 0.3) * (corriendo ? 1.3 : 1);
    const p = (this.pie ? 1 : 0.92) * (0.93 + Math.random() * 0.14);
    if (piso === 'madera') {
      this.golpe(t, 135 * p, 72 * p, 0.085 * v, 0.09);
      this.soplo(t, 0.07, 0.11 * v, 'bandpass', 560 * p, 380 * p, 1.3);
      if (Math.random() < 0.06) this.golpe(t + 0.03, 310 * p, 385 * p, 0.012, 0.17, 'triangle'); // tabla que cruje
    } else {
      this.soplo(t, 0.045, 0.085 * v, 'bandpass', 2100 * p, 1600 * p, 1.6, 0.002);
      this.golpe(t, 98 * p, 62, 0.055 * v, 0.06);
      this.soplo(t + 0.05, 0.03, 0.018 * v, 'highpass', 3200 * p); // la punta del pie
    }
  }

  private armarRuedas(): Ruedas {
    const ctx = this.ctx!;
    const salida = ctx.createGain();
    salida.gain.value = 0;
    salida.connect(this.busFx!);

    // Rodado: ruido grave.
    const ruido = this.fuenteRuido();
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 260;
    const grave = ctx.createGain();
    grave.gain.value = 0.12;
    ruido.connect(filtro).connect(grave).connect(salida);

    // Una rueda que chirría una vez por vuelta.
    const osc = ctx.createOscillator();
    osc.frequency.value = 1950;
    const chirrido = ctx.createGain();
    chirrido.gain.value = 0;
    osc.connect(chirrido).connect(salida);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 2;
    const pico = ctx.createWaveShaper();
    pico.curve = Float32Array.from({ length: 257 }, (_, i) => {
      const x = i / 128 - 1;
      return x > 0.78 ? ((x - 0.78) / 0.22) ** 2 : 0;
    });
    const nivel = ctx.createGain();
    nivel.gain.value = 0.009;
    lfo.connect(pico).connect(nivel).connect(chirrido.gain);
    const afinar = ctx.createGain();
    afinar.gain.value = 110;
    lfo.connect(afinar).connect(osc.frequency);
    const desparejo = ctx.createGain();
    desparejo.gain.value = 0.035;
    lfo.connect(desparejo).connect(grave.gain);

    const fuentes = [ruido, osc, lfo];
    ruido.onended = () => salida.disconnect();
    for (const f of fuentes) f.start();
    return { salida, filtro, lfo, fuentes };
  }

  private soltarRuedas(): void {
    const c = this.carro;
    if (!c) return;
    this.carro = null;
    const t = this.ctx!.currentTime;
    c.salida.gain.cancelScheduledValues(t);
    c.salida.gain.setTargetAtTime(0, t, 0.05);
    for (const f of c.fuentes) f.stop(t + 0.4);
  }

  ruedas(velocidad: number): void {
    this.ambienteAlDia();
    if (!this.listo) return;
    const t = this.ctx!.currentTime;
    const v = Math.min(1, Math.abs(velocidad)) || 0; // de 0 (quieto) a 1 (a fondo)
    if (v < 0.02) {
      this.soltarRuedas();
      return;
    }
    const c = (this.carro ??= this.armarRuedas());
    c.salida.gain.cancelScheduledValues(t);
    c.salida.gain.setTargetAtTime(v, t, 0.08);
    c.salida.gain.setTargetAtTime(0, t + 0.25, 0.08); // si dejan de llamarnos, se apagan solas
    c.filtro.frequency.setTargetAtTime(170 + 230 * v, t, 0.1);
    c.lfo.frequency.setTargetAtTime(1.1 + 2.4 * v, t, 0.1);
  }

  heladera(abre: boolean): void {
    if (!this.listo) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const p = this.varPitch();
    if (abre) {
      // Se despega el burlete y se escucha el motor un momento.
      this.golpe(t, 150 * p, 58, 0.16, 0.09);
      this.soplo(t + 0.01, 0.24, 0.14, 'lowpass', 280, 1900, 0.8, 0.04);
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = 100;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 340;
      const g = ctx.createGain();
      g.gain.value = 0;
      this.env(g, t + 0.05, 0.18, 0.05, 0.6);
      o.connect(f).connect(g).connect(this.busFx!);
      o.start(t + 0.05);
      o.stop(t + 0.86);
    } else {
      this.soplo(t, 0.13, 0.1, 'lowpass', 1500, 260, 0.8, 0.03);
      this.golpe(t + 0.1, 100 * p, 50, 0.22, 0.2);
      this.golpe(t + 0.15, 1900 * p, 1900 * p, 0.012, 0.09); // un frasco que se acomoda
    }
  }

  vidrio(abre: boolean): void {
    if (!this.listo) return;
    const t = this.ctx!.currentTime;
    const p = this.varPitch();
    this.soplo(t, 0.32, 0.12, 'bandpass', (abre ? 2500 : 4100) * p, (abre ? 4100 : 2500) * p, 6, 0.06);
    this.soplo(t, 0.32, 0.05, 'bandpass', 620, 880, 1.4, 0.06);
    this.golpe(t + 0.3, 3150 * p, 3150 * p, 0.03, 0.14);
    this.golpe(t + 0.3, 4710 * p, 4710 * p, 0.016, 0.09);
    if (!abre) this.golpe(t + 0.3, 240 * p, 170, 0.09, 0.07);
  }

  /** Botón apretado: seco y bajito, en el momento justo. */
  toca(): void {
    if (!this.listo) return;
    this.marimba(392 * this.varPitch(), this.ctx!.currentTime, 0.09, 0.05);
  }
  campana(): void {
    if (!this.listo) return;
    const t = this.ctx!.currentTime;
    for (const [f, v, d] of [[2093, 0.2, 0], [2093 * 1.504, 0.09, 0], [2093 * 2.01, 0.05, 0], [2093, 0.13, 0.16]] as const) this.campanita(f, t + d, v);
  }
  compra(): void {
    if (!this.listo) return;
    const t = this.ctx!.currentTime;
    this.marimba(523.25, t, 0.2, 0.35);
    this.marimba(783.99, t + 0.1, 0.2, 0.45);
    this.campanita(2093, t + 0.21, 0.07);
  }

  ambiente(sala: IdSala | null): void {
    this.salaPedida = sala;
    if (!sala && this.ctx) this.soltarRuedas();
    this.ambienteAlDia();
  }

  // Si piden el ambiente antes de iniciar(), arranca con el primer paso o cuadro del carrito.
  private ambienteAlDia(): void {
    if (!this.ctx || !this.busFx || (this.fondo?.sala ?? null) === this.salaPedida) return;
    this.apagarFondo();
    if (this.salaPedida) this.fondo = this.armarFondo(this.salaPedida);
  }

  private apagarFondo(): void {
    const f = this.fondo;
    if (!f) return;
    this.fondo = null;
    clearInterval(f.planificador);
    const t = this.ctx!.currentTime;
    f.salida.gain.cancelScheduledValues(t);
    f.salida.gain.setTargetAtTime(0, t, 0.4);
    for (const s of f.fuentes) s.stop(t + 2.4);
    if (f.fuentes[0]) f.fuentes[0].onended = () => f.salida.disconnect();
  }

  private armarFondo(sala: IdSala): Fondo {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const salida = ctx.createGain();
    salida.gain.value = 0;
    salida.gain.setTargetAtTime(1, t, 0.7);
    salida.connect(this.busFx!);
    const fuentes: AudioScheduledSourceNode[] = [];

    // Vaivén lento que se suma a una ganancia.
    const vaiven = (hz: number, hondo: number, a: AudioParam) => {
      const o = ctx.createOscillator();
      o.frequency.value = hz;
      const g = ctx.createGain();
      g.gain.value = hondo;
      o.connect(g).connect(a);
      o.start(t);
      fuentes.push(o);
    };
    const aire = (tipo: BiquadFilterType, hz: number, q: number, vol: number): GainNode => {
      const s = this.fuenteRuido();
      const f = ctx.createBiquadFilter();
      f.type = tipo;
      f.frequency.value = hz;
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.value = vol;
      s.connect(f).connect(g).connect(salida);
      s.start(t, Math.random());
      fuentes.push(s);
      return g;
    };

    if (sala === 'huesos') aire('lowpass', 240, 0.7, 0.03);
    else if (sala === 'frio') {
      // Motor de heladera: dos armónicos de la red y el ventilador.
      const g = ctx.createGain();
      g.gain.value = 0.006;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 320;
      g.connect(f).connect(salida);
      for (const [hz, onda] of [[50, 'sine'], [100, 'triangle'], [150.6, 'sine']] as const) {
        const o = ctx.createOscillator();
        o.type = onda;
        o.frequency.value = hz;
        o.connect(g);
        o.start(t);
        fuentes.push(o);
      }
      vaiven(0.13, 0.0014, g.gain);
      aire('bandpass', 430, 0.9, 0.015);
    } else {
      aire('lowpass', 480, 0.7, 0.014);
      const patio = aire('bandpass', 850, 1.1, 0.02); // murmullo de recreo, lejos
      vaiven(0.21, 0.008, patio.gain);
      vaiven(0.37, 0.005, patio.gain);
    }

    const f: Fondo = { sala, salida, fuentes, planificador: 0, tic: t + 1, par: false, evento: t + 3 };
    f.planificador = window.setInterval(() => this.poblarFondo(f), 400);
    return f;
  }

  /** Programa con un poco de anticipación el reloj, los crujidos, los pájaros. */
  private poblarFondo(f: Fondo): void {
    const ctx = this.ctx!;
    if (ctx.state !== 'running') return;
    const hasta = ctx.currentTime + 1;
    if (f.tic < ctx.currentTime - 1) f.tic = ctx.currentTime + 0.1; // la pestaña estuvo oculta
    if (f.evento < ctx.currentTime - 1) f.evento = ctx.currentTime + 2;
    const a = f.salida;
    while (f.sala === 'huesos' && f.tic < hasta) {
      // Reloj de pared, lejos.
      f.par = !f.par;
      this.soplo(f.tic, 0.025, 0.09, 'bandpass', f.par ? 2300 : 1750, undefined, 7, 0.001, a);
      f.tic += 1;
    }
    while (f.evento < hasta) {
      const t = f.evento;
      const azar = Math.random();
      if (f.sala === 'huesos') {
        const hz = 150 + Math.random() * 90;
        this.golpe(t, hz, hz * 1.18, 0.016, 0.22, 'triangle', a);
        this.golpe(t + 0.14, hz * 1.1, hz * 0.95, 0.009, 0.18, 'triangle', a);
        f.evento += 9 + Math.random() * 14;
      } else if (f.sala === 'frio') {
        if (azar < 0.5) this.golpe(t, 1500 + Math.random() * 500, 950, 0.008, 0.08, 'sine', a); // gota
        else {
          this.golpe(t, 85, 55, 0.035, 0.16, 'sine', a); // el compresor que corta
          this.soplo(t + 0.02, 0.5, 0.02, 'lowpass', 700, 150, 0.8, 0.05, a);
        }
        f.evento += 8 + Math.random() * 14;
      } else {
        if (azar < 0.55) {
          // Pájaro del patio.
          const hz = 2700 + Math.random() * 900;
          for (let i = 0; i < 3; i++) this.golpe(t + i * 0.13, hz, hz * 1.22, 0.006, 0.07, 'sine', a);
        } else if (azar < 0.85) {
          // Alguien que llama desde abajo.
          for (let i = 0; i < 4; i++) this.soplo(t + i * 0.16, 0.14, 0.035, 'bandpass', 420 + Math.random() * 380, undefined, 9, 0.04, a);
        } else {
          for (let i = 0; i < 3; i++) this.golpe(t + i * (0.34 - i * 0.05), 140, 85, 0.02 / (i + 1), 0.09, 'sine', a); // pelota que pica
        }
        f.evento += 4 + Math.random() * 7;
      }
    }
  }
}
