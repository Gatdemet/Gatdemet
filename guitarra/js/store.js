// Ajustes y progreso, guardados solo en el teléfono (localStorage).
import { setInstrument } from './theory.js';
const KS = 'guitarra.ajustes.v1';
const KP = 'guitarra.progreso.v1';

const DEFAULT_SETTINGS = { hand: null, frets: 22, notation: 'ambas', inputDevice: '', instrument: 'guitarra' };
const DEFAULT_PROGRESS = { lessons: {}, exercises: {}, unlocked: [0], minutes: 0, days: [] };

function load(k, d) {
  try { return { ...d, ...(JSON.parse(localStorage.getItem(k)) || {}) }; } catch { return { ...d }; }
}

export const settings = load(KS, DEFAULT_SETTINGS);
export const progress = load(KP, DEFAULT_PROGRESS);
setInstrument(settings.instrument);

export function saveSettings() { localStorage.setItem(KS, JSON.stringify(settings)); }
export function saveProgress() { localStorage.setItem(KP, JSON.stringify(progress)); }

export function resetProgress() {
  Object.keys(progress).forEach(k => delete progress[k]);
  Object.assign(progress, JSON.parse(JSON.stringify(DEFAULT_PROGRESS)));
  saveProgress();
}

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function addPractice(minutes) {
  progress.minutes = Math.round((progress.minutes + minutes) * 100) / 100;
  const t = today();
  if (!progress.days.includes(t)) progress.days.push(t);
  if (progress.days.length > 400) progress.days = progress.days.slice(-400);
  saveProgress();
}

export function streak() {
  const set = new Set(progress.days);
  const d = new Date();
  const key = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  if (!set.has(key(d))) d.setDate(d.getDate() - 1); // la racha sigue viva si practicaste ayer
  let n = 0;
  while (set.has(key(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function lessonPassed(id) { return !!progress.lessons[id]?.passed; }
export function exerciseDone(id) { return !!progress.exercises[id]?.done; }

export function recordLesson(id, score) {
  const prev = progress.lessons[id] || {};
  progress.lessons[id] = { best: Math.max(prev.best || 0, score), passed: prev.passed || score >= 0.8 };
  saveProgress();
}

export function recordExercise(id, result = {}) {
  const prev = progress.exercises[id] || {};
  const best = result.score != null ? Math.max(prev.best || 0, result.score) : prev.best;
  progress.exercises[id] = { ...prev, done: true, best, last: today() };
  saveProgress();
}

export function unlock(levelId) {
  if (!progress.unlocked.includes(levelId)) { progress.unlocked.push(levelId); saveProgress(); }
}

export const mastil = () => (settings.hand === 'zurdo' ? 'derecha' : 'izquierda');
export const rasgueo = () => (settings.hand === 'zurdo' ? 'izquierda' : 'derecha');
