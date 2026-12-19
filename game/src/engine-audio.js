// Thread the Storm — procedural WebAudio: engine growl tied to throttle,
// wind rush tied to speed, gate chimes, radio squelch, storm rumble.
// No audio files; everything is oscillators and filtered noise.
export class StormAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(ctx.destination);

    // Engine: two detuned saws through a lowpass, pitch follows throttle.
    this.engineOsc = ctx.createOscillator(); this.engineOsc.type = 'sawtooth';
    this.engineOsc2 = ctx.createOscillator(); this.engineOsc2.type = 'square';
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 420;
    this.engineGain = ctx.createGain(); this.engineGain.gain.value = 0.0;
    this.engineOsc.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain).connect(this.master);
    this.engineOsc.start(); this.engineOsc2.start();

    // Wind + storm: looped noise buffer, two bandpasses.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const noise = (type, freq, q) => {
      const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
      const gain = ctx.createGain(); gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.master);
      src.start();
      return { filter, gain };
    };
    this.wind = noise('bandpass', 900, 0.6);
    this.storm = noise('lowpass', 240, 0.4);
  }

  update(f) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const rpm = 52 + f.throttle * 88 + f.speed * 0.22;
    this.engineOsc.frequency.setTargetAtTime(rpm, t, 0.08);
    this.engineOsc2.frequency.setTargetAtTime(rpm * 0.5 + 2, t, 0.08);
    this.engineFilter.frequency.setTargetAtTime(320 + f.throttle * 760, t, 0.1);
    this.engineGain.gain.setTargetAtTime(f.state === 'flying' ? 0.055 + f.throttle * 0.075 : 0.012, t, 0.12);
    this.wind.gain.gain.setTargetAtTime(Math.min(0.16, f.speed * 0.0016), t, 0.2);
    this.wind.filter.frequency.setTargetAtTime(600 + f.speed * 9, t, 0.2);
    const closeness = Math.max(0, 1 - f.vesperNM / 11);
    this.storm.gain.gain.setTargetAtTime(closeness * closeness * 0.24, t, 0.4);
  }

  blip(freq, dur = 0.14, type = 'sine', vol = 0.16, when = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx, t = ctx.currentTime + when;
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  gate(combo) { this.blip(660 + combo * 60, 0.16); this.blip(990 + combo * 60, 0.22, 'sine', 0.13, 0.07); }
  miss() { this.blip(196, 0.3, 'triangle', 0.18); this.blip(147, 0.36, 'triangle', 0.15, 0.1); }
  radio() { this.blip(1560, 0.05, 'square', 0.045); this.blip(1180, 0.05, 'square', 0.04, 0.07); }
  stall() { this.blip(880, 0.11, 'square', 0.07); }
  touchdown() {
    this.blip(392, 0.2, 'triangle', 0.16); this.blip(523, 0.24, 'triangle', 0.16, 0.13);
    this.blip(784, 0.4, 'triangle', 0.18, 0.27);
  }
  crash() { this.blip(82, 0.7, 'sawtooth', 0.22); this.blip(55, 0.9, 'triangle', 0.2, 0.08); }
  click() { this.blip(740, 0.06, 'triangle', 0.1); }
}
