// Aplicación principal: navegación y pantallas.
import {
  CHORDS, MODES, SCALES, bestTonic, chordLabel, chordMidis, midiAt, mod, noteName, latin, letter,
  resolveSelection, spellPc, OPEN_MIDI, STRING_LABEL, pentBox,
} from './theory.js';
import { LEVELS, findLesson, findExercise } from './content.js';
import { mountFretboard, chordSVG, tabHTML } from './fretboard.js';
import { playNote, playChord, ac } from './audio.js';
import { Metronome, METERS, PATTERNS, patternSteps } from './metronome.js';
import { runExercise, runQuiz, tunerWidget, demoPattern } from './exercises.js';
import { listInputs, input } from './pitch.js';
import {
  settings, progress, saveSettings, addPractice, streak, lessonPassed, exerciseDone, recordLesson, unlock, resetProgress,
} from './store.js';
import { $, $$, esc, noteLabel, scaleMarks, shuffle, toast, fillHand } from './ui.js';

const view = $('#view');
let cleanup = () => {};
const nn = n => noteName(n, settings.notation);

// ---------- Navegación ----------
const ROUTES = {
  aprender: viewHome, nivel: viewLevel, leccion: viewLesson, ejercicio: viewExercise, ubicacion: viewPlacement,
  diapason: viewFretboard, afinador: viewTuner, metronomo: viewMetronome, acordes: viewChords, ajustes: viewSettings,
};

function route() {
  cleanup(); cleanup = () => {};
  const [name = 'aprender', arg] = location.hash.replace(/^#\/?/, '').split('/');
  const fn = ROUTES[name] || viewHome;
  $$('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.r === (['nivel', 'leccion', 'ejercicio', 'ubicacion'].includes(name) ? 'aprender' : name)));
  view.innerHTML = '';
  window.scrollTo(0, 0);
  const c = fn(arg ? decodeURIComponent(arg) : undefined);
  if (typeof c === 'function') cleanup = c;
}
window.addEventListener('hashchange', route);

// ---------- Tiempo de práctica ----------
let lastTouch = 0;
document.addEventListener('pointerdown', () => { lastTouch = Date.now(); ac(); }, { passive: true });
setInterval(() => {
  const r = location.hash.replace(/^#\/?/, '').split('/')[0];
  const practicing = ['ejercicio', 'afinador', 'metronomo', 'diapason', 'leccion'].includes(r) || input.running;
  if (document.visibilityState === 'visible' && practicing && Date.now() - lastTouch < 120000) addPractice(0.5);
}, 30000);

// ---------- Utilidades de nivel ----------
const realLevels = LEVELS.filter(l => !l.soon);
function levelStats(l) {
  const lp = l.lessons.filter(x => lessonPassed(x.id)).length;
  const ed = l.exercises.filter(x => exerciseDone(x.id)).length;
  return { lp, lt: l.lessons.length, ed, et: l.exercises.length };
}
const isUnlocked = id => id === 0 || progress.unlocked.includes(id);
function checkLevelComplete(l) {
  if (l.lessons.every(x => lessonPassed(x.id))) {
    const next = LEVELS.find(x => x.id === l.id + 1);
    if (next && !next.soon && !isUnlocked(next.id)) { unlock(next.id); toast(`¡Nivel ${next.id} desbloqueado!`, 3000); }
  }
}

// ---------- Pantalla: Aprender ----------
function viewHome() {
  const total = realLevels.reduce((a, l) => a + l.lessons.length, 0);
  const passed = realLevels.reduce((a, l) => a + levelStats(l).lp, 0);
  view.innerHTML = `
    <h1>Aprender</h1>
    <div class="stats">
      <div><b>${passed}/${total}</b><span>lecciones aprobadas</span></div>
      <div><b>${Math.round(progress.minutes)}</b><span>minutos de práctica</span></div>
      <div><b>${streak()}</b><span>días seguidos</span></div>
    </div>
    <p class="lead">Un patrón se aprende una vez y se mueve por el diapasón para tocar en cualquier tonalidad.</p>
    <div class="levels">${LEVELS.map(l => {
      if (l.soon) return `<div class="card level soon"><div class="lv-n">${l.id}</div><div><b>${esc(l.title)}</b><div class="muted small">Próxima entrega</div></div></div>`;
      const s = levelStats(l);
      const open = isUnlocked(l.id);
      return `<a class="card level ${open ? '' : 'locked'}" href="${open ? `#/nivel/${l.id}` : `#/ubicacion/${l.id}`}">
        <div class="lv-n">${l.id}</div>
        <div class="grow"><b>${esc(l.title)}</b><div class="muted small">${open ? `${s.lp}/${s.lt} lecciones · ${s.ed}/${s.et} ejercicios` : '🔒 Aprueba el nivel anterior o haz la prueba de ubicación'}</div>
        <div class="bar"><i style="width:${Math.round(((s.lp + s.ed) / (s.lt + s.et)) * 100)}%"></i></div></div></a>`;
    }).join('')}</div>`;
}

function viewLevel(id) {
  const l = LEVELS.find(x => String(x.id) === id);
  if (!l || l.soon) return viewHome();
  if (!isUnlocked(l.id)) { location.hash = `#/ubicacion/${l.id}`; return; }
  view.innerHTML = `
    <a class="back" href="#/aprender">← Niveles</a>
    <h1>Nivel ${l.id} · ${esc(l.title)}</h1>
    <p class="lead">${esc(l.goal)}</p>
    <h2>Lecciones</h2>
    <div class="list">${l.lessons.map(x => `<a class="item" href="#/leccion/${x.id}"><span class="ck ${lessonPassed(x.id) ? 'on' : ''}">${lessonPassed(x.id) ? '✓' : ''}</span><span class="grow">${esc(x.title)}</span><span class="muted">›</span></a>`).join('')}</div>
    <h2>Ejercicios</h2>
    <div class="list">${l.exercises.map((x, k) => `<a class="item" href="#/ejercicio/${x.id}"><span class="ck ${exerciseDone(x.id) ? 'on' : ''}">${exerciseDone(x.id) ? '✓' : k + 1}</span><span class="grow">${esc(x.title)}${x.detect ? ' <span class="tag">detección</span>' : ''}</span><span class="muted">›</span></a>`).join('')}</div>
    <p class="muted small">Los ejercicios con "detección" escuchan por el micrófono o por la entrada USB para verificar lo que tocas.</p>`;
}

function viewLesson(id) {
  const f = findLesson(id);
  if (!f) return viewHome();
  const { level, lesson } = f;
  const idx = level.lessons.indexOf(lesson);
  const nextL = level.lessons[idx + 1];
  view.innerHTML = `
    <a class="back" href="#/nivel/${level.id}">← Nivel ${level.id}</a>
    <h1>${esc(lesson.title)}</h1>
    <section class="card step"><div class="step-h">1 · Explicación</div><div class="body">${fillHand(lesson.body)}</div></section>
    ${lesson.demo ? '<section class="card step"><div class="step-h">2 · Demostración</div><div class="demo"></div></section>' : ''}
    <section class="card step"><div class="step-h">${lesson.demo ? 3 : 2} · Práctica</div><div class="muted">Practica con los ejercicios del nivel:</div>
      <div class="chips">${level.exercises.map(x => `<a class="chip" href="#/ejercicio/${x.id}">${esc(x.title)}</a>`).join('')}</div></section>
    <section class="card step"><div class="step-h">${lesson.demo ? 4 : 3} · Mini prueba</div><div class="quiz"><button class="btn primary b-quiz">Hacer la prueba</button>
      ${lessonPassed(lesson.id) ? '<span class="tag ok">Aprobada</span>' : ''}</div></section>
    ${nextL ? `<a class="btn wide" href="#/leccion/${nextL.id}">Siguiente lección: ${esc(nextL.title)} →</a>` : ''}`;
  const cleanups = [];
  if (lesson.demo) cleanups.push(renderDemos($('.demo', view), lesson.demo));
  $('.b-quiz', view).onclick = () => runQuiz($('.quiz', view), lesson.quiz, score => {
    recordLesson(lesson.id, score);
    checkLevelComplete(level);
  });
  return () => cleanups.forEach(c => c && c());
}

function renderDemos(el, demos) {
  const cl = [];
  demos.forEach(d => {
    const box = document.createElement('div');
    box.className = 'demo-item';
    el.appendChild(box);
    if (d.type === 'strings') {
      const fb = mountFretboard(box, {
        frets: 5, hand: settings.hand,
        marks: [0, 1, 2, 3, 4, 5].map(s => ({ s, f: 0, cls: 'note', ...noteLabel(spellPc(OPEN_MIDI[s] % 12)) })),
        onTap: (s, f) => playNote(midiAt(s, f)),
      });
      void fb;
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = '▶ Escuchar de la 6ª a la 1ª';
      b.onclick = () => OPEN_MIDI.forEach((m, k) => playNote(m, ac().currentTime + k * 0.6, 0.6));
      box.appendChild(b);
    } else if (d.type === 'chords') {
      box.innerHTML = `<div class="chord-grid">${d.ids.map(id => chordCard(id)).join('')}</div>`;
      bindChordCards(box);
    } else if (d.type === 'tab') {
      box.innerHTML = `${tabHTML(d.steps)}<button class="btn">▶ Escuchar</button>`;
      box.querySelector('button').onclick = () => d.steps.forEach((p, k) => playNote(midiAt(p.s, p.f), ac().currentTime + k * 0.5, 0.6));
    } else if (d.type === 'naturals') {
      const marks = [];
      for (let f = 0; f <= 12; f++) { const n = spellPc(mod(midiAt(d.s, f), 12)); if (n.acc === 0) marks.push({ s: d.s, f, cls: f % 12 === 0 ? 'root' : 'note', ...noteLabel(n) }); }
      mountFretboard(box, { frets: Math.min(12, settings.frets), hand: settings.hand, marks, onTap: (s, f) => playNote(midiAt(s, f)) });
    } else if (d.type === 'octaves') {
      const pairs = [[[0, 5], [2, 7]], [[1, 3], [3, 5]], [[2, 5], [4, 8]]];
      const marks = pairs.flatMap(([a, b], k) => [a, b].map(([s, f]) => ({ s, f, cls: k === 0 ? 'root' : k === 1 ? 'note' : 'cmp', ...noteLabel(spellPc(mod(midiAt(s, f), 12))) })));
      mountFretboard(box, { frets: Math.min(12, settings.frets), hand: settings.hand, marks, onTap: (s, f) => playNote(midiAt(s, f)) });
      const p = document.createElement('p'); p.className = 'muted small'; p.textContent = 'Cada color es un par de octavas: La (6ª/4ª), Do (5ª/3ª) y Sol (4ª/2ª).';
      box.appendChild(p);
    } else if (d.type === 'scale' || d.type === 'compare') {
      cl.push(miniScale(box, d));
    } else if (d.type === 'pattern') {
      cl.push(demoPattern(box, d));
    } else if (d.type === 'link') {
      box.innerHTML = `<a class="btn" href="${d.href}">${esc(d.text)}</a>`;
    }
  });
  return () => cl.forEach(c => c && c());
}

function miniScale(box, d) {
  let sel = { ...(d.sel || d.a) };
  let form = d.form === 'pick' ? 0 : d.form;
  const cmp = d.type === 'compare' ? resolveSelection(d.b) : null;
  box.innerHTML = `<div class="demo-title"></div>
    ${d.form === 'pick' ? `<div class="seg forms">${[0, 1, 2, 3, 4].map(k => `<button data-k="${k}" class="${k ? '' : 'on'}">Forma ${k + 1}</button>`).join('')}</div>` : ''}
    ${d.movable ? '<div class="row"><button class="btn b-l">◀ Bajar un traste</button><button class="btn b-r">Subir un traste ▶</button></div>' : ''}
    <div class="fbw"></div>
    ${cmp ? `<div class="legend"><span class="lg a"></span> ${esc(titleOf(resolveSelection(sel)))} <span class="lg b"></span> ${esc(titleOf(cmp))} <span class="lg ab"></span> ambas</div>` : ''}
    <button class="btn b-play">▶ Escuchar la escala</button>`;
  const fb = mountFretboard($('.fbw', box), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  function draw() {
    const r = resolveSelection(sel);
    $('.demo-title', box).textContent = titleOf(r) + (form != null && r.boxRootPc != null ? ` · forma ${form + 1}` : '');
    fb.update({ marks: scaleMarks(r, { form, cmp }) });
    if (form != null && r.boxRootPc != null) { const b = pentBox(r.boxRootPc, form, settings.frets); if (b) fb.scrollToFret(b[0].f + 1); }
  }
  draw();
  box.querySelector('.forms')?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('.forms button', box).forEach(x => x.classList.toggle('on', x === b));
    form = Number(b.dataset.k); draw();
  });
  if (d.movable) {
    $('.b-l', box).onclick = () => { sel.tonicPc = mod(sel.tonicPc - 1, 12); draw(); };
    $('.b-r', box).onclick = () => { sel.tonicPc = mod(sel.tonicPc + 1, 12); draw(); };
  }
  $('.b-play', box).onclick = () => playScale(resolveSelection(sel), form);
  return () => {};
}

const titleOf = r => `${nn(r.tonic)} ${r.scale.name.toLowerCase()}`;

function playScale(r, form = null) {
  let midis;
  if (form != null && r.boxRootPc != null) {
    const b = pentBox(r.boxRootPc, form, settings.frets);
    midis = b ? b.map(p => p.midi).filter(m => r.pcs.includes(mod(m, 12))) : null;
  }
  if (!midis) {
    let base = 40 + mod(r.pcs[0] - 4, 12);
    if (base < 45) base += 12;
    midis = [...r.scale.intervals.map(iv => base + iv), base + 12];
  }
  const t0 = ac().currentTime + 0.05;
  midis.forEach((m, k) => playNote(m, t0 + k * 0.32, 0.55, 0.5));
}

function viewExercise(id) {
  const f = findExercise(id);
  if (!f) return viewHome();
  const { level, exercise } = f;
  view.innerHTML = `
    <a class="back" href="#/nivel/${level.id}">← Nivel ${level.id}</a>
    <h1>${esc(exercise.title)}</h1>
    <p class="lead">${esc(exercise.desc)}</p>
    ${exerciseDone(exercise.id) ? `<div class="tag ok">Completado${progress.exercises[exercise.id]?.best != null ? ` · mejor resultado: ${progress.exercises[exercise.id].best}` : ''}</div>` : ''}
    <div class="ex"></div>`;
  return runExercise($('.ex', view), exercise);
}

function viewPlacement(id) {
  const l = LEVELS.find(x => String(x.id) === id);
  if (!l || l.soon) return viewHome();
  if (isUnlocked(l.id)) { location.hash = `#/nivel/${l.id}`; return; }
  const prev = LEVELS.find(x => x.id === l.id - 1);
  const qs = shuffle(prev.lessons.flatMap(x => x.quiz)).slice(0, 8);
  view.innerHTML = `
    <a class="back" href="#/aprender">← Niveles</a>
    <h1>Prueba de ubicación · Nivel ${l.id}</h1>
    <p class="lead">Para saltar al Nivel ${l.id} responde preguntas del Nivel ${prev.id} (${esc(prev.title)}). Necesitas 80 %.</p>
    <div class="quiz card"></div>
    <a class="btn" href="#/nivel/${prev.id}">Prefiero hacer el Nivel ${prev.id}</a>`;
  runQuiz($('.quiz', view), qs, score => {
    if (score >= 0.8) { unlock(l.id); toast(`Nivel ${l.id} desbloqueado`); setTimeout(() => { location.hash = `#/nivel/${l.id}`; }, 1200); }
  });
}

// ---------- Pantalla: Diapasón ----------
const fbState = {
  by: 'nota', tonicPc: 9, scaleId: 'pent_menor', modeIdx: 1, form: null, display: 'notas',
  cmpOn: false, cmp: { by: 'modo', tonicPc: 2, scaleId: 'menor', modeIdx: 1 },
};

const TONIC_BTNS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(pc => {
  const a = spellPc(pc, 'sharp'), b = spellPc(pc, 'flat');
  const lab = x => (settings.notation === 'americana' ? letter(x) : latin(x));
  return { pc, label: a.acc ? `${lab(a)}/${lab(b)}` : lab(a) };
});

function selControls(sel, prefix) {
  const scaleOpts = Object.values(SCALES).map(s => `<option value="${s.id}" ${sel.scaleId === s.id ? 'selected' : ''}>${s.name}</option>`).join('');
  return `
    <div class="seg ${prefix}-by"><button data-by="nota" class="${sel.by === 'nota' ? 'on' : ''}">Por nota</button><button data-by="modo" class="${sel.by === 'modo' ? 'on' : ''}">Por modo y nota</button></div>
    <div class="tonics ${prefix}-ton">${TONIC_BTNS.map(t => `<button data-pc="${t.pc}" class="${sel.tonicPc === t.pc ? 'on' : ''}">${t.label}</button>`).join('')}</div>
    ${sel.by === 'nota'
      ? `<label class="fld">Escala <select class="${prefix}-scale">${scaleOpts}</select></label>`
      : `<div class="seg wrap ${prefix}-mode">${MODES.map(m => `<button data-m="${m.i}" class="${sel.modeIdx === m.i ? 'on' : ''}">${m.name}</button>`).join('')}</div>`}`;
}

function bindSel(root, sel, prefix, redraw) {
  root.querySelector(`.${prefix}-by`).onclick = e => { const b = e.target.closest('button'); if (!b) return; sel.by = b.dataset.by; redraw(true); };
  root.querySelector(`.${prefix}-ton`).onclick = e => { const b = e.target.closest('button'); if (!b) return; sel.tonicPc = Number(b.dataset.pc); redraw(true); };
  const sc = root.querySelector(`.${prefix}-scale`); if (sc) sc.onchange = () => { sel.scaleId = sc.value; redraw(true); };
  const md = root.querySelector(`.${prefix}-mode`); if (md) md.onclick = e => { const b = e.target.closest('button'); if (!b) return; sel.modeIdx = Number(b.dataset.m); redraw(true); };
}

function droneMidis(r) {
  const n = r.scale.intervals.length;
  let idx;
  if (n === 7) idx = [0, 2, 4];
  else if (r.sel.scaleId === 'pent_mayor') idx = [0, 2, 3];
  else if (r.sel.scaleId === 'blues') idx = [0, 1, 4];
  else idx = [0, 1, 3];
  const root = 40 + mod(r.pcs[0] - 4, 12);
  const triad = idx.map(i => root + 12 + r.scale.intervals[i]);
  return [root, root + 7 <= 52 ? root + 7 : root, ...triad];
}

function viewFretboard() {
  view.innerHTML = `
    <h1>Diapasón</h1>
    <div class="card controls"></div>
    <div class="fb-host"></div>
    <div class="card info"></div>`;
  const controls = $('.controls', view), info = $('.info', view);
  const fb = mountFretboard($('.fb-host', view), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  let droneTimer = null;
  const stopDrone = () => { clearInterval(droneTimer); droneTimer = null; };

  function draw(rebuild = false) {
    if (rebuild || !controls.innerHTML) buildControls();
    const r = resolveSelection(fbState);
    const isPent = r.boxRootPc != null;
    if (!isPent) fbState.form = null;
    const cmp = fbState.cmpOn ? resolveSelection(fbState.cmp) : null;
    fb.update({ frets: settings.frets, hand: settings.hand, marks: scaleMarks(r, { display: fbState.display, form: fbState.form, cmp }) });
    if (fbState.form != null) { const b = pentBox(r.boxRootPc, fbState.form, settings.frets); if (b) fb.scrollToFret(b[0].f + 1); }
    const rows = r.notes.map((n, i) => `<span class="pill ${i ? '' : 'root'}"><b>${esc(nn(n))}</b><small>${r.degrees[i]}</small></span>`).join('');
    let extra = '';
    if (r.parent) extra += `<p>${esc(titleOf(r))} usa las notas de <b>${esc(nn(r.parent))} mayor</b>. Es la misma escala empezando desde ${esc(nn(r.tonic))}.</p>`;
    if (fbState.by === 'nota' && fbState.scaleId === 'menor') extra += `<p>Relativa mayor: <b>${esc(nn(bestTonic(mod(fbState.tonicPc + 3, 12), SCALES.mayor)))} mayor</b> (mismas notas).</p>`;
    if (fbState.by === 'nota' && fbState.scaleId === 'mayor') extra += `<p>Relativa menor: <b>${esc(nn(bestTonic(mod(fbState.tonicPc - 3, 12), SCALES.menor)))} menor</b> (mismas notas).</p>`;
    if (fbState.by === 'nota' && fbState.scaleId === 'pent_menor') extra += `<p>Mismas notas que <b>${esc(nn(bestTonic(mod(fbState.tonicPc + 3, 12), SCALES.pent_mayor)))} pentatónica mayor</b>.</p>`;
    if (fbState.by === 'nota' && fbState.scaleId === 'pent_mayor') extra += `<p>Mismas notas que <b>${esc(nn(bestTonic(mod(fbState.tonicPc - 3, 12), SCALES.pent_menor)))} pentatónica menor</b>. Las formas se numeran desde la forma 1 de esa menor.</p>`;
    if (cmp) {
      const shared = r.pcs.filter(p => cmp.pcs.includes(p)).length;
      const same = shared === r.pcs.length && shared === cmp.pcs.length;
      extra += `<div class="legend"><span class="lg a"></span>${esc(titleOf(r))} <span class="lg b"></span>${esc(titleOf(cmp))} <span class="lg ab"></span>en ambas</div>
        <p>${same ? '<b>Tienen exactamente las mismas notas</b>; cambia la nota de reposo.' : `Comparten ${shared} notas.`}</p>`;
    }
    info.innerHTML = `<div class="info-title">${esc(titleOf(r))}${fbState.form != null ? ` · forma ${fbState.form + 1}` : ''}</div><div class="pills">${rows}</div>${extra}`;
    if (droneTimer) { stopDrone(); startDrone(); }
  }

  function buildControls() {
    const r = resolveSelection(fbState);
    const isPent = r.boxRootPc != null;
    controls.innerHTML = `
      ${selControls(fbState, 'a')}
      ${isPent ? `<div class="seg forms"><button data-k="" class="${fbState.form == null ? 'on' : ''}">Todas</button>${[0, 1, 2, 3, 4].map(k => `<button data-k="${k}" class="${fbState.form === k ? 'on' : ''}">Forma ${k + 1}</button>`).join('')}</div>` : ''}
      <div class="row wrap">
        <div class="seg disp"><button data-d="notas" class="${fbState.display === 'notas' ? 'on' : ''}">Notas</button><button data-d="grados" class="${fbState.display === 'grados' ? 'on' : ''}">Grados</button></div>
        <div class="seg"><button class="b-dn" title="Bajar un semitono">◀ Mover</button><button class="b-up" title="Subir un semitono">Mover ▶</button></div>
      </div>
      <div class="row wrap">
        <button class="btn b-play">▶ Escala</button>
        <button class="btn b-drone">${droneTimer ? '■ Detener pista' : '▶ Pista de acompañamiento'}</button>
        <label class="chk"><input type="checkbox" class="c-cmp" ${fbState.cmpOn ? 'checked' : ''}> Comparar con otra escala</label>
      </div>
      <div class="cmp-box" ${fbState.cmpOn ? '' : 'hidden'}>${selControls(fbState.cmp, 'b')}</div>`;
    bindSel(controls, fbState, 'a', draw);
    if (fbState.cmpOn) bindSel(controls, fbState.cmp, 'b', draw);
    controls.querySelector('.forms')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fbState.form = b.dataset.k === '' ? null : Number(b.dataset.k); draw(true); });
    controls.querySelector('.disp').onclick = e => { const b = e.target.closest('button'); if (!b) return; fbState.display = b.dataset.d; draw(true); };
    controls.querySelector('.b-dn').onclick = () => { fbState.tonicPc = mod(fbState.tonicPc - 1, 12); draw(true); toast(`Ahora: ${titleOf(resolveSelection(fbState))}`); };
    controls.querySelector('.b-up').onclick = () => { fbState.tonicPc = mod(fbState.tonicPc + 1, 12); draw(true); toast(`Ahora: ${titleOf(resolveSelection(fbState))}`); };
    controls.querySelector('.b-play').onclick = () => playScale(resolveSelection(fbState), fbState.form);
    controls.querySelector('.b-drone').onclick = e => {
      if (droneTimer) { stopDrone(); e.target.textContent = '▶ Pista de acompañamiento'; }
      else { startDrone(); e.target.textContent = '■ Detener pista'; }
    };
    controls.querySelector('.c-cmp').onchange = e => { fbState.cmpOn = e.target.checked; draw(true); };
  }
  function startDrone() {
    const play = () => playChord(droneMidis(resolveSelection(fbState)), 0, 'down', 0.22, 0.04);
    play();
    droneTimer = setInterval(play, 2400);
  }
  draw(true);
  return stopDrone;
}

// ---------- Pantalla: Afinador ----------
function viewTuner() {
  view.innerHTML = `<h1>Afinador</h1><div class="card tw"></div>
    <p class="muted small">Afinación estándar: Mi La Re Sol Si Mi. Toca un botón de cuerda para escuchar la nota de referencia. Si conectas una pedalera, interfaz o mesa USB por OTG, elígela en la lista de entradas.</p>`;
  return tunerWidget($('.tw', view));
}

// ---------- Pantalla: Metrónomo ----------
function viewMetronome() {
  const m = new Metronome();
  view.innerHTML = `
    <h1>Metrónomo</h1>
    <div class="card metro">
      <div class="bpm-big"><button class="btn round b-m">−</button><span class="bpm-v">${m.bpm}</span><button class="btn round b-p">+</button></div>
      <input type="range" class="bpm-r" min="40" max="220" value="${m.bpm}" aria-label="Tempo">
      <div class="row wrap">
        <div class="seg meters">${Object.keys(METERS).map(k => `<button data-m="${k}" class="${k === m.meter ? 'on' : ''}">${k}</button>`).join('')}</div>
        <button class="btn b-tap">Tap</button>
      </div>
      <div class="row wrap">
        <label>Rasgueo <select class="pat">${Object.entries(PATTERNS).map(([k, p]) => `<option value="${k}">${p.name}</option>`).join('')}</select></label>
        <label class="chk"><input type="checkbox" class="c-sub"> Marcar corcheas</label>
      </div>
      <div class="beats"></div>
      <div class="arrows"></div>
      <button class="btn primary wide b-go">▶ Empezar</button>
    </div>`;
  const setBpm = v => { m.bpm = Math.max(40, Math.min(220, Math.round(v))); $('.bpm-v', view).textContent = m.bpm; $('.bpm-r', view).value = m.bpm; };
  $('.b-m', view).onclick = () => setBpm(m.bpm - 1);
  $('.b-p', view).onclick = () => setBpm(m.bpm + 1);
  $('.bpm-r', view).oninput = e => setBpm(Number(e.target.value));
  const taps = [];
  $('.b-tap', view).onclick = () => {
    const t = performance.now(); taps.push(t);
    while (taps.length > 5) taps.shift();
    if (taps.length >= 2) { const d = (taps.at(-1) - taps[0]) / (taps.length - 1); if (d > 250 && d < 1600) setBpm(60000 / d); }
  };
  const drawBeats = cur => {
    $('.beats', view).innerHTML = Array.from({ length: m.beats }, (_, k) => `<span class="beat ${k === cur ? 'on' : ''} ${k === 0 ? 'first' : ''}"></span>`).join('');
    const st = patternSteps($('.pat', view).value, m.beats);
    $('.arrows', view).innerHTML = st ? st.map((a, k) => `<span class="ar ${m.running && k === curStep ? 'on' : ''} ${a ? '' : 'rest'}">${a || '·'}<small>${k % 2 ? 'y' : k / 2 + 1}</small></span>`).join('') : '';
  };
  let curStep = -1;
  $('.meters', view).onclick = e => { const b = e.target.closest('button'); if (!b) return; m.meter = b.dataset.m; $$('.meters button', view).forEach(x => x.classList.toggle('on', x === b)); drawBeats(-1); };
  $('.pat', view).onchange = () => drawBeats(-1);
  $('.c-sub', view).onchange = e => { m.subdiv = e.target.checked; };
  m.onStep = k => { curStep = k; drawBeats(k % 2 === 0 ? k / 2 : -1); };
  $('.b-go', view).onclick = e => {
    if (m.running) { m.stop(); e.target.textContent = '▶ Empezar'; curStep = -1; drawBeats(-1); }
    else { m.start(); e.target.textContent = '■ Detener'; }
  };
  drawBeats(-1);
  return () => m.stop();
}

// ---------- Pantalla: Acordes ----------
function chordCard(id) {
  const c = CHORDS[id];
  return `<div class="chord-card" data-id="${id}">${chordSVG(c, settings.hand)}<div class="cname">${esc(chordLabel(c, settings.notation))}</div>
    <div class="row"><button class="btn sm b-strum">Rasgueo</button><button class="btn sm b-arp">Arpegio</button></div></div>`;
}
function bindChordCards(root) {
  root.querySelectorAll('.chord-card').forEach(card => {
    const c = CHORDS[card.dataset.id];
    card.querySelector('.b-strum').onclick = () => playChord(chordMidis(c), 0, 'down', 0.4);
    card.querySelector('.b-arp').onclick = () => chordMidis(c).forEach((m, k) => playNote(m, ac().currentTime + k * 0.25, 0.5));
  });
}
function viewChords() {
  view.innerHTML = `<h1>Acordes</h1><p class="muted">Acordes abiertos del Nivel 1. El diccionario completo (cejillas y séptimas) llega en la segunda entrega.</p>
    <div class="chord-grid">${Object.keys(CHORDS).map(chordCard).join('')}</div>`;
  bindChordCards(view);
}

// ---------- Pantalla: Ajustes ----------
function viewSettings() {
  view.innerHTML = `
    <h1>Ajustes</h1>
    <div class="card form">
      <div class="fld"><span>Mano</span><div class="seg hand"><button data-h="diestro" class="${settings.hand !== 'zurdo' ? 'on' : ''}">Diestro</button><button data-h="zurdo" class="${settings.hand === 'zurdo' ? 'on' : ''}">Zurdo</button></div></div>
      <label class="fld"><span>Trastes de tu guitarra</span><select class="frets">${[19, 20, 21, 22, 24].map(n => `<option ${n === settings.frets ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld"><span>Nombres de notas</span><select class="notation">
        <option value="ambas" ${settings.notation === 'ambas' ? 'selected' : ''}>Ambas: Do (C)</option>
        <option value="latina" ${settings.notation === 'latina' ? 'selected' : ''}>Solo Do-Re-Mi</option>
        <option value="americana" ${settings.notation === 'americana' ? 'selected' : ''}>Solo C-D-E</option></select></label>
      <label class="fld"><span>Entrada de audio</span><select class="dev"><option value="">Entrada predeterminada</option></select></label>
    </div>
    <div class="card">
      <h2>Conexión USB OTG</h2>
      <p class="small">Conecta tu pedalera, interfaz o mesa al teléfono con un adaptador USB OTG. Debe ser <b>class compliant</b> (funciona sin driver). Android 5.0 o superior la reconoce.</p>
      <ul class="small"><li><b>Entrada:</b> elige el equipo en "Entrada de audio" (los nombres aparecen después de dar permiso de micrófono, por ejemplo en el Afinador).</li>
      <li><b>Salida:</b> Android envía el sonido de la app (metrónomo, pistas) al equipo USB conectado.</li>
      <li><b>Monitoreo en vivo y pedal MIDI:</b> llegan en la segunda entrega, después de medir la latencia con un equipo real.</li></ul>
    </div>
    <div class="card"><h2>Progreso</h2><p class="small">El progreso se guarda solo en este teléfono.</p><button class="btn danger b-reset">Reiniciar progreso</button></div>`;
  $('.hand', view).onclick = e => { const b = e.target.closest('button'); if (!b) return; settings.hand = b.dataset.h; saveSettings(); $$('.hand button', view).forEach(x => x.classList.toggle('on', x === b)); toast(`Modo ${settings.hand}`); };
  $('.frets', view).onchange = e => { settings.frets = Number(e.target.value); saveSettings(); };
  $('.notation', view).onchange = e => { settings.notation = e.target.value; saveSettings(); location.reload(); };
  const dev = $('.dev', view);
  listInputs().then(list => {
    dev.innerHTML = '<option value="">Entrada predeterminada</option>' + list.map((d, k) => `<option value="${esc(d.deviceId)}">${esc(d.label || `Entrada ${k + 1}`)}</option>`).join('');
    dev.value = settings.inputDevice || '';
  });
  dev.onchange = () => { settings.inputDevice = dev.value; saveSettings(); };
  $('.b-reset', view).onclick = () => { if (confirm('¿Borrar todo el progreso de lecciones y ejercicios?')) { resetProgress(); toast('Progreso reiniciado'); } };
}

// ---------- Primer uso: elegir mano ----------
function onboarding() {
  if (settings.hand) return;
  const d = document.createElement('div');
  d.className = 'modal';
  d.innerHTML = `<div class="card"><h2>¿Cómo tocas?</h2><p>El diapasón y los diagramas se dibujan según tu mano. Puedes cambiarlo después en Ajustes.</p>
    <div class="row"><button class="btn primary" data-h="diestro">Diestro</button><button class="btn primary" data-h="zurdo">Zurdo</button></div></div>`;
  d.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    settings.hand = b.dataset.h; saveSettings(); d.remove(); route();
  };
  document.body.appendChild(d);
}

// ---------- Inicio ----------
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js').catch(() => {});
if (!settings.hand) settings.hand = null;
route();
onboarding();
