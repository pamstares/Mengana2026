/* Villancicos sintetizados en vivo: "Jingle Bells" (1857) y "Deck the Halls" (trad.), ambos de dominio público.
   Cabeza = melodía, cuerpo = acordes, piernas = ritmo. Cada personaje toca a su manera. */
const Musica = (() => {
  const PASO = .152; // duración de una corchea, en segundos. Más alto = más lento.
  // [nota MIDI, corcheas]
  const E = 76, F = 77, G = 79, D = 74, Do = 72, B = 71;
  const jb = [[E,2],[E,2],[E,4],[E,2],[E,2],[E,4],[E,2],[G,2],[Do,3],[D,1],[E,8],[F,2],[F,2],[F,3],[F,1],[F,2],[E,2],[E,2],[E,1],[E,1]];
  const dh = [[G,3],[F,1],[E,2],[D,2],[Do,2],[D,2],[E,2],[Do,2]];
  const dhA = [...dh,[D,1],[E,1],[F,1],[D,1],[E,3],[D,1],[Do,2],[B,2],[Do,4]];
  const MELODIA = [
    ...jb,[E,2],[D,2],[D,2],[E,2],[D,4],[G,4], ...jb,[G,2],[G,2],[F,2],[D,2],[Do,8],
    ...dhA, ...dhA, [D,3],[E,1],[F,2],[D,2],[E,3],[F,1],[G,2],[D,2],[E,1],[78,1],[G,2],[81,1],[83,1],[84,2],[83,2],[81,2],[G,4],
    ...dh,[81,1],[81,1],[81,1],[81,1],[G,3],[F,1],[E,2],[D,2],[Do,4]
  ];
  // Un acorde por medio compás
  const ACORDES = ('C C C C C C C C F F C C D D G G C C C C C C C C F F C C G G C C ' +
    'C C C C G C G C C C C C G C G C G G C G C D D G C C C C F C G C').split(' ');
  const NOTAS = { C: [60, 64, 67], F: [60, 65, 69], G: [59, 62, 67], D: [60, 62, 66] }, BAJO = { C: 36, F: 41, G: 43, D: 38 };
  const TOTAL = ACORDES.length * 4;
  const inicio = {}; let k = 0; MELODIA.forEach(([n, d]) => { inicio[k] = [n, d]; k += d; });
  const hz = n => 440 * 2 ** ((n - 69) / 12);

  const ruidos = new WeakMap();
  function ruido(x) {
    if (!ruidos.has(x)) { const b = x.createBuffer(1, x.sampleRate, x.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ruidos.set(x, b); }
    return ruidos.get(x);
  }
  // Voz genérica. o: onda, v: volumen, a: ataque, s: sostiene, r: caída, vib: vibrato, trem: trémolo, filtro: brillo, desde: desliza desde n semitonos
  function voz(x, sal, t, n, dur, { o = 'sine', v = .2, a = .006, s = false, r = .3, vib = 0, trem = 0, filtro = 0, desde = 0, extra = 0 }) {
    const g = x.createGain(), fin = s ? t + dur * .92 + .06 : t + r + .05, os = [];
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a);
    if (s) { g.gain.setValueAtTime(v, Math.max(t + a, t + dur * .85)); g.gain.linearRampToValueAtTime(0, fin); }
    else g.gain.exponentialRampToValueAtTime(.0008, t + r);
    let destino = g;
    if (filtro) { const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro; f.connect(g); destino = f; }
    const suena = (tipo, f, vol) => {
      const w = x.createOscillator(), h = x.createGain(); w.type = tipo; h.gain.value = vol;
      w.frequency.setValueAtTime(f * 2 ** (desde / 12), t); if (desde) w.frequency.exponentialRampToValueAtTime(f, t + .09);
      w.connect(h).connect(destino); os.push(w); return w;
    };
    const p = suena(o, hz(n), 1);
    if (extra) suena('sine', hz(n) * extra, .28);
    const lfo = (vel, prof, param) => { const l = x.createOscillator(), h = x.createGain(); l.frequency.value = vel; h.gain.value = prof; l.connect(h).connect(param); os.push(l); };
    if (vib) lfo(5.8, hz(n) * vib, p.frequency);
    if (trem) lfo(trem, v * .5, g.gain);
    g.connect(sal); os.forEach(w => { w.start(t); w.stop(fin); });
  }
  function golpe(x, sal, t, tipo, f, v, r) {
    const s = x.createBufferSource(), q = x.createBiquadFilter(), g = x.createGain();
    s.buffer = ruido(x); q.type = tipo; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + r);
    s.connect(q).connect(g).connect(sal); s.start(t, Math.random() * .5); s.stop(t + r + .02);
  }
  function bombo(x, sal, t, v = .5) {
    const w = x.createOscillator(), g = x.createGain();
    w.frequency.setValueAtTime(130, t); w.frequency.exponentialRampToValueAtTime(45, t + .12);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + .25); w.connect(g).connect(sal); w.start(t); w.stop(t + .28);
  }

  // Orden: Mengana, Fulana, Zutano, El Misti, El gato, El pavo, Perico, La tía
  const CABEZAS = [
    { o: 'sine', v: .3, r: .7, extra: 3 },                                  // campana
    { o: 'square', v: .1, s: true, filtro: 2600 },                          // sintetizador
    { o: 'sawtooth', v: .13, s: true, a: .03, filtro: 1900, vib: .004 },    // acordeón
    { o: 'sine', v: .28, s: true, a: .05, vib: .012, extra: 2, desde: -.6 },// quena
    { o: 'sawtooth', v: .17, s: true, a: .03, filtro: 1250, desde: -5, vib: .008 }, // miau
    { o: 'square', v: .1, s: true, trem: 19, filtro: 1700, desde: 3 },      // glugluteo
    { o: 'triangle', v: .28, r: .28, extra: 4, sube: 12 },                  // piano de juguete
    { o: 'triangle', v: .28, s: true, a: .05, vib: .03, extra: 2 }          // soprano de sala
  ];
  const CUERPOS = [ // pasos del compás en que toca, cómo suena, y si va nota por nota (arpegio)
    { en: [0, 4], v: { o: 'triangle', v: .1, r: .6 } },
    { en: [2, 6], v: { o: 'sawtooth', v: .055, r: .16, filtro: 2200 } },
    { en: [2, 3, 6, 7], v: { o: 'sawtooth', v: .045, r: .14, filtro: 1500 } },
    { en: [0, 1, 2, 3, 4, 5, 6, 7], arp: true, v: { o: 'triangle', v: .15, r: .2, sube: 12 } },
    { en: [2, 6], v: { o: 'sine', v: .11, r: .22, desde: -4 } },
    { en: [0, 2, 4, 6], v: { o: 'square', v: .035, r: .09, filtro: 1800 } },
    { en: [0, 1, 2, 3, 4, 5, 6, 7], arp: true, v: { o: 'sine', v: .14, r: .35, extra: 3, sube: 24 } },
    { en: [0, 4], v: { o: 'triangle', v: .075, s: true, a: .05, vib: .006 }, largo: 4 }
  ];
  const PIERNAS = [ // b: bajo, k: bombo, c: caja o palmas
    { b: [0, 4], k: [], c: [] },
    { b: [0, 1, 2, 3, 4, 5, 6, 7], salta: true, k: [0, 2, 4, 6], c: [2, 6] },
    { b: [0, 3, 4, 7], k: [0, 4], c: [2, 3, 6, 7], raspa: true },
    { b: [0], k: [0, 3, 4], c: [6] },
    { b: [0, 2, 4, 6], camina: true, k: [], c: [] },
    { b: [0, 4], k: [0, 1, 3, 4, 5, 7], c: [2, 6] },
    { b: [0, 4], k: [0], c: [2, 4, 5, 6] },
    { b: [0, 4], k: [0, 4], c: [2, 6, 7] }
  ];

  function tocarPaso(x, sal, i, t, [ca, cu, pi]) {
    i %= TOTAL; const p = i % 8, ac = ACORDES[i >> 2];
    if (inicio[i]) { const [n, d] = inicio[i], c = CABEZAS[ca]; voz(x, sal, t, n + (c.sube || 0), d * PASO, c); }
    const cu2 = CUERPOS[cu];
    if (cu2.en.includes(p)) {
      const ns = cu2.arp ? [NOTAS[ac][[0, 1, 2, 1][p % 4]]] : NOTAS[ac];
      ns.forEach(n => voz(x, sal, t, n + (cu2.v.sube || 0), (cu2.largo || 1) * PASO, cu2.v));
    }
    const l = PIERNAS[pi];
    if (l.b.includes(p)) voz(x, sal, t, BAJO[ac] + 12 * (l.salta ? p % 2 : 0) + (l.camina ? [0, 4, 7, 4][p >> 1] : p === 4 && !l.salta ? 7 : 0), PASO, { o: 'triangle', v: .34, r: l.salta ? .16 : .34 });
    if (l.k.includes(p)) bombo(x, sal, t);
    if (l.c.includes(p)) golpe(x, sal, t, 'bandpass', l.raspa ? 4800 : 1700, l.raspa ? .16 : .3, l.raspa ? .06 : .13);
    if (p % 2 === 0) golpe(x, sal, t, 'highpass', 8200, p % 4 ? .035 : .06, .09); // cascabeles
  }
  function salida(x) {
    const g = x.createGain(), c = x.createDynamicsCompressor();
    g.gain.value = .62; c.threshold.value = -14; c.ratio.value = 5; g.connect(c).connect(x.destination); return g;
  }

  let ctx = null, sal = null, reloj = 0, paso = 0, prox = 0, quienes = () => [0, 0, 0];
  const avanzar = () => { while (prox < ctx.currentTime + .14) { tocarPaso(ctx, sal, paso, prox, quienes()); paso++; prox += PASO; } };
  return {
    tocarPaso, salida, PASO, TOTAL, suma: k,
    get suena() { return !!reloj; },
    iniciar(f) {
      if (reloj) return true;
      try { ctx ||= new AudioContext(); sal ||= salida(ctx); ctx.resume(); } catch { return false; }
      quienes = f; prox = ctx.currentTime + .08; reloj = setInterval(avanzar, 30); return true;
    },
    parar() { clearInterval(reloj); reloj = 0; ctx?.suspend(); },
    brillo() { if (reloj) [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => voz(ctx, sal, ctx.currentTime + i * .055, n, .1, { v: .13, r: .5, extra: 3 })); }
  };
})();
