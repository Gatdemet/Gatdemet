// Síntesis de sonido en el teléfono (cuerda pulsada Karplus-Strong) y clics de metrónomo.
// La salida va al dispositivo que Android tenga activo (parlante, audífonos o interfaz USB).
import { midiFreq } from './theory.js';

let ctx = null;
let master = null;

export function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext;
    ctx = new C({ latencyHint: 'interactive' });
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function out() { ac(); return master; }

const cache = new Map();

function pluckBuffer(midi) {
  const key = midi;
  if (cache.has(key)) return cache.get(key);
  const c = ac();
  const sr = c.sampleRate;
  const f = midiFreq(midi);
  const len = Math.floor(sr * 2.4);
  const buf = c.createBuffer(1, len, sr);
  const d = buf.getChannelData(0);
  const N = Math.max(2, Math.round(sr / f));
  const ring = new Float32Array(N);
  // Ruido inicial suavizado: ataque menos metálico.
  let prev = 0;
  for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; prev = 0.6 * r + 0.4 * prev; ring[i] = prev; }
  // Las notas agudas decaen algo más rápido.
  const damp = 0.9965 - Math.min(0.004, (f - 80) / 400000);
  let idx = 0, peak = 0;
  for (let i = 0; i < len; i++) {
    const a = ring[idx], b = ring[(idx + 1) % N];
    d[i] = a;
    ring[idx] = 0.5 * (a + b) * damp;
    idx = (idx + 1) % N;
    const v = Math.abs(a); if (v > peak) peak = v;
  }
  const fade = Math.floor(sr * 0.25);
  const norm = peak > 0 ? 0.7 / peak : 1;
  for (let i = 0; i < len; i++) {
    let g = norm;
    if (i > len - fade) g *= (len - i) / fade;
    d[i] *= g;
  }
  cache.set(key, buf);
  return buf;
}

export function playNote(midi, when = 0, gain = 0.6, dur = null) {
  const c = ac();
  const src = c.createBufferSource();
  src.buffer = pluckBuffer(midi);
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(g).connect(master);
  const t = when || c.currentTime;
  src.start(t);
  if (dur) { g.gain.setValueAtTime(gain, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 0.08); src.stop(t + dur + 0.1); }
  return src;
}

// Rasgueo: notas escalonadas; hacia abajo = de grave a aguda.
export function playChord(midis, when = 0, dir = 'down', gain = 0.35, spread = 0.025) {
  const c = ac();
  const t = when || c.currentTime;
  const list = dir === 'up' ? [...midis].reverse() : midis;
  list.forEach((m, i) => playNote(m, t + i * spread, gain));
}

export function playSequence(midis, step = 0.35, gain = 0.6) {
  const c = ac();
  const t0 = c.currentTime + 0.05;
  midis.forEach((m, i) => playNote(m, t0 + i * step, gain, step * 1.6));
  return t0 + midis.length * step;
}

// Clic de metrónomo: 3 niveles (acento fuerte, acento medio, normal, subdivisión).
export function click(when, level = 1) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  const freq = level === 3 ? 1760 : level === 2 ? 1320 : level === 1 ? 990 : 760;
  const vol = level === 0 ? 0.18 : 0.5;
  o.frequency.value = freq;
  o.type = 'square';
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(vol, when + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  o.connect(g).connect(master);
  o.start(when);
  o.stop(when + 0.06);
}
