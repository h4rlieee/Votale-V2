// A small house loop, synthesised live. Five layers, each played by a piece of furniture.
import { stepNow, timeOfStep, seconds } from './clock.js';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const CHORDS = [[53, 60, 63, 67, 68], [53, 60, 61, 65, 68], [51, 56, 60, 63, 67], [51, 58, 62, 65, 67]];
const ROOTS = [41, 37, 44, 39];
const SCALE = [65, 68, 70, 72, 75, 77, 80, 82, 84];

export class Music {
  layers = { kick: true, clap: true, hat: true, bass: true, chords: true };
  on = false;

  async start() {
    if (!this.ctx) this.#build(new AudioContext());
    await this.ctx.resume();
    this.on = true;
    this.next = stepNow() + 1;
    this.timer ??= setInterval(() => this.#schedule(), 25);
  }

  stop() {
    this.on = false;
    clearInterval(this.timer);
    this.timer = null;
    this.ctx?.suspend();
  }

  setLayer(name, on) {
    this.layers[name] = on;
    if (this.ctx) this.bus[name].gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.03);
  }

  // A bouncy note for when somebody lands. Harder landings play higher.
  boing(force = 0.5) {
    if (!this.on) return;
    const t = this.ctx.currentTime;
    const note = SCALE[Math.min(SCALE.length - 1, Math.floor(force * SCALE.length))];
    const osc = this.#osc('triangle', hz(note), t, 0.35, this.bus.fx, 0.28);
    osc.frequency.setValueAtTime(hz(note) * 0.6, t);
    osc.frequency.exponentialRampToValueAtTime(hz(note), t + 0.07);
  }

  #build(ctx) {
    this.ctx = ctx;
    const squeeze = ctx.createDynamicsCompressor();
    squeeze.threshold.value = -14;
    squeeze.ratio.value = 5;
    const master = ctx.createGain();
    master.gain.value = 0.55;
    squeeze.connect(master).connect(ctx.destination);
    this.out = master;

    this.bus = {};
    for (const name of [...Object.keys(this.layers), 'fx']) {
      this.bus[name] = ctx.createGain();
      this.bus[name].gain.value = this.layers[name] === false ? 0 : 1;
      this.bus[name].connect(squeeze);
    }
    const echo = ctx.createDelay(1);
    echo.delayTime.value = (60 / 118) * 0.75;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    this.bus.chords.connect(echo);
    echo.connect(feedback).connect(echo);
    feedback.connect(squeeze);

    this.noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  #schedule() {
    const offset = this.ctx.currentTime - seconds();
    this.next = Math.max(this.next, stepNow());
    while (timeOfStep(this.next) < seconds() + 0.14) {
      this.#step(this.next, Math.max(this.ctx.currentTime, timeOfStep(this.next) + offset));
      this.next++;
    }
  }

  #step(n, t) {
    const s = n % 16;
    const bar = Math.floor(n / 16) % 4;
    if (s % 4 === 0) this.#kick(t);
    if (s === 4 || s === 12) [0, 0.011, 0.023].forEach((d) => this.#hiss(t + d, 'bandpass', 1500, d > 0.02 ? 0.16 : 0.02, 0.55, this.bus.clap));
    if (s % 4 === 2) this.#hiss(t, 'highpass', 7500, 0.11, 0.3, this.bus.hat);
    else if (s % 2) this.#hiss(t, 'highpass', 9000, 0.03, 0.12, this.bus.hat);
    if ([2, 6, 7, 10, 14].includes(s)) this.#bass(hz(ROOTS[bar] + (s === 7 ? 12 : 0)), t);
    if ([3, 6, 11, 14].includes(s)) CHORDS[bar].forEach((m) => this.#stab(hz(m), t));
  }

  #osc(type, freq, t, length, out, level) {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(level, t + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + length + 0.02);
    return osc;
  }

  #kick(t) {
    const osc = this.#osc('sine', 48, t, 0.32, this.bus.kick, 1);
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.09);
  }

  #filtered(freq, q, out) {
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.Q.value = q;
    f.frequency.value = freq;
    f.connect(out);
    return f;
  }

  #bass(freq, t) {
    const f = this.#filtered(700, 5, this.bus.bass);
    f.frequency.setValueAtTime(900, t);
    f.frequency.exponentialRampToValueAtTime(180, t + 0.18);
    this.#osc('sawtooth', freq, t, 0.21, f, 0.5);
    this.#osc('sine', freq, t, 0.21, this.bus.bass, 0.4);
  }

  #stab(freq, t) {
    const f = this.#filtered(1900, 1, this.bus.chords);
    this.#osc('sawtooth', freq * 1.003, t, 0.2, f, 0.07);
    this.#osc('sawtooth', freq * 0.997, t, 0.2, f, 0.07);
  }

  #hiss(t, type, freq, length, level, out) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(level, t);
    env.gain.exponentialRampToValueAtTime(0.001, t + length);
    src.connect(f).connect(env).connect(out);
    src.start(t, Math.random() * 0.2, length + 0.02);
  }
}
