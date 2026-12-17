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

// ---------- Respaldo: exportar e importar todo lo guardado (sin servidor) ----------
const KSOLOS = 'guitarra.solos.v1';
const BACKUP_KEYS = [KS, KP, KSOLOS];
export const BACKUP_APP = 'guitarra';

export function makeBackup() {
  const data = {};
  BACKUP_KEYS.forEach(k => { try { const v = JSON.parse(localStorage.getItem(k)); if (v != null) data[k] = v; } catch { /* clave dañada: se omite */ } });
  return { app: BACKUP_APP, format: 1, created: new Date().toISOString(), data };
}

const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
// Revisa un respaldo antes de escribir nada. Devuelve un texto con el problema o null si está bien.
export function checkBackup(b) {
  if (!isObj(b) || b.app !== BACKUP_APP) return 'El archivo no es un respaldo de esta app.';
  if (b.format !== 1) return 'El respaldo es de una versión que esta app no reconoce.';
  if (!isObj(b.data) || !Object.keys(b.data).length) return 'El respaldo está vacío.';
  if (Object.keys(b.data).some(k => !BACKUP_KEYS.includes(k))) return 'El respaldo trae datos desconocidos.';
  const p = b.data[KP];
  if (p && (!isObj(p) || !isObj(p.lessons || {}) || !isObj(p.exercises || {}) || !Array.isArray(p.unlocked || []) || !Array.isArray(p.days || []))) return 'El progreso del respaldo está dañado.';
  const s = b.data[KS];
  if (s && !isObj(s)) return 'Los ajustes del respaldo están dañados.';
  const so = b.data[KSOLOS];
  if (so && !Array.isArray(so)) return 'Las tablaturas del respaldo están dañadas.';
  return null;
}

// Reemplaza lo guardado por el respaldo (ya revisado). Hay que recargar la app después.
export function restoreBackup(b) {
  BACKUP_KEYS.forEach(k => { if (k in b.data) localStorage.setItem(k, JSON.stringify(b.data[k])); });
}

export function backupSummary(b) {
  const p = b.data[KP] || {};
  return {
    lessons: Object.values(p.lessons || {}).filter(x => x && x.passed).length,
    exercises: Object.values(p.exercises || {}).filter(x => x && x.done).length,
    minutes: Math.round(p.minutes || 0),
    solos: (b.data[KSOLOS] || []).length,
    created: b.created ? new Date(b.created) : null,
  };
}
