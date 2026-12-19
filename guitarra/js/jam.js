// Improvisar sobre pistas (guitarra, gratis): progresiones en cualquier tonalidad, el diapasón muestra la escala
// y enciende las notas del acorde que está sonando. Opcional: la app escucha y mide notas dentro de la escala
// y compases que empiezan en una nota del acorde (mismo criterio que el desafío del plan).
import { CHORD_TYPES, SCALES, bestTonic, chordName, chordSpec, isBass, midiAt, mod, noteName, NS, pentBox, resolveSelection, specMidis, spellScale } from './theory.js';
import { mountFretboard } from './fretboard.js';
import { input, Stabilizer } from './pitch.js';
import { ac, out, playChord, playNote } from './audio.js';
import { Metronome } from './metronome.js';
import { settings, progress, saveProgress, today } from './store.js';
import { $, esc, noteLabel, scaleMarks } from './ui.js';
import { saveTake, recMime, askPersist } from './impros.js';
import { mountStage } from './stage.js';

const nn = n => noteName(n, settings.notation);
// c(semitonos desde la tónica, tipo, compases)
const c = (o, t, n = 1) => Array(n).fill({ o, t });
const PENT_MENOR = { by: 'nota', scaleId: 'pent_menor', label: 'Pentatónica menor' };
const PENT_MAYOR = { by: 'nota', scaleId: 'pent_mayor', label: 'Pentatónica mayor' };
const BLUES_SC = { by: 'nota', scaleId: 'blues', label: 'Escala de blues' };
const MAYOR = { by: 'nota', scaleId: 'mayor', label: 'Escala mayor' };
const MENOR = { by: 'nota', scaleId: 'menor', label: 'Menor natural' };
const DORICO = { by: 'modo', modeIdx: 1, label: 'Modo dórico' };

export const PROGS = [
  { id: 'blues', name: 'Blues de 12 compases', deg: 'I7–IV7–V7', minor: true, dom: true, key: 9, bpm: 80,
    bars: [...c(0, 'dom7', 4), ...c(5, 'dom7', 2), ...c(0, 'dom7', 2), ...c(7, 'dom7'), ...c(5, 'dom7'), ...c(0, 'dom7'), ...c(7, 'dom7')], scales: [PENT_MENOR, BLUES_SC] },
  { id: 'blues_m', name: 'Blues menor', deg: 'im7–ivm7–vm7', minor: true, key: 4, bpm: 75,
    bars: [...c(0, 'm7', 4), ...c(5, 'm7', 2), ...c(0, 'm7', 2), ...c(7, 'm7'), ...c(5, 'm7'), ...c(0, 'm7'), ...c(7, 'm7')], scales: [PENT_MENOR, BLUES_SC, MENOR] },
  { id: 'pop', name: 'Pop y alabanza', deg: 'I–V–vi–IV', minor: false, key: 7, bpm: 85,
    bars: [...c(0, 'mayor'), ...c(7, 'mayor'), ...c(9, 'menor'), ...c(5, 'mayor')], scales: [PENT_MAYOR, MAYOR] },
  { id: 'balada', name: 'Balada', deg: 'I–vi–IV–V', minor: false, key: 0, bpm: 70,
    bars: [...c(0, 'mayor'), ...c(9, 'menor'), ...c(5, 'mayor'), ...c(7, 'mayor')], scales: [PENT_MAYOR, MAYOR] },
  { id: 'menor', name: 'Rock en menor', deg: 'i–VI–III–VII', minor: true, key: 9, bpm: 90,
    bars: [...c(0, 'menor'), ...c(8, 'mayor'), ...c(3, 'mayor'), ...c(10, 'mayor')], scales: [PENT_MENOR, MENOR] },
  { id: 'andaluza', name: 'Cadencia andaluza', deg: 'i–VII–VI–V', minor: true, key: 9, bpm: 80,
    bars: [...c(0, 'menor'), ...c(10, 'mayor'), ...c(8, 'mayor'), ...c(7, 'mayor')], scales: [PENT_MENOR, MENOR] },
  { id: 'dorico', name: 'Vamp dórico', deg: 'im7–IV7', minor: true, key: 2, bpm: 90,
    bars: [...c(0, 'm7', 2), ...c(5, 'dom7', 2)], scales: [PENT_MENOR, DORICO] },
  { id: 'jazz', name: 'ii–V–I', deg: 'iim7–V7–Imaj7', minor: false, key: 0, bpm: 80,
    bars: [...c(2, 'm7'), ...c(7, 'dom7'), ...c(0, 'maj7', 2)], scales: [PENT_MAYOR, MAYOR] },
];

const LETTERS = { mayor: [0, 2, 4], menor: [0, 2, 4], dom7: [0, 2, 4, 6], m7: [0, 2, 4, 6], maj7: [0, 2, 4, 6] };
const chordPc = (key, b) => mod(key + b.o, 12);
const tonesOf = (key, b) => CHORD_TYPES[b.t].iv.map(iv => mod(chordPc(key, b) + iv, 12));
function spelledTones(key, b) {
  const minorish = b.t === 'menor' || b.t === 'm7';
  const root = bestTonic(chordPc(key, b), minorish ? SCALES.menor : SCALES.mayor);
  return spellScale(root, { intervals: CHORD_TYPES[b.t].iv, letters: LETTERS[b.t] });
}
const scaleSel = (key, sc) => (sc.by === 'modo' ? { by: 'modo', tonicPc: key, modeIdx: sc.modeIdx } : { by: 'nota', tonicPc: key, scaleId: sc.scaleId });

export function jamScore({ notes, inScale, hits, judged }) {
  return { notes, inPct: notes ? inScale / notes : 0, landPct: judged ? hits / judged : 0, hits, judged };
}

const state = { prog: 'blues', key: 9, sc: 0, form: 0, bpm: 80, listen: true, click: false, rec: true };
// Retardo aproximado entre que suena la nota y que la detección la confirma (ventana de análisis + 3 lecturas iguales).
const DETECT_LAG = 0.13;
const pct = x => `${Math.round(x * 100)} %`;
const keyLabel = (pc, p) => `${nn(bestTonic(pc, p.minor ? SCALES.menor : SCALES.mayor))}${p.dom ? '' : p.minor ? ' menor' : ' mayor'}`;

export function viewJam(view, arg) {
  if (isBass()) {
    view.innerHTML = '<h1>Improvisar sobre pistas</h1><p class="lead">Por ahora esta herramienta es para guitarra. Cambia el instrumento en Ajustes o en Aprender para usarla.</p>';
    return;
  }
  const offs = [];
  const metro = new Metronome();
  const st = new Stabilizer(3);
  let take = null; // grabación en curso: { t0 (hora de audio del compás 1), spb, notes, rec, chunks, dest }
  let bar = -1, running = false, listening = false, notes = 0, inScale = 0, hits = 0, judged = 0, windowOpen = false, lastNote = null, gap = true;
  const P = () => PROGS.find(p => p.id === state.prog);

  view.innerHTML = `<h1>Improvisar sobre pistas</h1>
    <p class="lead small">Elige una progresión y una tonalidad. La pista suena, el diapasón muestra la escala y enciende en naranja las notas del acorde que está sonando.</p>
    <div class="card jam-ctl"></div>
    <div class="bar-info st-show st-head"><span class="muted cnt"></span><span class="big chord-n"></span><span class="muted next-n"></span></div>
    <div class="fbwrap st-show"></div>
    <div class="ch-live row wrap small jam-live st-show" hidden><span>Notas: <b class="v-n">0</b></span><span>En la escala: <b class="v-s">–</b></span><span>Compases que empiezan en nota del acorde: <b class="v-l">–</b></span></div>
    <div class="row wrap jam-opts"><button class="btn primary b-go" data-pedal="toggle">▶ Tocar pista</button>
      <label>Tempo <select class="tempo">${[60, 70, 75, 80, 85, 90, 100, 110, 120].map(b => `<option ${b === state.bpm ? 'selected' : ''}>${b}</option>`).join('')}</select> BPM</label>
      <label class="chk"><input type="checkbox" class="c-click" ${state.click ? 'checked' : ''}> Clic</label>
      <label class="chk"><input type="checkbox" class="c-listen" ${state.listen ? 'checked' : ''}> 🎤 Escuchar y medir</label>
      <label class="chk"><input type="checkbox" class="c-rec" ${state.rec ? 'checked' : ''} ${state.listen ? '' : 'disabled'}> ⏺ Guardar grabación</label></div>
    <div class="heard muted st-show"></div>
    <div class="jam-res"></div>
    <div class="stx" hidden></div>
    <p class="small"><a href="#/impros">🎧 Mis improvisaciones ›</a></p>
    <p class="muted small">Con "Escuchar y medir", la app cuenta tus notas, cuántas caen en la escala o en el acorde, y cuántos compases empiezas en una nota del acorde (en el primer medio compás). Usa audífonos o la entrada USB: si la pista sale por el parlante, el micrófono también la escucha. "Guardar grabación" guarda el audio (pista y guitarra) y las notas en este teléfono, en "Mis improvisaciones".</p>`;

  const fb = mountFretboard($('.fbwrap', view), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  const stage = mountStage({
    bar: $('.stx', view), fb: $('.fbwrap', view),
    panels: { prog: $('.jam-ctl', view), opc: $('.jam-opts', view) },
    barHTML: () => { const p = P(); return `<button class="btn sm primary stx-go">${running ? '■ Detener' : '▶ Tocar'}</button><button class="btn sm" data-p="prog">🎵 ${esc(keyLabel(state.key, p))} · ${esc(p.name)}</button><button class="btn sm" data-p="opc">⏱ ${state.bpm} · ${state.listen ? '🎤' : 'sin micro'}</button>`; },
    onLayout: () => draw(true),
  });
  $('.stx', view).addEventListener('click', e => { if (e.target.closest('.stx-go')) $('.b-go', view).click(); });

  function controls() {
    const p = P();
    const sc = p.scales[state.sc] || p.scales[0];
    const r = resolveSelection(scaleSel(state.key, sc));
    $('.jam-ctl', view).innerHTML = `
      <label class="fld">Progresión <select class="j-prog">${PROGS.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.name)} · ${esc(x.deg)}</option>`).join('')}</select></label>
      <div class="small muted">Tonalidad: <b>${esc(keyLabel(state.key, p))}</b> · ${p.bars.length} compases: ${esc(chordsLine(p))}</div>
      <div class="tonics j-key">${[...Array(12).keys()].map(pc => `<button data-pc="${pc}" class="${pc === state.key ? 'on' : ''}">${esc(nn(bestTonic(pc, p.minor ? SCALES.menor : SCALES.mayor)))}</button>`).join('')}</div>
      <div class="seg wrap j-sc">${p.scales.map((s, i) => `<button data-i="${i}" class="${i === state.sc ? 'on' : ''}">${esc(s.label)}</button>`).join('')}</div>
      ${r.boxRootPc != null ? `<div class="seg wrap j-form"><button data-k="" class="${state.form == null ? 'on' : ''}">Todo el mástil</button>${[0, 1, 2, 3, 4].map(k => `<button data-k="${k}" class="${state.form === k ? 'on' : ''}">Forma ${k + 1}</button>`).join('')}</div>` : ''}`;
    $('.j-prog', view).onchange = e => { const n = PROGS.find(x => x.id === e.target.value); state.prog = n.id; state.key = n.key; state.sc = 0; state.form = 0; state.bpm = n.bpm; $('.tempo', view).value = String(n.bpm); restart(); };
    $('.j-key', view).onclick = e => { const b = e.target.closest('button'); if (!b) return; state.key = Number(b.dataset.pc); restart(); };
    $('.j-sc', view).onclick = e => { const b = e.target.closest('button'); if (!b) return; state.sc = Number(b.dataset.i); controls(); draw(true); };
    $('.j-form', view)?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.form = b.dataset.k === '' ? null : Number(b.dataset.k); controls(); draw(true); });
  }
  const chordsLine = p => {
    const out = [];
    p.bars.forEach((b, i) => { const n = chordName(chordPc(state.key, b), b.t, settings.notation); if (!i || p.bars[i - 1] !== b) out.push(n); else out[out.length - 1] += ' ·'; });
    return out.join(' | ');
  };
  const sel = () => { const p = P(); return resolveSelection(scaleSel(state.key, p.scales[state.sc] || p.scales[0])); };
  const barAt = b => { const p = P(); return p.bars[mod(b, p.bars.length)]; };

  function draw(scroll = false) {
    const p = P(), r = sel();
    const form = r.boxRootPc != null ? state.form : null;
    const cur = barAt(Math.max(0, bar));
    const tones = tonesOf(state.key, cur);
    const spelled = spelledTones(state.key, cur);
    const box = form != null ? pentBox(r.boxRootPc, form, settings.frets) : null;
    const lo = box ? Math.min(...box.map(q => q.f)) - 1 : 0, hi = box ? Math.max(...box.map(q => q.f)) + 1 : settings.frets;
    let marks = scaleMarks(r, { form }).filter(m => !(m.f >= lo && m.f <= hi && tones.includes(mod(midiAt(m.s, m.f), 12))));
    for (let s = 0; s < NS(); s++) for (let f = Math.max(0, lo); f <= hi; f++) {
      const j = tones.indexOf(mod(midiAt(s, f), 12));
      if (j >= 0) marks.push({ s, f, cls: 'target', ...noteLabel(spelled[j]) });
    }
    fb.update({ frets: settings.frets, hand: settings.hand, marks });
    if (scroll && box) fb.scrollToFret(box[0].f + 1);
    const inBar = bar >= 0 ? mod(bar, p.bars.length) + 1 : null;
    $('.cnt', view).textContent = bar >= 0 ? `Compás ${inBar}/${p.bars.length} · vuelta ${Math.floor(bar / p.bars.length) + 1}` : `${p.bars.length} compases`;
    $('.chord-n', view).textContent = chordName(chordPc(state.key, cur), cur.t, settings.notation);
    const nx = barAt(Math.max(0, bar) + 1);
    $('.next-n', view).textContent = `Siguiente: ${chordName(chordPc(state.key, nx), nx.t, settings.notation)}`;
  }
  function live() {
    $('.v-n', view).textContent = notes;
    $('.v-s', view).textContent = notes ? pct(inScale / notes) : '–';
    $('.v-l', view).textContent = judged ? `${hits}/${judged}` : '–';
  }

  // Pista: acorde en los tiempos 1 y 3 y la raíz grave en el 1. El compás 0 es de cuenta (solo clic).
  metro.backing = (raw, beat, t) => {
    if (raw < 1) return;
    const b = barAt(raw - 1);
    const pc = chordPc(state.key, b);
    const m = specMidis(chordSpec(pc, b.t));
    if (beat === 0) { playChord(m, t, 'down', 0.26); playNote(40 + mod(pc - 4, 12), t, 0.4, 0.9); }
    else if (beat === 2) playChord(m, t, 'down', 0.16);
  };
  metro.onStep = (k, raw) => {
    if (!running) return;
    const b = raw - 1;
    if (b < 0) { if (k === 0) $('.cnt', view).textContent = 'Cuenta: 1, 2, 3, 4…'; return; }
    if (k === 0) {
      if (b === 0) metro.mute = !state.click;
      if (windowOpen) judged++;
      bar = b; windowOpen = listening; draw(); if (listening) live();
    } else if (k === 4 && windowOpen) { judged++; windowOpen = false; live(); }
  };

  function stop(msg) {
    if (!running) return;
    running = false; metro.stop();
    offs.forEach(f => f()); offs.length = 0;
    if (take) finishTake();
    if (listening) { input.stop(); showResult(); }
    listening = false;
    $('.b-go', view).textContent = '▶ Tocar pista';
    $('.tempo', view).disabled = false;
    stage.setAtril(false); stage.refresh();
    if (msg != null) $('.heard', view).textContent = msg;
    bar = -1; draw();
  }
  function showResult() {
    const p = P();
    const r = jamScore({ notes, inScale, hits, judged });
    if (!r.notes) { $('.jam-res', view).innerHTML = '<div class="card small">No se escucharon notas. Revisa el permiso de micrófono o la entrada de audio en Ajustes.</div>'; return; }
    const rec = { date: today(), prog: p.id, key: state.key, bpm: metro.bpm, ...r };
    const j = progress.jam || (progress.jam = { sessions: 0, best: {} });
    j.sessions++;
    const prev = j.best[p.id];
    const better = !prev || r.inPct + r.landPct > prev.inPct + prev.landPct;
    if (better && r.notes >= 10) j.best[p.id] = rec;
    saveProgress();
    const tip = r.inPct < 0.8 ? 'Quédate dentro de las notas marcadas: todavía se escapan varias.' : r.landPct < 0.5 ? 'Apunta a una nota naranja justo cuando cambia el acorde.' : 'Muy bien: sube el tempo o prueba otra forma.';
    $('.jam-res', view).innerHTML = `<div class="card"><b>Resultado</b> · ${esc(p.name)} en ${esc(keyLabel(state.key, p))} a ${metro.bpm} BPM
      <p class="small">${r.notes} notas · ${pct(r.inPct)} dentro de la escala o del acorde · ${r.hits}/${r.judged} compases empezando en nota del acorde${better && r.notes >= 10 && prev ? ' · <b>¡tu mejor resultado en esta progresión!</b>' : ''}</p>
      <p class="small muted">${tip}</p><p class="small jam-saved"></p></div>`;
  }
  function restart() { stop(''); controls(); draw(true); stage.refresh(); }

  // ---------- Grabación ----------
  function startTake() {
    const p = P(), c = ac();
    take = { notes: [], chunks: [], rec: null, dest: null, spb: 60 / metro.bpm, t0: 0, open: null };
    const mime = recMime();
    if (mime != null) {
      try {
        const dest = c.createMediaStreamDestination();
        out().connect(dest);
        input.src?.connect(dest);
        const rec = new MediaRecorder(dest.stream, mime ? { mimeType: mime } : undefined);
        rec.ondataavailable = e => { if (e.data?.size) take?.chunks.push(e.data); };
        Object.assign(take, { dest, rec, mime: rec.mimeType || mime });
      } catch { take.rec = null; }
    }
    take.meta = { prog: p.id, progName: p.name, key: state.key, keyName: keyLabel(state.key, p), sc: state.sc, scLabel: (p.scales[state.sc] || p.scales[0]).label };
    askPersist();
  }
  // Pulso (desde el compás 1) en que sonó la nota, tal como la oyó quien toca.
  const beatNow = () => (ac().currentTime - DETECT_LAG - (ac().outputLatency || ac().baseLatency || 0) - take.t0) / take.spb;
  function noteOn(m) { const b = beatNow(); noteOff(b); take.open = { b, m }; }
  function noteOff(b = beatNow()) { const o = take.open; if (!o) return; take.open = null; if (o.b > -0.25) take.notes.push({ b: +o.b.toFixed(3), d: +Math.max(0.1, b - o.b).toFixed(3), m: o.m }); }
  function finishTake() {
    noteOff();
    const t = take; take = null;
    const p = P();
    const r = sel(), bars = Math.max(1, bar + 1);
    const chords = [...Array(bars).keys()].map(i => { const b = barAt(i); return chordName(chordPc(state.key, b), b.t, 'americana'); });
    const rec = {
      id: `t${Date.now()}`, ...t.meta, bpm: metro.bpm, bars, chords, sel: scaleSel(state.key, p.scales[state.sc] || p.scales[0]),
      form: r.boxRootPc != null ? state.form : null, boxRootPc: r.boxRootPc ?? null,
      score: jamScore({ notes, inScale, hits, judged }), notes: t.notes, lead: t.rec ? +t.lead.toFixed(3) : null, dur: Math.round(bars * 4 * t.spb),
    };
    const save = audio => {
      try { out().disconnect(t.dest); } catch { /* ya desconectado */ }
      try { input.src?.disconnect(t.dest); } catch { /* sin entrada */ }
      if (!rec.notes.length && !notes) return;
      saveTake({ ...rec, audio: audio || null, mime: audio ? t.mime : null })
        .then(() => { const el = $('.jam-saved', view); if (el) el.innerHTML = `✓ Grabación guardada en <a href="#/impros">Mis improvisaciones</a>.`; })
        .catch(() => { const el = $('.jam-saved', view); if (el) el.textContent = 'No se pudo guardar la grabación (¿falta espacio?).'; });
    };
    if (t.rec && t.rec.state !== 'inactive') {
      t.rec.onstop = () => save(t.chunks.length ? new Blob(t.chunks, { type: t.mime || 'audio/webm' }) : null);
      try { t.rec.stop(); } catch { save(null); }
    } else save(null);
  }

  $('.tempo', view).onchange = e => { state.bpm = Number(e.target.value); metro.bpm = state.bpm; stage.refresh(); };
  $('.c-click', view).onchange = e => { state.click = e.target.checked; if (running && bar >= 0) metro.mute = !state.click; };
  $('.c-listen', view).onchange = e => { state.listen = e.target.checked; $('.c-rec', view).disabled = !state.listen; stage.refresh(); };
  $('.c-rec', view).onchange = e => { state.rec = e.target.checked; };
  $('.b-go', view).onclick = async () => {
    if (running) { stop(''); return; }
    $('.jam-res', view).innerHTML = '';
    listening = false;
    if (state.listen) {
      try { await input.start(settings.inputDevice || ''); listening = true; } catch { $('.heard', view).textContent = 'No se pudo usar la entrada de audio: la pista suena igual, sin medir.'; }
    }
    notes = 0; inScale = 0; hits = 0; judged = 0; windowOpen = false; lastNote = null; gap = true; st.reset(); bar = -1;
    $('.jam-live', view).hidden = !listening; if (listening) live();
    if (listening) {
      $('.heard', view).textContent = `Escuchando: ${input.label}. Primero suena un compás de cuenta.`;
      const allowedNow = pc => sel().pcs.includes(pc) || tonesOf(state.key, barAt(bar)).includes(pc);
      offs.push(input.on(res => {
        if (!running || bar < 0) return;
        const m = st.push(res);
        if (m == null) { if (!res) { gap = true; if (take) noteOff(); } return; }
        if (m === lastNote && !gap) return; // la misma nota sostenida
        lastNote = m; gap = false; notes++;
        if (take) noteOn(m);
        const pc = mod(m, 12);
        if (allowedNow(pc)) inScale++;
        if (windowOpen) { if (tonesOf(state.key, barAt(bar)).includes(pc)) hits++; judged++; windowOpen = false; }
        $('.heard', view).textContent = `Escucho: ${nn(bestTonic(pc, SCALES.mayor))}${tonesOf(state.key, barAt(bar)).includes(pc) ? ' · nota del acorde' : allowedNow(pc) ? ' · en la escala' : ' · fuera de la escala'}`;
        live();
      }));
    } else $('.heard', view).textContent = 'Primero suena un compás de cuenta.';
    running = true;
    metro.mute = false;
    metro.bpm = state.bpm;
    if (listening && state.rec) startTake();
    metro.start();
    if (take) { take.t0 = metro.next + 4 * take.spb; take.rec?.start(1000); take.lead = take.t0 - ac().currentTime; }
    $('.tempo', view).disabled = true;
    $('.b-go', view).textContent = '■ Detener';
    if (!stage.landscape && settings.atril !== false) stage.setAtril(true);
    stage.setPanel(null); stage.refresh();
  };
  controls(); draw(true);
  if (arg === 'go') { history.replaceState(null, '', '#/pistas'); setTimeout(() => { if (!running) $('.b-go', view)?.click(); }, 50); }
  return () => { stop(null); stage.destroy(); };
}
