// Teoría musical: nombres de notas, escalas, modos, formas de la pentatónica.
// Módulo puro (sin DOM) para poder probarlo en Node.

export const LATIN = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];
// Instrumentos. Índice de cuerda: 0 = la más grave. Afinación estándar en MIDI (altura real:
// el bajo suena una octava bajo la guitarra; Mi grave del bajo = MIDI 28 = 41,2 Hz).
export const INSTRUMENTS = {
  guitarra: { name: 'Guitarra', short: 'Guitarra', open: [40, 45, 50, 55, 59, 64] },
  bajo4: { name: 'Bajo de 4 cuerdas', short: 'Bajo 4', open: [28, 33, 38, 43] },
  bajo5: { name: 'Bajo de 5 cuerdas', short: 'Bajo 5', open: [23, 28, 33, 38, 43] },
};
// Estos arreglos se modifican en su lugar al cambiar de instrumento (los módulos los comparten).
export const OPEN_MIDI = [40, 45, 50, 55, 59, 64];
export const STRING_LABEL = ['6ª', '5ª', '4ª', '3ª', '2ª', '1ª'];
export let INSTRUMENT = 'guitarra';
export function setInstrument(id) {
  if (!INSTRUMENTS[id]) id = 'guitarra';
  const o = INSTRUMENTS[id].open;
  OPEN_MIDI.length = 0; OPEN_MIDI.push(...o);
  STRING_LABEL.length = 0; STRING_LABEL.push(...o.map((_, i) => `${o.length - i}ª`));
  INSTRUMENT = id;
}
export const NS = () => OPEN_MIDI.length;
export const isBass = () => INSTRUMENT !== 'guitarra';
// Índice de la cuerda cuya nota al aire es el MIDI dado (p. ej. 28 = Mi del bajo), o -1.
export const stringOf = openMidi => OPEN_MIDI.indexOf(openMidi);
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

// ================= Segunda entrega =================

// Tipos de acorde: intervalos desde la raíz.
export const CHORD_TYPES = {
  mayor: { name: 'Mayor', suf: '', latSuf: '', iv: [0, 4, 7] },
  menor: { name: 'Menor', suf: 'm', latSuf: 'm', iv: [0, 3, 7] },
  dom7: { name: 'Séptima (7)', suf: '7', latSuf: '7', iv: [0, 4, 7, 10] },
  m7: { name: 'Menor séptima (m7)', suf: 'm7', latSuf: 'm7', iv: [0, 3, 7, 10] },
  maj7: { name: 'Séptima mayor (maj7)', suf: 'maj7', latSuf: 'maj7', iv: [0, 4, 7, 11] },
};

// Acordes abiertos del diccionario: [raíz pc, tipo, trastes, dedos]
const OPEN_DICT = [
  [0, 'mayor', [-1, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0]],
  [9, 'mayor', [-1, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0]],
  [7, 'mayor', [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3]],
  [4, 'mayor', [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0]],
  [2, 'mayor', [-1, -1, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2]],
  [9, 'menor', [-1, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0]],
  [4, 'menor', [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0]],
  [2, 'menor', [-1, -1, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1]],
  [9, 'dom7', [-1, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0]],
  [2, 'dom7', [-1, -1, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3]],
  [4, 'dom7', [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0]],
  [7, 'dom7', [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1]],
  [0, 'dom7', [-1, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0]],
  [11, 'dom7', [-1, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4]],
  [9, 'm7', [-1, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0]],
  [4, 'm7', [0, 2, 2, 0, 3, 0], [0, 1, 2, 0, 3, 0]],
  [2, 'm7', [-1, -1, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1]],
  [0, 'maj7', [-1, 3, 2, 0, 0, 0], [0, 3, 2, 0, 0, 0]],
  [5, 'maj7', [-1, -1, 3, 2, 1, 0], [0, 0, 3, 2, 1, 0]],
  [9, 'maj7', [-1, 0, 2, 1, 2, 0], [0, 0, 2, 1, 3, 0]],
  [2, 'maj7', [-1, -1, 0, 2, 2, 2], [0, 0, 0, 1, 1, 1]],
];

// Cejillas móviles: desplazamientos respecto del traste de la raíz (null = no se toca).
const BARRE = {
  E: {
    mayor: [[0, 2, 2, 1, 0, 0], [1, 3, 4, 2, 1, 1]],
    menor: [[0, 2, 2, 0, 0, 0], [1, 3, 4, 1, 1, 1]],
    dom7: [[0, 2, 0, 1, 0, 0], [1, 3, 1, 2, 1, 1]],
    m7: [[0, 2, 0, 0, 0, 0], [1, 3, 1, 1, 1, 1]],
    maj7: [[0, null, 1, 1, 0, null], [1, 0, 3, 4, 2, 0]],
  },
  A: {
    mayor: [[null, 0, 2, 2, 2, 0], [0, 1, 2, 3, 4, 1]],
    menor: [[null, 0, 2, 2, 1, 0], [0, 1, 3, 4, 2, 1]],
    dom7: [[null, 0, 2, 0, 2, 0], [0, 1, 3, 1, 4, 1]],
    m7: [[null, 0, 2, 0, 1, 0], [0, 1, 3, 1, 2, 1]],
    maj7: [[null, 0, 2, 1, 2, 0], [0, 1, 3, 2, 4, 1]],
  },
};

export function chordName(rootPc, type, notation = 'ambas', spellPref = null) {
  const t = CHORD_TYPES[type];
  const n = spellPref ? spellPc(rootPc, spellPref) : bestTonic(rootPc, type === 'menor' || type === 'm7' ? SCALES.menor : SCALES.mayor);
  const lat = latin(n) + t.latSuf, am = letter(n) + t.suf;
  return notation === 'latina' ? lat : notation === 'americana' ? am : `${lat} (${am})`;
}

// Devuelve las digitaciones disponibles: abierta (si existe), forma de Mi y forma de La.
export function chordVoicings(rootPc, type) {
  const out = [];
  for (const [r, ty, frets, fingers] of OPEN_DICT) if (r === mod(rootPc, 12) && ty === type) out.push({ kind: 'Abierto', frets, fingers });
  for (const [shape, rootString] of [['E', 0], ['A', 1]]) {
    let base = mod(rootPc - OPEN_MIDI[rootString], 12);
    if (base === 0) base = 12; // la forma con cejilla al aire es el acorde abierto
    const [off, fing] = BARRE[shape][type];
    out.push({ kind: `Cejilla forma ${shape === 'E' ? 'Mi (E)' : 'La (A)'}`, shape, frets: off.map(o => (o == null ? -1 : base + o)), fingers: fing });
  }
  return out;
}

export function chordSpec(rootPc, type, prefer = 'auto') {
  const v = chordVoicings(rootPc, type);
  let pick = v[0];
  if (prefer === 'E') pick = v.find(x => x.shape === 'E');
  if (prefer === 'A') pick = v.find(x => x.shape === 'A');
  return { rootPc: mod(rootPc, 12), type, ...pick };
}

export const specMidis = spec => spec.frets.map((f, s) => (f < 0 ? null : midiAt(s, f))).filter(m => m !== null);

// Formas CAGED: acorde abierto de referencia y su raíz.
export const CAGED = ['C', 'A', 'G', 'E', 'D'];
const CAGED_SHAPES = {
  mayor: { C: [0, [-1, 3, 2, 0, 1, 0]], A: [9, [-1, 0, 2, 2, 2, 0]], G: [7, [3, 2, 0, 0, 0, 3]], E: [4, [0, 2, 2, 1, 0, 0]], D: [2, [-1, -1, 0, 2, 3, 2]] },
  menor: { C: [0, [-1, 3, 1, 0, 1, 3]], A: [9, [-1, 0, 2, 2, 1, 0]], G: [7, [3, 1, 0, 0, 3, 3]], E: [4, [0, 2, 2, 0, 0, 0]], D: [2, [-1, -1, 0, 2, 3, 1]] },
};
export function cagedShape(rootPc, letterId, quality = 'mayor', maxFret = 22) {
  const [r, frets] = CAGED_SHAPES[quality][letterId];
  let shift = mod(rootPc - r, 12);
  let fr = frets.map(f => (f < 0 ? -1 : f + shift));
  if (Math.max(...fr) > maxFret) return null;
  return { letter: letterId, quality, shift, frets: fr };
}
// Forma de pentatónica (0..4) que corresponde a cada forma CAGED, numerada desde la menor relativa.
export const CAGED_TO_BOX = { G: 0, E: 1, D: 2, C: 3, A: 4 };

// Escala en una posición: sube desde la raíz en la 6ª cuerda (traste r) dentro de r-1..r+3.
export function scalePosition(tonicPc, intervals, startFret = null, octaves = 2) {
  const r = startFret ?? mod(tonicPc - 4, 12);
  const root = OPEN_MIDI[0] + r;
  const midis = [];
  for (let o = 0; o <= octaves; o++) for (const iv of intervals) { const m = root + 12 * o + iv; if (m <= root + 12 * octaves) midis.push(m); }
  const out = [];
  let s = 0;
  for (const m of midis) {
    while (s < NS() - 1 && m - OPEN_MIDI[s] > r + 3) s++;
    out.push({ s, f: m - OPEN_MIDI[s], midi: m });
  }
  return out;
}

// Acordes de la escala mayor (tríadas).
export const DIATONIC = [
  { deg: 'I', type: 'mayor' }, { deg: 'ii', type: 'menor' }, { deg: 'iii', type: 'menor' }, { deg: 'IV', type: 'mayor' },
  { deg: 'V', type: 'mayor' }, { deg: 'vi', type: 'menor' }, { deg: 'vii°', type: 'dism' },
];
export function diatonicChord(keyPc, degIdx, notation = 'ambas') {
  const tonic = bestTonic(keyPc, SCALES.mayor);
  const notes = spellScale(tonic, SCALES.mayor);
  const n = notes[degIdx];
  const d = DIATONIC[degIdx];
  const suf = d.type === 'menor' ? 'm' : d.type === 'dism' ? '°' : '';
  const lat = latin(n) + suf, am = letter(n) + suf;
  return { pc: pcOf(n), type: d.type, deg: d.deg, name: notation === 'latina' ? lat : notation === 'americana' ? am : `${lat} (${am})` };
}
