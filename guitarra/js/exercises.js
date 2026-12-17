// Ejercicios de práctica y widget de afinador.
import {
  CHORDS, OPEN_MIDI, STRING_LABEL, bestTonic, chordLabel, chordMidis, freqMidi, latin, midiAt, mod,
  noteName, pentBox, rootFretLowE, SCALES, spellPc,
} from './theory.js';
import { chordSVG, mountFretboard, tabHTML } from './fretboard.js';
import { input, listInputs, Stabilizer } from './pitch.js';
import { playChord, playNote } from './audio.js';
import { Metronome, PATTERNS, patternSteps, chordBacking } from './metronome.js';
import { settings, recordExercise, saveSettings } from './store.js';
import { $, esc, noteLabel, shuffle, toast } from './ui.js';

const nn = n => noteName(n, settings.notation);
const sharpName = midi => nn(spellPc(mod(midi, 12)));

// ---------- Secuencias de notas para los ejercicios con detección ----------
function boxSeq(rootPc, k, dir = 'up') {
  const b = pentBox(rootPc, k, settings.frets) || pentBox(rootPc, k, 24);
  const seq = b.map(p => ({ s: p.s, f: p.f }));
  return dir === 'up' ? seq : seq.reverse();
}
const upDown = seq => [...seq, ...seq.slice(0, -1).reverse()];

export const GENERATORS = {
  openStrings: () => shuffle([0, 1, 2, 3, 4, 5]).map(s => {
    const n = spellPc(OPEN_MIDI[s] % 12);
    const extra = s === 0 ? ' grave' : s === 5 ? ' aguda' : '';
    return { s, f: 0, prompt: `Toca la cuerda ${nn(n)}${extra}` };
  }),
  firstTab: () => [[4, 0], [4, 1], [4, 3], [5, 0], [5, 1], [5, 3], [5, 1], [5, 0]].map(([s, f]) => ({ s, f })),
  chordStrings: () => ['Em', 'Am', 'E', 'A', 'D', 'G', 'C'].flatMap(id => {
    const c = CHORDS[id];
    return c.frets.map((f, s) => (f < 0 ? null : { s, f, prompt: `${chordLabel(c, settings.notation)}: ${STRING_LABEL[s]} cuerda`, chord: id })).filter(Boolean);
  }),
  allC: () => [[1, 3], [3, 5], [5, 8], [0, 8], [2, 10], [4, 1]].map(([s, f]) => ({ s, f, prompt: `Do (C): ${STRING_LABEL[s]} cuerda, traste ${f}` })),
  box1Am: () => upDown(boxSeq(9, 0)),
  threeKeys: () => [9, 7, 0].flatMap(pc => boxSeq(pc, 0).map(p => ({ ...p, prompt: `Forma 1 en ${nn(bestTonic(pc, SCALES.pent_menor))} menor` }))),
  connect12: () => [...boxSeq(9, 0), ...boxSeq(9, 1, 'down')],
  allBoxes: () => [0, 1, 2, 3, 4].flatMap(k => boxSeq(9, k).map(p => ({ ...p, prompt: `Forma ${k + 1}` }))),
};

// ---------- Utilidades ----------
function cleanupBag() {
  const fns = [];
  const bag = fn => fns.push(fn);
  bag.run = () => { while (fns.length) { try { fns.pop()(); } catch { /* ignore */ } } };
  return bag;
}

async function startInput(statusEl) {
  try {
    await input.start(settings.inputDevice || '');
    if (statusEl) statusEl.textContent = `Escuchando: ${input.label}`;
    return true;
  } catch (e) {
    if (statusEl) statusEl.textContent = 'No se pudo usar la entrada de audio. Revisa el permiso de micrófono.';
    toast('Sin acceso a la entrada de audio');
    return false;
  }
}

function finish(el, ex, result, text) {
  if (!ex.id.startsWith('_')) recordExercise(ex.id, result);
  const box = document.createElement('div');
  box.className = 'done-box';
  box.innerHTML = `<b>¡Ejercicio completado!</b> ${esc(text || '')}`;
  el.appendChild(box);
}

// ---------- Ejercicio: seguir notas con detección ----------
function runListen(el, ex) {
  const bag = cleanupBag();
  const steps = GENERATORS[ex.gen]();
  steps.forEach(st => { st.midi = midiAt(st.s, st.f); });
  let i = 0, waitAttack = false, minRms = 1, lastHit = null;
  const st = new Stabilizer(3);
  el.innerHTML = `
    ${ex.showTab ? tabHTML(steps) : ''}
    <div class="prompt"><span class="count"></span> <span class="ptext"></span></div>
    <div class="fbwrap"></div>
    <div class="row wrap">
      <button class="btn primary b-mic">🎤 Empezar a escuchar</button>
      <button class="btn b-hear">Oír la nota</button>
      <button class="btn b-skip">Siguiente (manual)</button>
      ${ex.bpm ? `<label class="chk"><input type="checkbox" class="c-metro"> Metrónomo ${ex.bpm} BPM</label>` : ''}
    </div>
    <div class="heard muted">Sin escuchar todavía.</div>`;
  const fb = mountFretboard(el.querySelector('.fbwrap'), { frets: settings.frets, hand: settings.hand, marks: [] });
  const heard = el.querySelector('.heard');

  function render() {
    const cur = steps[i];
    el.querySelector('.count').textContent = i < steps.length ? `${i + 1}/${steps.length}` : '';
    el.querySelector('.ptext').textContent = cur
      ? (cur.prompt ? `${cur.prompt} → ` : '') + (ex.hideTargets ? '' : `${STRING_LABEL[cur.s]} cuerda, ${cur.f === 0 ? 'al aire' : `traste ${cur.f}`} (${latin(spellPc(cur.midi % 12))})`)
      : 'Listo';
    const rank = { dim: 0, hit: 1, target: 2 };
    const seen = new Map();
    steps.forEach((p, k) => {
      if (ex.hideTargets && k >= i) return;
      const cls = k < i ? 'hit' : k === i ? 'target' : 'dim';
      const key = `${p.s}:${p.f}`;
      const prev = seen.get(key);
      if (prev && rank[prev.cls] >= rank[cls]) return;
      seen.set(key, { s: p.s, f: p.f, cls, ...noteLabel(spellPc(p.midi % 12)) });
    });
    fb.update({ marks: [...seen.values()] });
    if (cur) fb.scrollToFret(cur.f);
  }
  function advance() {
    if (i >= steps.length) return;
    lastHit = steps[i].midi;
    i++;
    waitAttack = true; minRms = 1;
    st.reset();
    render();
    if (i >= steps.length) { stopAll(); finish(el, ex, { score: 1 }, 'Tocaste toda la secuencia.'); }
  }
  const metro = new Metronome();
  function stopAll() { metro.stop(); }
  bag(() => metro.stop());

  el.querySelector('.b-mic').onclick = async e => {
    if (!(await startInput(heard))) return;
    e.target.disabled = true;
    const off = input.on((res, rms) => {
      if (i >= steps.length) return;
      if (waitAttack) {
        minRms = Math.min(minRms, rms);
        const newNote = res && res.midi !== lastHit;
        if ((rms > minRms * 1.8 && rms > 0.012) || newNote || !res) waitAttack = false;
        if (waitAttack) return;
      }
      if (res) heard.textContent = `Escucho: ${sharpName(res.midi)} ${res.cents > 0 ? '+' : ''}${res.cents} cents`;
      const m = st.push(res);
      if (m != null && m === steps[i].midi) advance();
    });
    bag(off);
    bag(() => input.stop());
  };
  el.querySelector('.b-hear').onclick = () => { const c = steps[i]; if (c) playNote(c.midi); };
  el.querySelector('.b-skip').onclick = () => advance();
  const cm = el.querySelector('.c-metro');
  if (cm) cm.onchange = () => { metro.bpm = ex.bpm; if (cm.checked) metro.start(); else metro.stop(); };
  render();
  return bag.run;
}

// ---------- Widget de afinador ----------
export function tunerWidget(el, { onStringInTune } = {}) {
  const bag = cleanupBag();
  el.innerHTML = `
    <div class="tuner">
      <div class="t-strings">${[5, 4, 3, 2, 1, 0].map(s => `<button class="t-str" data-s="${s}"><span>${latin(spellPc(OPEN_MIDI[s] % 12))}</span><small>${STRING_LABEL[s]}</small></button>`).join('')}</div>
      <div class="t-note">—</div>
      <div class="t-gauge"><div class="t-scale"><span>-50</span><span>0</span><span>+50</span></div><div class="t-needle"></div><div class="t-center"></div></div>
      <div class="t-info muted">Toca una cuerda al aire.</div>
      <div class="row wrap"><button class="btn primary t-start">🎤 Empezar</button><select class="t-dev" aria-label="Entrada de audio"></select></div>
      <div class="t-status muted small"></div>
    </div>`;
  const noteEl = $('.t-note', el), needle = $('.t-needle', el), info = $('.t-info', el), status = $('.t-status', el);
  const dev = $('.t-dev', el);
  let holdS = -1, holdN = 0;
  async function fillDevices() {
    const list = await listInputs();
    dev.innerHTML = `<option value="">Entrada predeterminada</option>` + list.map((d, k) => `<option value="${esc(d.deviceId)}">${esc(d.label || `Entrada ${k + 1}`)}</option>`).join('');
    dev.value = settings.inputDevice || '';
  }
  fillDevices();
  dev.onchange = async () => { settings.inputDevice = dev.value; saveSettings(); if (input.running) await startInput(status); };
  el.querySelectorAll('.t-str').forEach(b => { b.onclick = () => playNote(OPEN_MIDI[Number(b.dataset.s)], 0, 0.6); });
  $('.t-start', el).onclick = async e => {
    if (!(await startInput(status))) return;
    e.target.disabled = true;
    fillDevices();
    const off = input.on(res => {
      if (!res) { needle.style.opacity = 0.25; return; }
      const m = freqMidi(res.freq);
      let s = 0, best = 99;
      OPEN_MIDI.forEach((o, k) => { const d = Math.abs(m - o); if (d < best) { best = d; s = k; } });
      noteEl.textContent = sharpName(res.midi);
      const near = best < 1.2;
      const cents = near ? Math.round((m - OPEN_MIDI[s]) * 100) : res.cents;
      const c = Math.max(-50, Math.min(50, cents));
      needle.style.opacity = 1;
      needle.style.left = `${50 + c}%`;
      needle.classList.toggle('ok', Math.abs(cents) <= 5);
      info.textContent = near
        ? `${STRING_LABEL[s]} cuerda · ${res.freq.toFixed(1)} Hz · ${cents > 0 ? '+' : ''}${cents} cents ${Math.abs(cents) <= 5 ? '✓ afinada' : cents < 0 ? '↑ tensa' : '↓ afloja'}`
        : `${res.freq.toFixed(1)} Hz`;
      el.querySelectorAll('.t-str').forEach(b => b.classList.toggle('cur', near && Number(b.dataset.s) === s));
      if (near && Math.abs(cents) <= 5) {
        if (holdS === s) holdN++; else { holdS = s; holdN = 1; }
        if (holdN === 20) { el.querySelector(`.t-str[data-s="${s}"]`).classList.add('done'); onStringInTune && onStringInTune(s); }
      } else if (holdS === s) holdN = 0;
    });
    bag(off);
    bag(() => input.stop());
  };
  return bag.run;
}

function runTune(el, ex) {
  const done = new Set();
  const wrap = document.createElement('div');
  el.innerHTML = '<p class="muted">Afina cada cuerda. Cuando la mantienes afinada (±5 cents) cerca de un segundo, queda marcada.</p><div class="progress-line"></div>';
  el.appendChild(wrap);
  const line = el.querySelector('.progress-line');
  const upd = () => { line.textContent = `Cuerdas afinadas: ${done.size}/6`; };
  upd();
  return tunerWidget(wrap, {
    onStringInTune: s => { done.add(s); upd(); if (done.size === 6) finish(el, ex, { score: 1 }, 'Las 6 cuerdas están afinadas.'); },
  });
}

// ---------- Preguntas de opción múltiple (reutilizado por lecciones) ----------
export function runQuiz(el, questions, onEnd, { intro = '' } = {}) {
  const qs = questions.map(q => ({ ...q, correct: q.options[0], opts: shuffle(q.options) }));
  let i = 0, ok = 0;
  function show() {
    if (i >= qs.length) {
      const score = ok / qs.length;
      el.innerHTML = `<div class="quiz-end ${score >= 0.8 ? 'pass' : 'fail'}"><b>${ok} de ${qs.length} correctas (${Math.round(score * 100)} %).</b> ${score >= 0.8 ? 'Aprobado.' : 'Necesitas 80 %. Repasa y vuelve a intentarlo.'}</div><button class="btn q-again">Repetir</button>`;
      el.querySelector('.q-again').onclick = () => { i = 0; ok = 0; qs.forEach(q => { q.opts = shuffle(q.options); }); show(); };
      onEnd && onEnd(score);
      return;
    }
    const q = qs[i];
    el.innerHTML = `${intro}<div class="q-count muted">Pregunta ${i + 1} de ${qs.length}</div>${q.html || ''}<div class="q-text">${esc(q.q)}</div>
      <div class="q-opts">${q.opts.map(o => `<button class="btn opt">${esc(o)}</button>`).join('')}</div>`;
    el.querySelectorAll('.opt').forEach(b => {
      b.onclick = () => {
        const right = b.textContent === q.correct;
        if (right) ok++;
        el.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (x.textContent === q.correct) x.classList.add('right'); });
        if (!right) b.classList.add('wrong');
        setTimeout(() => { i++; show(); }, right ? 650 : 1500);
      };
    });
  }
  show();
}

function runDiagramQuiz(el, ex) {
  const ids = shuffle(Object.keys(CHORDS)).slice(0, 5);
  const qs = ids.map(id => {
    const c = CHORDS[id];
    const fretted = c.frets.map((f, s) => ({ s, f, finger: c.fingers[s] })).filter(x => x.f > 0 && x.finger);
    const pick = fretted[Math.floor(Math.random() * fretted.length)];
    const txt = p => `${STRING_LABEL[p.s]} cuerda, traste ${p.f}`;
    const wrong = new Set();
    fretted.filter(p => p !== pick).forEach(p => wrong.add(txt(p)));
    while (wrong.size < 3) {
      const s = Math.floor(Math.random() * 6), f = 1 + Math.floor(Math.random() * 3);
      if (!(s === pick.s && f === pick.f)) wrong.add(txt({ s, f }));
    }
    return {
      html: `<div class="center">${chordSVG(c, settings.hand, 1.2)}<div class="muted">${esc(chordLabel(c, settings.notation))}</div></div>`,
      q: `¿Dónde va el dedo ${pick.finger}?`,
      options: [txt(pick), ...[...wrong].slice(0, 2)],
    };
  });
  runQuiz(el, qs, score => { if (score >= 0.8) finish(el, ex, { score }, ''); });
  return () => {};
}

// ---------- Cambios de acorde en un minuto ----------
function runChanges(el, ex) {
  const bag = cleanupBag();
  let pair = ex.pairs[0], timer = null;
  const metro = new Metronome();
  bag(() => { metro.stop(); clearInterval(timer); });
  el.innerHTML = `
    <div class="seg pairs">${ex.pairs.map((p, k) => `<button data-k="${k}" class="${k ? '' : 'on'}">${p.map(id => CHORDS[id].sym).join(' – ')}</button>`).join('')}</div>
    <div class="chord-pair"></div>
    <div class="row wrap"><label class="chk"><input type="checkbox" class="c-metro"> Metrónomo</label>
      <input type="number" class="bpm" min="40" max="200" value="60" aria-label="BPM"> BPM</div>
    <div class="big-timer">60</div>
    <div class="row wrap"><button class="btn primary b-go">Empezar 1 minuto</button></div>
    <div class="result" hidden>
      <label>¿Cuántos cambios completos hiciste? <input type="number" class="n" min="0" max="300" value="0"></label>
      <button class="btn primary b-save">Guardar</button>
    </div>
    <div class="best muted"></div>`;
  const drawPair = () => { el.querySelector('.chord-pair').innerHTML = pair.map(id => `<div class="center">${chordSVG(CHORDS[id], settings.hand)}<div>${esc(chordLabel(CHORDS[id], settings.notation))}</div></div>`).join(''); };
  drawPair();
  el.querySelector('.pairs').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    el.querySelectorAll('.pairs button').forEach(x => x.classList.toggle('on', x === b));
    pair = ex.pairs[Number(b.dataset.k)];
    drawPair();
  };
  el.querySelector('.b-go').onclick = () => {
    let t = 60;
    const big = el.querySelector('.big-timer');
    big.textContent = t;
    if (el.querySelector('.c-metro').checked) { metro.bpm = Number(el.querySelector('.bpm').value) || 60; metro.start(); }
    clearInterval(timer);
    timer = setInterval(() => {
      t--; big.textContent = t;
      if (t <= 0) { clearInterval(timer); metro.stop(); el.querySelector('.result').hidden = false; }
    }, 1000);
  };
  el.querySelector('.b-save').onclick = () => {
    const n = Number(el.querySelector('.n').value) || 0;
    recordExercise(ex.id, { score: n });
    el.querySelector('.best').textContent = `Guardado: ${n} cambios en ${pair.map(id => CHORDS[id].sym).join('–')}.`;
    el.querySelector('.result').hidden = true;
    toast('Resultado guardado');
  };
  return bag.run;
}

// ---------- Rasgueo y progresiones ----------
export function runStrum(el, ex) {
  const bag = cleanupBag();
  const metro = new Metronome();
  bag(() => metro.stop());
  let bars = 0;
  el.innerHTML = `
    <div class="row wrap">
      <label>Patrón <select class="pat">${ex.patterns.map(p => `<option value="${p}">${PATTERNS[p].name}</option>`).join('')}</select></label>
      <label>Tempo <select class="tempo">${ex.bpms.map(b => `<option>${b}</option>`).join('')}</select> BPM</label>
      <label class="chk"><input type="checkbox" class="c-back" ${ex.backing ? 'checked' : ''}> Pista de acompañamiento</label>
    </div>
    <div class="strum-chord"></div>
    <div class="arrows"></div>
    <div class="row wrap"><button class="btn primary b-go">▶ Empezar</button><button class="btn b-done" disabled>Lo logré</button></div>
    <div class="muted small">Un compás de 4/4 por acorde. "Lo logré" se activa después de 4 compases.</div>`;
  const chordEl = el.querySelector('.strum-chord'), arrows = el.querySelector('.arrows');
  const steps = () => patternSteps(el.querySelector('.pat').value, 4);
  const drawArrows = cur => { arrows.innerHTML = steps().map((a, k) => `<span class="ar ${k === cur ? 'on' : ''} ${a ? '' : 'rest'}">${a || '·'}<small>${k % 2 ? 'y' : k / 2 + 1}</small></span>`).join(''); };
  const drawChord = bar => { const c = CHORDS[ex.chords[bar % ex.chords.length]]; chordEl.innerHTML = `<div class="center">${chordSVG(c, settings.hand)}<div class="big">${esc(chordLabel(c, settings.notation))}</div></div>${ex.chords.length > 1 ? `<div class="muted">Siguiente: ${esc(chordLabel(CHORDS[ex.chords[(bar + 1) % ex.chords.length]], settings.notation))}</div>` : ''}`; };
  drawChord(0); drawArrows(-1);
  el.querySelector('.pat').onchange = () => drawArrows(-1);
  metro.onStep = (k, bar) => {
    drawArrows(k);
    if (k === 0) { drawChord(bar); bars = bar; if (bars >= 4) el.querySelector('.b-done').disabled = false; }
  };
  el.querySelector('.b-go').onclick = e => {
    if (metro.running) { metro.stop(); e.target.textContent = '▶ Empezar'; drawArrows(-1); return; }
    metro.bpm = Number(el.querySelector('.tempo').value);
    metro.meter = '4/4';
    metro.backing = el.querySelector('.c-back').checked ? chordBacking(bar => chordMidis(CHORDS[ex.chords[bar % ex.chords.length]])) : null;
    metro.start();
    e.target.textContent = '■ Detener';
  };
  el.querySelector('.c-back').onchange = ev => { metro.backing = ev.target.checked ? chordBacking(bar => chordMidis(CHORDS[ex.chords[bar % ex.chords.length]])) : null; };
  el.querySelector('.b-done').onclick = () => { metro.stop(); finish(el, ex, { score: Number(el.querySelector('.tempo').value) }, `Tempo: ${el.querySelector('.tempo').value} BPM.`); };
  return bag.run;
}

// ---------- Encuentra la nota ----------
function runFindNote(el, ex) {
  const bag = cleanupBag();
  let target = null, ok = 0, bad = 0, t = 60, timer = null, playing = false, flash = null;
  const strings = ex.strings;
  el.innerHTML = `
    <div class="prompt big"><span class="ptext">Pulsa Empezar.</span></div>
    <div class="row wrap"><span class="big-timer sm">60</span><span class="score">✓ 0 · ✕ 0</span><button class="btn primary b-go">Empezar</button></div>
    <div class="fbwrap"></div>`;
  const fb = mountFretboard(el.querySelector('.fbwrap'), {
    frets: Math.min(12, settings.frets), hand: settings.hand, marks: [],
    onTap: (s, f) => {
      if (!playing || !strings.includes(s)) return;
      const pc = mod(midiAt(s, f), 12);
      const right = pc === target.pc;
      playNote(midiAt(s, f), 0, 0.5);
      if (right) ok++; else bad++;
      flash = { s, f, cls: right ? 'hit' : 'miss', ...noteLabel(right ? target.note : spellPc(pc)) };
      el.querySelector('.score').textContent = `✓ ${ok} · ✕ ${bad}`;
      next();
    },
  });
  function next() {
    const pc = Math.floor(Math.random() * 12);
    const note = Math.random() < 0.5 ? spellPc(pc, 'sharp') : spellPc(pc, 'flat');
    target = { pc, note, s: strings[Math.floor(Math.random() * strings.length)] };
    el.querySelector('.ptext').textContent = `Toca ${nn(note)} en la ${STRING_LABEL[target.s]} cuerda`;
    fb.update({ marks: flash ? [flash] : [] });
  }
  el.querySelector('.b-go').onclick = () => {
    ok = 0; bad = 0; t = 60; playing = true; flash = null;
    el.querySelector('.score').textContent = '✓ 0 · ✕ 0';
    next();
    clearInterval(timer);
    timer = setInterval(() => {
      t--; el.querySelector('.big-timer').textContent = t;
      if (t <= 0) {
        clearInterval(timer); playing = false;
        el.querySelector('.ptext').textContent = `Tiempo. ${ok} correctas y ${bad} incorrectas.`;
        finish(el, ex, { score: ok }, `${ok} notas correctas en 60 segundos.`);
      }
    }, 1000);
  };
  bag(() => clearInterval(timer));
  return bag.run;
}

// ---------- Tono o semitono ----------
function runStepQuiz(el, ex) {
  const nat = [0, 1, 3, 5, 7, 8, 10, 12];
  const name = f => nn(spellPc(mod(OPEN_MIDI[0] + f, 12)));
  const qs = nat.slice(0, -1).map((f, k) => ({
    q: `De ${name(f)} (traste ${f}) a ${name(nat[k + 1])} (traste ${nat[k + 1]}), ¿hay un tono o un semitono?`,
    options: nat[k + 1] - f === 1 ? ['Semitono', 'Tono'] : ['Tono', 'Semitono'],
    html: '',
  }));
  // Mantener el orden ascendente: sin mezclar preguntas.
  const wrap = document.createElement('div');
  el.innerHTML = '<div class="fbwrap"></div>';
  el.appendChild(wrap);
  mountFretboard(el.querySelector('.fbwrap'), {
    frets: Math.min(12, settings.frets), hand: settings.hand,
    marks: nat.map(f => ({ s: 0, f, cls: f === 0 || f === 12 ? 'root' : 'note', ...noteLabel(spellPc(mod(OPEN_MIDI[0] + f, 12))) })),
    onTap: (s, f) => playNote(midiAt(s, f)),
  });
  runQuiz(wrap, qs, score => { if (score >= 0.8) finish(el, ex, { score }, ''); });
  return () => {};
}

// ---------- ¿Dónde va la forma 1? ----------
function runPlaceForm(el, ex) {
  const total = 8;
  let round = 0, ok = 0, target = null, answered = false;
  const keys = shuffle([0, 2, 4, 5, 7, 9, 11, 1, 3, 6, 8, 10]).slice(0, total);
  el.innerHTML = `
    <div class="prompt big"><span class="ptext"></span></div>
    <div class="row wrap"><span class="score"></span><button class="btn b-next" hidden>Siguiente</button></div>
    <div class="fbwrap"></div>`;
  const fb = mountFretboard(el.querySelector('.fbwrap'), {
    frets: settings.frets, hand: settings.hand, marks: [],
    onTap: (s, f) => {
      if (answered || s !== 0) return;
      answered = true;
      const right = f % 12 === target.fret % 12;
      if (right) ok++;
      const box = pentBox(target.pc, 0, settings.frets) || [];
      const tonic = bestTonic(target.pc, SCALES.pent_menor);
      const marks = box.map(p => ({ s: p.s, f: p.f, cls: mod(midiAt(p.s, p.f), 12) === target.pc ? 'root' : 'note', ...noteLabel(spellPc(mod(midiAt(p.s, p.f), 12))) }));
      if (!right) marks.push({ s, f, cls: 'miss', label: '✕' });
      fb.update({ marks });
      el.querySelector('.ptext').textContent = right ? `¡Bien! ${nn(tonic)} menor: forma 1 desde el traste ${target.fret}.` : `No. ${nn(tonic)} menor empieza en el traste ${target.fret}${target.fret + 12 <= settings.frets ? ` (o ${target.fret + 12})` : ''}.`;
      el.querySelector('.score').textContent = `${ok}/${round + 1}`;
      el.querySelector('.b-next').hidden = false;
    },
  });
  function next() {
    if (round >= total) {
      const score = ok / total;
      el.querySelector('.ptext').textContent = `Resultado: ${ok} de ${total}.`;
      el.querySelector('.b-next').hidden = true;
      if (score >= 0.8) finish(el, ex, { score }, ''); else toast('Necesitas 80 %. Repasa el Nivel 2 y vuelve a intentarlo.');
      return;
    }
    const pc = keys[round];
    target = { pc, fret: rootFretLowE(pc) };
    answered = false;
    el.querySelector('.ptext').textContent = `Forma 1 de ${nn(bestTonic(pc, SCALES.pent_menor))} menor: toca en la 6ª cuerda el traste de inicio.`;
    el.querySelector('.b-next').hidden = true;
    fb.update({ marks: [] });
  }
  el.querySelector('.b-next').onclick = () => { round++; next(); };
  next();
  return () => {};
}

const RUNNERS = {
  listen: runListen, tune: runTune, diagramQuiz: runDiagramQuiz, changes: runChanges, strum: runStrum,
  findNote: runFindNote, stepQuiz: runStepQuiz, placeForm: runPlaceForm,
};

export function runExercise(el, ex) {
  const fn = RUNNERS[ex.type];
  if (!fn) { el.textContent = 'Ejercicio no disponible.'; return () => {}; }
  return fn(el, ex);
}

// Demostración de rasgueo para la lección 1-4.
export function demoPattern(el, { pattern, chord, bpm }) {
  return runStrum(el, { id: '_demo', chords: [chord], patterns: [pattern], bpms: [bpm], backing: true });
}
export { playChord };
