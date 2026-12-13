// audio.js — tiny synthesised cues, no audio files. The context is created on
// the first user gesture; everything is a short oscillator or noise burst.

let ctx = null;
let muted = false;

export function setMuted(v) { muted = v; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(gain, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start(); o.stop(a.currentTime + dur);
}

function noise(dur, gain = 0.06, freq = 900) {
  if (muted) return;
  const a = ac(); if (!a) return;
  const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = a.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export const sfx = {
  play: () => { tone(520, 0.12, 'triangle', 0.05, 240); noise(0.08, 0.03, 1800); },
  hit: () => { noise(0.14, 0.09, 500); tone(140, 0.16, 'square', 0.05, -70); },
  hurt: () => { tone(220, 0.2, 'sawtooth', 0.05, -120); },
  block: () => { tone(340, 0.12, 'triangle', 0.06, 60); },
  burn: () => { noise(0.25, 0.05, 2400); },
  die: () => { tone(300, 0.4, 'triangle', 0.07, -240); noise(0.3, 0.05, 400); },
  coin: () => { tone(990, 0.09, 'sine', 0.05); setTimeout(() => tone(1320, 0.14, 'sine', 0.05), 70); },
  pick: () => { tone(660, 0.12, 'triangle', 0.06, 220); },
  turn: () => { tone(440, 0.1, 'sine', 0.04, -80); },
  win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.06), i * 130)); },
  lose: () => { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.06), i * 170)); },
  click: () => { tone(700, 0.05, 'sine', 0.03); },
};
