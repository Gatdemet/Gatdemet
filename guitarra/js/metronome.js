// Metrónomo con programación anticipada (Web Audio). Trabaja en corcheas para mostrar rasgueos.
import { ac, click, playChord } from './audio.js';

export const METERS = {
  '2/4': { beats: 2, accents: [3, 1] },
  '3/4': { beats: 3, accents: [3, 1, 1] },
  '4/4': { beats: 4, accents: [3, 1, 1, 1] },
  '6/8': { beats: 6, accents: [3, 1, 1, 2, 1, 1] },
};

// Patrones en corcheas (2 por pulso). '' = la mano pasa sin tocar.
export const PATTERNS = {
  ninguno: { name: 'Sin patrón', steps: null },
  negras: { name: '↓ en negras', perBeat: ['↓', ''] },
  corcheas: { name: '↓↑ en corcheas', perBeat: ['↓', '↑'] },
  folk: { name: '↓ ↓↑ ↑↓↑', bar: ['↓', '', '↓', '↑', '', '↑', '↓', '↑'] },
};

export function patternSteps(patternId, beats) {
  const p = PATTERNS[patternId];
  if (!p || (!p.perBeat && !p.bar)) return null;
  if (p.bar) return beats === 4 ? p.bar : Array.from({ length: beats * 2 }, (_, i) => p.bar[i % p.bar.length]);
  return Array.from({ length: beats * 2 }, (_, i) => p.perBeat[i % 2]);
}

export class Metronome {
  constructor() {
    this.bpm = 80;
    this.meter = '4/4';
    this.subdiv = false;
    this.mute = false;       // sin clic (solo pista)
    this.running = false;
    this.onStep = null;      // (stepInBar, bar) cada corchea
    this.backing = null;     // (bar, beat, time) para pistas de acompañamiento
  }
  get beats() { return METERS[this.meter].beats; }
  start() {
    if (this.running) return;
    const c = ac();
    this.running = true;
    this.step = 0;
    this.next = c.currentTime + 0.12;
    this.timer = setInterval(() => this.tick(), 25);
    this.startedAt = performance.now();
  }
  tick() {
    const c = ac();
    const stepDur = 60 / this.bpm / 2;
    while (this.next < c.currentTime + 0.12) {
      const perBar = this.beats * 2;
      const inBar = this.step % perBar;
      const bar = Math.floor(this.step / perBar);
      const t = this.next;
      if (inBar % 2 === 0) {
        const beat = inBar / 2;
        if (!this.mute) click(t, METERS[this.meter].accents[beat]);
        if (this.backing) this.backing(bar, beat, t);
      } else if (this.subdiv && !this.mute) click(t, 0);
      const delay = Math.max(0, (t - c.currentTime) * 1000);
      setTimeout(() => { if (this.running && this.onStep) this.onStep(inBar, bar); }, delay);
      this.next += stepDur;
      this.step++;
    }
  }
  stop() {
    this.running = false;
    clearInterval(this.timer);
  }
}

// Acompañamiento simple: rasgueo del acorde en los tiempos 1 y 3 (o 1 en compases cortos).
export function chordBacking(getChordMidis) {
  return (bar, beat, t) => {
    const m = getChordMidis(bar);
    if (!m) return;
    if (beat === 0) playChord(m, t, 'down', 0.28);
    else if (beat === 2) playChord(m, t, 'down', 0.18);
  };
}
