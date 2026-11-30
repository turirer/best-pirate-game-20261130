// Synthesized sound with WebAudio: no files, no network. The context starts
// on the first user gesture; every cue is a short oscillator or noise burst.
// Everything is guarded so a browser without audio simply stays silent.

export function createAudio() {
  let ctx = null;
  let windGain = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      src.connect(filter).connect(windGain).connect(ctx.destination);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (!ensure()) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      g.gain.setValueAtTime(gain, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch { /* silent */ }
  }

  function noiseBurst(dur, gain, freq) {
    if (!ensure()) return;
    try {
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(filter).connect(g).connect(ctx.destination);
      src.start();
    } catch { /* silent */ }
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    setWind(level) {
      if (windGain && ctx) {
        try { windGain.gain.setTargetAtTime(Math.min(0.16, level * 0.16), ctx.currentTime, 0.4); } catch { /* silent */ }
      }
    },
    cannon() { noiseBurst(0.35, 0.5, 300); tone(70, 0.3, 'sine', 0.4, 40); },
    splash() { noiseBurst(0.18, 0.18, 900); },
    hit() { noiseBurst(0.25, 0.35, 500); tone(120, 0.2, 'square', 0.15, 60); },
    coin() { tone(880, 0.12, 'sine', 0.2); setTimeout(() => tone(1320, 0.18, 'sine', 0.18), 70); },
    dig() { noiseBurst(0.2, 0.2, 700); tone(520, 0.25, 'triangle', 0.2, 780); },
    bell() { tone(660, 0.5, 'sine', 0.2); },
  };
}
