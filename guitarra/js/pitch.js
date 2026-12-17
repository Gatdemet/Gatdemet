// Entrada de audio (micrófono o interfaz/pedalera USB por OTG) y detección de altura (YIN).
import { ac } from './audio.js';
import { freqMidi, midiFreq, OPEN_MIDI } from './theory.js';

export function yin(buf, sr, minF = 70, maxF = 1400, threshold = 0.15) {
  const tauMax = Math.min(Math.floor(sr / minF), Math.floor(buf.length / 2));
  const tauMin = Math.max(2, Math.floor(sr / maxF));
  const W = buf.length - tauMax;
  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let sum = 0;
    for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; sum += x * x; }
    d[tau] = sum;
  }
  // Diferencia normalizada acumulada.
  let run = 0;
  d[0] = 1;
  for (let tau = 1; tau <= tauMax; tau++) { run += d[tau]; d[tau] = run ? (d[tau] * tau) / run : 1; }
  let tau = -1;
  for (let t = tauMin; t < tauMax; t++) {
    if (d[t] < threshold) {
      while (t + 1 < tauMax && d[t + 1] < d[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;
  const a = d[tau - 1], b = d[tau], c = d[tau + 1] ?? b;
  const den = a + c - 2 * b;
  const shift = den ? (a - c) / (2 * den) : 0;
  return { freq: sr / (tau + shift), clarity: 1 - b };
}

class AudioInput {
  constructor() { this.listeners = new Set(); this.running = false; this.deviceId = ''; this.label = ''; }

  async start(deviceId = '') {
    if (this.running && deviceId === this.deviceId) return;
    this.stop();
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Este navegador no permite captar audio.');
    const audio = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
    if (deviceId) audio.deviceId = { exact: deviceId };
    this.stream = await navigator.mediaDevices.getUserMedia({ audio });
    const track = this.stream.getAudioTracks()[0];
    this.label = track?.label || 'Entrada de audio';
    this.deviceId = deviceId;
    const c = ac();
    this.src = c.createMediaStreamSource(this.stream);
    this.an = c.createAnalyser();
    this.an.fftSize = 4096;
    this.src.connect(this.an);
    this.buf = new Float32Array(this.an.fftSize);
    this.running = true;
    this.timer = setInterval(() => this.analyse(), 45);
  }

  analyse() {
    if (!this.running) return;
    this.an.getFloatTimeDomainData(this.buf);
    let rms = 0;
    for (let i = 0; i < this.buf.length; i++) rms += this.buf[i] * this.buf[i];
    rms = Math.sqrt(rms / this.buf.length);
    let res = null;
    if (rms > 0.008) {
      // Límite inferior: un poco bajo la cuerda más grave del instrumento (bajo de 5: Si = 30,9 Hz).
      const lo = Math.min(60, midiFreq(OPEN_MIDI[0]) * 0.85);
      const y = yin(this.buf, ac().sampleRate, lo < 60 ? lo : 70);
      if (y && y.freq > lo && y.freq < 1500) {
        const m = freqMidi(y.freq);
        const midi = Math.round(m);
        res = { freq: y.freq, midi, cents: Math.round((m - midi) * 100), rms, clarity: y.clarity };
      }
    }
    this.listeners.forEach(fn => fn(res, rms));
  }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  stop() {
    clearInterval(this.timer);
    this.running = false;
    try { this.src?.disconnect(); } catch { /* ignore */ }
    this.stream?.getTracks().forEach(t => t.stop());
    this.stream = null;
  }
}

export const input = new AudioInput();

export async function listInputs() {
  if (!navigator.mediaDevices?.enumerateDevices) return [];
  const all = await navigator.mediaDevices.enumerateDevices();
  return all.filter(d => d.kind === 'audioinput');
}

// Exige la misma nota en varias lecturas seguidas antes de darla por tocada.
export class Stabilizer {
  constructor(frames = 3) { this.frames = frames; this.last = null; this.count = 0; }
  push(res) {
    if (!res || Math.abs(res.cents) > 45) { this.last = null; this.count = 0; return null; }
    if (res.midi === this.last) this.count++; else { this.last = res.midi; this.count = 1; }
    return this.count >= this.frames ? res.midi : null;
  }
  reset() { this.last = null; this.count = 0; }
}
