// Teoría musical: nombres de notas, escalas, modos, formas de la pentatónica.
// Módulo puro (sin DOM) para poder probarlo en Node.

export const LATIN = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
// Índice de cuerda: 0 = 6ª (Mi grave) … 5 = 1ª (Mi aguda). Afinación estándar en MIDI.
export const OPEN_MIDI = [40, 45, 50, 55, 59, 64];
export const STRING_LABEL = ['6ª', '5ª', '4ª', '3ª', '2ª', '1ª'];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];

export const mod = (n, m) => ((n % m) + m) % m;
const normAcc = d => mod(d + 6, 12) - 6;

export const pcOf = n => mod(LETTER_PC[n.letter] + n.acc, 12);
export const accStr = a => (a > 0 ? '♯'.repeat(a) : a < 0 ? '♭'.repeat(-a) : '');
export const latin = n => LATIN[n.letter] + accStr(n.acc);
export const letter = n => LETTERS[n.letter] + accStr(n.acc);

export function noteName(n, notation = 'ambas') {
  if (notation === 'latina') return latin(n);
  if (notation === 'americana') return letter(n);
  return `${latin(n)} (${letter(n)})`;
}

const SHARP_SPELL = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [5, 0], [5, 1], [6, 0]];
const FLAT_SPELL = [[0, 0], [1, -1], [1, 0], [2, -1], [2, 0], [3, 0], [4, -1], [4, 0], [5, -1], [5, 0], [6, -1], [6, 0]];
export function spellPc(pc, pref = 'sharp') {
  const t = (pref === 'flat' ? FLAT_SPELL : SHARP_SPELL)[mod(pc, 12)];
  return { letter: t[0], acc: t[1] };
}

export const midiFreq = m => 440 * 2 ** ((m - 69) / 12);
export const freqMidi = f => 69 + 12 * Math.log2(f / 440);
export const midiAt = (s, f) => OPEN_MIDI[s] + f;
export const midiOctave = m => Math.floor(m / 12) - 1;

// Escalas "por nota". letters = desplazamiento de letra de cada grado respecto de la tónica.
export const SCALES = {
  pent_menor: { id: 'pent_menor', name: 'Pentatónica menor', intervals: [0, 3, 5, 7, 10], letters: [0, 2, 3, 4, 6] },
  pent_mayor: { id: 'pent_mayor', name: 'Pentatónica mayor', intervals: [0, 2, 4, 7, 9], letters: [0, 1, 2, 4, 5] },
  mayor: { id: 'mayor', name: 'Mayor', intervals: [0, 2, 4, 5, 7, 9, 11], letters: [0, 1, 2, 3, 4, 5, 6] },
  menor: { id: 'menor', name: 'Menor natural', intervals: [0, 2, 3, 5, 7, 8, 10], letters: [0, 1, 2, 3, 4, 5, 6] },
  blues: { id: 'blues', name: 'Blues', intervals: [0, 3, 5, 6, 7, 10], letters: [0, 2, 3, 4, 4, 6] },
};

export const MODES = [
  { i: 0, id: 'jonico', name: 'Jónico' },
  { i: 1, id: 'dorico', name: 'Dórico' },
  { i: 2, id: 'frigio', name: 'Frigio' },
  { i: 3, id: 'lidio', name: 'Lidio' },
  { i: 4, id: 'mixolidio', name: 'Mixolidio' },
  { i: 5, id: 'eolico', name: 'Eólico' },
  { i: 6, id: 'locrio', name: 'Locrio' },
];

export function modeScale(i) {
  return {
    id: MODES[i].id,
    name: MODES[i].name,
    intervals: MAJOR.map((_, k) => mod(MAJOR[(k + i) % 7] - MAJOR[i], 12)),
    letters: [0, 1, 2, 3, 4, 5, 6],
  };
}

export function spellScale(tonic, scale) {
  const t = pcOf(tonic);
  return scale.intervals.map((iv, i) => {
    const l = (tonic.letter + scale.letters[i]) % 7;
    return { letter: l, acc: normAcc(t + iv - LETTER_PC[l]) };
  });
}

// Elige la ortografía de la tónica (♯ o ♭) que deja menos alteraciones en la escala.
export function bestTonic(pc, scale) {
  const cands = [spellPc(pc, 'sharp'), spellPc(pc, 'flat')];
  let best = cands[0], bestScore = Infinity;
  for (const c of cands) {
    const s = spellScale(c, scale).reduce((a, n) => a + Math.abs(n.acc) * (Math.abs(n.acc) > 1 ? 3 : 1), 0);
    if (s < bestScore) { best = c; bestScore = s; }
  }
  return best;
}

export function degreeLabel(iv, letterOffset) {
  return accStr(normAcc(iv - MAJOR[letterOffset])) + (letterOffset + 1);
}

// Escala mayor de la que proviene un modo (Re dórico -> Do mayor).
export function parentMajor(tonic, modeIdx) {
  const l = mod(tonic.letter - modeIdx, 7);
  return { letter: l, acc: normAcc(pcOf(tonic) - MAJOR[modeIdx] - LETTER_PC[l]) };
}

// sel = { by: 'nota'|'modo', tonicPc, scaleId, modeIdx }
export function resolveSelection(sel) {
  const scale = sel.by === 'modo' ? modeScale(sel.modeIdx) : SCALES[sel.scaleId];
  const tonic = bestTonic(sel.tonicPc, scale);
  const notes = spellScale(tonic, scale);
  const degrees = scale.intervals.map((iv, i) => degreeLabel(iv, scale.letters[i]));
  const pcs = notes.map(pcOf);
  const r = { sel, scale, tonic, notes, degrees, pcs };
  if (sel.by === 'modo') r.parent = parentMajor(tonic, sel.modeIdx);
  // Raíz menor para las formas de la pentatónica (numeradas desde la forma 1 de la menor).
  if (sel.by === 'nota' && (sel.scaleId === 'pent_menor' || sel.scaleId === 'blues')) r.boxRootPc = mod(sel.tonicPc, 12);
  if (sel.by === 'nota' && sel.scaleId === 'pent_mayor') r.boxRootPc = mod(sel.tonicPc - 3, 12);
  return r;
}

export function selectionTitle(r, notation = 'ambas') {
  return `${noteName(r.tonic, notation)} ${r.sel.by === 'modo' ? r.scale.name.toLowerCase() : r.scale.name.toLowerCase()}`;
}

// Nota en una posición según una escala resuelta (si pertenece) o con ♯ por defecto.
export function spellAt(s, f, r) {
  const pc = mod(midiAt(s, f), 12);
  if (r) {
    const i = r.pcs.indexOf(pc);
    if (i >= 0) return { note: r.notes[i], degree: r.degrees[i], index: i };
  }
  return { note: spellPc(pc), degree: null, index: -1 };
}

// Formas (cajas) de la pentatónica menor. k = 0..4 (forma 1..5). Dos notas por cuerda.
const MINOR_PENT = [0, 3, 5, 7, 10];
export function pentBox(minorRootPc, k, maxFret = 22) {
  const r = mod(minorRootPc - 4, 12); // traste de la raíz en la 6ª cuerda (Mi = pc 4)
  const seq = [];
  let deg = k, oct = 0;
  for (let n = 0; n < 12; n++) {
    seq.push(OPEN_MIDI[0] + r + MINOR_PENT[deg] + 12 * oct);
    deg++;
    if (deg === 5) { deg = 0; oct++; }
  }
  let pos = seq.map((m, n) => { const s = Math.floor(n / 2); return { s, f: m - OPEN_MIDI[s], midi: m }; });
  const minF = Math.min(...pos.map(p => p.f)), maxF = Math.max(...pos.map(p => p.f));
  let shift = 0;
  if (minF < 0) shift = 12;
  else if (maxF > maxFret && minF - 12 >= 0) shift = -12;
  if (shift) pos = pos.map(p => ({ s: p.s, f: p.f + shift, midi: p.midi + shift }));
  if (Math.max(...pos.map(p => p.f)) > maxFret) return null;
  return pos;
}

export function rootFretLowE(pc) { return mod(pc - 4, 12); }

// Acordes abiertos del Nivel 1. frets: -1 = no se toca. Cuerdas de 6ª a 1ª.
export const CHORDS = {
  Em: { sym: 'Em', latin: 'Mim', name: 'Mi menor', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0] },
  Am: { sym: 'Am', latin: 'Lam', name: 'La menor', frets: [-1, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] },
  E: { sym: 'E', latin: 'Mi', name: 'Mi mayor', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] },
  A: { sym: 'A', latin: 'La', name: 'La mayor', frets: [-1, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] },
  D: { sym: 'D', latin: 'Re', name: 'Re mayor', frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
  G: { sym: 'G', latin: 'Sol', name: 'Sol mayor', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
  C: { sym: 'C', latin: 'Do', name: 'Do mayor', frets: [-1, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
};
export const chordMidis = c => c.frets.map((f, s) => (f < 0 ? null : midiAt(s, f))).filter(m => m !== null);
export const chordLabel = (c, notation = 'ambas') =>
  notation === 'latina' ? c.latin : notation === 'americana' ? c.sym : `${c.latin} (${c.sym})`;

// Nombre de la cuerda al aire para mostrar ("La (A), 5ª").
export function openStringName(s, notation = 'ambas') {
  const n = spellPc(OPEN_MIDI[s] % 12);
  const extra = s === 0 ? ' grave' : s === 5 ? ' aguda' : '';
  return `${noteName(n, notation)}${extra}, ${STRING_LABEL[s]} cuerda`;
}
