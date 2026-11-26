// SKYFERRY sound: everything synthesized with WebAudio, no audio files.
// Engine hum follows throttle, plus chimes, dings, thuds and storm rumble.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;
  let started = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      // Engine: two detuned saws through a low-pass, pitch follows throttle.
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 55;
      engineOsc2 = ctx.createOscillator();
      engineOsc2.type = 'sawtooth';
      engineOsc2.frequency.value = 82;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(filt);
      engineOsc2.connect(filt);
      filt.connect(engineGain);
      engineGain.connect(master);
      engineOsc.start();
      engineOsc2.start();
      // Wind: looped filtered noise, gain follows airspeed.
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;
      const wf = ctx.createBiquadFilter();
      wf.type = 'bandpass';
      wf.frequency.value = 700;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      noise.connect(wf);
      wf.connect(windGain);
      windGain.connect(master);
      noise.start();
      started = true;
      return true;
    } catch (e) {
      return false;
    }
  }

  function blip(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  return {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    setEngine(throttle, speedNorm, inStorm) {
      if (!ensure() || muted) return;
      const f = 48 + throttle * 90 + speedNorm * 30;
      engineOsc.frequency.setTargetAtTime(f, ctx.currentTime, 0.08);
      engineOsc2.frequency.setTargetAtTime(f * 1.5 + 3, ctx.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.05 + throttle * 0.09, ctx.currentTime, 0.1);
      windGain.gain.setTargetAtTime(speedNorm * (inStorm ? 0.16 : 0.07), ctx.currentTime, 0.15);
    },
    ring() { blip(880, 0.35, 'sine', 0.3, 1320); setTimeout(() => blip(1320, 0.3, 'sine', 0.22, 1760), 70); },
    deliver() { blip(523, 0.18, 'triangle', 0.3); setTimeout(() => blip(784, 0.28, 'triangle', 0.3), 90); },
    land() { blip(140, 0.25, 'sine', 0.4, 70); },
    crash() {
      blip(220, 0.5, 'sawtooth', 0.35, 40);
      setTimeout(() => blip(90, 0.6, 'square', 0.25, 30), 120);
    },
    warn() { blip(660, 0.12, 'square', 0.14); },
    thunder() { blip(70, 0.9, 'sawtooth', 0.22, 35); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.4, 'triangle', 0.28), i * 130));
    },
    get ready() { return started; },
  };
}
