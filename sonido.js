/**
 * Todo el sonido se genera en el momento con Web Audio: motores, llantas, golpes, pasos,
 * lluvia, grillos, pájaros y una radio que improvisa polkas norteñas originales.
 */
import { config } from '../config.js';
import { azar, lim } from '../util.js';

export class Sonido {
  constructor() { this.c = null; this.fase = 0; this.t = 0; this.r = azar(Date.now() & 0xffff); }
  /** El navegador solo permite audio después de un clic o toque. */
  iniciar() {
    if (this.c) { this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; let c; try { c = this.c = new A(); } catch { return; } const G = (v, a) => { const g = c.createGain(); g.gain.value = v; g.connect(a); return g; }, F = (tipo, f, q, a) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; b.connect(a); return b; };
    this.m = G(config.volumen, c.destination); const comp = c.createDynamicsCompressor(); comp.connect(this.m); this.out = comp; const n = c.sampleRate * 2, buf = this.ruido = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const R = (a) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(a); s.start(0, Math.random()); return s; }, O = (tipo, f, a) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = f; o.connect(a); o.start(); return o; };
    const motor = (vol) => { const g = G(0, comp), f = F('lowpass', 500, 1.2, g), a = O('sawtooth', 40, G(0.5, f)), b = O('square', 20, G(0.36, f)), k = O('triangle', 80, G(0.3, f)); return { g, f, a, b, k, vol }; }; this.motor = motor(0.2); this.otro = motor(0.09);
    this.llanta = G(0, comp); R(F('bandpass', 1150, 5, this.llanta)); this.viento = G(0, comp); this.vf = F('lowpass', 420, 0.4, this.viento); R(this.vf); this.lluvia = G(0, comp); R(F('highpass', 2200, 0.3, this.lluvia)); this.grillos = G(0, comp); const mod = G(0, this.grillos); O('sine', 4300, mod); const l = G(0.5, mod.gain); O('square', 17, l); this.bocina = G(0, comp); const fb = F('lowpass', 1900, 0.8, this.bocina); O('square', 392, fb); O('square', 494, fb); this.radio = G(0, comp); this.rf = F('lowpass', 2600, 0.5, this.radio); this.sig = 0; this.paso = 0; this._cancion();
  }
  volumen(v) { if (this.c) this.m.gain.setTargetAtTime(v, this.c.currentTime, 0.05); }
  callar(q) { if (this.c) q ? this.c.suspend?.() : this.c.resume?.(); }
  _soplo(f, q, v, d, tipo = 'bandpass') { const c = this.c; if (!c) return; const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = this.ruido; b.type = tipo; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(b).connect(g).connect(this.out); s.start(t, Math.random() * 1.5, d + 0.05); }
  _nota(f, t, d, v, tipo = 'sine', a = this.out, f2 = null) { const c = this.c; if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g).connect(a); o.start(t); o.stop(t + d + 0.03); }
  golpe(f) { if (!this.c) return; const v = lim(f / 16, 0.08, 0.8); this._soplo(500 + f * 30, 0.7, v, 0.32); this._soplo(2600, 1.5, v * 0.35, 0.18); this._nota(95, this.c.currentTime, 0.22, v * 0.8, 'sine', this.out, 38); }
  pisada(corre, firme) { this._soplo(firme ? 900 : 420, 0.9, corre ? 0.085 : 0.045, firme ? 0.07 : 0.11, firme ? 'bandpass' : 'lowpass'); }
  puerta() { if (!this.c) return; this._soplo(320, 1, 0.35, 0.12, 'lowpass'); this._nota(130, this.c.currentTime, 0.09, 0.25, 'triangle'); }
  moneda() { const t = this.c?.currentTime; if (t) [659, 880, 1319].forEach((f, i) => this._nota(f, t + i * 0.075, 0.24, 0.11, 'triangle')); }
  exito() { const t = this.c?.currentTime; if (t) [523, 659, 784, 1047, 1319].forEach((f, i) => { this._nota(f, t + i * 0.11, 0.5, 0.1, 'triangle'); this._nota(f / 2, t + i * 0.11, 0.4, 0.06, 'sawtooth'); }); }
  falla() { const t = this.c?.currentTime; if (t) [330, 262, 196].forEach((f, i) => this._nota(f, t + i * 0.17, 0.4, 0.11, 'triangle')); }
  tic(alto) { const t = this.c?.currentTime; if (t) this._nota(alto ? 1320 : 660, t, alto ? 0.5 : 0.16, 0.14, 'square'); }
  campana(v) { const t = this.c?.currentTime; if (t) for (const [k, a, d] of [[1, 1, 3.5], [2.01, 0.6, 2.4], [2.4, 0.4, 1.8], [3.0, 0.3, 1.4]]) this._nota(220 * k, t, d, 0.16 * a * v); }

  /** Compone una vuelta de 8 compases: grados al azar sobre primera, cuarta y quinta. */
  _cancion() { const r = this.r; this.tono = r.de([392, 349.2, 440, 329.6]); this.tempo = r.entre(0.112, 0.128); this.arm = r.de([[0, 0, 4, 4, 4, 4, 0, 0], [0, 0, 3, 3, 4, 4, 0, 0], [0, 4, 0, 3, 0, 4, 4, 0]]); this.mel = []; let g = r.entero(0, 4); for (let i = 0; i < 64; i++) { const ac = this.arm[i >> 3], fuerte = i % 4 === 0; if (fuerte) { const op = [0, 2, 4, 7].map((q) => q + ac).sort((a, b) => Math.abs(a - g) - Math.abs(b - g)); g = op[r.prob(0.65) ? 0 : 1]; } else g += r.de([-1, 1, 1, -1, 2, -2]); g = lim(g, -2, 11); this.mel.push(r.prob(fuerte ? 0.97 : 0.62) ? g : null); } this.vueltas = 0; }
  _musica(on) {
    const c = this.c; this.radio.gain.setTargetAtTime(on ? 0.34 * config.musica : 0, c.currentTime, 0.2); if (!on || !config.musica) { this.sig = 0; return; } if (!this.sig || this.sig < c.currentTime - 0.3) this.sig = c.currentTime + 0.08; const E = [0, 2, 4, 5, 7, 9, 11], hz = (g, o = 0) => this.tono * 2 ** (o + Math.floor(g / 7) + E[((g % 7) + 7) % 7] / 12);
    while (this.sig < c.currentTime + 0.2) { const i = this.paso % 64, ac = this.arm[i >> 3], t = this.sig, d = this.tempo; if (i % 4 === 0) this._nota(hz(ac + (i % 8 ? 4 : 0), -2), t, 0.24, 0.5, 'triangle', this.rf); if (i % 4 === 2) for (const q of [0, 2, 4]) this._nota(hz(ac + q, -1), t, 0.09, 0.085, 'sawtooth', this.rf); const m = this.mel[i]; if (m !== null) { let n = 1; while (n < 4 && this.mel[(i + n) % 64] === null) n++; const f = hz(m); this._nota(f, t, d * n * 0.95, 0.11, 'square', this.rf); this._nota(f * 1.006, t, d * n * 0.95, 0.09, 'sawtooth', this.rf); if (i >= 32) this._nota(hz(m - 2), t, d * n * 0.9, 0.06, 'square', this.rf); } this.sig += d; if (++this.paso % 64 === 0 && ++this.vueltas >= 4) this._cancion(); }
  }

  actualizar(dt, e) {
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime, v = e.vehiculo, set = (p, x, k = 0.06) => p.setTargetAtTime(x, t, k), M = (m, a, vol) => { if (!a) { set(m.g.gain, 0, 0.15); return; } const E = a.esp, q = Math.abs(a.vf) / E.vmax, cam = Math.min(4.99, q * 6), rpm = 0.18 + (q < 0.02 ? 0 : 0.28 + 0.54 * (cam % 1)) * (q < 0.02 ? 0 : 1), f = (26 + rpm * 92) * E.tono; set(m.a.frequency, f); set(m.b.frequency, f / 2); set(m.k.frequency, f * 2.01); set(m.f.frequency, 260 + rpm * 1500 + (a.gas ?? 0) * 700); set(m.g.gain, m.vol * vol * (0.42 + rpm * 0.4 + (a.gas ?? 0) * 0.3)); };
    M(this.motor, v, e.primera ? 0.72 : 1); let o = null, d = 34; for (const a of e.autos) { if (a.modo !== 'ia') continue; const q = Math.hypot(a.pos.x - e.pos.x, a.pos.z - e.pos.z); if (q < d) { d = q; o = a; } } M(this.otro, o, o ? (1 - d / 34) ** 1.5 : 0); set(this.llanta.gain, v ? lim(v.derrape * 0.05, 0, 0.26) * (e.firme ? 1 : 0.3) : 0); const vel = v ? Math.abs(v.vf) : 0; set(this.viento.gain, 0.012 + vel * 0.0022 + e.polvo * 0.16, 0.3); set(this.vf.frequency, 300 + vel * 14 + e.polvo * 500, 0.3); set(this.lluvia.gain, e.lluvia * (v && e.primera ? 0.045 : 0.085), 0.4); set(this.grillos.gain, e.noche > 0.6 && !e.lluvia ? 0.012 : 0, 0.8); set(this.bocina.gain, e.claxon ? 0.1 : e.pitan ? 0.035 : 0, 0.012); this._musica(!!v);
    if (!v && e.enPiso && e.vel > 0.6) { const f = Math.floor(e.fase * 2); if (f !== this.fase) { this.fase = f; this.pisada(e.vel > 3.5, e.firme); } } this.t -= dt; if (this.t <= 0) { this.t = this.r.entre(1.2, 5); if (e.noche < 0.4 && e.lluvia < 0.2 && !v) { const f = this.r.entre(2300, 3900); for (let i = 0; i < this.r.entero(2, 5); i++) this._nota(f * this.r.entre(0.9, 1.1), t + i * 0.13, 0.09, 0.016, 'sine', this.out, f * this.r.entre(1.05, 1.4)); } }
  }
}
