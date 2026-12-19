// Procedural sound: engine hum follows the throttle, wind follows speed,
// a soft chime for rings, a thud for arrivals you would rather forget.
export class FlightAudio {
  constructor() { this.ctx = null; this.muted = false; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.ctx = ctx;
      this.master = ctx.createGain(); this.master.gain.value = 0.5;
      this.master.connect(ctx.destination);
      // Engine: two detuned saws through a low-pass, pitch = throttle.
      this.engine = ctx.createOscillator(); this.engine.type = 'sawtooth';
      this.engine2 = ctx.createOscillator(); this.engine2.type = 'square';
      this.engineFilter = ctx.createBiquadFilter(); this.engineFilter.type = 'lowpass';
      this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0;
      this.engine.connect(this.engineFilter); this.engine2.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain); this.engineGain.connect(this.master);
      this.engine.start(); this.engine2.start();
      // Wind: filtered noise, gain = airspeed.
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.03 * w) / 1.03; data[i] = last * 3; }
      this.wind = ctx.createBufferSource(); this.wind.buffer = buf; this.wind.loop = true;
      this.windFilter = ctx.createBiquadFilter(); this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 700;
      this.windGain = ctx.createGain(); this.windGain.gain.value = 0;
      this.wind.connect(this.windFilter); this.windFilter.connect(this.windGain);
      this.windGain.connect(this.master); this.wind.start();
    } catch { this.ctx = null; }
  }
  update(plane, flying) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, on = flying && !this.muted;
    const rpm = 42 + plane.throttle * 95 + plane.speed * 0.35;
    this.engine.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engine2.frequency.setTargetAtTime(rpm * 0.5 + 2, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(320 + plane.throttle * 900, t, 0.1);
    this.engineGain.gain.setTargetAtTime(on ? 0.028 + plane.throttle * 0.075 : 0, t, 0.12);
    this.windGain.gain.setTargetAtTime(on ? Math.min(0.16, plane.speed / 520) : 0, t, 0.15);
    this.windFilter.frequency.setTargetAtTime(420 + plane.speed * 11, t, 0.2);
  }
  tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + dur + 0.02);
  }
  chime(centre) { this.tone(880, 0.35); this.tone(centre ? 1568 : 1175, 0.5, 'sine', 0.1, 0.09); }
  drop() { this.tone(520, 0.4, 'triangle', 0.08); this.tone(340, 0.55, 'triangle', 0.07, 0.14); }
  thud(hard) { this.tone(hard ? 58 : 84, 0.5, 'sine', 0.3); this.tone(140, 0.25, 'triangle', 0.12); }
  alarm() { this.tone(1180, 0.16, 'square', 0.045); }
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.55, 'triangle', 0.11, i * 0.14)); }
}
