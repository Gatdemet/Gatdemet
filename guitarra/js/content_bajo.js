// Ruta de aprendizaje para bajo (4 y 5 cuerdas): niveles b0 a b7.
// En las preguntas, la primera opción es la correcta (se mezclan al mostrar).
// {mastil} y {rasgueo} se reemplazan según el modo diestro/zurdo.
// Las cuerdas se indican con c = número de cuerda contado desde la más delgada:
// c1 = Sol (G), c2 = Re (D), c3 = La (A), c4 = Mi (E). Los ejercicios usan solo c1–c4,
// así funcionan igual en el bajo de 4 y de 5 cuerdas.

import { mod, noteName, spellPc, bestTonic, chordName, SCALES, modeScale, LETTER_PC } from './theory.js';

// Altura (MIDI) de cada cuerda al aire.
const OPEN = { 1: 43, 2: 38, 3: 33, 4: 28 };
const midiCF = (c, f) => OPEN[c] + f;

// ---------- Ortografía de notas ----------
// Desplazamiento de letra según el intervalo en semitonos (para nombrar bien las notas del acorde).
const LETTER_OFF = { 0: 0, 1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 4, 7: 4, 8: 5, 9: 5, 10: 6, 11: 6, 12: 0 };
const MINORISH = ['menor', 'm7'];
function rootSpelling(pc, type = 'mayor') {
  return bestTonic(pc, MINORISH.includes(type) ? SCALES.menor : SCALES.mayor);
}
function toneName(rootPc, semis, type = 'mayor') {
  const r = rootSpelling(rootPc, type);
  const letter = (r.letter + LETTER_OFF[semis]) % 7;
  const pc = mod(rootPc + semis, 12);
  const acc = mod(pc - LETTER_PC[letter] + 6, 12) - 6;
  return noteName({ letter, acc });
}
const pcName = (pc, pref = 'sharp') => noteName(spellPc(pc, pref));
const chName = (pc, type) => chordName(pc, type, 'ambas');
const withSec = (st, sec) => (sec ? { ...st, sec } : st);

// ---------- Arpegios ----------
// Forma de cada arpegio desde la raíz en la cuerda c, traste f: [cuerdas hacia las agudas, trastes, semitonos, función].
const ARP = {
  mayor: [[0, 0, 0, 'raíz'], [1, -1, 4, 'tercera'], [1, 2, 7, 'quinta'], [2, 2, 12, 'octava']],
  menor: [[0, 0, 0, 'raíz'], [0, 3, 3, 'tercera menor'], [1, 2, 7, 'quinta'], [2, 2, 12, 'octava']],
  dom7: [[0, 0, 0, 'raíz'], [1, -1, 4, 'tercera'], [1, 2, 7, 'quinta'], [2, 0, 10, 'séptima menor']],
  m7: [[0, 0, 0, 'raíz'], [0, 3, 3, 'tercera menor'], [1, 2, 7, 'quinta'], [2, 0, 10, 'séptima menor']],
  maj7: [[0, 0, 0, 'raíz'], [1, -1, 4, 'tercera'], [1, 2, 7, 'quinta'], [2, 1, 11, 'séptima mayor']],
};
function arpUp(rootPc, type, c, f, sec) {
  const chord = chName(rootPc, type);
  return ARP[type].map(([dc, df, semis, role]) => withSec({
    c: c - dc, f: f + df, prompt: `${toneName(rootPc, semis, type)}: ${role} de ${chord}`,
  }, sec));
}
// Sube y baja: R 3 5 8/7 5 3 R.
function arpUpDown(rootPc, type, c, f, sec) {
  const up = arpUp(rootPc, type, c, f, sec);
  return [...up, ...up.slice(0, -1).reverse().map(p => ({ ...p }))];
}

// ---------- Escalas en una posición ----------
// Sube desde la raíz (cuerda c, traste f) y cambia a la cuerda siguiente cuando la nota pasa del traste f+3.
function scaleLine(intervals, c, f, octaves = 1) {
  const root = midiCF(c, f);
  const midis = [];
  for (let o = 0; o <= octaves; o++) for (const iv of intervals) { const m = root + 12 * o + iv; if (m <= root + 12 * octaves) midis.push(m); }
  const out = [];
  let cur = c;
  for (const m of midis) {
    while (cur > 1 && m - OPEN[cur] > f + 3) cur--;
    out.push({ c: cur, f: m - OPEN[cur], midi: m });
  }
  return out;
}
const upDown = seq => [...seq, ...seq.slice(0, -1).reverse().map(p => ({ ...p }))];
// marks: { intervalo: prompt } para la tónica y las notas características.
function scaleSteps(intervals, c, f, sec, marks = {}) {
  return upDown(scaleLine(intervals, c, f)).map(p => {
    const iv = mod(p.midi - midiCF(c, f), 12);
    const st = { c: p.c, f: p.f };
    if (marks[iv]) st.prompt = marks[iv];
    return withSec(st, sec);
  });
}

// ---------- Raíces sobre progresiones ----------
// prog: [[pc, tipo, cuerda, traste, grado], ...]
function rootSteps(prog, perBar, sec) {
  return prog.flatMap(([pc, type, c, f, deg]) => Array.from({ length: perBar }, () => withSec({
    c, f, prompt: `${toneName(pc, 0, type)}: raíz de ${chName(pc, type)}, grado ${deg}`,
  }, sec)));
}
// Raíz–quinta–octava–quinta.
function r585(pc, type, c, f, sec) {
  const chord = chName(pc, type);
  const fifth = toneName(pc, 7, type), root = toneName(pc, 0, type);
  return [
    { c, f, prompt: `${root}: raíz de ${chord}` },
    { c: c - 1, f: f + 2, prompt: `${fifth}: quinta de ${chord}` },
    { c: c - 2, f: f + 2, prompt: `${root}: octava de ${chord}` },
    { c: c - 1, f: f + 2, prompt: `${fifth}: quinta de ${chord}` },
  ].map(s => withSec(s, sec));
}
// Raíz–quinta arriba alternadas: R 5 R 5.
function r5(pc, type, c, f, sec) {
  const chord = chName(pc, type);
  const a = withSec({ c, f, prompt: `${toneName(pc, 0, type)}: raíz de ${chord}` }, sec);
  const b = withSec({ c: c - 1, f: f + 2, prompt: `${toneName(pc, 7, type)}: quinta de ${chord}` }, sec);
  return [a, b, { ...a }, { ...b }];
}
// Raíz y quinta abajo (mismo traste, una cuerda más grave): R 5 R 5.
function r5down(pc, type, c, f, sec) {
  const chord = chName(pc, type);
  const a = withSec({ c, f, prompt: `${toneName(pc, 0, type)}: raíz de ${chord}` }, sec);
  const b = withSec({ c: c + 1, f, prompt: `${toneName(pc, 7, type)}: quinta abajo de ${chord}` }, sec);
  return [a, b, { ...a }, { ...b }];
}

// ---------- Boogie: R–3–5–6–♭7–6–5–3 ----------
// Desde la raíz (c, f): 3 (c-1, f-1), 5 (c-1, f+2), 6 (c-2, f-1), ♭7 (c-2, f).
const BOOGIE = [[0, 0, 0, 'raíz'], [1, -1, 4, 'tercera'], [1, 2, 7, 'quinta'], [2, -1, 9, 'sexta'], [2, 0, 10, 'séptima menor']];
function boogie(pc, c, f, { full = true, sec, withRole = true } = {}) {
  const chord = chName(pc, 'dom7');
  const n = BOOGIE.map(([dc, df, semis, role]) => {
    const o = { c: c - dc, f: f + df };
    if (withRole) o.prompt = `${toneName(pc, semis, 'dom7')}: ${role} de ${chord}`;
    return o;
  });
  const seq = full ? [n[0], n[1], n[2], n[3], n[4], n[3], n[2], n[1]] : [n[0], n[1], n[2], n[3]];
  return seq.map(s => withSec({ ...s }, sec));
}
// Raíces de La7, Re7 y Mi7 (forma movible, trastes 4 a 9).
const BLUES_A = { 9: [4, 5], 2: [3, 5], 4: [3, 7] };
// Blues de 12 compases en La, en negras: patrón completo = 2 compases; medio patrón = 1 compás.
function bluesA(sec, withRole = true) {
  const chunks = [[9, true], [9, true], [2, true], [9, true], [4, false], [2, false], [9, false], [4, false]];
  return chunks.flatMap(([pc, full]) => boogie(pc, ...BLUES_A[pc], { full, sec, withRole }));
}

// ---------- Walking bass ii–V–I en Do ----------
// [cuerda, traste, pc, función]; las aproximaciones se escriben con ♭.
const WALK1 = [
  [3, 5, 2, 'raíz de Rem7 (Dm7)'], [3, 3, 0, 'séptima de Rem7 (Dm7)'], [4, 5, 9, 'quinta de Rem7 (Dm7)'], [4, 4, 8, 'aproximación cromática a Sol (G)'],
  [4, 3, 7, 'raíz de Sol7 (G7)'], [3, 2, 11, 'tercera de Sol7 (G7)'], [3, 5, 2, 'quinta de Sol7 (G7)'], [3, 4, 1, 'aproximación cromática a Do (C)'],
  [3, 3, 0, 'raíz de Domaj7 (Cmaj7)'], [2, 2, 4, 'tercera de Domaj7 (Cmaj7)'], [2, 5, 7, 'quinta de Domaj7 (Cmaj7)'], [1, 4, 11, 'séptima de Domaj7 (Cmaj7)'],
  [1, 5, 0, 'octava de Domaj7 (Cmaj7)'], [2, 7, 9, 'sexta (nota de la escala)'], [2, 5, 7, 'quinta de Domaj7 (Cmaj7)'], [3, 6, 3, 'aproximación cromática a Re (D)'],
];
const WALK2 = [
  [3, 5, 2, 'raíz de Rem7 (Dm7)'], [3, 7, 4, 'nota de la escala'], [2, 3, 5, 'tercera de Rem7 (Dm7)'], [2, 4, 6, 'aproximación cromática a Sol (G)'],
  [2, 5, 7, 'raíz de Sol7 (G7)'], [2, 3, 5, 'séptima de Sol7 (G7)'], [3, 5, 2, 'quinta de Sol7 (G7)'], [3, 4, 1, 'aproximación cromática a Do (C)'],
  [3, 3, 0, 'raíz de Domaj7 (Cmaj7)'], [3, 5, 2, 'nota de la escala'], [3, 7, 4, 'tercera de Domaj7 (Cmaj7)'], [2, 5, 7, 'quinta de Domaj7 (Cmaj7)'],
  [2, 7, 9, 'sexta (nota de la escala)'], [2, 5, 7, 'quinta de Domaj7 (Cmaj7)'], [2, 2, 4, 'tercera de Domaj7 (Cmaj7)'], [3, 4, 1, 'aproximación cromática a Re (D)'],
];
// Re♭ y La♭ bajan hacia Do y Sol; Do♯ y Fa♯ suben hacia Re y Sol.
const spellWalk = (pc, role) => {
  if (!role.startsWith('aprox')) return pcName(pc);
  const target = role.includes('Sol (G)') ? 7 : role.includes('Do (C)') ? 0 : 2;
  return pcName(pc, mod(pc - target, 12) === 1 ? 'flat' : 'sharp');
};
const walkSteps = (w, sec) => w.map(([c, f, pc, role]) => withSec({ c, f, prompt: `${spellWalk(pc, role)}: ${role}` }, sec));
const walkLine = w => w.map(([c, f]) => ({ c, f, d: 1 }));

// ---------- Generadores de los ejercicios ----------
export const BASS_GENERATORS = {
  bFirstTab: () => [[4, 0], [4, 3], [4, 5], [3, 0], [3, 2], [3, 3], [3, 2], [3, 0]].map(([c, f]) => ({ c, f })),
  bAllC: () => [
    { c: 3, f: 3, prompt: 'Do (C): la más grave de esta zona' },
    { c: 1, f: 5, prompt: 'Do (C): su octava, dos cuerdas arriba y dos trastes adelante' },
    { c: 4, f: 8, prompt: 'Do (C): la misma altura que la 3ª cuerda, traste 3' },
    { c: 2, f: 10, prompt: 'Do (C): su octava, dos cuerdas arriba y dos trastes adelante' },
  ],
  // Nivel b2 · raíces
  bRootsQuarter: () => [
    ...rootSteps([[0, 'mayor', 3, 3, 'I'], [5, 'mayor', 2, 3, 'IV'], [7, 'mayor', 2, 5, 'V'], [0, 'mayor', 3, 3, 'I']], 4, 'En Do (C)'),
    ...rootSteps([[9, 'mayor', 4, 5, 'I'], [2, 'mayor', 3, 5, 'IV'], [4, 'mayor', 3, 7, 'V'], [9, 'mayor', 4, 5, 'I']], 4, 'En La (A)'),
  ],
  bRootsEighth: () => [
    ...rootSteps([[0, 'mayor', 3, 3, 'I'], [5, 'mayor', 2, 3, 'IV'], [7, 'mayor', 2, 5, 'V'], [0, 'mayor', 3, 3, 'I']], 8, 'En Do (C)'),
    ...rootSteps([[9, 'mayor', 4, 5, 'I'], [2, 'mayor', 3, 5, 'IV'], [4, 'mayor', 3, 7, 'V'], [9, 'mayor', 4, 5, 'I']], 8, 'En La (A)'),
  ],
  bRootsPop: () => rootSteps([[7, 'mayor', 4, 3, 'I'], [4, 'menor', 4, 0, 'vi'], [0, 'mayor', 3, 3, 'IV'], [2, 'mayor', 3, 5, 'V']], 4, 'En Sol (G)'),
  // Nivel b3 · raíz, quinta y octava
  bRootFifth: () => [
    ...[[0, 3, 3], [5, 4, 1], [7, 4, 3], [0, 3, 3]].flatMap(([pc, c, f]) => r5(pc, 'mayor', c, f, 'En Do (C)')),
    ...[[7, 4, 3], [0, 3, 3], [2, 3, 5], [7, 4, 3]].flatMap(([pc, c, f]) => r5(pc, 'mayor', c, f, 'En Sol (G)')),
  ],
  bR585: () => [
    ...[[0, 3, 3], [5, 4, 1], [7, 4, 3], [0, 3, 3]].flatMap(([pc, c, f]) => r585(pc, 'mayor', c, f, 'I–IV–V–I en Do (C)')),
    ...[[9, 4, 5], [2, 3, 5], [4, 3, 7], [9, 4, 5]].flatMap(([pc, c, f]) => r585(pc, 'mayor', c, f, 'I–IV–V–I en La (A)')),
  ],
  bR585Pop: () => [[9, 'menor', 4, 5], [5, 'mayor', 4, 1], [0, 'mayor', 3, 3], [7, 'mayor', 4, 3]]
    .flatMap(([pc, type, c, f]) => r585(pc, type, c, f)),
  bFifthBelow: () => [[2, 3, 5], [7, 2, 5], [9, 2, 7], [2, 3, 5]].flatMap(([pc, c, f]) => r5down(pc, 'mayor', c, f)),
  // Nivel b4 · arpegios
  bArpTriads: () => [
    ...arpUpDown(0, 'mayor', 3, 3, 'Do (C)'),
    ...arpUpDown(9, 'menor', 4, 5, 'Lam (Am)'),
    ...arpUpDown(5, 'mayor', 4, 1, 'Fa (F)'),
    ...arpUpDown(7, 'mayor', 4, 3, 'Sol (G)'),
  ],
  bArpSevenths: () => [
    ...arpUpDown(0, 'maj7', 3, 3, 'Domaj7 (Cmaj7)'),
    ...arpUpDown(2, 'm7', 3, 5, 'Rem7 (Dm7)'),
    ...arpUpDown(7, 'dom7', 4, 3, 'Sol7 (G7)'),
    ...arpUpDown(9, 'm7', 4, 5, 'Lam7 (Am7)'),
  ],
  bArpIIVI: () => [...arpUp(2, 'm7', 3, 5), ...arpUp(7, 'dom7', 4, 3), ...arpUp(0, 'maj7', 3, 3)],
  // Nivel b5 · escala mayor
  bMajorC: () => scaleSteps(SCALES.mayor.intervals, 4, 8, null, { 0: 'Do (C): tónica' }),
  bMajorG: () => scaleSteps(SCALES.mayor.intervals, 4, 3, null, { 0: 'Sol (G): tónica' }),
  // Nivel b6 · blues
  bBoogieA: () => [
    ...boogie(9, 4, 5, { sec: 'La7 (A7)' }),
    ...boogie(2, 3, 5, { sec: 'Re7 (D7)' }),
    ...boogie(4, 3, 7, { sec: 'Mi7 (E7)' }),
    ...bluesA('Blues completo', false),
  ],
  bPentMinA: () => scaleSteps(SCALES.pent_menor.intervals, 4, 5, null, { 0: 'La (A): tónica' }),
  bBluesScaleA: () => scaleSteps(SCALES.blues.intervals, 4, 5, null, { 0: 'La (A): tónica', 6: 'Mi♭ (E♭): nota de blues (♭5), solo de paso' }),
  // Nivel b7 · walking y modos
  bWalkIIVI: () => [...walkSteps(WALK1, 'Línea 1'), ...walkSteps(WALK2, 'Línea 2')],
  bModes: () => [
    ...scaleSteps(modeScale(1).intervals, 3, 5, 'Re (D) dórico', { 0: 'Re (D): tónica', 9: 'Si (B): sexta mayor, la nota del dórico' }),
    ...scaleSteps(modeScale(4).intervals, 4, 3, 'Sol (G) mixolidio', { 0: 'Sol (G): tónica', 10: 'Fa (F): séptima menor, la nota del mixolidio' }),
  ],
};

// ---------- Líneas de demostración ----------
const q4 = (c, f) => [1, 1, 1, 1].map(d => ({ c, f, d }));
const toLine = steps => steps.map(s => ({ c: s.c, f: s.f, d: 1 }));
const BLUES_CHORDS = [9, 9, 9, 9, 2, 2, 9, 9, 4, 2, 9, 4].map(pc => ({ pc, type: 'dom7' }));
const C4 = [0, 0, 0, 0].map(pc => ({ pc, type: 'mayor' }));

// ---------- Niveles ----------
export const LEVELS_BAJO = [
  {
    id: 'b0', num: 0,
    title: 'Fundamentos del bajo',
    goal: 'Tener el bajo afinado, tocar con buena postura y leer tablatura.',
    lessons: [
      {
        id: 'b0-1', title: 'Partes del bajo',
        body: `<p>El bajo eléctrico se parece a la guitarra, pero tiene el mástil más largo y cuerdas mucho más gruesas.</p>
<ul>
<li><b>Cabeza y clavijas:</b> las clavijas tensan o aflojan cada cuerda para afinarla.</li>
<li><b>Cejuela:</b> pieza donde se apoyan las cuerdas al comienzo del mástil.</li>
<li><b>Mástil y diapasón:</b> el diapasón es la cara del mástil donde se pisan las notas. Los puntos de referencia (trastes 3, 5, 7, 9 y 12) ayudan a ubicarse.</li>
<li><b>Trastes:</b> barras metálicas que dividen el diapasón. Cada traste sube un semitono.</li>
<li><b>Cuerpo, pastillas y puente:</b> las pastillas captan la vibración y el puente sujeta las cuerdas.</li>
<li><b>Controles:</b> volumen y tono. El bajo eléctrico necesita un amplificador (o audífonos con una interfaz) para escucharse bien.</li>
</ul>`,
        quiz: [
          { q: '¿Para qué sirven las clavijas?', options: ['Para afinar las cuerdas', 'Para subir el volumen', 'Para sujetar la correa'] },
          { q: '¿Qué captan las pastillas?', options: ['La vibración de las cuerdas', 'La voz del bajista', 'El pulso del metrónomo'] },
          { q: '¿Cuánto sube cada traste?', options: ['Un semitono', 'Un tono', 'Una octava'] },
        ],
      },
      {
        id: 'b0-2', title: 'Cuerdas y afinación',
        body: `<p>Las cuerdas se numeran de la más delgada (1ª) a la más gruesa. En el bajo de <b>4 cuerdas</b>, al aire, suenan:</p>
<ul>
<li><b>4ª:</b> Mi (E) grave · 41,2 Hz</li><li><b>3ª:</b> La (A) · 55 Hz</li>
<li><b>2ª:</b> Re (D) · 73,4 Hz</li><li><b>1ª:</b> Sol (G) · 98 Hz</li>
</ul>
<p>El bajo de <b>5 cuerdas</b> agrega una <b>5ª cuerda: Si (B) grave</b> (30,9 Hz), debajo del Mi.</p>
<p>Son las mismas notas que las 4 cuerdas graves de la guitarra (Mi La Re Sol), pero <b>una octava más abajo</b>. Entre cuerdas vecinas siempre hay 5 semitonos (una cuarta).</p>
<p>Afina con el <b>Afinador</b> de la app. Si la nota está baja, tensa la cuerda; si está alta, aflójala un poco más y vuelve a subir hasta la nota.</p>`,
        demo: [{ type: 'strings' }, { type: 'link', href: '#/afinador', text: 'Abrir el afinador' }],
        quiz: [
          { q: '¿Cuál es la afinación del bajo de 4 cuerdas, de la más grave a la más aguda?', options: ['Mi La Re Sol', 'Mi La Re Sol Si', 'Sol Re La Mi'] },
          { q: '¿Qué cuerda agrega el bajo de 5 cuerdas?', options: ['Un Si (B) grave', 'Un Do (C) agudo', 'Un Mi (E) agudo'] },
          { q: '¿Cómo suenan las cuerdas del bajo respecto de las 4 graves de la guitarra?', options: ['Las mismas notas, una octava más abajo', 'Las mismas notas, a la misma altura', 'Notas distintas'] },
          { q: '¿Qué nota es la 1ª cuerda del bajo al aire?', options: ['Sol (G)', 'Mi (E)', 'Re (D)'] },
        ],
      },
      {
        id: 'b0-3', title: 'Postura y pulsación',
        body: `<p>Toca sentado o de pie con correa, con el mástil levemente hacia arriba y los hombros relajados.</p>
<ul>
<li><b>Mano que pulsa ({rasgueo}):</b> pulsa con los dedos <b>índice (i)</b> y <b>medio (m)</b>, siempre <b>alternando</b>: i–m–i–m. El dedo tira la cuerda hacia ti y queda apoyado en la cuerda siguiente. El pulgar descansa sobre la pastilla o sobre la cuerda Mi.</li>
<li><b>Mano del mástil ({mastil}):</b> los dedos se numeran <b>1</b> índice, <b>2</b> medio, <b>3</b> anular, <b>4</b> meñique. Usa <b>un dedo por traste</b>: cuatro dedos cubren cuatro trastes seguidos, sin mover la mano.</li>
<li>Pisa con la <b>punta del dedo</b>, justo <b>detrás del traste</b>, y con el pulgar detrás del mástil.</li>
</ul>
<p>Alternar i–m te da velocidad y un sonido parejo. No toques dos notas seguidas con el mismo dedo.</p>`,
        quiz: [
          { q: '¿Con qué dedos se pulsa normalmente?', options: ['Índice y medio, alternando', 'Solo con el pulgar', 'Solo con el índice'] },
          { q: '¿Qué significa "un dedo por traste"?', options: ['Cada dedo cubre un traste, cuatro trastes seguidos', 'Usar siempre el mismo dedo', 'Pisar con todos los dedos el mismo traste'] },
          { q: 'Después de pulsar, ¿dónde queda el dedo?', options: ['Apoyado en la cuerda siguiente', 'Lejos del bajo', 'Sobre los trastes'] },
          { q: '¿Qué dedo de la mano del mástil es el número 4?', options: ['Meñique', 'Anular', 'Índice'] },
        ],
      },
      {
        id: 'b0-4', title: 'Tablatura de bajo',
        body: `<p>La tablatura de bajo tiene <b>4 líneas</b>, una por cuerda. La línea de <b>arriba es la 1ª (Sol)</b> y la de <b>abajo, la 4ª (Mi)</b>. En el bajo de 5 cuerdas hay una 5ª línea abajo, para el Si.</p>
<ul>
<li>Cada número es el <b>traste</b> que se pisa; <b>0</b> es cuerda al aire.</li>
<li>Se lee de izquierda a derecha. Los números uno encima de otro se tocan juntos.</li>
<li>La tablatura no siempre muestra el ritmo: escucha la canción o el ejemplo para saber cuánto dura cada nota.</li>
</ul>
<p>Ejemplo: Mi al aire, traste 3 y 5 de la 4ª cuerda; luego La al aire, traste 2 y 3 de la 3ª.</p>`,
        demo: [{ type: 'tab', steps: [{ c: 4, f: 0 }, { c: 4, f: 3 }, { c: 4, f: 5 }, { c: 3, f: 0 }, { c: 3, f: 2 }, { c: 3, f: 3 }] }],
        quiz: [
          { q: 'En una tablatura de bajo de 4 cuerdas, ¿qué línea es la 4ª cuerda (Mi)?', options: ['La de abajo', 'La de arriba', 'La segunda desde arriba'] },
          { q: '¿Qué indica un número en la tablatura?', options: ['El traste que se pisa', 'El dedo que se usa', 'Cuántas veces se toca'] },
          { q: 'Un 0 en la tablatura significa…', options: ['Cuerda al aire', 'No tocar', 'Traste 10'] },
          { q: '¿Cuántas líneas tiene la tablatura de un bajo de 5 cuerdas?', options: ['5', '4', '6'] },
        ],
      },
    ],
    exercises: [
      { id: 'b0-e1', title: 'Nombra las cuerdas', desc: 'La app te pide una cuerda por su nota; tócala al aire. La app verifica lo que suena.', type: 'listen', gen: 'openStrings', detect: true, hideTargets: true },
      { id: 'b0-e2', title: 'Afina el bajo', desc: 'Afina cada cuerda con el afinador. Se marca cuando la mantienes afinada un segundo.', type: 'tune', detect: true },
      { id: 'b0-e3', title: 'Primera tablatura', desc: 'Lee la tablatura y tócala nota por nota, alternando índice y medio. Activa el metrónomo a 60 BPM cuando te salga.', type: 'listen', gen: 'bFirstTab', detect: true, showTab: true, bpm: 60 },
    ],
  },
  {
    id: 'b1', num: 1,
    title: 'Notas en el diapasón',
    goal: 'Ubicar cualquier nota en las cuatro cuerdas.',
    lessons: [
      {
        id: 'b1-1', title: 'Notas de la 4ª cuerda (Mi)',
        body: `<p>Notas naturales en la 4ª cuerda: Mi 0 · Fa 1 · Sol 3 · La 5 · Si 7 · Do 8 · Re 10 · Mi 12.</p>
<p>En el traste 12 la cuerda vuelve a Mi, una octava más aguda. Desde ahí todo se repite.</p>
<p>En el bajo, la 4ª cuerda es donde tocarás muchas raíces: apréndela primero.</p>`,
        demo: [{ type: 'naturals', c: 4 }],
        quiz: [
          { q: '¿Qué nota está en el traste 5 de la 4ª cuerda?', options: ['La (A)', 'Sol (G)', 'Si (B)'] },
          { q: '¿Qué nota está en el traste 3 de la 4ª cuerda?', options: ['Sol (G)', 'Fa (F)', 'La (A)'] },
          { q: '¿En qué traste de la 4ª cuerda está Do (C)?', options: ['8', '7', '10'] },
          { q: '¿Qué pasa en el traste 12?', options: ['Vuelve la nota al aire, una octava más aguda', 'No hay nota', 'Suena un semitono más grave'] },
        ],
      },
      {
        id: 'b1-2', title: 'Notas de la 3ª cuerda (La)',
        body: `<p>Notas naturales en la 3ª cuerda: La 0 · Si 2 · Do 3 · Re 5 · Mi 7 · Fa 8 · Sol 10 · La 12.</p>
<p>Truco: el <b>traste 5</b> de una cuerda suena igual que la <b>cuerda siguiente al aire</b> (Mi traste 5 = La al aire). Así también se puede afinar de oído.</p>`,
        demo: [{ type: 'naturals', c: 3 }],
        quiz: [
          { q: '¿En qué traste de la 3ª cuerda está Do (C)?', options: ['3', '2', '5'] },
          { q: '¿Qué nota está en el traste 7 de la 3ª cuerda?', options: ['Mi (E)', 'Re (D)', 'Fa (F)'] },
          { q: '¿A qué cuerda al aire equivale el traste 5 de la 4ª cuerda?', options: ['La 3ª, La (A)', 'La 2ª, Re (D)', 'La 1ª, Sol (G)'] },
        ],
      },
      {
        id: 'b1-3', title: 'Tonos, semitonos y alteraciones',
        body: `<p>Cada traste sube un <b>semitono</b>; dos trastes son un <b>tono</b>. Hay 12 notas antes de repetirse.</p>
<p>Entre <b>Mi–Fa</b> y <b>Si–Do</b> hay solo un semitono; entre las demás notas naturales hay un tono.</p>
<p><b>♯ (sostenido)</b> sube un traste; <b>♭ (bemol)</b> baja un traste. Do♯ y Re♭ son la misma nota con dos nombres (enarmónicos).</p>`,
        quiz: [
          { q: '¿Qué distancia hay entre Mi y Fa?', options: ['Un semitono', 'Un tono', 'Dos tonos'] },
          { q: '¿Qué distancia hay entre Do y Re?', options: ['Un tono', 'Un semitono', 'Tres semitonos'] },
          { q: '¿En qué traste de la 4ª cuerda está Fa♯ (F♯)?', options: ['2', '1', '3'] },
          { q: '¿En qué traste de la 3ª cuerda está Si♭ (B♭)?', options: ['1', '2', '3'] },
        ],
      },
      {
        id: 'b1-4', title: 'Octavas en el bajo',
        body: `<p>Como todas las cuerdas del bajo están afinadas a la misma distancia, la octava tiene <b>una sola forma</b>:</p>
<ul><li><b>Dos cuerdas más arriba</b> (hacia las agudas) y <b>dos trastes más adelante</b>.</li>
<li>Ejemplo: Sol en la 4ª cuerda traste 3 → Sol en la 2ª cuerda traste 5.</li>
<li>Do en la 3ª cuerda traste 3 → Do en la 1ª cuerda traste 5.</li></ul>
<p>Usa el dedo 1 en la nota grave y el dedo 3 o 4 en la octava. Es la forma que más usarás en el bajo.</p>`,
        demo: [{ type: 'bassOctaves' }],
        quiz: [
          { q: '¿Dónde está la octava de La en la 4ª cuerda traste 5?', options: ['2ª cuerda, traste 7', '3ª cuerda, traste 7', '2ª cuerda, traste 5'] },
          { q: '¿Dónde está la octava de Do en la 3ª cuerda traste 3?', options: ['1ª cuerda, traste 5', '2ª cuerda, traste 5', '1ª cuerda, traste 3'] },
          { q: 'En el bajo, ¿la forma de octava cambia según la cuerda?', options: ['No, siempre es dos cuerdas y dos trastes', 'Sí, en la 2ª cuerda se suma un traste', 'Sí, en cada cuerda es distinta'] },
        ],
      },
      {
        id: 'b1-5', title: 'Notas de la 2ª (Re) y 1ª (Sol) cuerda',
        body: `<p><b>2ª cuerda:</b> Re 0 · Mi 2 · Fa 3 · Sol 5 · La 7 · Si 9 · Do 10 · Re 12.</p>
<p><b>1ª cuerda:</b> Sol 0 · La 2 · Si 4 · Do 5 · Re 7 · Mi 9 · Fa 10 · Sol 12.</p>
<p>No hace falta memorizarlas de golpe: con las octavas sacas cualquier nota de la 2ª y 1ª desde la 4ª y 3ª.</p>`,
        demo: [{ type: 'naturals', c: 2 }, { type: 'naturals', c: 1 }],
        quiz: [
          { q: '¿Qué nota está en el traste 5 de la 2ª cuerda?', options: ['Sol (G)', 'La (A)', 'Fa (F)'] },
          { q: '¿En qué traste de la 1ª cuerda está Do (C)?', options: ['5', '3', '7'] },
          { q: '¿Qué nota está en el traste 2 de la 1ª cuerda?', options: ['La (A)', 'Si (B)', 'Sol♯ (G♯)'] },
        ],
      },
    ],
    exercises: [
      { id: 'b1-e1', title: 'Encuentra la nota: 4ª cuerda', desc: 'La app dice una nota; tócala en la pantalla sobre la 4ª cuerda (Mi). Tienes 60 segundos.', type: 'findNote', cs: [4] },
      { id: 'b1-e2', title: 'Encuentra la nota: 3ª cuerda', desc: 'El mismo juego en la 3ª cuerda (La).', type: 'findNote', cs: [3] },
      { id: 'b1-e3', title: 'Tonos y semitonos', desc: 'Sube por la cuerda Mi nota natural por nota natural e indica si cada paso es tono o semitono.', type: 'stepQuiz' },
      { id: 'b1-e4', title: 'Todas las Do (C)', desc: 'Toca todas las Do (C) hasta el traste 12, usando la forma de octava.', type: 'listen', gen: 'bAllC', detect: true },
    ],
  },
  {
    id: 'b2', num: 2,
    title: 'Pulso y ritmo',
    goal: 'Tocar la raíz de cada acorde a tempo y con notas limpias.',
    lessons: [
      {
        id: 'b2-1', title: 'Negras, corcheas, blancas y redondas',
        body: `<p>El bajo y la batería sostienen el pulso de la banda. En 4/4 hay <b>4 pulsos</b> por compás. Cuenta en voz alta: "1 y 2 y 3 y 4 y".</p>
<ul>
<li><b>Redonda:</b> dura 4 pulsos (todo el compás).</li>
<li><b>Blanca:</b> dura 2 pulsos.</li>
<li><b>Negra:</b> dura 1 pulso: una nota en cada número.</li>
<li><b>Corchea:</b> dura medio pulso: una nota en cada número y otra en cada "y".</li>
</ul>`,
        demo: [{ type: 'line', title: 'Negras, corcheas, blancas y redonda en Do (C)', bpm: 70,
          steps: [...q4(3, 3), ...Array.from({ length: 8 }, () => ({ c: 3, f: 3, d: 0.5 })), { c: 3, f: 3, d: 2 }, { c: 3, f: 3, d: 2 }, { c: 3, f: 3, d: 4 }],
          chords: C4 }],
        quiz: [
          { q: 'En 4/4, ¿cuántas corcheas caben en un compás?', options: ['8', '4', '16'] },
          { q: '¿Cuántos pulsos dura una blanca?', options: ['2', '1', '4'] },
          { q: 'Contando "1 y 2 y", ¿dónde va la segunda corchea de cada pulso?', options: ['En el "y"', 'En el número siguiente', 'Al final del compás'] },
        ],
      },
      {
        id: 'b2-2', title: 'Silencios',
        body: `<p>Los <b>silencios</b> también se cuentan: valen lo mismo que la figura que reemplazan (silencio de negra = 1 pulso, de blanca = 2).</p>
<p>En el bajo, el silencio es tan importante como la nota: deja respirar el groove y marca el ritmo junto al bombo de la batería.</p>
<p>Durante un silencio la cuerda <b>no debe seguir sonando</b>: hay que apagarla (lo verás en la lección de apagado).</p>`,
        demo: [{ type: 'line', title: 'Notas y silencios en Do (C)', bpm: 70,
          steps: [{ c: 3, f: 3, d: 1 }, { r: true, d: 1 }, { c: 3, f: 3, d: 1 }, { r: true, d: 1 },
            { c: 3, f: 3, d: 1 }, { c: 3, f: 3, d: 1 }, { c: 3, f: 3, d: 1 }, { r: true, d: 1 },
            { c: 3, f: 3, d: 0.5 }, { c: 3, f: 3, d: 0.5 }, { r: true, d: 1 }, { c: 3, f: 3, d: 0.5 }, { c: 3, f: 3, d: 0.5 }, { r: true, d: 1 },
            { c: 3, f: 3, d: 2 }, { r: true, d: 2 }],
          chords: C4 }],
        quiz: [
          { q: '¿Cuántos pulsos vale un silencio de blanca?', options: ['2', '1', '4'] },
          { q: '¿Qué debe pasar con la cuerda durante un silencio?', options: ['Debe quedar apagada', 'Debe seguir sonando', 'Hay que afinarla'] },
          { q: 'En el bajo, los silencios…', options: ['Son parte del ritmo y se cuentan', 'Son errores', 'Solo se usan al final de la canción'] },
        ],
      },
      {
        id: 'b2-3', title: 'Tocar con metrónomo',
        body: `<ul>
<li>Empieza lento (60 BPM) y sube de 5 en 5 solo cuando te salga limpio tres veces seguidas.</li>
<li>Toca <b>justo con el clic</b>, ni antes ni después. Si "tapas" el clic con tu nota, estás a tempo.</li>
<li>Mantén la alternancia i–m aunque repitas la misma nota.</li>
<li>Cuenta en voz alta y marca el pulso con el pie.</li>
</ul>`,
        quiz: [
          { q: '¿Cuándo conviene subir el tempo del metrónomo?', options: ['Cuando te sale limpio varias veces seguidas', 'Apenas empiezas', 'Nunca'] },
          { q: '¿Cómo sabes que estás tocando a tempo?', options: ['Tu nota coincide con el clic y lo "tapa"', 'Escuchas tu nota y luego el clic', 'Escuchas el clic y luego tu nota'] },
          { q: 'Si repites la misma nota, ¿cómo pulsas?', options: ['Alternando índice y medio', 'Siempre con el índice', 'Con el pulgar'] },
        ],
      },
      {
        id: 'b2-4', title: 'Apagar cuerdas (muting)',
        body: `<p>Las cuerdas del bajo vibran mucho tiempo y se contagian entre sí. Hay que apagar las que no tocas:</p>
<ul>
<li><b>Mano del mástil ({mastil}):</b> para cortar una nota pisada, levanta la presión del dedo sin soltar la cuerda. Los dedos libres se apoyan suavemente sobre las otras cuerdas.</li>
<li><b>Mano que pulsa ({rasgueo}):</b> el dedo que pulsa queda apoyado en la cuerda siguiente. El pulgar se apoya en las cuerdas más graves que no estás tocando (por ejemplo, sobre el Mi cuando tocas en la La).</li>
<li>Una cuerda al aire se apaga tocándola con cualquier dedo libre.</li>
</ul>`,
        quiz: [
          { q: '¿Cómo cortas una nota pisada con la mano del mástil?', options: ['Levantando la presión sin soltar la cuerda', 'Apretando más fuerte', 'Pulsando otra cuerda'] },
          { q: 'Si tocas en la 3ª cuerda, ¿dónde puede apoyarse el pulgar de la mano que pulsa?', options: ['Sobre la 4ª cuerda, para apagarla', 'Sobre la 1ª cuerda', 'En la cabeza del bajo'] },
          { q: '¿Por qué hay que apagar las cuerdas que no tocas?', options: ['Porque siguen vibrando y ensucian el sonido', 'Para afinarlas', 'Para que suenen más fuerte'] },
        ],
      },
      {
        id: 'b2-5', title: 'La raíz en el tiempo 1',
        body: `<p>El trabajo básico del bajo es tocar la <b>raíz</b> del acorde, sobre todo en el <b>tiempo 1</b>, cuando el acorde cambia. Así toda la banda sabe en qué acorde está.</p>
<p><b>I–IV–V en Do (C):</b> Do (3ª cuerda, traste 3), Fa (2ª, traste 3) y Sol (2ª, traste 5).</p>
<p><b>En La (A):</b> La (4ª, traste 5), Re (3ª, traste 5) y Mi (3ª, traste 7). Es la misma forma, movida.</p>
<p>Mira el siguiente acorde y llega a su raíz justo en el tiempo 1.</p>`,
        demo: [{ type: 'line', title: 'I–IV–V–I en Do (C), raíces en negras', bpm: 80,
          steps: [...q4(3, 3), ...q4(2, 3), ...q4(2, 5), { c: 3, f: 3, d: 4 }],
          chords: [{ pc: 0, type: 'mayor' }, { pc: 5, type: 'mayor' }, { pc: 7, type: 'mayor' }, { pc: 0, type: 'mayor' }] }],
        quiz: [
          { q: '¿Qué nota toca el bajo normalmente en el tiempo 1 de cada acorde?', options: ['La raíz', 'La tercera', 'Cualquier nota'] },
          { q: 'En Do (C), ¿cuáles son las raíces de I, IV y V?', options: ['Do, Fa y Sol', 'Do, Mi y Sol', 'Do, Re y Mi'] },
          { q: 'En La (A), ¿dónde está la raíz del IV (Re)?', options: ['3ª cuerda, traste 5', '4ª cuerda, traste 3', '2ª cuerda, traste 5'] },
        ],
      },
    ],
    exercises: [
      { id: 'b2-e1', title: 'Raíces en negras: I–IV–V', desc: 'Cuatro negras por acorde sobre I–IV–V–I, en Do y luego en La. Activa el metrónomo y cambia justo en el tiempo 1.', type: 'listen', gen: 'bRootsQuarter', detect: true, bpm: 60 },
      { id: 'b2-e2', title: 'Raíces en corcheas', desc: 'La misma progresión con ocho corcheas por acorde, alternando índice y medio. Apaga la nota anterior al cambiar.', type: 'listen', gen: 'bRootsEighth', detect: true, bpm: 60 },
      { id: 'b2-e3', title: 'I–vi–IV–V en Sol', desc: 'Raíces en negras sobre Sol–Mim–Do–Re (G–Em–C–D). Apaga el Mi al aire al pasar a Do.', type: 'listen', gen: 'bRootsPop', detect: true, bpm: 70 },
    ],
  },
  {
    id: 'b3', num: 3,
    title: 'Raíz, quinta y octava',
    goal: 'Construir líneas con raíz, quinta y octava sobre cualquier progresión.',
    lessons: [
      {
        id: 'b3-1', title: 'La quinta',
        body: `<p>Después de la raíz, la nota más segura es la <b>quinta</b> (7 semitonos sobre la raíz). Funciona en acordes mayores y menores.</p>
<ul>
<li><b>Quinta arriba:</b> una cuerda más arriba (hacia las agudas) y <b>dos trastes adelante</b>. La en la 4ª traste 5 → Mi en la 3ª traste 7.</li>
<li><b>Quinta abajo:</b> el <b>mismo traste</b>, una cuerda más grave. Re en la 3ª traste 5 → La en la 4ª traste 5.</li>
</ul>
<p>Alternar raíz y quinta abajo es la base del bajo country y de muchas canciones folk.</p>`,
        demo: [{ type: 'tab', steps: [{ c: 4, f: 5 }, { c: 3, f: 7 }, { c: 4, f: 5 }, { c: 3, f: 7 }, { c: 3, f: 5 }, { c: 4, f: 5 }, { c: 3, f: 5 }, { c: 4, f: 5 }] }],
        quiz: [
          { q: '¿Dónde está la quinta de La (4ª cuerda, traste 5) hacia arriba?', options: ['3ª cuerda, traste 7', '3ª cuerda, traste 5', '2ª cuerda, traste 7'] },
          { q: '¿Cuál es la quinta de Do (C)?', options: ['Sol (G)', 'Fa (F)', 'Mi (E)'] },
          { q: 'La quinta abajo está…', options: ['En el mismo traste, una cuerda más grave', 'Dos trastes atrás en la misma cuerda', 'Dos cuerdas más arriba'] },
          { q: '¿Sirve la misma quinta para un acorde menor?', options: ['Sí, la quinta es igual en mayor y menor', 'No, en menor baja un semitono', 'No, en menor sube un semitono'] },
        ],
      },
      {
        id: 'b3-2', title: 'La octava',
        body: `<p>La <b>octava</b> es la raíz repetida 12 semitonos más arriba: dos cuerdas más arriba y dos trastes adelante.</p>
<p>Fíjate en que la quinta y la octava quedan en el <b>mismo traste</b>, en cuerdas vecinas. Desde la raíz con el dedo 1, la quinta y la octava se tocan con el dedo 3 (o 4).</p>`,
        demo: [{ type: 'bassOctaves' }],
        quiz: [
          { q: '¿Cuántos semitonos hay de la raíz a la octava?', options: ['12', '7', '10'] },
          { q: 'Desde la raíz, la quinta y la octava están…', options: ['En el mismo traste, en cuerdas vecinas', 'En la misma cuerda', 'En trastes separados por cinco'] },
          { q: 'Raíz Sol en la 4ª cuerda traste 3: ¿dónde está la octava?', options: ['2ª cuerda, traste 5', '3ª cuerda, traste 5', '2ª cuerda, traste 3'] },
        ],
      },
      {
        id: 'b3-3', title: 'Patrón R–5–8–5',
        body: `<p>Un patrón clásico en negras: <b>raíz – quinta – octava – quinta</b>. Se mueve igual a cualquier raíz en la 4ª o 3ª cuerda.</p>
<p>Sobre I–IV–V–I en Do (C): Do desde la 3ª cuerda traste 3; Fa desde la 4ª traste 1; Sol desde la 4ª traste 3.</p>
<p>Escucha cómo la raíz sigue cayendo en el tiempo 1 de cada compás.</p>`,
        demo: [{ type: 'line', title: 'R–5–8–5 sobre I–IV–V–I en Do (C)', bpm: 80,
          steps: [...toLine(r585(0, 'mayor', 3, 3)), ...toLine(r585(5, 'mayor', 4, 1)), ...toLine(r585(7, 'mayor', 4, 3)), { c: 3, f: 3, d: 4 }],
          chords: [{ pc: 0, type: 'mayor' }, { pc: 5, type: 'mayor' }, { pc: 7, type: 'mayor' }, { pc: 0, type: 'mayor' }] }],
        quiz: [
          { q: '¿Qué notas tiene el patrón R–5–8–5 sobre Do (C)?', options: ['Do, Sol, Do, Sol', 'Do, Mi, Sol, Mi', 'Do, Fa, Do, Fa'] },
          { q: 'Sobre Fa (F), ¿cuál es la quinta?', options: ['Do (C)', 'Si♭ (B♭)', 'La (A)'] },
          { q: '¿Se puede mover el patrón a otra raíz?', options: ['Sí, la forma es la misma en la 4ª y 3ª cuerda', 'No, solo sirve en Do', 'Solo en cuerdas al aire'] },
        ],
      },
      {
        id: 'b3-4', title: 'R–5–8 sobre vi–IV–I–V',
        body: `<p>La progresión <b>vi–IV–I–V</b> está en cientos de canciones pop. En Do (C): <b>Lam–Fa–Do–Sol</b> (Am–F–C–G).</p>
<p>Como la quinta y la octava son iguales en acordes mayores y menores, el mismo patrón sirve para Lam.</p>
<ul><li>Lam: raíz en la 4ª traste 5.</li><li>Fa: 4ª traste 1.</li><li>Do: 3ª traste 3.</li><li>Sol: 4ª traste 3.</li></ul>`,
        demo: [{ type: 'line', title: 'vi–IV–I–V en Do (C)', bpm: 80,
          steps: [...toLine(r585(9, 'menor', 4, 5)), ...toLine(r585(5, 'mayor', 4, 1)), ...toLine(r585(0, 'mayor', 3, 3)), ...toLine(r585(7, 'mayor', 4, 3))],
          chords: [{ pc: 9, type: 'menor' }, { pc: 5, type: 'mayor' }, { pc: 0, type: 'mayor' }, { pc: 7, type: 'mayor' }] }],
        quiz: [
          { q: 'En Do (C), ¿qué acordes son vi–IV–I–V?', options: ['Lam–Fa–Do–Sol (Am–F–C–G)', 'Rem–Sol–Do–Fa (Dm–G–C–F)', 'Mim–Fa–Do–Sol (Em–F–C–G)'] },
          { q: '¿Dónde está la raíz de Lam (Am) en la 4ª cuerda?', options: ['Traste 5', 'Traste 7', 'Traste 3'] },
          { q: '¿Cuál es la quinta de Lam (Am)?', options: ['Mi (E)', 'Do (C)', 'Re (D)'] },
        ],
      },
    ],
    exercises: [
      { id: 'b3-e1', title: 'Raíz y quinta', desc: 'Alterna raíz y quinta arriba (R–5–R–5) sobre I–IV–V–I en Do y en Sol.', type: 'listen', gen: 'bRootFifth', detect: true, bpm: 70 },
      { id: 'b3-e2', title: 'R–5–8–5 sobre I–IV–V', desc: 'El patrón raíz–quinta–octava–quinta sobre I–IV–V–I en Do y en La.', type: 'listen', gen: 'bR585', detect: true, bpm: 70 },
      { id: 'b3-e3', title: 'R–5–8–5 sobre vi–IV–I–V', desc: 'El mismo patrón sobre Lam–Fa–Do–Sol (Am–F–C–G).', type: 'listen', gen: 'bR585Pop', detect: true, bpm: 80 },
      { id: 'b3-e4', title: 'Raíz y quinta abajo', desc: 'Estilo country: raíz y quinta en el mismo traste, una cuerda más grave, sobre I–IV–V–I en Re.', type: 'listen', gen: 'bFifthBelow', detect: true, bpm: 80 },
    ],
  },
  {
    id: 'b4', num: 4,
    title: 'Arpegios',
    goal: 'Tocar las notas de cualquier acorde (tríadas y séptimas).',
    lessons: [
      {
        id: 'b4-1', title: 'Tríadas mayor y menor',
        body: `<p>Un <b>arpegio</b> son las notas de un acorde tocadas una a una. La tríada tiene <b>raíz (R), tercera (3) y quinta (5)</b>.</p>
<ul>
<li><b>Mayor (R–3–5):</b> tercera mayor, 4 semitonos sobre la raíz. Desde la raíz, la 3 está una cuerda más arriba y <b>un traste atrás</b>. Do (C): Do, Mi, Sol.</li>
<li><b>Menor (R–♭3–5):</b> tercera menor, 3 semitonos. Está en la misma cuerda, <b>tres trastes adelante</b>. Lam (Am): La, Do, Mi.</li>
</ul>
<p>La quinta y la octava están donde ya las conoces. La tercera es la que decide si el acorde es mayor o menor.</p>`,
        demo: [{ type: 'arp', root: 0, chord: 'mayor', c: 3, f: 3 }, { type: 'arp', root: 9, chord: 'menor', c: 4, f: 5 }],
        quiz: [
          { q: '¿Qué notas tiene el arpegio de Do (C)?', options: ['Do, Mi, Sol', 'Do, Mi♭, Sol', 'Do, Fa, Sol'] },
          { q: '¿Qué notas tiene el arpegio de Lam (Am)?', options: ['La, Do, Mi', 'La, Do♯, Mi', 'La, Re, Mi'] },
          { q: '¿Cuántos semitonos tiene una tercera mayor?', options: ['4', '3', '5'] },
          { q: '¿Qué nota decide si el acorde es mayor o menor?', options: ['La tercera', 'La quinta', 'La raíz'] },
        ],
      },
      {
        id: 'b4-2', title: 'Acordes con séptima',
        body: `<p>Agregando la <b>séptima</b> a la tríada se forman los acordes de cuatro notas:</p>
<ul>
<li><b>7 (dominante):</b> R–3–5–♭7. Sol7 (G7): Sol, Si, Re, Fa.</li>
<li><b>m7 (menor séptima):</b> R–♭3–5–♭7. Rem7 (Dm7): Re, Fa, La, Do.</li>
<li><b>maj7 (séptima mayor):</b> R–3–5–7. Domaj7 (Cmaj7): Do, Mi, Sol, Si.</li>
</ul>
<p>En el bajo: la <b>♭7</b> está dos cuerdas arriba en el <b>mismo traste</b> de la raíz (un traste antes de la octava); la <b>7 mayor</b>, un traste más adelante (justo antes de la octava).</p>`,
        demo: [{ type: 'arp', root: 7, chord: 'dom7', c: 4, f: 3 }, { type: 'arp', root: 2, chord: 'm7', c: 3, f: 5 }, { type: 'arp', root: 0, chord: 'maj7', c: 3, f: 3 }],
        quiz: [
          { q: '¿Qué notas tiene Sol7 (G7)?', options: ['Sol, Si, Re, Fa', 'Sol, Si, Re, Fa♯', 'Sol, Si♭, Re, Fa'] },
          { q: '¿Qué notas tiene Rem7 (Dm7)?', options: ['Re, Fa, La, Do', 'Re, Fa♯, La, Do', 'Re, Fa, La, Do♯'] },
          { q: '¿Qué diferencia hay entre Domaj7 (Cmaj7) y Do7 (C7)?', options: ['La séptima: Si en maj7, Si♭ en 7', 'La tercera', 'La quinta'] },
          { q: 'Desde la raíz en la 4ª cuerda, ¿dónde está la ♭7?', options: ['Dos cuerdas arriba, mismo traste', 'Una cuerda arriba, mismo traste', 'Dos cuerdas arriba, dos trastes adelante'] },
        ],
      },
      {
        id: 'b4-3', title: 'Arpegios sobre una progresión',
        body: `<p>Tocar el arpegio de cada acorde hace que la línea "dibuje" la armonía. Prueba con <b>ii–V–I en Do (C)</b>: Rem7 – Sol7 – Domaj7 (Dm7 – G7 – Cmaj7).</p>
<ul><li>Rem7: raíz en la 3ª cuerda traste 5.</li><li>Sol7: raíz en la 4ª cuerda traste 3.</li><li>Domaj7: raíz en la 3ª cuerda traste 3.</li></ul>
<p>Las tres raíces quedan cerca: no hace falta mover mucho la mano.</p>`,
        demo: [{ type: 'line', title: 'Arpegios sobre ii–V–I en Do (C)', bpm: 80,
          steps: [...toLine(arpUp(2, 'm7', 3, 5)), ...toLine(arpUp(7, 'dom7', 4, 3)), ...toLine(arpUp(0, 'maj7', 3, 3)), { c: 3, f: 3, d: 4 }],
          chords: [{ pc: 2, type: 'm7' }, { pc: 7, type: 'dom7' }, { pc: 0, type: 'maj7' }, { pc: 0, type: 'maj7' }] }],
        quiz: [
          { q: 'En Do (C), ¿qué acordes son ii–V–I?', options: ['Rem7–Sol7–Domaj7 (Dm7–G7–Cmaj7)', 'Mim7–La7–Rem7 (Em7–A7–Dm7)', 'Fa–Sol–Do (F–G–C)'] },
          { q: '¿Qué nota de Sol7 (G7) es Si (B)?', options: ['La tercera', 'La quinta', 'La séptima'] },
          { q: '¿Para qué sirve tocar arpegios en una línea de bajo?', options: ['Para que la línea muestre la armonía de cada acorde', 'Para afinar', 'Para tocar más fuerte'] },
        ],
      },
    ],
    exercises: [
      { id: 'b4-e1', title: 'Tríadas: Do, Lam, Fa y Sol', desc: 'Sube y baja el arpegio de cada acorde (R–3–5–8). Elige el acorde con los botones.', type: 'listen', gen: 'bArpTriads', detect: true, bpm: 60 },
      { id: 'b4-e2', title: 'Arpegios con séptima', desc: 'Domaj7, Rem7, Sol7 y Lam7 (Cmaj7, Dm7, G7, Am7): R–3–5–7 de subida y de bajada.', type: 'listen', gen: 'bArpSevenths', detect: true, bpm: 60 },
      { id: 'b4-e3', title: 'ii–V–I con arpegios', desc: 'Un arpegio por compás sobre Rem7–Sol7–Domaj7 (Dm7–G7–Cmaj7).', type: 'listen', gen: 'bArpIIVI', detect: true, bpm: 70 },
      { id: 'b4-e4', title: 'Acordes de la tonalidad', desc: 'Indica qué acorde corresponde a cada grado de la escala mayor.', type: 'quizGen', gen: 'diatonicChords', n: 6 },
    ],
  },
  {
    id: 'b5', num: 5,
    title: 'Escala mayor y tonalidad',
    goal: 'Tocar la escala mayor en una posición y saber qué raíz va en cada grado.',
    lessons: [
      {
        id: 'b5-1', title: 'La escala mayor',
        body: `<p>La escala mayor tiene 7 notas con la fórmula <b>T T S T T T S</b> (T = tono, S = semitono). Do mayor: Do, Re, Mi, Fa, Sol, La, Si, Do.</p>
<p>En el bajo, con la raíz en la <b>4ª cuerda</b> y el <b>dedo 2</b>, toda la escala cabe en cuatro trastes, un dedo por traste:</p>
<ul><li><b>4ª cuerda:</b> raíz (dedo 2) y 2 (dedo 4).</li>
<li><b>3ª cuerda:</b> 3 (dedo 1), 4 (dedo 2) y 5 (dedo 4).</li>
<li><b>2ª cuerda:</b> 6 (dedo 1), 7 (dedo 3) y 8 (dedo 4).</li></ul>
<p>Do mayor desde la 4ª cuerda traste 8; Sol mayor desde la 4ª traste 3. La forma no cambia.</p>`,
        demo: [{ type: 'scale', sel: { by: 'nota', tonicPc: 0, scaleId: 'mayor' }, form: null }],
        quiz: [
          { q: '¿Cuál es la fórmula de la escala mayor?', options: ['T T S T T T S', 'T S T T S T T', 'T T T S T T S'] },
          { q: 'En la posición de la escala mayor, ¿con qué dedo va la raíz en la 4ª cuerda?', options: ['Con el dedo 2', 'Con el dedo 1', 'Con el dedo 4'] },
          { q: '¿Desde qué traste de la 4ª cuerda empieza Sol mayor?', options: ['3', '5', '7'] },
          { q: '¿Qué notas tiene Do mayor?', options: ['Do, Re, Mi, Fa, Sol, La, Si', 'Do, Re, Mi♭, Fa, Sol, La♭, Si♭', 'Do, Re, Mi, Fa♯, Sol, La, Si'] },
        ],
      },
      {
        id: 'b5-2', title: 'La relativa menor',
        body: `<p>Cada escala mayor comparte sus notas con una escala menor: su <b>relativa menor</b>, que empieza en el <b>6º grado</b>.</p>
<p>La menor es la relativa de Do mayor: mismas notas, distinto centro. En el bajo, la raíz de la relativa menor está <b>tres trastes antes</b> en la misma cuerda (Do en la 4ª traste 8 → La en la 4ª traste 5).</p>`,
        demo: [{ type: 'compare', a: { by: 'nota', tonicPc: 0, scaleId: 'mayor' }, b: { by: 'nota', tonicPc: 9, scaleId: 'menor' } }],
        quiz: [
          { q: '¿Cuál es la relativa menor de Do mayor?', options: ['La menor', 'Do menor', 'Mi menor'] },
          { q: '¿Cuál es la relativa menor de Sol mayor?', options: ['Mi menor', 'Si menor', 'Re menor'] },
          { q: '¿En qué grado de la escala mayor empieza la relativa menor?', options: ['En el 6º', 'En el 3º', 'En el 5º'] },
        ],
      },
      {
        id: 'b5-3', title: 'El campo armónico',
        body: `<p>Con las notas de la escala mayor se forma un acorde sobre cada grado:</p>
<p><b>I mayor · ii menor · iii menor · IV mayor · V mayor · vi menor · vii° disminuido</b></p>
<p>En Do (C): Do, Rem, Mim, Fa, Sol, Lam, Si° (C, Dm, Em, F, G, Am, B°).</p>
<p>La raíz que toca el bajo en cada grado es la <b>nota de la escala de ese grado</b>: en el IV de Do toca Fa; en el vi, La. Si conoces la escala, conoces las raíces de la tonalidad.</p>`,
        demo: [{ type: 'progression', key: 0, degrees: [0, 5, 3, 4] }],
        quiz: [
          { q: 'En Do (C), ¿qué raíz toca el bajo en el V?', options: ['Sol (G)', 'Fa (F)', 'La (A)'] },
          { q: '¿Qué tipo de acorde es el ii en una tonalidad mayor?', options: ['Menor', 'Mayor', 'Disminuido'] },
          { q: 'En Sol (G), ¿qué acorde es el vi?', options: ['Mim (Em)', 'Mi (E)', 'Rem (Dm)'] },
          { q: 'En Do (C), ¿qué acorde es el vii°?', options: ['Si° (B°)', 'Sim (Bm)', 'Si (B)'] },
        ],
      },
      {
        id: 'b5-4', title: 'Reconocer la tonalidad',
        body: `<ul>
<li>Muchas canciones <b>empiezan y terminan en el I</b>: esa raíz suele ser la tónica.</li>
<li>El <b>V</b> crea tensión y "pide" volver al I. Si un acorde resuelve con fuerza a otro, probablemente es V → I.</li>
<li>Toca la escala mayor sobre la canción: si ninguna nota choca, encontraste la tonalidad.</li>
</ul>`,
        quiz: [
          { q: '¿Qué acorde suele pedir volver al I?', options: ['El V', 'El ii', 'El iii'] },
          { q: 'Una canción empieza y termina en Sol (G) mayor. ¿Cuál es probablemente su tonalidad?', options: ['Sol mayor', 'Do mayor', 'Re mayor'] },
          { q: '¿Cómo puedes comprobar la tonalidad con el bajo?', options: ['Tocando la escala sobre la canción y viendo si alguna nota choca', 'Subiendo el volumen', 'Tocando solo cuerdas al aire'] },
        ],
      },
    ],
    exercises: [
      { id: 'b5-e1', title: 'Do mayor en una posición', desc: 'Sube y baja Do mayor desde la 4ª cuerda traste 8, un dedo por traste (raíz con el dedo 2).', type: 'listen', gen: 'bMajorC', detect: true, bpm: 60 },
      { id: 'b5-e2', title: 'Sol mayor: la misma forma', desc: 'Mueve la forma a la 4ª cuerda traste 3 y toca Sol mayor.', type: 'listen', gen: 'bMajorG', detect: true, bpm: 60 },
      { id: 'b5-e3', title: 'Relativas', desc: 'Encuentra la relativa menor o mayor de cada tonalidad.', type: 'quizGen', gen: 'relativeMinor', n: 6 },
      { id: 'b5-e4', title: 'Progresiones de oído', desc: 'Escucha una progresión en Do mayor e identifica sus grados.', type: 'quizGen', gen: 'earProgression', n: 6 },
    ],
  },
  {
    id: 'b6', num: 6,
    title: 'Blues y pentatónica',
    goal: 'Tocar un blues de 12 compases con línea boogie y usar la pentatónica.',
    lessons: [
      {
        id: 'b6-1', title: 'El blues de 12 compases',
        body: `<p>El blues usa los acordes I7, IV7 y V7 en 12 compases:</p>
<p><b>I7 I7 I7 I7 · IV7 IV7 I7 I7 · V7 IV7 I7 V7</b></p>
<p>En La: La7 (A7), Re7 (D7) y Mi7 (E7). Raíces en el bajo: La en la 4ª traste 5, Re en la 3ª traste 5 y Mi en la 3ª traste 7.</p>
<p>El último compás (V7) prepara la vuelta al comienzo.</p>`,
        quiz: [
          { q: '¿Cuántos compases tiene el blues básico?', options: ['12', '8', '16'] },
          { q: 'En el blues en La, ¿qué acorde suena en el compás 5?', options: ['Re7 (D7)', 'Mi7 (E7)', 'La7 (A7)'] },
          { q: 'En el blues en La, ¿qué acorde suena en el compás 9?', options: ['Mi7 (E7)', 'Re7 (D7)', 'La7 (A7)'] },
          { q: '¿Dónde está la raíz de Mi7 (E7) en la forma de la lección?', options: ['3ª cuerda, traste 7', '4ª cuerda, traste 5', '2ª cuerda, traste 7'] },
        ],
      },
      {
        id: 'b6-2', title: 'La línea boogie',
        body: `<p>La línea más clásica del blues y el rock and roll: <b>R–3–5–6–♭7–6–5–3</b>, en negras, sobre cada acorde de séptima.</p>
<p>Sobre La7 (A7): La, Do♯, Mi, Fa♯, Sol, Fa♯, Mi, Do♯.</p>
<p>Digitación desde la raíz en la 4ª cuerda traste 5: 3 en la 3ª traste 4; 5 en la 3ª traste 7; 6 en la 2ª traste 4; ♭7 en la 2ª traste 5. La misma forma sirve para Re7 y Mi7 desde la 3ª cuerda.</p>
<p>En los compases de un solo acorde (9 a 12) se toca la primera mitad: R–3–5–6.</p>`,
        demo: [{ type: 'line', title: 'Blues en La (A) con línea boogie', bpm: 90, steps: toLine(bluesA(null, false)), chords: BLUES_CHORDS }],
        quiz: [
          { q: '¿Qué notas tiene la línea boogie sobre La7 (A7) hasta la ♭7?', options: ['La, Do♯, Mi, Fa♯, Sol', 'La, Do, Mi, Fa, Sol', 'La, Do♯, Mi, Fa♯, Sol♯'] },
          { q: '¿Cuál es la ♭7 de Re7 (D7)?', options: ['Do (C)', 'Do♯ (C♯)', 'Si (B)'] },
          { q: '¿Cuál es la sexta de Mi7 (E7)?', options: ['Do♯ (C♯)', 'Do (C)', 'Re (D)'] },
        ],
      },
      {
        id: 'b6-3', title: 'Pentatónica menor en el bajo',
        body: `<p>La <b>pentatónica menor</b> tiene 5 notas: 1, ♭3, 4, 5, ♭7. En La: <b>La, Do, Re, Mi, Sol</b>.</p>
<p>En el bajo, desde la raíz en la 4ª cuerda traste 5, van <b>dos notas por cuerda</b>: 4ª: 5 y 8 · 3ª: 5 y 7 · 2ª: 5 y 7 · 1ª: 5 y 7.</p>
<p>Sirve para rellenos (fills) al final de una frase y para líneas de rock y funk sobre acordes menores.</p>`,
        demo: [{ type: 'scale', sel: { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' }, form: null }],
        quiz: [
          { q: '¿Qué notas tiene La menor pentatónica?', options: ['La, Do, Re, Mi, Sol', 'La, Si, Do, Re, Mi', 'La, Do♯, Mi, Fa♯, Sol'] },
          { q: '¿Qué grados tiene la pentatónica menor?', options: ['1, ♭3, 4, 5, ♭7', '1, 2, 3, 5, 6', '1, 3, 5, 6, ♭7'] },
          { q: 'En la forma de la lección, ¿cuántas notas van por cuerda?', options: ['Dos', 'Tres', 'Una'] },
        ],
      },
      {
        id: 'b6-4', title: 'La escala de blues',
        body: `<p>La <b>escala de blues</b> es la pentatónica menor más la <b>♭5</b>. En La: La, Do, Re, <b>Mi♭</b>, Mi, Sol.</p>
<p>En el bajo, el Mi♭ queda en la 3ª cuerda traste 6, entre el Re y el Mi. Úsalo como <b>nota de paso</b> cromática (Re–Mi♭–Mi), no para quedarte en él.</p>`,
        demo: [{ type: 'scale', sel: { by: 'nota', tonicPc: 9, scaleId: 'blues' }, form: null }],
        quiz: [
          { q: '¿Qué nota agrega la escala de blues en La?', options: ['Mi♭ (E♭)', 'Si (B)', 'Fa (F)'] },
          { q: '¿Qué grado es la nota de blues?', options: ['♭5', '♭3', '6'] },
          { q: '¿Cómo conviene usar la nota de blues?', options: ['De paso, entre el 4 y el 5', 'Como nota larga al final', 'Nunca'] },
        ],
      },
    ],
    exercises: [
      { id: 'b6-e1', title: 'Boogie en La', desc: 'Practica la línea R–3–5–6–♭7–6–5–3 sobre La7, Re7 y Mi7 por separado y luego el blues completo.', type: 'listen', gen: 'bBoogieA', detect: true, bpm: 80 },
      { id: 'b6-e2', title: 'Pentatónica menor en La', desc: 'Sube y baja La menor pentatónica desde la 4ª cuerda traste 5, dos notas por cuerda.', type: 'listen', gen: 'bPentMinA', detect: true, bpm: 60 },
      { id: 'b6-e3', title: 'Escala de blues en La', desc: 'La pentatónica con la nota de blues (Mi♭) de paso.', type: 'listen', gen: 'bBluesScaleA', detect: true, bpm: 60 },
      { id: 'b6-e4', title: 'Rellenos sobre La7', desc: 'Sobre la pista de La7 (A7), toca la raíz en el tiempo 1 y un relleno corto con la escala marcada antes del compás siguiente.', type: 'backing', options: [
        { label: 'La menor pentatónica', sel: { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' }, chord: { pc: 9, type: 'dom7' } },
        { label: 'Escala de blues en La', sel: { by: 'nota', tonicPc: 9, scaleId: 'blues' }, chord: { pc: 9, type: 'dom7' } },
        { label: 'La mixolidio', sel: { by: 'modo', tonicPc: 9, modeIdx: 4 }, chord: { pc: 9, type: 'dom7' } },
      ] },
    ],
  },
  {
    id: 'b7', num: 7,
    title: 'Walking bass y modos',
    goal: 'Caminar sobre un ii–V–I y elegir notas con los modos dórico y mixolidio.',
    lessons: [
      {
        id: 'b7-1', title: 'Notas del acorde en los tiempos fuertes',
        body: `<p>El <b>walking bass</b> (bajo que camina) toca una nota en cada pulso, en negras, como en el jazz y el blues.</p>
<ul>
<li><b>Tiempo 1:</b> la raíz del acorde.</li>
<li><b>Tiempo 3:</b> otra nota del acorde (3, 5 o 7).</li>
<li><b>Tiempos 2 y 4:</b> notas del acorde o de la escala que conecten.</li>
<li><b>Tiempo 4:</b> lo ideal es una nota que lleve a la raíz del siguiente acorde.</li>
</ul>`,
        quiz: [
          { q: 'En walking bass, ¿qué figura se usa normalmente?', options: ['Negras, una por pulso', 'Redondas', 'Semicorcheas'] },
          { q: '¿Qué nota va en el tiempo 1?', options: ['La raíz del acorde', 'Una nota cromática', 'La séptima'] },
          { q: '¿Para qué sirve la nota del tiempo 4?', options: ['Para llevar a la raíz del siguiente acorde', 'Para terminar la canción', 'Para afinar'] },
        ],
      },
      {
        id: 'b7-2', title: 'Aproximación cromática',
        body: `<p>Una <b>nota de aproximación cromática</b> está a <b>un semitono</b> (un traste) de la raíz del acorde siguiente, por arriba o por abajo. Se toca en el tiempo 4.</p>
<ul><li>Hacia Sol (G): desde La♭ (arriba) o desde Fa♯ (abajo).</li>
<li>Hacia Do (C): desde Re♭ (arriba) o desde Si (abajo).</li></ul>
<p>La nota cromática no pertenece al acorde, pero suena bien porque resuelve enseguida. En el ejemplo, Sol♯ lleva de Do a La.</p>`,
        demo: [{ type: 'line', title: 'Aproximación a La (A) desde abajo', bpm: 80,
          steps: [{ c: 3, f: 3, d: 1 }, { c: 2, f: 2, d: 1 }, { c: 2, f: 5, d: 1 }, { c: 2, f: 6, d: 1 }, { c: 2, f: 7, d: 4 }],
          chords: [{ pc: 0, type: 'mayor' }, { pc: 9, type: 'menor' }] }],
        quiz: [
          { q: '¿A qué distancia de la raíz siguiente está una aproximación cromática?', options: ['Un semitono', 'Un tono', 'Una quinta'] },
          { q: 'Para llegar a Do (C) desde abajo, ¿qué nota usas?', options: ['Si (B)', 'Si♭ (B♭)', 'Re (D)'] },
          { q: 'Para llegar a Sol (G) desde arriba, ¿qué nota usas?', options: ['La♭ (A♭)', 'La (A)', 'Fa (F)'] },
          { q: '¿En qué tiempo suele ir la nota de aproximación?', options: ['En el 4', 'En el 1', 'En el 3'] },
        ],
      },
      {
        id: 'b7-3', title: 'Walking sobre ii–V–I en Do',
        body: `<p>Juntando todo sobre <b>Rem7–Sol7–Domaj7</b> (Dm7–G7–Cmaj7):</p>
<ul><li><b>Rem7:</b> Re (raíz) – Do (♭7) – La (5) – La♭ (aproximación a Sol).</li>
<li><b>Sol7:</b> Sol (raíz) – Si (3) – Re (5) – Re♭ (aproximación a Do).</li>
<li><b>Domaj7:</b> Do – Mi – Sol – Si, y luego Do – La – Sol – Mi♭ (aproximación a Re para volver a empezar).</li></ul>`,
        demo: [{ type: 'line', title: 'Walking bass sobre ii–V–I en Do (C)', bpm: 90, steps: walkLine(WALK1),
          chords: [{ pc: 2, type: 'm7' }, { pc: 7, type: 'dom7' }, { pc: 0, type: 'maj7' }, { pc: 0, type: 'maj7' }] }],
        quiz: [
          { q: 'En la línea, ¿qué nota lleva de Rem7 a Sol7?', options: ['La♭ (A♭)', 'Sol (G)', 'Si (B)'] },
          { q: '¿Qué función tiene Do (C) sobre Rem7 (Dm7)?', options: ['Es la ♭7', 'Es la raíz', 'Es la quinta'] },
          { q: '¿Qué nota es la tercera de Domaj7 (Cmaj7)?', options: ['Mi (E)', 'Mi♭ (E♭)', 'Sol (G)'] },
        ],
      },
      {
        id: 'b7-4', title: 'Modos dórico y mixolidio para líneas',
        body: `<p>Los modos te dicen qué notas de escala usar entre las notas del acorde:</p>
<ul>
<li><b>Dórico</b> (sobre acordes m7, como el ii): escala menor con <b>6ª mayor</b>. Re dórico: Re, Mi, Fa, Sol, La, <b>Si</b>, Do.</li>
<li><b>Mixolidio</b> (sobre acordes 7, como el V): escala mayor con <b>♭7</b>. Sol mixolidio: Sol, La, Si, Do, Re, Mi, <b>Fa</b>.</li>
</ul>
<p>Re dórico y Sol mixolidio tienen las mismas notas que Do mayor: en un ii–V–I en Do, toda la escala de Do sirve; cambia la nota de apoyo.</p>`,
        demo: [{ type: 'scale', sel: { by: 'modo', tonicPc: 2, modeIdx: 1 }, form: null }, { type: 'scale', sel: { by: 'modo', tonicPc: 7, modeIdx: 4 }, form: null }],
        quiz: [
          { q: '¿Qué nota distingue al dórico de la escala menor natural?', options: ['La 6ª mayor', 'La ♭7', 'La 3ª mayor'] },
          { q: '¿Sobre qué tipo de acorde se usa el mixolidio?', options: ['Acordes de séptima (7)', 'Acordes maj7', 'Acordes disminuidos'] },
          { q: '¿Qué notas tiene Sol mixolidio?', options: ['Sol, La, Si, Do, Re, Mi, Fa', 'Sol, La, Si, Do, Re, Mi, Fa♯', 'Sol, La, Si♭, Do, Re, Mi, Fa'] },
          { q: 'Re dórico tiene las mismas notas que…', options: ['Do mayor', 'Re mayor', 'Sol mayor'] },
        ],
      },
    ],
    exercises: [
      { id: 'b7-e1', title: 'Walking bass sobre ii–V–I', desc: 'Dos líneas de walking sobre Rem7–Sol7–Domaj7 (Dm7–G7–Cmaj7), una nota por pulso. Empieza a 70 BPM.', type: 'listen', gen: 'bWalkIIVI', detect: true, bpm: 70 },
      { id: 'b7-e2', title: 'Dórico y mixolidio en el bajo', desc: 'Sube y baja Re dórico y Sol mixolidio. Fíjate en la nota característica de cada modo.', type: 'listen', gen: 'bModes', detect: true, bpm: 60 },
      { id: 'b7-e3', title: 'Nombra el modo', desc: 'Con las notas de una escala mayor, indica qué modo resulta según la nota de inicio.', type: 'quizGen', gen: 'modeNames', n: 6 },
      { id: 'b7-e4', title: 'Modos de oído', desc: 'Escucha la escala y di si es dórico, mixolidio o eólico.', type: 'quizGen', gen: 'earModes', n: 6 },
    ],
  },
];
