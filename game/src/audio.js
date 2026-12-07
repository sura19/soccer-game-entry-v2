// audio.js — every sound is synthesized with WebAudio: no audio files, no
// network, nothing to load. A whistle, a kick, and the crowd going up.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let cheerNodes = [];

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, lowpass) {
    const ac = ensure();
    if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; },
    get muted() { return muted; },
    kick(power = 0.5) {
      tone(140 - power * 50, 0.09, 'sine', 0.25 + power * 0.3);
      noise(0.06, 0.12, 900);
    },
    pass() { tone(520, 0.06, 'triangle', 0.12); },
    whistle(long = false) {
      // Two blasts for a goal or a half, one short blast for kick-off.
      tone(2350, long ? 0.5 : 0.22, 'square', 0.05);
      tone(2350, long ? 0.5 : 0.22, 'square', 0.05, long ? 0.55 : 0.3);
      if (long) tone(2350, 0.7, 'square', 0.05, 1.15);
    },
    cheer() {
      // The crowd going up: filtered noise that swells, then settles.
      stopCheer();
      const ac = ensure();
      if (!ac || muted) return;
      const len = Math.floor(ac.sampleRate * 2.4);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.min(1, i / (ac.sampleRate * 0.15)) * (1 - i / len);
        data[i] = (Math.random() * 2 - 1) * env * 0.6;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      const g = ac.createGain();
      g.gain.value = 0.5;
      src.connect(filter).connect(g).connect(ac.destination);
      src.start();
      cheerNodes.push(src);
    },
  };

  function stopCheer() {
    for (const n of cheerNodes) { try { n.stop(); } catch { /* already stopped */ } }
    cheerNodes = [];
  }
}
