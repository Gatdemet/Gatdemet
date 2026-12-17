// Solos de ejemplo (originales de esta app) y lectura de tablaturas en texto.
// Notación compacta: "c.t:d" = cuerda c (1 = Mi aguda … 6 = Mi grave), traste t, duración d en pulsos; "r:d" = silencio.
import { OPEN_MIDI, INSTRUMENTS, midiAt, mod, pentBox } from './theory.js';

// inst: afinación con la que se escribió el solo ('guitarra' o 'bajo4'). Se guarda c (número de cuerda,
// 1 = la más aguda) para poder ubicarlo en un bajo de 5 cuerdas (ver notesFor).
function seq(bars, inst = 'guitarra') {
  const open = INSTRUMENTS[inst].open;
  const notes = [];
  let t = 0;
  bars.forEach((bar, b) => {
    const start = t;
    bar.trim().split(/\s+/).forEach(tok => {
      const [pos, d] = tok.split(':');
      const dur = Number(d);
      if (pos !== 'r') {
        const [c, f] = pos.split('.').map(Number);
        const s = open.length - c;
        notes.push({ t, d: dur, s, c, f, midi: open[s] + f, bar: b });
      }
      t += dur;
    });
    if (Math.abs(t - start - 4) > 1e-6) throw new Error(`Compás ${b + 1} suma ${t - start} pulsos`);
  });
  return notes;
}

const ch = (pc, type, prefer) => ({ pc, type, prefer });
const A7 = ch(9, 'dom7'), D7 = ch(2, 'dom7'), E7 = ch(4, 'dom7');

export const BUILTIN_SOLOS = [
  {
    id: 'blues-la', title: 'Blues en La · forma 1', level: 'Nivel 8', bpm: 80,
    sel: { by: 'nota', tonicPc: 9, scaleId: 'blues' }, boxRoot: 9,
    desc: '12 compases sobre La7, Re7 y Mi7. Todo en la forma 1 (trastes 5 a 8) con la nota de blues (Mi♭). Cada cambio de acorde empieza en una nota del acorde.',
    chords: [A7, A7, A7, A7, D7, D7, A7, A7, E7, D7, A7, E7],
    notes: seq([
      '3.7:0.5 3.5:0.5 4.7:1 r:0.5 2.5:0.5 2.8:1',
      '1.5:1.5 2.8:0.5 2.5:1 3.7:1',
      '3.5:0.5 3.7:0.5 3.8:0.5 3.7:0.5 3.5:1 4.7:1',
      'r:2 4.5:0.5 4.7:0.5 5.5:0.5 5.7:0.5',
      '3.7:1 2.5:0.5 2.8:0.5 1.5:1 2.8:1',
      '1.8:1 1.5:0.5 2.8:0.5 2.5:1 3.5:1',
      '4.7:1.5 3.5:0.5 3.7:1 4.7:1',
      '6.5:2 r:1 5.7:1',
      '5.7:1 4.5:0.5 4.7:0.5 3.7:1 2.5:1',
      '3.7:1.5 3.5:0.5 4.7:1 3.7:1',
      '2.5:0.5 2.8:0.5 1.5:2 r:1',
      '5.7:1 5.6:0.5 5.5:0.5 6.8:1 5.7:1',
    ]),
  },
  {
    id: 'forma-2', title: 'La menor · formas 1 y 2', level: 'Nivel 3', bpm: 90,
    sel: { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' }, boxRoot: 9,
    desc: 'Lam, Sol, Fa y Sol. Empieza en la forma 1 y pasa a la forma 2 (trastes 7 a 10).',
    chords: [ch(9, 'menor'), ch(7, 'mayor'), ch(5, 'mayor', 'E'), ch(7, 'mayor'), ch(9, 'menor'), ch(7, 'mayor'), ch(5, 'mayor', 'E'), ch(7, 'mayor')],
    notes: seq([
      '1.5:1 2.8:0.5 2.5:0.5 3.7:1 3.5:1',
      '4.7:0.5 3.5:0.5 3.7:1 2.5:1 2.8:1',
      '2.8:0.5 2.10:0.5 1.8:1 2.10:1 2.8:1',
      '3.9:1 3.7:0.5 4.10:0.5 4.7:1 5.10:1',
      '5.7:0.5 4.7:0.5 4.10:0.5 3.7:0.5 3.9:2',
      '2.8:1.5 2.10:0.5 1.8:1 1.10:1',
      '1.8:1 2.10:1 2.8:0.5 3.9:0.5 3.7:1',
      '4.10:0.5 3.7:0.5 3.9:1 3.7:1 4.7:1',
    ]),
  },
  {
    id: 'dorico-re', title: 'Re dórico', level: 'Nivel 6', bpm: 90,
    sel: { by: 'modo', tonicPc: 2, modeIdx: 1 }, boxRoot: 2,
    desc: 'Rem7 y Sol7. Posición desde el traste 10 de la 6ª cuerda. La nota Si (6ª mayor) es la que da el color dórico.',
    chords: [ch(2, 'm7'), ch(7, 'dom7'), ch(2, 'm7'), ch(7, 'dom7'), ch(2, 'm7'), ch(7, 'dom7'), ch(2, 'm7'), ch(7, 'dom7')],
    notes: seq([
      '4.12:1 3.9:0.5 3.10:0.5 2.10:1 3.12:1',
      '2.12:1 2.10:0.5 3.12:0.5 4.9:1 2.12:1',
      '1.10:1 2.13:0.5 2.12:0.5 2.10:1 3.10:1',
      '3.12:1 4.9:1 4.10:1 4.12:1',
      '6.10:0.5 6.12:0.5 6.13:0.5 5.10:0.5 5.12:1 4.9:1',
      '4.10:0.5 4.12:0.5 3.9:1 3.10:1 3.12:1',
      '2.10:1 2.12:0.5 2.13:0.5 1.10:2',
      '1.12:1 1.10:1 2.12:1 2.10:1',
    ]),
  },
  {
    id: 'do-mayor', title: 'Do mayor melódico', level: 'Nivel 5', bpm: 85,
    sel: { by: 'nota', tonicPc: 0, scaleId: 'mayor' }, boxRoot: 9,
    desc: 'Do, Lam, Fa y Sol. Escala mayor en una posición desde el traste 8.',
    chords: [ch(0, 'mayor'), ch(9, 'menor'), ch(5, 'mayor', 'E'), ch(7, 'mayor'), ch(0, 'mayor'), ch(9, 'menor'), ch(5, 'mayor', 'E'), ch(7, 'mayor')],
    notes: seq([
      '4.10:1 3.7:0.5 3.9:0.5 2.8:2',
      '2.10:1 2.8:0.5 3.9:0.5 4.7:2',
      '3.10:1 2.8:0.5 2.10:0.5 1.8:2',
      '1.7:1 2.10:0.5 2.8:0.5 3.7:2',
      '5.7:0.5 5.8:0.5 5.10:0.5 4.7:0.5 4.9:0.5 4.10:0.5 3.7:0.5 3.9:0.5',
      '3.10:1 3.9:0.5 3.7:0.5 4.10:1 4.7:1',
      '4.10:1 3.10:1 2.10:1 1.8:1',
      '3.7:0.5 3.9:0.5 2.8:1 1.7:1 1.8:1',
    ]),
  },
  // ---------- Líneas de bajo (c = cuerda desde la 1ª: 1 Sol, 2 Re, 3 La, 4 Mi) ----------
  {
    id: 'bajo-raiz-quinta', inst: 'bajo4', title: 'Raíz, quinta y octava en Do', level: 'Nivel 3', bpm: 80,
    sel: { by: 'nota', tonicPc: 0, scaleId: 'mayor' }, boxRoot: 0,
    desc: 'Do, Lam, Fa y Sol (I-vi-IV-V). En cada acorde: raíz, quinta, octava y quinta, una nota por pulso.',
    chords: [ch(0, 'mayor'), ch(9, 'menor'), ch(5, 'mayor'), ch(7, 'mayor'), ch(0, 'mayor'), ch(9, 'menor'), ch(5, 'mayor'), ch(7, 'mayor')],
    notes: seq([
      '3.3:1 2.5:1 2.10:1 2.5:1',
      '4.5:1 3.7:1 2.7:1 3.7:1',
      '4.1:1 3.3:1 2.3:1 3.3:1',
      '4.3:1 3.5:1 2.5:1 3.5:1',
      '3.3:1 2.5:1 2.10:1 2.5:1',
      '4.5:1 3.7:1 2.7:1 3.7:1',
      '4.1:1 3.3:1 2.3:1 3.3:1',
      '4.3:1 3.5:1 2.5:1 4.3:1',
    ], 'bajo4'),
  },
  {
    id: 'bajo-boogie-la', inst: 'bajo4', title: 'Boogie de blues en La', level: 'Nivel 6', bpm: 90,
    sel: { by: 'nota', tonicPc: 9, scaleId: 'blues' }, boxRoot: 9,
    desc: '12 compases sobre La7, Re7 y Mi7. El mismo dibujo en cada acorde: raíz, 3ª, 5ª, 6ª, ♭7ª y de vuelta, en corcheas.',
    chords: [A7, A7, A7, A7, D7, D7, A7, A7, E7, D7, A7, E7],
    notes: seq((() => {
      const A = '4.5:0.5 3.4:0.5 3.7:0.5 2.4:0.5 2.5:0.5 2.4:0.5 3.7:0.5 3.4:0.5';
      const D = '3.5:0.5 2.4:0.5 2.7:0.5 1.4:0.5 1.5:0.5 1.4:0.5 2.7:0.5 2.4:0.5';
      const E = '3.7:0.5 2.6:0.5 2.9:0.5 1.6:0.5 1.7:0.5 1.6:0.5 2.9:0.5 2.6:0.5';
      return [A, A, A, A, D, D, A, A, E, D, A, '3.7:1 2.6:1 2.9:1 1.7:1'];
    })(), 'bajo4'),
  },
];

// Familia de instrumento de un solo y si se puede tocar con el instrumento actual.
export const soloFamily = solo => (solo.inst && solo.inst !== 'guitarra' ? 'bajo' : 'guitarra');
export const fitsInstrument = (solo, inst) => soloFamily(solo) === (inst === 'guitarra' ? 'guitarra' : 'bajo');
// Notas ubicadas en las cuerdas del instrumento actual (un solo de bajo de 4 cuerdas cabe en uno de 5).
export function notesFor(solo) {
  const n = OPEN_MIDI.length;
  return solo.notes.map(x => (x.c ? { ...x, s: n - x.c, midi: OPEN_MIDI[n - x.c] + x.f } : { ...x }));
}

// ---------- Tablaturas en texto (ASCII) ----------
const TAB_LINE = /^\s*([A-Ga-g][#b]?)?\s*[|:]?([-0-9|hpbr\/\\~x.()<>^v ]*[-|][-0-9|hpbr\/\\~x.()<>^v ]*)$/;

/**
 * Lee una tablatura de N líneas (una por cuerda del instrumento) (1ª cuerda arriba). Admite varios sistemas seguidos.
 * charsPerBeat: caracteres de la tablatura que equivalen a un pulso (no hay ritmo en las tablaturas de texto).
 */
export function parseTab(text, charsPerBeat = 4, nLines = OPEN_MIDI.length, trimStart = true) {
  const rows = text.replace(/\t/g, '    ').split(/\r?\n/);
  const blocks = [];
  let cur = [];
  for (const raw of rows) {
    const m = raw.match(TAB_LINE);
    if (m && /[-]/.test(m[2])) { cur.push(m[2]); if (cur.length === nLines) { blocks.push(cur); cur = []; } }
    else cur = [];
  }
  if (!blocks.length) throw new Error(`No encontré ${nLines} líneas de tablatura seguidas (de la 1ª a la ${nLines}ª cuerda).`);
  const notes = [];
  let offset = 0;
  for (const b of blocks) {
    const len = Math.max(...b.map(l => l.length));
    b.forEach((line, row) => {
      const c = row + 1;
      const s = OPEN_MIDI.length - c;
      if (s < 0) return; // cuerda que este instrumento no tiene
      const re = /\d{1,2}/g;
      let m;
      while ((m = re.exec(line))) {
        const f = Number(m[0]);
        if (f > 24) continue;
        notes.push({ t: (offset + m.index) / charsPerBeat, s, c, f, midi: midiAt(s, f) });
      }
    });
    offset += len;
  }
  notes.sort((a, b) => a.t - b.t || a.s - b.s);
  // Se quita el silencio inicial, salvo en las tablaturas que vienen de una improvisación (van alineadas con los acordes).
  const t0 = trimStart ? Math.floor(notes[0].t) : 0;
  notes.forEach(n => { n.t -= t0; });
  const times = [...new Set(notes.map(n => n.t))];
  notes.forEach(n => {
    const nx = times.find(x => x > n.t);
    n.d = Math.max(0.25, Math.min(2, (nx ?? n.t + 1) - n.t));
    n.bar = Math.floor(n.t / 4);
  });
  return notes;
}

// Acordes por compás escritos como "Am G F G" o "A7 D7".
const ROOTS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function parseChords(text) {
  const out = [];
  for (const tok of (text || '').trim().split(/\s+/).filter(Boolean)) {
    const m = tok.match(/^([A-G])([#b♯♭]?)(maj7|m7|m|7)?$/);
    if (!m) throw new Error(`No reconozco el acorde "${tok}". Usa por ejemplo Am, G, F#m, Bb7, Cmaj7.`);
    const pc = mod(ROOTS[m[1]] + (/[#♯]/.test(m[2]) ? 1 : /[b♭]/.test(m[2]) ? -1 : 0), 12);
    const type = { m: 'menor', 7: 'dom7', m7: 'm7', maj7: 'maj7' }[m[3]] || 'mayor';
    out.push({ pc, type });
  }
  return out;
}

// Forma de pentatónica (0..4) en que cae una posición, según el rango de trastes de cada forma.
export function formOf(s, f, boxRoot) {
  let best = null;
  for (let k = 0; k < 5; k++) {
    const b = pentBox(boxRoot, k, 24);
    if (!b) continue;
    for (const sh of [0, 12, -12]) {
      const fs = b.filter(p => p.s === s).map(p => p.f + sh);
      if (!fs.length || Math.min(...fs) < 0) continue;
      const lo = Math.min(...fs), hi = Math.max(...fs);
      if (f >= lo && f <= hi) return k;
      const dist = f < lo ? lo - f : f - hi;
      if (dist <= 1 && (!best || dist < best.dist)) best = { k, dist };
    }
  }
  return best ? best.k : null;
}

// ---------- Solos guardados por el usuario ----------
const KEY = 'guitarra.solos.v1';
export function loadUserSolos() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } }
export function saveUserSolos(list) { localStorage.setItem(KEY, JSON.stringify(list)); }

// Arma un solo reproducible a partir de lo guardado.
export function buildUserSolo(u) {
  const notes = parseTab(u.tab, u.cpb || 4, u.lines || 6, !u.keepStart);
  if (!notes.length) throw new Error('La tablatura no tiene notas para este instrumento.');
  const chords = u.chords ? parseChords(u.chords) : [];
  const sel = u.sel || { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' };
  const boxRoot = sel.by === 'modo' ? ([0, 3, 4].includes(sel.modeIdx) ? mod(sel.tonicPc - 3, 12) : sel.tonicPc) : sel.scaleId === 'mayor' || sel.scaleId === 'pent_mayor' ? mod(sel.tonicPc - 3, 12) : sel.tonicPc;
  return { id: u.id, inst: u.inst || 'guitarra', title: u.title || 'Mi tablatura', bpm: u.bpm || 80, sel, boxRoot, chords, notes, user: true, desc: 'Tablatura propia.' };
}
