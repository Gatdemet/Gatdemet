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
// iv: intervalos desde la raíz (14 = novena); lt: saltos de letra para escribir cada nota.
export const CHORD_TYPES = {
  mayor: { name: 'Mayor', suf: '', latSuf: '', iv: [0, 4, 7], lt: [0, 2, 4] },
  menor: { name: 'Menor', suf: 'm', latSuf: 'm', iv: [0, 3, 7], lt: [0, 2, 4] },
  dom7: { name: 'Séptima (7)', suf: '7', latSuf: '7', iv: [0, 4, 7, 10], lt: [0, 2, 4, 6] },
  m7: { name: 'Menor séptima (m7)', suf: 'm7', latSuf: 'm7', iv: [0, 3, 7, 10], lt: [0, 2, 4, 6] },
  maj7: { name: 'Séptima mayor (maj7)', suf: 'maj7', latSuf: 'maj7', iv: [0, 4, 7, 11], lt: [0, 2, 4, 6] },
  add9: { name: 'Novena añadida (add9)', suf: 'add9', latSuf: 'add9', iv: [0, 4, 7, 14], lt: [0, 2, 4, 1] },
  sus2: { name: 'Suspendido 2 (sus2)', suf: 'sus2', latSuf: 'sus2', iv: [0, 2, 7], lt: [0, 1, 4] },
  sus4: { name: 'Suspendido 4 (sus4)', suf: 'sus4', latSuf: 'sus4', iv: [0, 5, 7], lt: [0, 3, 4] },
  pow5: { name: 'Quinta (5)', suf: '5', latSuf: '5', iv: [0, 7], lt: [0, 4] },
  dism: { name: 'Disminuido (°)', suf: '°', latSuf: '°', iv: [0, 3, 6], lt: [0, 2, 4] },
};
// Nombre de cada nota del acorde según su intervalo (para el bajo de las inversiones).
export const TONE_NAME = { 0: 'raíz', 2: '2ª', 3: '3ª menor', 4: '3ª', 5: '4ª', 6: '5ª disminuida', 7: '5ª', 10: '7ª', 11: '7ª mayor', 14: '9ª' };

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
  [0, 'add9', [-1, 3, 2, 0, 3, 0], [0, 2, 1, 0, 3, 0]],
  [7, 'add9', [3, 2, 0, 2, 0, 3], [2, 1, 0, 3, 0, 4]],
  [5, 'add9', [-1, -1, 3, 2, 1, 3], [0, 0, 3, 2, 1, 4]],
  [9, 'sus2', [-1, 0, 2, 2, 0, 0], [0, 0, 1, 2, 0, 0]],
  [2, 'sus2', [-1, -1, 0, 2, 3, 0], [0, 0, 0, 1, 3, 0]],
  [9, 'sus4', [-1, 0, 2, 2, 3, 0], [0, 0, 1, 2, 3, 0]],
  [2, 'sus4', [-1, -1, 0, 2, 3, 3], [0, 0, 0, 1, 3, 4]],
  [4, 'sus4', [0, 2, 2, 2, 0, 0], [0, 2, 3, 4, 0, 0]],
  [7, 'sus4', [3, 3, 0, 0, 1, 3], [2, 3, 0, 0, 1, 4]],
  [0, 'sus4', [-1, 3, 3, 0, 1, 1], [0, 3, 4, 0, 1, 1]],
  [4, 'pow5', [0, 2, 2, -1, -1, -1], [0, 1, 1, 0, 0, 0]],
  [9, 'pow5', [-1, 0, 2, 2, -1, -1], [0, 0, 1, 1, 0, 0]],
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
// Los tipos sin cejilla fija (add9, sus, 5, °) usan las digitaciones generadas.
export function chordVoicings(rootPc, type) {
  if (!BARRE.E[type]) {
    const open = OPEN_DICT.filter(([r, ty]) => r === mod(rootPc, 12) && ty === type).map(([, , frets, fingers]) => ({ kind: 'Abierto', frets, fingers, lo: 0, size: frets.filter(f => f >= 0).length }));
    const keys = new Set(open.map(v => v.frets.join(',')));
    return [...open, ...genVoicings(rootPc, type).filter(v => !keys.has(v.frets.join(',')) && !(open.length && v.open))];
  }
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
  if (!BARRE.E[type]) pick = v.filter(x => x.lo <= 7).sort((a, b) => b.size - a.size || a.lo - b.lo)[0] || v[0];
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

// ---------- Digitaciones generadas ----------
// Busca formas tocables en grupos de cuerdas vecinas (3 a 6 cuerdas): solo notas del acorde, el bajo pedido
// en la nota más grave, a lo más 4 dedos y 4 trastes de abertura. Elige variedad a lo largo del mástil.
export function genVoicings(rootPc, type, { bassPc = null, maxFret = 15, max = 10, sizes = [3, 4, 5, 6] } = {}) {
  const t = CHORD_TYPES[type];
  const root = mod(rootPc, 12), bass = bassPc == null ? root : mod(bassPc, 12);
  const pcs = [...new Set(t.iv.map(iv => mod(root + iv, 12)))];
  // La quinta justa se puede omitir en acordes de 4 notas (salvo que sea el bajo).
  const fifth = mod(root + 7, 12);
  const req = pcs.length >= 4 && bass !== fifth ? pcs.filter(p => p !== fifth) : pcs;
  const found = new Map();
  for (const size of sizes) {
    for (let lo = 0; lo + size <= NS(); lo++) {
      for (let b = 1; b <= maxFret - 3; b++) {
        const opts = [];
        for (let s = lo; s < lo + size; s++) {
          const o = [];
          if (pcs.includes(mod(OPEN_MIDI[s], 12))) o.push(0);
          for (let f = b; f <= b + 3; f++) if (pcs.includes(mod(OPEN_MIDI[s] + f, 12))) o.push(f);
          opts.push(o);
        }
        if (opts.some(o => !o.length)) continue;
        const cur = [];
        const rec = i => {
          if (i === size) {
            const fr = cur.slice();
            const pressed = fr.filter(f => f > 0);
            if (pressed.length > 4 || !pressed.length) return;
            const midis = fr.map((f, k) => OPEN_MIDI[lo + k] + f);
            const low = Math.min(...midis);
            if (mod(low, 12) !== bass || midis.indexOf(low) !== 0) return;
            const have = new Set(midis.map(m => mod(m, 12)));
            if (!req.every(p => have.has(p))) return;
            if (size <= req.length && have.size < size) return;
            const minP = Math.min(...pressed), maxP = Math.max(...pressed);
            if (maxP - minP > 3) return;
            if (fr.includes(0) && maxP > 5) return; // cuerdas al aire solo cerca de la cejuela
            const frets = Array(NS()).fill(-1);
            fr.forEach((f, k) => { frets[lo + k] = f; });
            const key = frets.join(',');
            if (found.has(key)) return;
            const opens = fr.filter(f => f === 0).length;
            const dups = midis.length - have.size - (midis.filter(m => mod(m, 12) === root).length > 1 ? 1 : 0);
            found.set(key, { frets, fingers: null, lo: minP, hi: maxP, size, strings: [lo, lo + size - 1], open: opens > 0,
              score: (maxP - minP) * 0.8 + pressed.length * 0.4 + (have.size < pcs.length ? 0.6 : 0) + (size === 3 ? 0.2 : 0) + Math.max(0, dups) * 0.4 - opens * 0.15 });
            return;
          }
          for (const f of opts[i]) { cur.push(f); rec(i + 1); cur.pop(); }
        };
        rec(0);
      }
    }
  }
  // Variedad: la mejor de cada grupo de cuerdas en cada zona del mástil.
  const all = [...found.values()].sort((a, c) => a.score - c.score);
  const keep = [];
  for (const v of all) {
    if (keep.length >= max) break;
    const zone = v.open ? 0 : v.lo;
    if (keep.some(k => k.strings[0] === v.strings[0] && k.size === v.size && Math.abs((k.open ? 0 : k.lo) - zone) <= 2)) continue;
    if (keep.some(k => Math.abs((k.open ? 0 : k.lo) - zone) <= 1 && k.strings[0] === v.strings[0])) continue;
    keep.push(v);
  }
  keep.sort((a, c) => (a.open ? 0 : a.lo) - (c.open ? 0 : c.lo) || c.size - a.size);
  return keep.map(v => ({ ...v, kind: `Cuerdas ${NS() - v.strings[0]}ª a ${NS() - v.strings[1]}ª · ${v.open ? 'con cuerdas al aire' : `traste ${v.lo}`}` }));
}

// Notas escritas de un acorde a partir de su raíz escrita ({letter, acc}).
export function chordTones(rootNote, type) {
  const t = CHORD_TYPES[type];
  return spellScale(rootNote, { intervals: t.iv.map(iv => iv % 12), letters: t.lt });
}

// Tríadas de la tonalidad con la raíz en una cuerda (0 = 6ª, 1 = 5ª, 2 = 4ª), ordenadas desde la cejuela.
// abierta: raíz, quinta en la cuerda siguiente y tercera una octava arriba saltando una cuerda (R-5-3);
// cerrada: raíz, tercera y quinta en tres cuerdas seguidas.
export function stringTriads(keyPc, rootString, open = true) {
  const tonic = bestTonic(keyPc, SCALES.mayor);
  const notes = spellScale(tonic, SCALES.mayor);
  return DIATONIC.map((d, i) => {
    const pc = pcOf(notes[i]);
    const third = d.type === 'mayor' ? 4 : 3, fifth = d.type === 'dism' ? 6 : 7;
    let r = mod(pc - OPEN_MIDI[rootString], 12);
    if (r === 0) r = 12;
    let frets;
    for (;;) {
      const R = OPEN_MIDI[rootString] + r;
      frets = Array(NS()).fill(-1);
      const put = (s, m) => { frets[s] = m - OPEN_MIDI[s]; };
      put(rootString, R);
      if (open) { put(rootString + 1, R + fifth); put(rootString + 3, R + 12 + third); } else { put(rootString + 1, R + third); put(rootString + 2, R + fifth); }
      if (frets.every(f => f >= -1) && frets.filter(f => f >= 0).length === 3) break;
      r += 12; // alguna nota caería bajo la cejuela: se usa la octava de arriba
    }
    return { deg: d.deg, type: d.type, pc, note: notes[i], frets, root: r };
  }).sort((a, b) => a.root - b.root);
}
