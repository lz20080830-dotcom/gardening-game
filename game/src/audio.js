// Petalbrook Garden — tiny synthesized sounds. No audio files: a few
// oscillator blips and filtered noise, made fresh each time they play.
// The garden is quiet until the first click (browsers insist on that).

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freqA, freqB, seconds, type = 'sine', gain = 0.12) {
  const a = ac(); if (!a || muted) return;
  const o = a.createOscillator(), g = a.createGain();
  const t = a.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(freqA, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, freqB), t + seconds);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + seconds);
}

function noise(seconds, freq, gain = 0.10) {
  const a = ac(); if (!a || muted) return;
  const len = Math.floor(a.sampleRate * seconds);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export const sfx = {
  plant() { blip(300, 140, 0.12, 'triangle', 0.14); },
  water() { noise(0.35, 900, 0.12); },
  harvest() { blip(660, 990, 0.12, 'sine', 0.12); setTimeout(() => blip(880, 1320, 0.14, 'sine', 0.10), 60); },
  coin() { blip(1180, 1180, 0.07, 'square', 0.06); setTimeout(() => blip(1560, 1560, 0.12, 'square', 0.06), 55); },
  buy() { blip(520, 780, 0.1, 'triangle', 0.12); },
  error() { blip(180, 120, 0.16, 'sawtooth', 0.07); },
  day() { blip(392, 392, 0.16, 'sine', 0.09); setTimeout(() => blip(523, 523, 0.2, 'sine', 0.09), 130); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
};
