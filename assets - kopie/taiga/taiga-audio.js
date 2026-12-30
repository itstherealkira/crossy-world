// Taiga · intro-geluid. Alles wordt met Web Audio gesynthetiseerd (geen samples, geen bestanden).
// `schedule()` plant de hele soundtrack + effecten vooraf op de audioklok; `stop()` laat alles zacht uitlopen.
export class TaigaSound {
  constructor(ctx) {
    this.ctx = ctx;
    this.dead = false;
    let s = 20260101;
    this.rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const c = ctx;
    this.master = c.createGain(); this.master.gain.value = 0.0;
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -16; this.comp.ratio.value = 4; this.comp.attack.value = 0.01; this.comp.release.value = 0.3;
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 18000;
    this.master.connect(this.lp); this.lp.connect(this.comp); this.comp.connect(c.destination);
    // galm
    const len = Math.floor(c.sampleRate * 3.4), buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (this.rnd() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    this.rev = c.createConvolver(); this.rev.buffer = buf;
    this.revIn = c.createGain(); this.revIn.gain.value = 0.55;
    const rlp = c.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 3800;
    this.revIn.connect(rlp); rlp.connect(this.rev); this.rev.connect(this.master);
    // ruis-buffer
    const nl = c.sampleRate * 2, nb = c.createBuffer(1, nl, c.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nl; i++) nd[i] = this.rnd() * 2 - 1;
    this.noiseBuf = nb;
    this.nodes = [];
  }
  _out(node, pan, send) {
    const c = this.ctx; let n = node;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; }
    n.connect(this.master);
    if (send) { const g = c.createGain(); g.gain.value = send; n.connect(g); g.connect(this.revIn); }
  }
  tone(o) {
    const c = this.ctx, t = this.t0 + o.t, dur = o.dur, a = o.a ?? 0.01, r = o.r ?? 0.2;
    const osc = c.createOscillator(); osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t); if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    if (o.det) osc.detune.value = o.det;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.g ?? 0.1, t + a);
    g.gain.setValueAtTime(o.g ?? 0.1, Math.max(t + a, t + dur - r));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
    let n = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.linearRampToValueAtTime(o.lp2, t + dur); f.Q.value = o.q ?? 0.7; n.connect(f); n = f; }
    n.connect(g); this._out(g, o.pan, o.send ?? 0.3);
    osc.start(t); osc.stop(t + dur + 0.1); this.nodes.push(osc);
  }
  noise(o) {
    const c = this.ctx, t = this.t0 + o.t, dur = o.dur, a = o.a ?? 0.02;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = o.type || 'bandpass'; f.Q.value = o.q ?? 0.8;
    f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(o.g ?? 0.1, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); this._out(g, o.pan, o.send ?? 0.2);
    src.start(t, this.rnd() * 1.5); src.stop(t + dur + 0.1); this.nodes.push(src);
  }
  thump(t, g = 0.5, f = 70) { this.tone({ t, f: f * 1.8, f2: f * 0.55, dur: 0.38, a: 0.004, r: 0.3, g, type: 'sine', send: 0.15 }); }
  step(t, side) { this.noise({ t, dur: 0.12, f: 260, type: 'lowpass', g: 0.16, a: 0.004, pan: -0.1 + side * 0.1, send: 0.1 }); this.thump(t, 0.12, 110); }
  ha(t, g = 0.16, f = 190) {
    // ‘ha’: zaagtand door twee formantfilters, dalende toonhoogte
    const c = this.ctx, T = this.t0 + t;
    const osc = c.createOscillator(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f * 1.25, T); osc.frequency.exponentialRampToValueAtTime(f * 0.8, T + 0.2);
    const env = c.createGain(); env.gain.setValueAtTime(0.0001, T); env.gain.linearRampToValueAtTime(g, T + 0.025); env.gain.exponentialRampToValueAtTime(0.0001, T + 0.24);
    const mix = c.createGain();
    [[820, 5, 1], [1380, 6, 0.6], [2600, 8, 0.25]].forEach(([fr, q, gg]) => {
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fr; bp.Q.value = q;
      const gn = c.createGain(); gn.gain.value = gg; osc.connect(bp); bp.connect(gn); gn.connect(mix);
    });
    const ws = c.createWaveShaper(); const cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 2.4); } ws.curve = cv;
    mix.connect(env); env.connect(ws); this._out(ws, (this.rnd() - 0.5) * 0.4, 0.45);
    osc.start(T); osc.stop(T + 0.3); this.nodes.push(osc);
    this.noise({ t: t + 0.005, dur: 0.14, f: 3200, type: 'highpass', g: g * 0.25, a: 0.01, send: 0.3 }); // adem
  }
  chord(t, dur, freqs, g, lp = 900, type = 'sawtooth') {
    freqs.forEach((f, i) => {
      this.tone({ t, f, dur, a: Math.min(2.2, dur * 0.45), r: Math.min(2.5, dur * 0.5), g: g / freqs.length, type, det: (i - 1) * 6, lp, lp2: lp * 1.7, send: 0.7 });
      this.tone({ t, f: f * 2.0, dur, a: Math.min(2.6, dur * 0.5), r: 2.4, g: g / freqs.length * 0.4, type: 'sine', det: (i - 1) * -5, send: 0.8 });
    });
  }
  schedule() {
    const c = this.ctx, R = this.rnd;
    this.t0 = c.currentTime + 0.12;
    const m = this.master.gain; m.setValueAtTime(0.0001, this.t0); m.linearRampToValueAtTime(0.9, this.t0 + 1.4);
    const D = 73.42, hz = (semi) => D * Math.pow(2, semi / 12);
    // — drone + wind (heel de intro)
    this.tone({ t: 1.0, f: hz(-12), dur: 84, a: 6, r: 6, g: 0.22, type: 'sine', send: 0.2 });
    this.tone({ t: 1.5, f: hz(0), dur: 82, a: 7, r: 6, g: 0.07, type: 'sawtooth', lp: 260, lp2: 420, det: 4, send: 0.6 });
    this.tone({ t: 1.5, f: hz(0) * 1.004, dur: 82, a: 7, r: 6, g: 0.06, type: 'sawtooth', lp: 240, lp2: 380, det: -5, send: 0.6 });
    for (let k = 0; k < 7; k++) this.noise({ t: 2 + k * 11, dur: 9.5, a: 4, f: 380 + k * 60, f2: 700 - k * 40, q: 0.5, g: 0.045, send: 0.5 });
    // — maan komt op (swell)
    this.noise({ t: 1.2, dur: 6.4, a: 4.5, f: 200, f2: 1800, q: 1.2, g: 0.09, send: 0.8 });
    this.tone({ t: 1.4, f: hz(12), f2: hz(24), dur: 6, a: 4, r: 2, g: 0.05, type: 'sine', send: 0.9 });
    // — akkoorden: Dm · Bb · Gm · A
    const prog = [[0, 7, 15], [-4, 3, 10], [-2, 5, 12], [-3, 4, 9]];
    for (let b = 0; b < 20; b++) {
      const t = 5 + b * 4.2; if (t > 70) break;
      const ch = prog[b % 4].map(hz);
      this.chord(t, 4.6, ch, b < 3 ? 0.16 : b > 8 ? 0.30 : 0.22, 700 + b * 40);
    }
    // — klokjes (sparse, onheilspellend)
    const mel = [12, 15, 19, 17, 15, 10, 12, 8];
    for (let i = 0, t = 8.5; t < 44; i++, t += 1.9 + R() * 1.6) {
      const f = hz(mel[i % mel.length] + 12);
      this.tone({ t, f, dur: 2.8, a: 0.004, r: 2.6, g: 0.07, type: 'sine', send: 0.9 });
      this.tone({ t, f: f * 2.756, dur: 1.2, a: 0.004, r: 1, g: 0.018, type: 'sine', send: 0.9 });
    }
    // — nachtgeluiden: krekels
    for (let t = 8; t < 30; t += 0.34 + R() * 0.1) this.tone({ t, f: 4300 + R() * 300, dur: 0.05, a: 0.006, r: 0.03, g: 0.006, type: 'square', lp: 6000, send: 0.2, pan: -0.6 });
    for (let t = 9; t < 30; t += 0.41 + R() * 0.12) this.tone({ t, f: 3900 + R() * 300, dur: 0.05, a: 0.006, r: 0.03, g: 0.005, type: 'square', lp: 6000, send: 0.2, pan: 0.6 });
    // — ramen gaan aan (zacht tikje)
    [9.9, 11.3, 12.6, 13.4].forEach((t) => { this.tone({ t, f: 1480, dur: 0.18, a: 0.002, r: 0.12, g: 0.025, type: 'triangle', send: 0.6 }); this.noise({ t, dur: 0.05, f: 4000, type: 'highpass', g: 0.02, a: 0.002 }); });
    // — voetstappen
    for (let t = 16.0, i = 0; t < 23.5; t += 0.66, i++) this.step(t, i % 2 ? 1 : -1);
    this.noise({ t: 24.0, dur: 0.7, f: 900, f2: 500, q: 2, g: 0.04, a: 0.1, send: 0.2 }); // draaien
    // — bankje kraakt, hij zit
    this.tone({ t: 25.1, f: 240, f2: 150, dur: 0.9, a: 0.1, r: 0.5, g: 0.05, type: 'sawtooth', lp: 700, send: 0.3 });
    this.thump(26.2, 0.3, 90); this.noise({ t: 26.2, dur: 0.25, f: 200, type: 'lowpass', g: 0.14, a: 0.005 });
    // — hartaanval
    this.tone({ t: 30.2, f: 62, dur: 6.5, a: 1.5, r: 2, g: 0.18, type: 'sine', send: 0.2 });
    this.noise({ t: 30.8, dur: 0.8, f: 1200, f2: 2600, q: 1.4, g: 0.09, a: 0.5, send: 0.4 });   // inademing
    this.tone({ t: 31.0, f: 90, dur: 5.4, a: 0.1, r: 0.4, g: 0.05, type: 'sawtooth', lp: 150, send: 0.2 }); // lamp zoemt
    const beats = [31.45, 32.35, 33.1, 33.7, 34.2, 34.62, 35.0, 35.35];
    beats.forEach((t, i) => { const g = 0.5 + i * 0.07; this.thump(t, g, 62); this.thump(t + 0.17, g * 0.75, 76); });
    this.tone({ t: 35.7, f: 440, f2: 70, dur: 1.4, a: 0.01, r: 1, g: 0.14, type: 'sawtooth', lp: 1400, send: 0.7 }); // schreeuw van de strijkers
    this.noise({ t: 36.0, dur: 1.4, f: 400, f2: 80, q: 0.7, g: 0.2, a: 0.01, send: 0.6 });
    this.thump(36.9, 0.9, 48);
    this.tone({ t: 37.3, f: 1000, dur: 4.5, a: 0.4, r: 2.5, g: 0.035, type: 'sine', send: 0.5 }); // stille toon
    // — lichaam lost op
    this.noise({ t: 38.4, dur: 5.5, a: 2.4, f: 2200, f2: 6500, q: 3, g: 0.07, send: 0.9 });
    [0, 3, 7, 10, 14].forEach((s, i) => this.tone({ t: 38.5 + i * 0.5, f: hz(s + 36), dur: 3.2, a: 0.4, r: 2.5, g: 0.022, type: 'sine', send: 1 }));
    // — Taiga verschijnt
    this.tone({ t: 45.0, f: hz(-24), f2: hz(-12), dur: 9, a: 6, r: 3, g: 0.3, type: 'sawtooth', lp: 130, lp2: 400, send: 0.5 });
    this.noise({ t: 46.4, dur: 3, a: 2, f: 150, f2: 900, q: 1.5, g: 0.07, send: 0.8 });
    this.noise({ t: 51.9, dur: 0.5, f: 5200, type: 'highpass', g: 0.08, a: 0.01, send: 0.3 }); // bladzijden
    this.noise({ t: 52.2, dur: 0.35, f: 4200, type: 'highpass', g: 0.05, a: 0.01, send: 0.3 });
    // — schaduwgeest zweeft voorbij
    this.noise({ t: 49.6, dur: 3.2, a: 1.8, f: 300, f2: 2400, q: 1.1, g: 0.24, pan: -0.9, send: 0.6 });
    const pn = c.createStereoPanner && null;
    for (let i = 0; i < 6; i++) this.thump(50.0 + i * 0.52, 0.18, 55);
    this.tone({ t: 50.2, f: 1100, f2: 520, dur: 3.2, a: 0.8, r: 1.6, g: 0.03, type: 'sawtooth', lp: 1500, send: 0.9 });
    // — de lach
    this.tone({ t: 54.6, f: 130, f2: 28, dur: 2.6, a: 0.01, r: 2, g: 0.6, type: 'sine', send: 0.5 });
    this.noise({ t: 54.6, dur: 1.8, f: 1600, f2: 100, q: 0.5, g: 0.28, a: 0.005, send: 0.8 });
    this.chord(54.8, 14, [hz(-12), hz(-5), hz(0), hz(3)], 0.42, 1400);
    this.chord(56.0, 12, [hz(12), hz(15), hz(19)], 0.2, 2400, 'triangle');
    for (let t = 55.2, i = 0; t < 67.5; i++) { this.thump(t, 0.55, 56); t += i < 10 ? 0.55 : 0.44; }
    let hf = 200;
    for (let g = 0; g < 7; g++) {
      const base = 55.9 + g * 1.78; hf = 205 - g * 6;
      for (let h = 0; h < 5; h++) this.ha(base + h * 0.215 * (1 + h * 0.03), 0.12 + g * 0.012, hf * (1 - h * 0.035));
    }
    // — beeld wordt donker, tekst
    this.noise({ t: 66.4, dur: 7.5, a: 6, f: 120, f2: 4000, q: 1, g: 0.14, send: 0.9 });
    this.tone({ t: 68.0, f: hz(24), f2: hz(36), dur: 6, a: 5, r: 1, g: 0.05, type: 'sawtooth', lp: 1800, send: 0.9 });
    this.noise({ t: 72.0, dur: 1.8, a: 1.6, f: 400, f2: 6000, q: 0.8, g: 0.22, send: 0.5 }); // omgekeerde swell
    this.tone({ t: 73.6, f: 150, f2: 22, dur: 4, a: 0.005, r: 3.6, g: 0.9, type: 'sine', send: 0.5 });   // inslag
    this.noise({ t: 73.6, dur: 2.4, f: 900, f2: 60, q: 0.4, g: 0.45, a: 0.003, send: 0.9 });
    this.chord(73.6, 10, [hz(-24), hz(-17), hz(-12), hz(-9)], 0.5, 600);
    for (let i = 0; i < 12; i++) this.thump(74.2 + i * 0.22, 0.08 + 0.02 * i, 58 + i * 3);
    for (let i = 0; i < 9; i++) this.tone({ t: 76.4 + i * 0.85 + R() * 0.4, f: 1800 + R() * 600, f2: 620, dur: 0.2, a: 0.002, r: 0.15, g: 0.03, type: 'sine', send: 0.9, pan: (R() - 0.5) * 0.8 }); // druppels
    // — uitfaden
    m.setValueAtTime(0.9, this.t0 + 84.2); m.linearRampToValueAtTime(0.0001, this.t0 + 88.2);
    this.endAt = this.t0 + 88.4;
  }
  stop(fade = 0.6) {
    if (this.dead) return; this.dead = true;
    const c = this.ctx, t = c.currentTime;
    try { this.master.gain.cancelScheduledValues(t); this.master.gain.setValueAtTime(this.master.gain.value, t); this.master.gain.linearRampToValueAtTime(0.0001, t + fade); } catch (e) { }
    setTimeout(() => { this.nodes.forEach((n) => { try { n.stop(); } catch (e) { } }); try { c.close(); } catch (e) { } }, fade * 1000 + 120);
  }
}
