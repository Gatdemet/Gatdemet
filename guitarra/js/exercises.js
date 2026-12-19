// Ejercicios de práctica y widget de afinador.
import { BASS_GENERATORS } from './content_bajo.js';
import {
  CHORDS, OPEN_MIDI, STRING_LABEL, NS, bestTonic, chordLabel, chordMidis, freqMidi, latin, midiAt, mod,
  noteName, pentBox, rootFretLowE, SCALES, spellPc, CAGED, cagedShape, chordSpec, chordName, specMidis,
  scalePosition, modeScale, MODES, spellScale, diatonicChord, CHORD_TYPES, resolveSelection,
} from './theory.js';
import { chordSVG, mountFretboard, tabHTML } from './fretboard.js';
import { input, listInputs, Stabilizer } from './pitch.js';
import { ac, playChord, playNote } from './audio.js';
import { Metronome, PATTERNS, patternSteps, chordBacking } from './metronome.js';
import { settings, recordExercise, saveSettings } from './store.js';
import { $, $$, esc, noteLabel, shuffle, toast, scaleMarks } from './ui.js';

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
  ...BASS_GENERATORS,
  openStrings: () => shuffle([...OPEN_MIDI.keys()]).map(s => {
    const n = spellPc(OPEN_MIDI[s] % 12);
    const dup = OPEN_MIDI.filter(m => m % 12 === OPEN_MIDI[s] % 12).length > 1; // en guitarra hay dos Mi
    const extra = !dup ? '' : s === 0 ? ' grave' : s === OPEN_MIDI.length - 1 ? ' aguda' : '';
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
  // Nivel 4 · CAGED
  cagedC: () => cagedSteps(0),
  cagedG: () => cagedSteps(7),
  cagedBox: () => shapesByPos(0).flatMap(sh => {
    const sec = `Forma ${sh.letter}`;
    const chord = sh.frets.map((f, s) => (f < 0 ? null : { s, f, prompt: `${sec}: acorde`, sec })).filter(Boolean);
    const k = { G: 0, E: 1, D: 2, C: 3, A: 4 }[sh.letter];
    let b = pentBox(9, k, 24) || [];
    const from = Math.min(...sh.frets.filter(f => f >= 0));
    if (Math.min(...b.map(p => p.f)) - from > 6) b = b.map(p => ({ ...p, f: p.f - 12 }));
    const box = b.filter(p => p.f >= 0).map(p => ({ s: p.s, f: p.f, prompt: `${sec}: pentatónica forma ${k + 1}`, sec }));
    return [...chord, ...box];
  }),
  cagedArp: () => shapesByPos(0).flatMap(sh => {
    const used = sh.frets.filter(f => f >= 0);
    const from = Math.min(...used), to = Math.max(...used);
    const seen = new Set(), out = [];
    for (let st = 0; st < NS(); st++) for (let f = Math.max(0, from); f <= to; f++) {
      const m = midiAt(st, f);
      if ([0, 4, 7].includes(mod(m, 12)) && !seen.has(m)) { seen.add(m); out.push({ s: st, f, midi: m }); }
    }
    out.sort((a, b) => a.midi - b.midi);
    return out.map(p => ({ s: p.s, f: p.f, prompt: `Forma ${sh.letter}`, sec: `Forma ${sh.letter}` }));
  }),
  // Nivel 5
  majorPos: () => upDown(scalePosition(0, SCALES.mayor.intervals, 8, 2).map(p => ({ s: p.s, f: p.f }))),
  pentToFull: () => scalePosition(9, SCALES.menor.intervals, 5, 2).map(p => ({ s: p.s, f: p.f, prompt: [11, 5].includes(mod(p.midi, 12)) ? 'Nota agregada' : '' })),
  // Nivel 6
  dorianMove: () => [[2, 10], [4, 12], [9, 5], [7, 3]].flatMap(([pc, fr]) => {
    const sec = `${nn(bestTonic(pc, modeScale(1)))} dórico`;
    return scalePosition(pc, modeScale(1).intervals, fr, 1).map(p => ({ s: p.s, f: p.f, prompt: sec, sec }));
  }),
  // Nivel 7
  barreIVV: () => [0, 7, 9].flatMap(key => {
    const sec = `En ${nn(bestTonic(key, SCALES.mayor))}`;
    return [[0, 'E', 'I'], [5, 'A', 'IV'], [7, 'A', 'V']].flatMap(([iv, shape, deg]) => {
      const pc = mod(key + iv, 12);
      const sp = chordSpec(pc, 'mayor', shape);
      const lab = `${sec}: ${deg} = ${chordName(pc, 'mayor', settings.notation)} (forma ${shape})`;
      return sp.frets.map((f, st) => (f < 0 ? null : { s: st, f, prompt: lab, sec })).filter(Boolean);
    });
  }),
};

// Formas CAGED de un acorde mayor ordenadas por posición en el mástil.
function shapesByPos(rootPc) {
  return CAGED.map(L => cagedShape(rootPc, L, 'mayor', settings.frets) || cagedShape(rootPc, L, 'mayor', 24)).sort((a, b) => a.shift - b.shift);
}
function cagedSteps(rootPc) {
  return shapesByPos(rootPc).flatMap(sh => sh.frets.map((f, s) => (f < 0 ? null : { s, f, prompt: `Forma ${sh.letter}`, sec: `Forma ${sh.letter}` })).filter(Boolean));
}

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
  steps.forEach(st => { if (st.c != null) st.s = NS() - st.c; st.midi = midiAt(st.s, st.f); });
  let i = 0, waitAttack = false, minRms = 1, lastHit = null;
  const st = new Stabilizer(3);
  const secs = [...new Set(steps.map(x => x.sec).filter(Boolean))];
  el.innerHTML = `
    ${ex.showTab ? tabHTML(steps) : ''}
    ${secs.length > 1 ? `<div class="seg wrap secs">${secs.map(x => `<button data-sec="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
    <div class="prompt"><span class="count"></span> <span class="ptext"></span></div>
    <div class="fbwrap"></div>
    <div class="row wrap">
      <button class="btn primary b-mic">🎤 Empezar a escuchar</button>
      <button class="btn b-hear">Oír la nota</button>
      <button class="btn b-skip" data-pedal="next">Saltar esta nota</button>
      ${ex.bpm ? `<label class="chk"><input type="checkbox" class="c-metro"> Metrónomo ${ex.bpm} BPM</label>` : ''}
    </div>
    <p class="small muted ex-tip">Cuando la app oye la nota correcta, pasa sola a la siguiente: no necesitas tocar la pantalla. «Saltar esta nota» es solo por si el micrófono no te oye.</p>
    <div class="ex-live"><span class="ex-note">–</span><div class="lvl" title="Nivel de la entrada de audio"><i></i></div></div>
    <div class="heard muted">Sin escuchar todavía.</div>`;
  const fb = mountFretboard(el.querySelector('.fbwrap'), { frets: settings.frets, hand: settings.hand, marks: [] });
  const heard = el.querySelector('.heard');
  const noteEl = el.querySelector('.ex-note'), lvl = el.querySelector('.lvl i');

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
    $$('.secs button', el).forEach(b => b.classList.toggle('on', cur && b.dataset.sec === cur.sec));
  }
  el.querySelector('.secs')?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const k = steps.findIndex(x => x.sec === b.dataset.sec);
    if (k >= 0) { i = k; lastHit = null; waitAttack = false; st.reset(); render(); }
  });
  function advance() {
    if (i >= steps.length) return;
    lastHit = steps[i].midi;
    i++;
    waitAttack = true; minRms = 1;
    st.reset();
    render();
    if (i >= steps.length) { stopAll(); finish(el, ex, { score: 1 }, 'Tocaste toda la secuencia.'); }
    else if (input.running) { noteEl.textContent = '✓'; noteEl.className = 'ex-note ok'; }
  }
  const metro = new Metronome();
  function stopAll() { metro.stop(); }
  bag(() => metro.stop());

  el.querySelector('.b-mic').onclick = async e => {
    if (!(await startInput(heard))) return;
    e.target.disabled = true;
    e.target.textContent = '🎤 Escuchando…';
    const off = input.on((res, rms) => {
      lvl.style.width = `${Math.max(0, Math.min(100, ((20 * Math.log10(Math.max(rms, 1e-5)) + 60) / 50) * 100))}%`;
      if (i >= steps.length) return;
      if (waitAttack) {
        minRms = Math.min(minRms, rms);
        const newNote = res && res.midi !== lastHit;
        if ((rms > minRms * 1.8 && rms > 0.012) || newNote || !res) waitAttack = false;
        if (waitAttack) return;
      }
      if (res) {
        const ok = res.midi === steps[i].midi;
        heard.textContent = ok ? `Escucho ${sharpName(res.midi)}: es la nota que buscas.` : `Escucho ${sharpName(res.midi)} ${res.cents > 0 ? '+' : ''}${res.cents} cents · buscas ${sharpName(steps[i].midi)}`;
        noteEl.textContent = sharpName(res.midi); noteEl.className = `ex-note ${ok ? 'ok' : ''}`;
      }
      const m = st.push(res);
      if (m != null && m === steps[i].midi) advance();
    });
    bag(off);
    bag(() => input.stop());
  };
  el.querySelector('.b-hear').onclick = () => { const c = steps[i]; if (c) playNote(c.midi); };
  el.querySelector('.b-skip').onclick = () => advance();
  // Si el permiso de micrófono ya está dado, empieza a escuchar sola (sin soltar la guitarra).
  navigator.permissions?.query({ name: 'microphone' }).then(p => { if (p.state === 'granted' && settings.autoMic !== false && el.isConnected) el.querySelector('.b-mic:not([disabled])')?.click(); }).catch(() => {});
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
      <div class="t-strings">${[...OPEN_MIDI.keys()].reverse().map(s => `<button class="t-str" data-s="${s}"><span>${latin(spellPc(OPEN_MIDI[s] % 12))}</span><small>${STRING_LABEL[s]}</small></button>`).join('')}</div>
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
  const upd = () => { line.textContent = `Cuerdas afinadas: ${done.size}/${NS()}`; };
  upd();
  return tunerWidget(wrap, {
    onStringInTune: s => { done.add(s); upd(); if (done.size === NS()) finish(el, ex, { score: 1 }, `Las ${NS()} cuerdas están afinadas.`); },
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
    el.innerHTML = `${intro}<div class="q-count muted">Pregunta ${i + 1} de ${qs.length}</div>${q.html || ''}${q.play ? '<button class="btn q-play">▶ Escuchar otra vez</button>' : ''}<div class="q-text">${esc(q.q)}</div>
      <div class="q-opts">${q.opts.map(o => `<button class="btn opt">${esc(o)}</button>`).join('')}</div>`;
    if (q.play) { el.querySelector('.q-play').onclick = () => q.play(); q.play(); }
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
// Normaliza un acorde: id de CHORDS ({frets,fingers}) o especificación { pc, type, prefer }.
function normChord(x) {
  if (typeof x === 'string') { const c = CHORDS[x]; return { frets: c.frets, fingers: c.fingers, name: chordLabel(c, settings.notation), midis: chordMidis(c) }; }
  const sp = chordSpec(x.pc, x.type, x.prefer || 'auto');
  return { frets: sp.frets, fingers: sp.fingers, name: chordName(x.pc, x.type, settings.notation), midis: specMidis(sp) };
}

export function runStrum(el, ex) {
  const bag = cleanupBag();
  const metro = new Metronome();
  bag(() => metro.stop());
  let bars = 0;
  const sets = ex.sets || [{ label: '', chords: ex.chords }];
  let chords = sets[0].chords.map(normChord);
  el.innerHTML = `
    ${sets.length > 1 ? `<div class="seg wrap sets">${sets.map((x, k) => `<button data-k="${k}" class="${k ? '' : 'on'}">${esc(x.label)}</button>`).join('')}</div>` : ''}
    <div class="row wrap">
      <label>Patrón <select class="pat">${ex.patterns.map(p => `<option value="${p}">${PATTERNS[p].name}</option>`).join('')}</select></label>
      <label>Tempo <select class="tempo">${ex.bpms.map(b => `<option>${b}</option>`).join('')}</select> BPM</label>
      <label class="chk"><input type="checkbox" class="c-back" ${ex.backing ? 'checked' : ''}> Pista de acompañamiento</label>
    </div>
    <div class="strum-chord"></div>
    <div class="arrows"></div>
    <div class="row wrap"><button class="btn primary b-go" data-pedal="toggle">▶ Empezar</button><button class="btn b-done" disabled>Lo logré</button></div>
    <div class="muted small">Un compás de 4/4 por acorde. "Lo logré" se activa después de ${Math.max(4, chords.length)} compases.</div>`;
  const chordEl = el.querySelector('.strum-chord'), arrows = el.querySelector('.arrows');
  const steps = () => patternSteps(el.querySelector('.pat').value, 4);
  const drawArrows = cur => { arrows.innerHTML = steps().map((a, k) => `<span class="ar ${k === cur ? 'on' : ''} ${a ? '' : 'rest'}">${a || '·'}<small>${k % 2 ? 'y' : k / 2 + 1}</small></span>`).join(''); };
  const drawChord = bar => {
    const c = chords[bar % chords.length], n = chords[(bar + 1) % chords.length];
    chordEl.innerHTML = `<div class="center">${chordSVG(c, settings.hand)}<div class="big">${esc(c.name)}</div></div>${chords.length > 1 ? `<div class="muted">${chords.length > 4 ? `Compás ${(bar % chords.length) + 1}/${chords.length} · ` : ''}Siguiente: ${esc(n.name)}</div>` : ''}`;
  };
  const backing = () => chordBacking(bar => chords[bar % chords.length].midis);
  drawChord(0); drawArrows(-1);
  el.querySelector('.pat').onchange = () => drawArrows(-1);
  el.querySelector('.sets')?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('.sets button', el).forEach(x => x.classList.toggle('on', x === b));
    chords = sets[Number(b.dataset.k)].chords.map(normChord);
    drawChord(0);
  });
  metro.onStep = (k, bar) => {
    drawArrows(k);
    if (k === 0) { drawChord(bar); bars = bar; if (bars >= Math.max(4, chords.length)) el.querySelector('.b-done').disabled = false; }
  };
  el.querySelector('.b-go').onclick = e => {
    if (metro.running) { metro.stop(); e.target.textContent = '▶ Empezar'; drawArrows(-1); drawChord(0); return; }
    metro.bpm = Number(el.querySelector('.tempo').value);
    metro.meter = '4/4';
    metro.backing = el.querySelector('.c-back').checked ? backing() : null;
    metro.start();
    e.target.textContent = '■ Detener';
  };
  el.querySelector('.c-back').onchange = ev => { metro.backing = ev.target.checked ? backing() : null; };
  el.querySelector('.b-done').onclick = () => { metro.stop(); finish(el, ex, { score: Number(el.querySelector('.tempo').value) }, `Tempo: ${el.querySelector('.tempo').value} BPM.`); };
  return bag.run;
}

// ---------- Encuentra la nota ----------
function runFindNote(el, ex) {
  const bag = cleanupBag();
  let target = null, ok = 0, bad = 0, t = 60, timer = null, playing = false, flash = null;
  // strings: índices (guitarra); cs: número de cuerda contando desde la 1ª (sirve igual en bajo de 4 y 5).
  const strings = ex.cs ? ex.cs.map(c => NS() - c) : ex.strings;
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
  const eS = Math.max(0, OPEN_MIDI.findIndex(m => m % 12 === 4)); // cuerda Mi grave (en bajo de 5, la 4ª)
  const name = f => nn(spellPc(mod(OPEN_MIDI[eS] + f, 12)));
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
    marks: nat.map(f => ({ s: eS, f, cls: f === 0 || f === 12 ? 'root' : 'note', ...noteLabel(spellPc(mod(OPEN_MIDI[eS] + f, 12))) })),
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


// ---------- Preguntas generadas (niveles 4 a 8) ----------
const rnd = n => Math.floor(Math.random() * n);
const pickOthers = (all, correct, k = 2) => shuffle(all.filter(x => x !== correct)).slice(0, k);
const center = h => `<div class="center">${h}</div>`;
const nameOf = (note, suf = '') => {
  const l = latin(note) + suf, a = noteName(note, 'americana') + suf;
  return settings.notation === 'latina' ? l : settings.notation === 'americana' ? a : `${l} (${a})`;
};

// Notas para sonar un acorde (incluye disminuido).
export function chordPlayMidis(pc, type) {
  if (CHORD_TYPES[type]) return specMidis(chordSpec(pc, type));
  const root = 48 + mod(pc, 12);
  return [root - 12, root, root + 3, root + 6];
}

const PROGS = [[0, 3, 4, 0], [0, 4, 5, 3], [5, 3, 0, 4], [1, 4, 0], [0, 5, 3, 4]];
const progLabel = p => p.map(k => ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'][k]).join(' – ');

const QUIZ_GENS = {
  cagedId: n => Array.from({ length: n }, (_, k) => {
    const L = CAGED[rnd(5)];
    let root, sh;
    do { root = rnd(12); sh = cagedShape(root, L, 'mayor', 15); } while (!sh || sh.shift === 0);
    const html = center(chordSVG({ frets: sh.frets, fingers: null, name: '' }, settings.hand, 1.2));
    if (k % 2 === 0) return { html, q: '¿Qué forma CAGED es?', options: [`Forma ${L}`, ...pickOthers(CAGED, L).map(x => `Forma ${x}`)] };
    const others = pickOthers([...Array(12).keys()], root);
    return { html, q: '¿Qué acorde mayor es? Ubica la raíz.', options: [root, ...others].map(pc => chordName(pc, 'mayor', settings.notation)) };
  }),
  relativeMinor: n => shuffle([...Array(12).keys()]).slice(0, n).map((pc, k) => {
    const M = p => `${nn(bestTonic(mod(p, 12), SCALES.mayor))} mayor`, m = p => `${nn(bestTonic(mod(p, 12), SCALES.menor))} menor`;
    return k % 2 === 0
      ? { q: `¿Cuál es la relativa menor de ${M(pc)}?`, options: [m(pc - 3), m(pc), m(pc + 4)] }
      : { q: `¿Cuál es la relativa mayor de ${m(pc)}?`, options: [M(pc + 3), M(pc), M(pc - 4)] };
  }),
  modeNames: n => shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, n).map(d => {
    const parent = [0, 7, 2, 5, 9][rnd(5)];
    const notes = spellScale(bestTonic(parent, SCALES.mayor), SCALES.mayor);
    const names = MODES.map(m => m.name);
    return { q: `Con las notas de ${nn(notes[0])} mayor, si empiezas y terminas en ${nn(notes[d])}, ¿qué modo tocas?`, options: [names[d], ...pickOthers(names, names[d])] };
  }),
  earModes: n => Array.from({ length: n }, () => {
    const m = [1, 4, 5][rnd(3)];
    const pc = [0, 2, 4, 7, 9][rnd(5)];
    const base = 52 + mod(pc - 4, 12);
    const third = m === 4 ? 4 : 3;
    const iv = modeScale(m).intervals;
    const play = () => {
      const t0 = ac().currentTime + 0.05;
      playChord([base - 12, base, base + third, base + 7], t0, 'down', 0.3);
      const sc = [...iv.map(x => base + 12 + x), base + 24];
      [...sc, ...sc.slice(0, -1).reverse()].forEach((x, k) => playNote(x, t0 + 1.2 + k * 0.3, 0.5, 0.4));
    };
    const name = { 1: 'Dórico', 4: 'Mixolidio', 5: 'Eólico' }[m];
    return { q: `Escala desde ${nn(bestTonic(pc, SCALES.mayor))}. ¿Qué modo suena?`, options: [name, ...['Dórico', 'Mixolidio', 'Eólico'].filter(x => x !== name)], play };
  }),
  diatonicChords: n => Array.from({ length: n }, () => {
    const key = [0, 7, 2, 5, 9, 4][rnd(6)];
    const d = rnd(7);
    const notes = spellScale(bestTonic(key, SCALES.mayor), SCALES.mayor);
    const suf = ['', 'm', 'm', '', '', 'm', '°'];
    const right = nameOf(notes[d], suf[d]);
    const alt = nameOf(notes[d], suf[d] === '' ? 'm' : '');
    const nb = nameOf(notes[(d + 1) % 7], suf[(d + 1) % 7]);
    return { q: `En ${nn(notes[0])} mayor, ¿qué acorde es el grado ${['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'][d]}?`, options: [right, alt, nb] };
  }),
  earProgression: n => Array.from({ length: n }, () => {
    const p = PROGS[rnd(PROGS.length)];
    const labels = PROGS.map(progLabel);
    const play = () => {
      const t0 = ac().currentTime + 0.05;
      p.forEach((k, j) => { const c = diatonicChord(0, k); playChord(chordPlayMidis(c.pc, c.type), t0 + j * 1.2, 'down', 0.32); });
    };
    return { q: 'Progresión en Do mayor. ¿Qué grados suenan?', options: [progLabel(p), ...pickOthers(labels, progLabel(p))], play };
  }),
};

function runQuizGen(el, ex) {
  const qs = QUIZ_GENS[ex.gen](ex.n || 6);
  runQuiz(el, qs, score => { if (score >= 0.8) finish(el, ex, { score }, ''); });
  return () => {};
}

// ---------- Escala sobre una pista (misma escala, otro reposo) ----------
function runBacking(el, ex) {
  const bag = cleanupBag();
  const metro = new Metronome();
  metro.mute = true;
  bag(() => metro.stop());
  let cur = 0, bars = 0;
  el.innerHTML = `
    <div class="seg wrap opts">${ex.options.map((o, k) => `<button data-k="${k}" class="${k ? '' : 'on'}">${esc(o.label)}</button>`).join('')}</div>
    <div class="bar-info"><span class="big chord-n"></span><span class="muted rest-n"></span></div>
    <div class="fbwrap"></div>
    <div class="row wrap">
      <button class="btn primary b-go" data-pedal="toggle">▶ Pista</button>
      <label>Tempo <select class="tempo"><option>60</option><option selected>70</option><option>80</option></select> BPM</label>
      <label class="chk"><input type="checkbox" class="c-click"> Clic</label>
      <button class="btn b-done" disabled>Lo practiqué</button>
    </div>
    <p class="muted small">Toca frases con las notas marcadas y termina en la nota roja (la tónica). "Lo practiqué" se activa tras 8 compases.</p>`;
  const fb = mountFretboard($('.fbwrap', el), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  const opt = () => ex.options[cur];
  function draw() {
    const r = resolveSelection(opt().sel);
    fb.update({ marks: scaleMarks(r) });
    $('.chord-n', el).textContent = `Pista: ${chordName(opt().chord.pc, opt().chord.type, settings.notation)}`;
    $('.rest-n', el).textContent = `Nota de reposo: ${nn(r.tonic)}`;
  }
  $('.opts', el).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    cur = Number(b.dataset.k);
    $$('.opts button', el).forEach(x => x.classList.toggle('on', x === b));
    draw();
  };
  metro.backing = chordBacking(() => specMidis(chordSpec(opt().chord.pc, opt().chord.type)));
  metro.onStep = (k, bar) => { if (k === 0) { bars++; if (bars >= 8) $('.b-done', el).disabled = false; } };
  $('.c-click', el).onchange = e => { metro.mute = !e.target.checked; };
  $('.b-go', el).onclick = e => {
    if (metro.running) { metro.stop(); e.target.textContent = '▶ Pista'; return; }
    metro.bpm = Number($('.tempo', el).value); metro.start(); e.target.textContent = '■ Detener';
  };
  $('.b-done', el).onclick = () => { metro.stop(); $('.b-go', el).textContent = '▶ Pista'; finish(el, ex, { score: 1 }, ''); };
  draw();
  return bag.run;
}

// ---------- Improvisación sobre blues de 12 compases ----------
const BLUES = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
function runImprov(el, ex) {
  const bag = cleanupBag();
  const metro = new Metronome();
  metro.mute = true;
  bag(() => metro.stop());
  let key = ex.keys[0], bar = -1, hits = 0, judged = 0, windowOpen = false, done = false;
  const st = new Stabilizer(3);
  const chordAt = b => ({ pc: mod(key + BLUES[b % 12], 12), type: 'dom7' });
  el.innerHTML = `
    ${ex.keys.length > 1 ? `<div class="seg wrap keys">${ex.keys.map((k, j) => `<button data-k="${k}" class="${j ? '' : 'on'}">Blues en ${esc(nn(bestTonic(k, SCALES.pent_menor)))}</button>`).join('')}</div>` : ''}
    <div class="bar-info"><span class="muted cnt">Compás –/12</span><span class="big chord-n"></span><span class="muted next-n"></span></div>
    <div class="fbwrap"></div>
    <div class="row wrap">
      <button class="btn primary b-go" data-pedal="toggle">▶ Pista de blues</button>
      <label>Tempo <select class="tempo"><option>70</option><option selected>80</option><option>90</option><option>100</option></select> BPM</label>
      <label class="chk"><input type="checkbox" class="c-click"> Clic</label>
      ${ex.detect ? '<button class="btn b-mic">🎤 Escuchar</button>' : ''}
      <button class="btn b-done" ${ex.detect ? 'hidden' : 'disabled'}>Lo logré</button>
    </div>
    <div class="heard muted"></div>
    <p class="muted small">${ex.chordTones ? 'En naranja, las notas del acorde que está sonando. Al comienzo de cada compás toca una de ellas.' : 'Usa la forma 1 de la pentatónica menor (resaltada). "Lo logré" se activa tras una vuelta completa de 12 compases.'}</p>`;
  const fb = mountFretboard($('.fbwrap', el), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  function draw() {
    const r = resolveSelection({ by: 'nota', tonicPc: key, scaleId: 'pent_menor' });
    let marks = scaleMarks(r, { form: 0 });
    const box = pentBox(key, 0, settings.frets) || [];
    const lo = Math.min(...box.map(p => p.f)) - 1, hi = Math.max(...box.map(p => p.f)) + 1;
    if (ex.chordTones && bar >= 0) {
      const c = chordAt(bar);
      const tones = CHORD_TYPES.dom7.iv.map(iv => mod(c.pc + iv, 12));
      const spelled = spellScale(bestTonic(c.pc, SCALES.mayor), { intervals: CHORD_TYPES.dom7.iv, letters: [0, 2, 4, 6] });
      marks = marks.filter(m => !(m.f >= lo && m.f <= hi && tones.includes(mod(midiAt(m.s, m.f), 12))));
      for (let s = 0; s < NS(); s++) for (let f = Math.max(0, lo); f <= hi; f++) {
        const pc = mod(midiAt(s, f), 12);
        const j = tones.indexOf(pc);
        if (j >= 0) marks.push({ s, f, cls: 'target', ...noteLabel(spelled[j]) });
      }
    }
    fb.update({ marks });
    if (box.length) fb.scrollToFret(box[0].f + 1);
    const c = chordAt(Math.max(0, bar));
    $('.cnt', el).textContent = `Compás ${bar >= 0 ? (bar % 12) + 1 : '–'}/12`;
    $('.chord-n', el).textContent = chordName(c.pc, 'dom7', settings.notation);
    const nx = chordAt(Math.max(0, bar) + 1);
    $('.next-n', el).textContent = `Siguiente: ${chordName(nx.pc, 'dom7', settings.notation)}`;
  }
  $('.keys', el)?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    key = Number(b.dataset.k);
    $$('.keys button', el).forEach(x => x.classList.toggle('on', x === b));
    draw();
  });
  metro.backing = chordBacking(b => specMidis(chordSpec(chordAt(b).pc, 'dom7')));
  metro.onStep = (k, b) => {
    if (k === 0) {
      if (windowOpen) { judged++; windowOpen = false; }
      bar = b;
      if (b >= 12) {
        if (ex.detect && !done) { done = true; metro.stop(); $('.b-go', el).textContent = '▶ Pista de blues'; finish(el, ex, { score: hits }, `Acertaste ${hits} de ${judged} cambios de acorde.`); return; }
        if (!ex.detect || !input.running) { $('.b-done', el).hidden = false; $('.b-done', el).disabled = false; }
      }
      windowOpen = !!ex.detect && input.running; st.reset();
      draw();
    } else if (k === 4 && windowOpen) { judged++; windowOpen = false; $('.heard', el).textContent = `Aciertos: ${hits}/${judged}`; }
  };
  $('.c-click', el).onchange = e => { metro.mute = !e.target.checked; };
  $('.b-go', el).onclick = e => {
    if (metro.running) { metro.stop(); e.target.textContent = '▶ Pista de blues'; return; }
    bar = -1; hits = 0; judged = 0; done = false;
    metro.bpm = Number($('.tempo', el).value); metro.start(); e.target.textContent = '■ Detener';
  };
  const mic = $('.b-mic', el);
  if (mic) mic.onclick = async e => {
    if (!(await startInput($('.heard', el)))) return;
    e.target.disabled = true;
    const off = input.on(res => {
      if (!windowOpen) return;
      const m = st.push(res);
      if (m == null) return;
      const tones = CHORD_TYPES.dom7.iv.map(iv => mod(chordAt(bar).pc + iv, 12));
      const ok = tones.includes(mod(m, 12));
      if (ok) hits++;
      judged++; windowOpen = false;
      $('.heard', el).textContent = `${ok ? '✓' : '✕'} ${sharpName(m)} · Aciertos: ${hits}/${judged}`;
    });
    bag(off); bag(() => input.stop());
  };
  $('.b-done', el).onclick = () => { metro.stop(); $('.b-go', el).textContent = '▶ Pista de blues'; finish(el, ex, { score: 1 }, ''); };
  draw();
  return bag.run;
}

// ---------- Pregunta y respuesta ----------
function runCallResponse(el, ex) {
  const bag = cleanupBag();
  const box = pentBox(9, 0, settings.frets) || pentBox(9, 0, 24);
  const scalePcs = [9, 0, 2, 4, 7];
  const rounds = 5;
  let round = 0, phrase = [], state = 'idle', notes = [], lastM = null, silentSince = 0, finished = false;
  const st = new Stabilizer(3);
  el.innerHTML = `
    <div class="prompt big"><span class="ptext">Pulsa "Tocar frase" y escucha.</span></div>
    <div class="row wrap"><span class="score muted">Frase 1/${rounds}</span>
      <button class="btn primary b-play" data-pedal="toggle">▶ Tocar frase</button>
      <button class="btn b-next" data-pedal="next">Siguiente frase</button>
      <button class="btn b-mic">🎤 Escuchar mi respuesta</button></div>
    <div class="fbwrap"></div>
    <div class="heard muted"></div>`;
  const fb = mountFretboard($('.fbwrap', el), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  const r = resolveSelection({ by: 'nota', tonicPc: 9, scaleId: 'pent_menor' });
  const baseMarks = () => scaleMarks(r, { form: 0 });
  function newPhrase() {
    let k = 2 + rnd(6);
    const out = [k];
    const len = 3 + rnd(2);
    for (let j = 1; j < len; j++) { k = Math.max(0, Math.min(box.length - 1, k + [-2, -1, 1, 2][rnd(4)])); out.push(k); }
    const roots = box.map((p, j) => (mod(p.midi, 12) === 9 ? j : -1)).filter(j => j >= 0);
    out.push(roots.reduce((a, b) => (Math.abs(b - k) < Math.abs(a - k) ? b : a)));
    phrase = out.map(j => box[j]);
  }
  function showPhrase(hl = -1) {
    const m = baseMarks().map(x => ({ ...x }));
    phrase.forEach((p, j) => { const t = m.find(x => x.s === p.s && x.f === p.f); if (t) t.cls = j === hl ? 'target' : 'hit'; });
    fb.update({ marks: m });
  }
  function play() {
    if (!phrase.length) newPhrase();
    state = 'playing';
    const durs = [0.3, 0.3, 0.6, 0.3, 0.45, 0.9];
    const t0 = ac().currentTime + 0.05;
    let t = 0;
    phrase.forEach((p, j) => {
      playNote(p.midi, t0 + t, 0.6, durs[j % durs.length] * 1.4);
      setTimeout(() => showPhrase(j), t * 1000);
      t += durs[j % durs.length];
    });
    setTimeout(() => { state = 'listen'; notes = []; lastM = null; silentSince = 0; showPhrase(); $('.ptext', el).textContent = 'Tu turno: responde con una frase de 3 o más notas.'; }, (t + 0.3) * 1000);
    $('.ptext', el).textContent = 'Escucha la frase…';
  }
  function next() {
    if (finished) return;
    round++;
    if (round >= rounds) { finished = true; $('.ptext', el).textContent = 'Terminaste las 5 frases.'; finish(el, ex, { score: 1 }, ''); return; }
    $('.score', el).textContent = `Frase ${round + 1}/${rounds}`;
    newPhrase(); play();
  }
  $('.b-play', el).onclick = () => play();
  $('.b-next', el).onclick = () => next();
  $('.b-mic', el).onclick = async e => {
    if (!(await startInput($('.heard', el)))) return;
    e.target.disabled = true;
    const off = input.on(res => {
      if (state !== 'listen') return;
      if (!res) {
        if (notes.length >= 3) {
          if (!silentSince) silentSince = performance.now();
          else if (performance.now() - silentSince > 1200) {
            state = 'idle';
            const inS = notes.filter(m => scalePcs.includes(mod(m, 12))).length;
            $('.ptext', el).textContent = `Respuesta: ${notes.length} notas, ${inS} dentro de la escala. ${inS === notes.length ? '¡Bien!' : ''}`;
            setTimeout(next, 1800);
          }
        }
        return;
      }
      silentSince = 0;
      const m = st.push(res);
      if (m == null || m === lastM) return;
      lastM = m; notes.push(m);
      $('.heard', el).textContent = `Tu frase: ${notes.map(sharpName).join(' · ')}`;
    });
    bag(off); bag(() => input.stop());
  };
  fb.update({ marks: baseMarks() });
  if (box.length) fb.scrollToFret(box[0].f + 1);
  return bag.run;
}

const RUNNERS = {
  listen: runListen, tune: runTune, diagramQuiz: runDiagramQuiz, changes: runChanges, strum: runStrum,
  findNote: runFindNote, stepQuiz: runStepQuiz, placeForm: runPlaceForm,
  quizGen: runQuizGen, backing: runBacking, improv: runImprov, callResponse: runCallResponse,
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
