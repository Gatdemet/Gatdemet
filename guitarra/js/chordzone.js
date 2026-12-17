// Acordes de la tonalidad que caben en una zona del mástil (forma CAGED elegida).
import { CAGED, cagedShape, latin, letter, midiAt, mod, noteName, pcOf, OPEN_MIDI } from './theory.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const TRIAD = { '4,7': 'mayor', '3,7': 'menor', '3,6': 'dism', '4,8': 'aum' };
const SEVENTH = { '4,7,11': 'maj7', '3,7,10': 'm7', '4,7,10': '7', '3,6,10': 'm7♭5', '3,7,11': 'm(maj7)', '4,8,11': 'maj7♯5' };
const TRIAD_SUF = { mayor: '', menor: 'm', dism: '°', aum: '+' };

const fullName = (note, suf, notation) => {
  const l = latin(note) + suf, a = letter(note) + suf;
  return notation === 'latina' ? l : notation === 'americana' ? a : `${l} (${a})`;
};

// Función de cada nota dentro del acorde, según su intervalo desde la raíz.
export const FN = { 0: 'R', 3: '♭3', 4: '3', 6: '♭5', 7: '5', 8: '♯5', 10: '♭7', 11: '7' };

/** Acordes diatónicos (tríadas y con 7ª) de una escala de 7 notas ya resuelta. */
export function diatonicSet(r, notation = 'ambas') {
  if (r.notes.length !== 7) return [];
  return r.notes.map((n, i) => {
    const pcs = [0, 2, 4, 6].map(k => pcOf(r.notes[(i + k) % 7]));
    const iv = pcs.map(p => mod(p - pcs[0], 12));
    const type = TRIAD[`${iv[1]},${iv[2]}`] || 'mayor';
    const sev = SEVENTH[`${iv[1]},${iv[2]},${iv[3]}`] || '7';
    const acc = r.degrees[i].replace(/\d/g, '');
    let num = ROMAN[i];
    if (type === 'menor' || type === 'dism') num = num.toLowerCase();
    const numeral = acc + num + (type === 'dism' ? '°' : type === 'aum' ? '+' : '');
    const sevNum = acc + (type === 'mayor' || type === 'aum' ? ROMAN[i] : ROMAN[i].toLowerCase()) + (sev === 'm7♭5' ? 'ø7' : sev === 'maj7' ? 'maj7' : '7');
    return {
      i, numeral, sevNumeral: sevNum, rootPc: pcs[0], type, sevType: sev,
      name: fullName(n, TRIAD_SUF[type], notation),
      sevName: fullName(n, sev === '7' ? '7' : sev, notation),
      triad: pcs.slice(0, 3).map((p, k) => ({ pc: p, fn: FN[iv[k]] })),
      seventh: pcs.map((p, k) => ({ pc: p, fn: FN[iv[k]] })),
    };
  });
}

const inWin = (fs, lo, hi) => fs.every(f => f >= lo && f <= hi);
const span = fs => { const p = fs.filter(f => f > 0); return p.length ? Math.max(...p) - Math.min(...p) : 0; };
const STR_NAME = s => `${6 - s}ª`;
const invName = fn => (fn === 'R' ? 'fundamental' : /3/.test(fn) ? '1ª inversión' : /5/.test(fn) ? '2ª inversión' : '3ª inversión');

function positionsFrom(frets, tones) {
  return frets.map((f, s) => {
    if (f < 0) return null;
    const pc = mod(midiAt(s, f), 12);
    const t = tones.find(x => x.pc === pc);
    return { s, f, fn: t ? t.fn : '?' };
  }).filter(Boolean);
}

/**
 * Digitaciones de los acordes dentro de la zona [lo, hi].
 * kind: 'completo' (formas CAGED), 'triada' (3 cuerdas seguidas), 'septima' (4 cuerdas seguidas).
 */
export function voicingsIn(chords, kind, lo, hi, maxFret = 22) {
  const out = [];
  lo = Math.max(0, lo); hi = Math.min(maxFret, hi);
  for (const c of chords) {
    if (kind === 'completo') {
      if (c.type !== 'mayor' && c.type !== 'menor') continue;
      for (const L of CAGED) {
        const sh = cagedShape(c.rootPc, L, c.type, 99);
        for (const add of [0, 12]) {
          const fr = sh.frets.map(f => (f < 0 ? -1 : f + add));
          const used = fr.filter(f => f >= 0);
          if (!inWin(used, lo, hi) || used.some(f => f > maxFret)) continue;
          out.push({ chord: c, kind, frets: fr, positions: positionsFrom(fr, c.triad), detail: `forma ${L}${c.type === 'menor' ? 'm' : ''}`, minF: Math.min(...used) });
        }
      }
    } else {
      const n = kind === 'triada' ? 3 : 4;
      const tones = kind === 'triada' ? c.triad : c.seventh;
      for (let s0 = 0; s0 + n <= 6; s0++) {
        const per = [];
        for (let s = s0; s < s0 + n; s++) {
          const opts = [];
          for (let f = lo; f <= hi; f++) { const pc = mod(midiAt(s, f), 12); if (tones.some(t => t.pc === pc)) opts.push(f); }
          per.push(opts);
        }
        const rec = (k, acc) => {
          if (k === n) {
            const pcs = acc.map((f, j) => mod(midiAt(s0 + j, f), 12));
            if (new Set(pcs).size !== n) return;
            if (span(acc) > 4) return;
            const frets = [-1, -1, -1, -1, -1, -1];
            acc.forEach((f, j) => { frets[s0 + j] = f; });
            const pos = positionsFrom(frets, tones);
            out.push({ chord: c, kind, frets, positions: pos, detail: `cuerdas ${STR_NAME(s0 + n - 1)}–${STR_NAME(s0)} · ${invName(pos[0].fn)}`, minF: Math.min(...acc) });
            return;
          }
          for (const f of per[k]) rec(k + 1, [...acc, f]);
        };
        rec(0, []);
      }
    }
  }
  return out.sort((a, b) => a.chord.i - b.chord.i || a.minF - b.minF);
}

export const voicingMidis = v => v.positions.map(p => midiAt(p.s, p.f));
export const voicingLabel = (v, sev = false) => `${sev ? v.chord.sevNumeral : v.chord.numeral} · ${sev ? v.chord.sevName : v.chord.name}`;
export { noteName };

// ---------- Arpegios (bajo) ----------
export const ARP_TYPES = {
  mayor: { iv: [0, 4, 7], suf: '' }, menor: { iv: [0, 3, 7], suf: 'm' }, dom7: { iv: [0, 4, 7, 10], suf: '7' },
  m7: { iv: [0, 3, 7, 10], suf: 'm7' }, maj7: { iv: [0, 4, 7, 11], suf: 'maj7' }, m7b5: { iv: [0, 3, 6, 10], suf: 'm7♭5' },
  dism: { iv: [0, 3, 6], suf: '°' },
};
// Tipo de arpegio para un acorde diatónico (diatonicSet usa 'mayor','menor','dism' y '7','m7','maj7','m7♭5').
export const arpTypeOf = (t) => ({ '7': 'dom7', 'm7♭5': 'm7b5' }[t] || t);
// Notas del arpegio en los trastes lo..hi de todas las cuerdas, con su función (R, 3, 5, 7).
export function arpPositions(rootPc, type, lo, hi) {
  const iv = ARP_TYPES[type].iv;
  const out = [];
  for (let s = 0; s < OPEN_MIDI.length; s++) for (let f = Math.max(0, lo); f <= hi; f++) {
    const d = mod(midiAt(s, f) - rootPc, 12);
    if (iv.includes(d)) out.push({ s, f, fn: FN[d], root: d === 0 });
  }
  return out;
}
// Arpegio ascendente desde una raíz (MIDI) hasta la octava, para escucharlo.
export const arpMidis = (rootMidi, type) => [...ARP_TYPES[type].iv.map(i => rootMidi + i), rootMidi + 12];
