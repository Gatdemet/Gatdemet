// Desafío final del plan "Blues en 4 semanas": improvisar 2 vueltas de blues en La
// mientras la app escucha. Mide notas tocadas, % dentro de la escala y % de compases
// que empiezan en una nota del acorde.
import { CHORD_TYPES, SCALES, bestTonic, chordName, chordSpec, midiAt, mod, noteName, pentBox, resolveSelection, specMidis, spellPc } from './theory.js';
import { mountFretboard } from './fretboard.js';
import { input, Stabilizer } from './pitch.js';
import { playNote } from './audio.js';
import { Metronome, chordBacking } from './metronome.js';
import { settings } from './store.js';
import { $, scaleMarks } from './ui.js';

export const CH_KEY = 9; // La
export const CH_BARS = 24; // 2 vueltas de 12 compases
// Metas para dar el desafío por cumplido (ajustables).
export const CH_GOAL = { notes: 30, inScale: 0.8, landing: 0.5 };
const BLUES = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
const chordAt = b => mod(CH_KEY + BLUES[b % 12], 12);
const tonesOf = pc => CHORD_TYPES.dom7.iv.map(iv => mod(pc + iv, 12));
const BLUES_PCS = SCALES.blues.intervals.map(iv => mod(CH_KEY + iv, 12));

// Nota "permitida" en el blues: escala de blues de la tónica o nota del acorde que suena.
export const allowed = (pc, bar) => BLUES_PCS.includes(pc) || tonesOf(chordAt(bar)).includes(pc);

export function scoreChallenge({ notes, inScale, hits, judged }) {
  const inPct = notes ? inScale / notes : 0;
  const landPct = judged ? hits / judged : 0;
  const pass = notes >= CH_GOAL.notes && inPct >= CH_GOAL.inScale && landPct >= CH_GOAL.landing;
  return { notes, inPct, landPct, hits, judged, pass };
}

const nn = n => noteName(n, settings.notation);
const pct = x => `${Math.round(x * 100)} %`;

/**
 * Monta el desafío en `el`. onResult(r) recibe el resultado al terminar las 24 vueltas.
 */
export function runChallenge(el, onResult) {
  const offs = [];
  const metro = new Metronome();
  metro.mute = true;
  let bar = -1, notes = 0, inScale = 0, hits = 0, judged = 0, windowOpen = false, lastNote = null, gap = true, running = false;
  const st = new Stabilizer(3);
  el.innerHTML = `
    <div class="bar-info"><span class="muted cnt">Compás –/${CH_BARS}</span><span class="big chord-n"></span><span class="muted next-n"></span></div>
    <div class="fbwrap"></div>
    <div class="ch-live row wrap small"><span>Notas: <b class="v-n">0</b></span><span>En la escala: <b class="v-s">–</b></span><span>Compases que empiezan en nota del acorde: <b class="v-l">–</b></span></div>
    <div class="row wrap">
      <button class="btn primary b-go" data-pedal="toggle">🎤 Empezar desafío</button>
      <label>Tempo <select class="tempo"><option>70</option><option selected>80</option><option>90</option></select> BPM</label>
    </div>
    <div class="heard muted"></div>
    <p class="muted small">Improvisa 2 vueltas del blues en La (24 compases) con la pentatónica o la escala de blues. Para cumplirlo: al menos ${CH_GOAL.notes} notas, ${pct(CH_GOAL.inScale)} dentro de la escala o del acorde, y la mitad de los compases empezando en una nota del acorde que suena (en naranja). Usa audífonos o la entrada USB: si la pista sale por el parlante, el micrófono también la escucha.</p>`;
  const fb = mountFretboard($('.fbwrap', el), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  const box = pentBox(CH_KEY, 0, settings.frets) || [];
  const lo = Math.min(...box.map(p => p.f)) - 1, hi = Math.max(...box.map(p => p.f)) + 1;
  function draw() {
    const r = resolveSelection({ by: 'nota', tonicPc: CH_KEY, scaleId: 'pent_menor' });
    const b = Math.max(0, bar);
    const tones = tonesOf(chordAt(b));
    const marks = scaleMarks(r, { form: 0 }).filter(m => !(m.f >= lo && m.f <= hi && tones.includes(mod(midiAt(m.s, m.f), 12))));
    for (let s = 0; s < 6; s++) for (let f = Math.max(0, lo); f <= hi; f++) {
      const pc = mod(midiAt(s, f), 12);
      if (tones.includes(pc)) marks.push({ s, f, cls: 'target', label: nn(spellPc(pc, [1, 3, 6, 8, 10].includes(pc) ? 'flat' : 'sharp')) });
    }
    fb.update({ marks });
    $('.cnt', el).textContent = `Compás ${bar >= 0 ? bar + 1 : '–'}/${CH_BARS}`;
    $('.chord-n', el).textContent = chordName(chordAt(b), 'dom7', settings.notation);
    $('.next-n', el).textContent = `Siguiente: ${chordName(chordAt(b + 1), 'dom7', settings.notation)}`;
  }
  function live() {
    $('.v-n', el).textContent = notes;
    $('.v-s', el).textContent = notes ? pct(inScale / notes) : '–';
    $('.v-l', el).textContent = judged ? `${hits}/${judged}` : '–';
  }
  function stop(text) {
    running = false; metro.stop(); input.stop(); offs.forEach(f => f()); offs.length = 0;
    $('.b-go', el).textContent = '🎤 Empezar desafío';
    if (text) $('.heard', el).textContent = text;
  }
  // El compás 0 del metrónomo es de cuenta (solo clic); el blues empieza en el compás 1 del metrónomo.
  metro.backing = chordBacking(raw => (raw < 1 || raw > CH_BARS ? null : specMidis(chordSpec(chordAt(raw - 1), 'dom7'))));
  metro.onStep = (k, raw) => {
    if (!running) return;
    const b = raw - 1;
    if (b < 0) { if (k === 0) $('.cnt', el).textContent = 'Cuenta: 1, 2, 3, 4…'; return; }
    if (k === 0 && b === 0) metro.mute = true;
    if (k === 0) {
      if (windowOpen) judged++;
      if (b >= CH_BARS) {
        const r = { ...scoreChallenge({ notes, inScale, hits, judged }), bpm: metro.bpm };
        stop('');
        onResult(r);
        return;
      }
      bar = b; windowOpen = true; draw(); live();
    } else if (k === 4 && windowOpen) { judged++; windowOpen = false; live(); }
  };
  $('.b-go', el).onclick = async () => {
    if (running) { stop('Desafío detenido. Vuelve a empezar cuando quieras.'); return; }
    try { await input.start(settings.inputDevice || ''); } catch { $('.heard', el).textContent = 'No se pudo usar la entrada de audio. Revisa el permiso de micrófono.'; return; }
    bar = -1; notes = 0; inScale = 0; hits = 0; judged = 0; windowOpen = false; lastNote = null; gap = true; st.reset();
    $('.heard', el).textContent = `Escuchando: ${input.label}. Primero suena un compás de cuenta.`;
    offs.push(input.on(res => {
      if (!running || bar < 0) return;
      const m = st.push(res);
      if (m == null) { if (!res) gap = true; return; }
      if (m === lastNote && !gap) return; // la misma nota sostenida
      lastNote = m; gap = false;
      notes++;
      const pc = mod(m, 12);
      if (allowed(pc, bar)) inScale++;
      if (windowOpen) { const ok = tonesOf(chordAt(bar)).includes(pc); if (ok) hits++; judged++; windowOpen = false; }
      $('.heard', el).textContent = `Escucho: ${nn(spellPc(pc, [1, 3, 6, 8, 10].includes(pc) ? 'flat' : 'sharp'))}`;
      live();
    }));
    running = true;
    metro.mute = false; // clic audible en el compás de cuenta
    metro.bpm = Number($('.tempo', el).value);
    metro.start();
    $('.b-go', el).textContent = '■ Detener';
  };
  draw();
  return () => stop('');
}

export const keyName = () => nn(bestTonic(CH_KEY, SCALES.pent_menor));
