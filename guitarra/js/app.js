// Aplicación principal: navegación y pantallas.
import {
  CHORDS, MODES, SCALES, bestTonic, chordLabel, chordMidis, midiAt, mod, noteName, latin, letter,
  resolveSelection, spellPc, OPEN_MIDI, STRING_LABEL, NS, INSTRUMENTS, INSTRUMENT, setInstrument, isBass, pentBox, CAGED, CAGED_TO_BOX, cagedShape, chordVoicings,
  chordSpec, chordName, specMidis, CHORD_TYPES, scalePosition, diatonicChord, modeScale, spellScale,
} from './theory.js';
import { LEVELS, findLesson, findExercise } from './content.js';
import { LEVELS_BAJO } from './content_bajo.js';
import { mountFretboard, chordSVG, tabHTML } from './fretboard.js';
import { playNote, playChord, ac } from './audio.js';
import { Metronome, METERS, PATTERNS, patternSteps } from './metronome.js';
import { runExercise, runQuiz, tunerWidget, demoPattern } from './exercises.js';
import { listInputs, input } from './pitch.js';
import { ACTIONS, initPedal, enableMidi, midiSupported, midiInputs, learn, cancelLearn, clearAction, sigLabel } from './pedal.js';
import { monitor, reportedLatency, loopbackTest } from './monitor.js';
import { viewSolos, viewSolo, viewSoloEdit } from './solo3d.js';
import { viewPlan, viewChallenge, planCard, todayPlan } from './plan.js';
import { viewJam } from './jam.js';
import { viewMapas } from './mapas.js';
import { viewImpros } from './impros.js';
import { viewChordsTab } from './acordes.js';
import { isPro, canSolo, sync as syncLicense, onLicense, viewUnlock, viewTest, testFromUrl, lockedHTML, FREE_CAGED } from './unlock.js';
import { diatonicSet, voicingsIn, voicingMidis, voicingLabel, ARP_TYPES, arpTypeOf, arpPositions, arpMidis } from './chordzone.js';
import {
  settings, progress, saveSettings, addPractice, streak, lessonPassed, exerciseDone, recordLesson, unlock, resetProgress,
  makeBackup, checkBackup, restoreBackup, backupSummary, today, saveProgress,
} from './store.js';
import { $, $$, esc, noteLabel, scaleMarks, shuffle, toast, fillHand, cagedLayer, scaleQuality } from './ui.js';

const view = $('#view');
let cleanup = () => {};
const nn = n => noteName(n, settings.notation);

// ---------- Navegación ----------
const ROUTES = {
  aprender: viewHome, inicio: viewStart, nivel: viewLevel, leccion: viewLesson, ejercicio: viewExercise, ubicacion: viewPlacement,
  diapason: viewFretboard, afinador: viewTuner, metronomo: viewMetronome, acordes: viewChords, ajustes: viewSettings,
  plan: () => viewPlan(view), desafio: () => (isPro() ? viewChallenge(view) : viewLocked('El desafío final', '#/plan', '← Plan')),
  solos: () => viewSolos(view), solo: id => (canSolo(id) ? viewSolo(view, id) : viewLocked('Este solo en 3D', '#/solos', '← Solos')),
  soloedit: id => (isPro() ? viewSoloEdit(view, id) : viewLocked('Crear y editar tablaturas', '#/solos', '← Solos')),
  desbloquear: () => viewUnlock(view), prueba: () => viewTest(view), pistas: a => viewJam(view, a), impros: () => viewImpros(view), mapas: tab => viewMapas(view, tab),
};

function viewLocked(what, back, backLabel) {
  view.innerHTML = `<a class="back" href="${back}">${backLabel}</a>${lockedHTML(what)}`;
}

function route() {
  cleanup(); cleanup = () => {};
  const [name = 'aprender', arg] = location.hash.replace(/^#\/?/, '').split('/');
  const fn = ROUTES[name] || viewHome;
  { const br = $('.brand'); if (br) br.textContent = isBass() ? `🎸 ${INSTRUMENTS[INSTRUMENT].short}` : '🎸 Guitarra'; }
  { const b = isBass(), ta = $('.tabs a[data-r="acordes"]'), ts = $('.tabs a[data-r="solos"]');
    if (ta) ta.innerHTML = `<span>✋</span>${b ? 'Arpegios' : 'Acordes'}`;
    if (ts) ts.innerHTML = `<span>${b ? '🎵' : '🎸'}</span>${b ? 'Líneas' : 'Solos'}`; }
  $$('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.r === (['inicio', 'plan', 'desafio', 'pistas', 'impros', 'mapas', 'nivel', 'leccion', 'ejercicio', 'ubicacion'].includes(name) ? 'aprender' : ['solo', 'soloedit'].includes(name) ? 'solos' : ['desbloquear', 'prueba'].includes(name) ? 'ajustes' : name)));
  view.innerHTML = '';
  window.scrollTo(0, 0);
  const c = fn(arg ? decodeURIComponent(arg) : undefined);
  if (typeof c === 'function') cleanup = c;
  rememberLast(name, arg ? decodeURIComponent(arg) : undefined);
}

// Lo último que usaste, para "Seguir donde quedé" en el inicio.
function rememberLast(name, arg) {
  let t = null, h = `#/${name}${arg && arg !== 'go' ? `/${arg}` : ''}`;
  if (name === 'leccion') { const f = findLesson(arg); t = f && `Lección: ${f.lesson.title}`; }
  else if (name === 'ejercicio') { const f = findExercise(arg); t = f && `Ejercicio: ${f.exercise.title}`; }
  else if (name === 'pistas' && !isBass()) t = 'Improvisar sobre pistas';
  else if (name === 'mapas') { t = 'Mapas para improvisar'; h = '#/mapas'; }
  else if (name === 'solo') t = isBass() ? 'Línea en 3D' : 'Solo en 3D';
  if (!t) return;
  progress.last = { h, t, d: today() };
  saveProgress();
}

// Siguiente lección o ejercicio sin aprobar en los niveles abiertos.
function nextStep() {
  for (const l of realLevels()) {
    if (!isUnlocked(l.id)) continue;
    const ls = l.lessons.find(x => !lessonPassed(x.id));
    if (ls) return { href: `#/leccion/${ls.id}`, label: `Lección: ${ls.title}`, sub: `Nivel ${lvNum(l)} · ${l.title}` };
    const ex = l.exercises.find(x => !exerciseDone(x.id));
    if (ex) return { href: `#/ejercicio/${ex.id}`, label: `Ejercicio: ${ex.title}`, sub: `Nivel ${lvNum(l)} · ${l.title}` };
  }
  return null;
}

// Un solo botón grande arriba del inicio: qué practicar hoy, seguir donde quedaste y tocar ya.
function todayCard() {
  const main = todayPlan() || nextStep() || (isBass() ? null : { href: '#/pistas/go', label: 'Tocar ya sobre la pista', sub: 'La pista empieza al tiro con la última progresión que usaste.' });
  const last = progress.last && progress.last.h !== main?.href ? progress.last : null;
  const quick = !isBass() && main?.href !== '#/pistas/go';
  return `<div class="card today-card"><div class="small muted">Tu práctica de hoy</div>
    ${main ? `<a class="btn primary wide today-go" href="${main.href}">▶ ${esc(main.label)}</a><div class="small muted">${esc(main.sub)}</div>` : ''}
    <div class="row wrap today-more">${last ? `<a class="btn" href="${last.h}">↺ Seguir: ${esc(last.t)}</a>` : ''}${quick ? '<a class="btn" href="#/pistas/go">🎶 Tocar ya sobre la pista</a>' : ''}</div></div>`;
}
window.addEventListener('hashchange', route);

// ---------- Tiempo de práctica ----------
let lastTouch = 0;
document.addEventListener('pointerdown', () => { lastTouch = Date.now(); ac(); }, { passive: true });
setInterval(() => {
  const r = location.hash.replace(/^#\/?/, '').split('/')[0];
  const practicing = ['ejercicio', 'afinador', 'metronomo', 'diapason', 'leccion', 'solo', 'desafio', 'pistas'].includes(r) || input.running;
  if (document.visibilityState === 'visible' && practicing && Date.now() - lastTouch < 120000) addPractice(0.5);
}, 30000);

// ---------- Utilidades de nivel ----------
// La ruta depende del instrumento: guitarra (niveles 0–8) o bajo (ids 'b0'…, sirve para 4 y 5 cuerdas).
const LV = () => (isBass() ? LEVELS_BAJO : LEVELS);
const lvNum = l => l.num ?? l.id;
const findLv = id => LV().find(x => String(x.id) === String(id));
const nextLv = l => LV()[LV().indexOf(l) + 1];
const prevLv = l => LV()[LV().indexOf(l) - 1];
const realLevels = () => LV().filter(l => !l.soon);
function levelStats(l) {
  const lp = l.lessons.filter(x => lessonPassed(x.id)).length;
  const ed = l.exercises.filter(x => exerciseDone(x.id)).length;
  return { lp, lt: l.lessons.length, ed, et: l.exercises.length };
}
const isUnlocked = id => id === LV()[0].id || progress.unlocked.includes(id);
function checkLevelComplete(l) {
  if (l.lessons.every(x => lessonPassed(x.id))) {
    const next = nextLv(l);
    if (next && !next.soon && !isUnlocked(next.id)) { unlock(next.id); toast(`¡Nivel ${lvNum(next)} desbloqueado!`, 3000); }
  }
}

// ---------- Pantalla: Aprender ----------
function viewHome() {
  const total = realLevels().reduce((a, l) => a + l.lessons.length, 0);
  const passed = realLevels().reduce((a, l) => a + levelStats(l).lp, 0);
  view.innerHTML = `
    <h1>Aprender ${isBass() ? 'bajo' : 'guitarra'}</h1>
    <div class="seg inst-sw">${Object.entries(INSTRUMENTS).map(([k, v]) => `<button data-i="${k}" class="${k === INSTRUMENT ? 'on' : ''}">${esc(v.short)}</button>`).join('')}</div>
    <div class="stats">
      <div><b>${passed}/${total}</b><span>lecciones aprobadas</span></div>
      <div><b>${Math.round(progress.minutes)}</b><span>minutos de práctica</span></div>
      <div><b>${streak()}</b><span>días seguidos</span></div>
    </div>
    ${todayCard()}${todayPlan()?.start ? '' : planCard()}${jamCard()}${startCard()}${backupReminder()}
    <p class="lead">${isBass() ? 'Raíz, quinta, arpegios y escalas: los patrones del bajo también se mueven por el diapasón a cualquier tonalidad.' : 'Un patrón se aprende una vez y se mueve por el diapasón para tocar en cualquier tonalidad.'}</p>
    <div class="levels">${LV().map(l => {
      if (l.soon) return `<div class="card level soon"><div class="lv-n">${lvNum(l)}</div><div><b>${esc(l.title)}</b><div class="muted small">Próxima entrega</div></div></div>`;
      const s = levelStats(l);
      const open = isUnlocked(l.id);
      return `<a class="card level ${open ? '' : 'locked'}" href="${open ? `#/nivel/${l.id}` : `#/ubicacion/${l.id}`}">
        <div class="lv-n">${lvNum(l)}</div>
        <div class="grow"><b>${esc(l.title)}</b><div class="muted small">${open ? `${s.lp}/${s.lt} lecciones · ${s.ed}/${s.et} ejercicios` : '🔒 Aprueba el nivel anterior o haz la prueba de ubicación'}</div>
        <div class="bar"><i style="width:${Math.round(((s.lp + s.ed) / (s.lt + s.et)) * 100)}%"></i></div></div></a>`;
    }).join('')}</div>`;
  $('.inst-sw', view).onclick = e => { const b = e.target.closest('button'); if (b) changeInstrument(b.dataset.i); };
  const bb = $('.b-backup', view); if (bb) bb.onclick = () => { exportBackup(); route(); };
}

// ---------- Punto de partida para quien ya toca ----------
const START_PROFILES = {
  guitarra: [
    { lv: 0, t: 'Empiezo de cero', d: 'Afinar, leer diagramas y tus primeros acordes.' },
    { lv: 2, t: 'Sé acordes abiertos y rasgueo', d: 'Sigue con el mapa del diapasón: las notas de la 6ª y la 5ª cuerda.' },
    { lv: 4, t: 'Toco la pentatónica en una forma', d: 'Une las cinco formas con el sistema CAGED para recorrer todo el mástil.' },
    { lv: 7, t: 'Quiero improvisar sobre los acordes', d: 'Qué acordes forman una tonalidad y qué notas sirven sobre cada uno.' },
  ],
  bajo: [
    { lv: 'b0', t: 'Empiezo de cero', d: 'Afinar, postura, pulsación y leer tablatura.' },
    { lv: 'b3', t: 'Toco las raíces de los acordes', d: 'Arma líneas con raíz, quinta y octava sobre cualquier progresión.' },
    { lv: 'b4', t: 'Toco líneas con raíz y quinta', d: 'Pasa a los arpegios: tríadas y acordes con séptima.' },
    { lv: 'b6', t: 'Quiero blues y walking bass', d: 'Blues de 12 compases con boogie y pentatónica; después, walking bass.' },
  ],
};
const onlyFirstOpen = () => realLevels().slice(1).every(l => !isUnlocked(l.id));

function jamCard() {
  if (isBass()) return `<a class="card plan-card jam-card" href="#/mapas/oido"><span class="grow"><b>👂 Oído y tonalidad</b><br><span class="muted small">Entrena el oído para los cambios de acorde y descubre la tonalidad de una canción.</span></span><span class="muted">›</span></a>`;
  return `<div class="card imp-card"><b>🎶 Improvisar</b>
    <div class="list imp-list">
      <a class="item" href="#/pistas"><span class="grow"><b>Sobre pistas</b><br><small class="muted">Toca libre sobre blues, pop, balada y más; la app te escucha y te da un puntaje.</small></span><span class="muted">›</span></a>
      <a class="item" href="#/mapas/mapa"><span class="grow"><b>Con mapa</b><br><small class="muted">Compás a compás: qué notas usar, dónde aterrizar y cómo pasar al siguiente acorde.</small></span><span class="muted">›</span></a>
      <a class="item" href="#/mapas/tono"><span class="grow"><b>Preparar un tema</b><br><small class="muted">Escribe los acordes de tu canción: tonalidad, capo y su mapa.</small></span><span class="muted">›</span></a>
    </div></div>`;
}

function startCard() {
  if (!onlyFirstOpen()) return '';
  return `<a class="card start-card" href="#/inicio"><span class="grow"><b>¿Ya tocas?</b><br><span class="muted small">Elige desde dónde partir y salta niveles con una prueba corta.</span></span><span class="muted">›</span></a>`;
}

function viewStart() {
  const list = START_PROFILES[isBass() ? 'bajo' : 'guitarra'];
  view.innerHTML = `
    <a class="back" href="#/aprender">← Niveles</a>
    <h1>¿Desde dónde partes?</h1>
    <p class="lead">Elige lo que más se parezca a lo que ya tocas. Para saltar a un nivel haces una prueba de 8 preguntas del nivel anterior (necesitas 80 %); si no la pasas, partes en ese nivel anterior.</p>
    ${planCard()}
    <div class="start-list">${list.map(p => {
      const l = findLv(p.lv); if (!l) return '';
      const open = isUnlocked(l.id);
      const href = open ? `#/nivel/${l.id}` : `#/ubicacion/${l.id}`;
      const btn = open ? `Ir al Nivel ${lvNum(l)}` : `Prueba para saltar al Nivel ${lvNum(l)}`;
      return `<div class="card"><b>${esc(p.t)}</b><p class="small muted">Nivel ${lvNum(l)} · ${esc(l.title)}. ${esc(p.d)}</p><a class="btn primary" href="${href}">${btn}</a></div>`;
    }).join('')}</div>
    <div class="card"><h2>Sin pruebas, ya disponibles</h2><p class="small">El diapasón, ${isBass() ? 'el diccionario de arpegios' : 'el diccionario de acordes, improvisar sobre pistas'}, el afinador y el metrónomo están abiertos desde el primer día. ${isBass() ? 'Las líneas' : 'Los solos'} en 3D y las herramientas avanzadas del diapasón son parte del <a href="#/desbloquear">desbloqueo completo</a>.</p>
      <div class="row wrap"><a class="btn" href="#/diapason">Diapasón</a><a class="btn" href="#/acordes">${isBass() ? 'Arpegios' : 'Acordes'}</a>${isBass() ? '' : '<a class="btn" href="#/pistas">Improvisar sobre pistas</a>'}<a class="btn" href="#/mapas">Mapas para improvisar</a><a class="btn" href="#/solos">${isBass() ? 'Líneas' : 'Solos'} en 3D</a></div></div>`;
}

// ---------- Respaldo del progreso ----------
const daysSince = iso => (iso ? Math.floor((Date.parse(today()) - Date.parse(iso)) / 86400000) : Infinity);
function backupReminder() {
  const done = Object.values(progress.lessons).filter(x => x && x.passed).length + Object.values(progress.exercises).filter(x => x && x.done).length;
  if (done < 3 || daysSince(settings.lastBackup) < 30) return '';
  return `<div class="card backup-tip"><b>Respalda tu progreso</b><p class="small muted">Se guarda solo en este teléfono: si lo cambias o borras los datos del navegador, se pierde. ${settings.lastBackup ? `Último respaldo: ${esc(settings.lastBackup)}.` : 'Aún no tienes un respaldo.'}</p><button class="btn b-backup">Descargar respaldo</button></div>`;
}

function exportBackup() {
  settings.lastBackup = today(); saveSettings(); // antes de armarlo, para que el respaldo lo incluya
  const blob = new Blob([JSON.stringify(makeBackup(), null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `guitarra-respaldo-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Respaldo descargado: guárdalo fuera del teléfono (correo, Drive)');
}

async function importBackup(file) {
  let b;
  try { b = JSON.parse(await file.text()); } catch { toast('No pude leer el archivo: no es un respaldo válido'); return; }
  const err = checkBackup(b);
  if (err) { toast(err); return; }
  const m = backupSummary(b);
  const when = m.created && !isNaN(m.created) ? m.created.toLocaleDateString('es-CL') : 'fecha desconocida';
  if (!confirm(`Respaldo del ${when}: ${m.lessons} lecciones aprobadas, ${m.exercises} ejercicios, ${m.minutes} minutos y ${m.solos} tablaturas.\n\nEsto reemplaza el progreso, los ajustes y las tablaturas de este teléfono. ¿Continuar?`)) return;
  restoreBackup(b);
  location.hash = '#/aprender';
  location.reload();
}

function changeInstrument(id) {
  if (id === INSTRUMENT) return;
  settings.instrument = id; saveSettings(); setInstrument(id);
  toast(`Instrumento: ${INSTRUMENTS[id].name}`);
  route();
}

function viewLevel(id) {
  const l = findLv(id);
  if (!l || l.soon) return viewHome();
  if (!isUnlocked(l.id)) { location.hash = `#/ubicacion/${l.id}`; return; }
  view.innerHTML = `
    <a class="back" href="#/aprender">← Niveles</a>
    <h1>Nivel ${lvNum(l)} · ${esc(l.title)}</h1>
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
    <a class="back" href="#/nivel/${level.id}">← Nivel ${lvNum(level)}</a>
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
        marks: [...OPEN_MIDI.keys()].map(s => ({ s, f: 0, cls: 'note', ...noteLabel(spellPc(OPEN_MIDI[s] % 12)) })),
        onTap: (s, f) => playNote(midiAt(s, f)),
      });
      void fb;
      const b = document.createElement('button'); b.className = 'btn'; b.textContent = `▶ Escuchar de la ${NS()}ª a la 1ª`;
      b.onclick = () => OPEN_MIDI.forEach((m, k) => playNote(m, ac().currentTime + k * 0.6, 0.6));
      box.appendChild(b);
    } else if (d.type === 'chords') {
      box.innerHTML = `<div class="chord-grid">${d.ids.map(id => chordCard(id)).join('')}</div>`;
      bindChordCards(box);
    } else if (d.type === 'tab') {
      const steps = d.steps.map(p => ({ ...p, s: sOf(p) }));
      box.innerHTML = `${tabHTML(steps)}<button class="btn">▶ Escuchar</button>`;
      box.querySelector('button').onclick = () => steps.forEach((p, k) => playNote(midiAt(p.s, p.f), ac().currentTime + k * 0.5, 0.6));
    } else if (d.type === 'line') {
      const steps = d.steps.filter(p => !p.r).map(p => ({ ...p, s: sOf(p) }));
      const names = (d.chords || []).map(c => chordName(c.pc, c.type, settings.notation));
      box.innerHTML = `${d.title ? `<div class="demo-title">${esc(d.title)} · ${d.bpm || 80} BPM</div>` : ''}${names.length ? `<div class="prog">${names.map(n => `<div class="pc"><b>${esc(n)}</b></div>`).join('')}</div>` : ''}${tabHTML(steps)}<button class="btn b-play">▶ Escuchar</button>`;
      $('.b-play', box).onclick = () => playLine(d, box);
    } else if (d.type === 'arp') {
      const at = ARP_TYPES[d.chord];
      const s0 = NS() - d.c;
      const rootMidi = midiAt(s0, d.f);
      const pos = arpPositions(d.root, d.chord, d.f - 2, d.f + 4).filter(p => p.s >= s0 || p.f >= d.f);
      const name = `${nn(spellPc(d.root, [1, 3, 6, 8, 10].includes(d.root) ? 'flat' : 'sharp'))}${at.suf}`;
      box.innerHTML = `<div class="demo-title">Arpegio de ${esc(name)} · raíz en la ${STRING_LABEL[s0]} cuerda, traste ${d.f}</div><div class="fbw"></div><button class="btn b-play">▶ Escuchar subiendo</button>`;
      const fb = mountFretboard($('.fbw', box), {
        frets: settings.frets, hand: settings.hand, range: [Math.max(1, d.f - 2), d.f + 4], onTap: (s2, f) => playNote(midiAt(s2, f)),
        marks: pos.map(p => ({ s: p.s, f: p.f, cls: p.root ? 'root' : 'target', label: p.fn })),
      });
      fb.scrollToFret(d.f + 1);
      $('.b-play', box).onclick = () => { const t0 = ac().currentTime + 0.05; arpMidis(rootMidi, d.chord).forEach((m, k) => playNote(m, t0 + k * 0.4, 0.7, 0.5)); };
    } else if (d.type === 'bassOctaves') {
      const pairs = [[[4, 3], [2, 5]], [[3, 3], [1, 5]], [[4, 8], [2, 10]]];
      const marks = pairs.flatMap(([a, b], k) => [a, b].map(([c, f]) => { const s2 = NS() - c; return { s: s2, f, cls: k === 0 ? 'root' : k === 1 ? 'note' : 'cmp', ...noteLabel(spellPc(mod(midiAt(s2, f), 12))) }; }));
      mountFretboard(box, { frets: Math.min(12, settings.frets), hand: settings.hand, marks, onTap: (s2, f) => playNote(midiAt(s2, f)) });
      const p = document.createElement('p'); p.className = 'muted small'; p.textContent = 'Cada color es un par de octavas: Sol (4ª/2ª), Do (3ª/1ª) y Do (4ª/2ª). La octava está dos cuerdas más arriba y dos trastes más adelante.';
      box.appendChild(p);
    } else if (d.type === 'naturals') {
      const ds = d.c != null ? NS() - d.c : d.s;
      const marks = [];
      for (let f = 0; f <= 12; f++) { const n = spellPc(mod(midiAt(ds, f), 12)); if (n.acc === 0) marks.push({ s: ds, f, cls: f % 12 === 0 ? 'root' : 'note', ...noteLabel(n) }); }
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
    } else if (d.type === 'caged') {
      cl.push(cagedDemo(box, d));
    } else if (d.type === 'specs') {
      box.innerHTML = `<div class="voicings">${d.chords.map(c => { const v = chordSpec(c.pc, c.type, c.prefer || 'auto'); return voicingCard(v, chordName(c.pc, c.type, settings.notation), v.kind); }).join('')}</div>`;
      bindVoicingCards(box);
    } else if (d.type === 'scalepos') {
      const sc = SCALES[d.scaleId];
      const pos = scalePosition(d.tonicPc, sc.intervals, d.start, 2);
      const tonic = bestTonic(d.tonicPc, sc);
      const r = resolveSelection({ by: 'nota', tonicPc: d.tonicPc, scaleId: d.scaleId });
      box.innerHTML = `<div class="demo-title">${esc(nn(tonic))} ${esc(sc.name.toLowerCase())} · desde el traste ${d.start}</div><div class="fbw"></div><button class="btn b-play">▶ Escuchar subiendo y bajando</button>`;
      const fb = mountFretboard($('.fbw', box), {
        frets: settings.frets, hand: settings.hand, range: [d.start - 1, d.start + 3], onTap: (s2, f) => playNote(midiAt(s2, f)),
        marks: pos.map(p2 => ({ s: p2.s, f: p2.f, cls: mod(p2.midi, 12) === d.tonicPc ? 'root' : 'note', ...noteLabel(spellAt2(p2.s, p2.f, r)) })),
      });
      fb.scrollToFret(d.start + 1);
      $('.b-play', box).onclick = () => { const ms = pos.map(x => x.midi); const all = [...ms, ...ms.slice(0, -1).reverse()]; const t0 = ac().currentTime + 0.05; all.forEach((m, k) => playNote(m, t0 + k * 0.28, 0.55, 0.45)); };
    } else if (d.type === 'progression') {
      const chords = d.degrees.map(k => diatonicChord(d.key, k, settings.notation));
      box.innerHTML = `<div class="prog">${chords.map((c, k) => `<div class="pc" data-k="${k}"><b>${esc(c.name)}</b><small>${esc(c.deg)}</small></div>`).join('')}</div><button class="btn b-play">▶ Escuchar</button>`;
      $('.b-play', box).onclick = () => playProgression(chords, box);
    } else if (d.type === 'link') {
      box.innerHTML = `<a class="btn" href="${d.href}">${esc(d.text)}</a>`;
    }
  });
  return () => cl.forEach(c => c && c());
}

const sOf = p => (p.c != null ? NS() - p.c : p.s); // cuerda por número (c, desde la 1ª) o por índice (s)

// Línea con ritmo: toca los pasos con su duración (pulsos) y, si hay, el acorde de cada compás.
function playLine(d, box) {
  const spb = 60 / (d.bpm || 80);
  const t0 = ac().currentTime + 0.08;
  let t = 0;
  d.steps.forEach(p => { if (!p.r) playNote(midiAt(sOf(p), p.f), t0 + t * spb, 0.7, Math.max(0.15, p.d * spb * 0.95)); t += p.d; });
  (d.chords || []).forEach((c, k) => playChord(chordPlayMidis(c.pc, c.type), t0 + k * 4 * spb, 'down', 0.16));
  if (box) { const b = box.querySelector('.b-play'); b.disabled = true; setTimeout(() => { b.disabled = false; }, t * spb * 1000 + 300); }
}

const spellAt2 = (s, f, r) => { const pc = mod(midiAt(s, f), 12); const i = r.pcs.indexOf(pc); return i >= 0 ? r.notes[i] : spellPc(pc); };

// Notas para sonar un acorde por tipo (incluye disminuido, que no está en el diccionario).
function chordPlayMidis(pc, type) {
  if (CHORD_TYPES[type]) return specMidis(chordSpec(pc, type));
  const root = 48 + mod(pc - 0, 12);
  return [root - 12, root, root + 3, root + 6];
}
function playProgression(chords, box, dur = 1.1) {
  const t0 = ac().currentTime + 0.05;
  chords.forEach((c, k) => {
    playChord(chordPlayMidis(c.pc, c.type), t0 + k * dur, 'down', 0.32);
    if (box) setTimeout(() => $$('.pc', box).forEach((x, j) => x.classList.toggle('on', j === k)), k * dur * 1000);
  });
  if (box) setTimeout(() => $$('.pc', box).forEach(x => x.classList.remove('on')), chords.length * dur * 1000);
}

// Tarjeta de digitación (abierta, cejilla o CAGED).
function voicingCard(v, name, sub = '') {
  return `<div class="chord-card" data-frets="${v.frets.join(',')}">${chordSVG({ ...v, name }, settings.hand)}<div class="cname">${esc(name)}${sub ? `<small>${esc(sub)}</small>` : ''}</div>
    <div class="row"><button class="btn sm b-strum">Rasgueo</button><button class="btn sm b-arp">Arpegio</button></div></div>`;
}
function bindVoicingCards(root) {
  root.querySelectorAll('.chord-card[data-frets]').forEach(card => {
    const ms = specMidis({ frets: card.dataset.frets.split(',').map(Number) });
    card.querySelector('.b-strum').onclick = () => playChord(ms, 0, 'down', 0.4);
    card.querySelector('.b-arp').onclick = () => ms.forEach((m, k) => playNote(m, ac().currentTime + k * 0.25, 0.5));
  });
}

// Demostración CAGED: las cinco formas de un acorde en el diapasón.
function cagedDemo(box, d) {
  let which = d.pick ? 'C' : 'all';
  const sel = { by: 'nota', tonicPc: d.root, scaleId: d.quality === 'menor' ? 'pent_menor' : 'pent_mayor' };
  const r = resolveSelection(sel);
  const name = chordName(d.root, d.quality, settings.notation);
  box.innerHTML = `<div class="demo-title">${esc(name)} en las cinco formas</div>
    <div class="seg cgs">${[...(d.pick ? [] : ['all']), ...CAGED, ...(d.pick ? ['all'] : [])].map(c => `<button class="cgb ${c === which ? 'on' : ''}" data-c="${c}">${c === 'all' ? 'Todas' : `Forma ${c}`}</button>`).join('')}</div>
    <div class="fbw"></div><div class="cg-info muted small"></div><div class="voicings cg-diag"></div>`;
  const fb = mountFretboard($('.fbw', box), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  function draw() {
    const layer = cagedLayer(d.root, d.quality, which, settings.frets);
    const marks = [];
    layer.pos.forEach((L, key) => {
      const [s, f] = key.split(':').map(Number);
      const pc = mod(midiAt(s, f), 12);
      marks.push({ s, f, cls: `cg-${L}${pc === d.root ? ' cg-root' : ''}`, ...noteLabel(spellAt2(s, f, r)) });
    });
    let extraMarks = [];
    const info = $('.cg-info', box), diag = $('.cg-diag', box);
    if (which !== 'all') {
      const sh = cagedShape(d.root, which, d.quality, 99);
      let fr = sh.frets;
      if (Math.max(...fr) > settings.frets) fr = fr.map(f => (f < 0 ? -1 : f - 12));
      diag.innerHTML = voicingCard({ frets: fr, fingers: null }, `${name} · forma ${which}`);
      bindVoicingCards(diag);
      const k = cagedBoxFor(which, d.quality);
      if (d.withBox) {
        const used = layer.bands[0];
        const boxRoot = d.quality === 'menor' ? d.root : mod(d.root - 3, 12);
        let b = pentBox(boxRoot, k, 24) || [];
        if (used && b.length && Math.min(...b.map(p => p.f)) - used.from > 6) b = b.map(p => ({ ...p, f: p.f - 12 }));
        if (used && b.length && used.from - Math.min(...b.map(p => p.f)) > 6) b = b.map(p => ({ ...p, f: p.f + 12 }));
        const taken = new Set(marks.map(m => `${m.s}:${m.f}`));
        extraMarks = b.filter(p => p.f >= 0 && p.f <= settings.frets && !taken.has(`${p.s}:${p.f}`)).map(p => ({ s: p.s, f: p.f, cls: 'note', ...noteLabel(spellAt2(p.s, p.f, r)) }));
        info.textContent = `Forma ${which}${d.quality === 'menor' ? ' (versión menor)' : ''} = forma ${k + 1} de la pentatónica. En color, las notas del acorde; en azul, el resto de la escala.`;
      } else info.textContent = `Forma ${which}${d.quality === 'menor' ? ' (versión menor)' : ''}: figura del acorde abierto de ${({ C: 'Do', A: 'La', G: 'Sol', E: 'Mi', D: 'Re' })[which]} (${which}) trasladada. El círculo con borde blanco es la raíz de ${name}.`;
      if (layer.bands[0]) fb.scrollToFret(layer.bands[0].from + 1);
    } else { diag.innerHTML = ''; info.textContent = 'Cada color es una forma. El círculo con borde blanco es la raíz.'; }
    fb.update({ bands: layer.bands, marks: [...extraMarks, ...marks] });
  }
  $('.cgs', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; which = b.dataset.c; $$('.cgs button', box).forEach(x => x.classList.toggle('on', x === b)); draw(); };
  draw();
  return () => {};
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
    let base = (isBass() ? 28 : 40) + mod(r.pcs[0] - 4, 12);
    if (!isBass() && base < 45) base += 12;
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
    <a class="back" href="#/nivel/${level.id}">← Nivel ${lvNum(level)}</a>
    <h1>${esc(exercise.title)}</h1>
    <p class="lead">${esc(exercise.desc)}</p>
    ${exerciseDone(exercise.id) ? `<div class="tag ok">Completado${progress.exercises[exercise.id]?.best != null ? ` · mejor resultado: ${progress.exercises[exercise.id].best}` : ''}</div>` : ''}
    <div class="ex"></div>`;
  return runExercise($('.ex', view), exercise);
}

function viewPlacement(id) {
  const l = findLv(id);
  if (!l || l.soon) return viewHome();
  if (isUnlocked(l.id)) { location.hash = `#/nivel/${l.id}`; return; }
  const prev = prevLv(l);
  const qs = shuffle(prev.lessons.flatMap(x => x.quiz)).slice(0, 8);
  view.innerHTML = `
    <a class="back" href="#/aprender">← Niveles</a>
    <h1>Prueba de ubicación · Nivel ${lvNum(l)}</h1>
    <p class="lead">Para saltar al Nivel ${lvNum(l)} responde preguntas del Nivel ${lvNum(prev)} (${esc(prev.title)}). Necesitas 80 %.</p>
    <div class="quiz card"></div>
    <a class="btn" href="#/nivel/${prev.id}">Prefiero hacer el Nivel ${lvNum(prev)}</a>`;
  runQuiz($('.quiz', view), qs, score => {
    if (score >= 0.8) { unlock(l.id); toast(`Nivel ${lvNum(l)} desbloqueado`); setTimeout(() => { location.hash = `#/nivel/${l.id}`; }, 1200); }
  });
}

// Forma de pentatónica (0..4) que corresponde a una forma CAGED, numerada desde la menor.
const CAGED_TO_BOX_MINOR = { E: 0, D: 1, C: 2, A: 3, G: 4 };
const cagedBoxFor = (L, q) => (q === 'menor' ? CAGED_TO_BOX_MINOR[L] : CAGED_TO_BOX[L]);

// ---------- Pantalla: Diapasón ----------
const fbState = {
  by: 'nota', tonicPc: 9, scaleId: 'pent_menor', modeIdx: 1, form: null, display: 'notas',
  cmpOn: false, cmp: { by: 'modo', tonicPc: 2, scaleId: 'menor', modeIdx: 1 }, caged: null,
  hl: [], // grados resaltados (índices de la escala)
  cz: { kind: 'completo', key: null, note: null }, // acordes de la zona CAGED
  arp: { sev: false, i: null }, // bajo: arpegio de la tonalidad elegido
};

const TONIC_BTNS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(pc => {
  const a = spellPc(pc, 'sharp'), b = spellPc(pc, 'flat');
  const lab = x => (settings.notation === 'americana' ? letter(x) : latin(x));
  return { pc, label: a.acc ? `${lab(a)}/${lab(b)}` : lab(a) };
});

function selControls(sel, prefix) {
  const scaleOpts = Object.values(SCALES).map(s => `<option value="${s.id}" ${sel.scaleId === s.id ? 'selected' : ''}>${s.name}</option>`).join('');
  return `
    <div class="seg ${prefix}-by"><button data-by="nota" class="${sel.by === 'nota' ? 'on' : ''}">Por nota</button><button data-by="modo" class="${sel.by === 'modo' ? 'on' : ''}">Por modo y nota${isPro() ? '' : ' 🔒'}</button></div>
    <div class="tonics ${prefix}-ton">${TONIC_BTNS.map(t => `<button data-pc="${t.pc}" class="${sel.tonicPc === t.pc ? 'on' : ''}">${t.label}</button>`).join('')}</div>
    ${sel.by === 'nota'
      ? `<label class="fld">Escala <select class="${prefix}-scale">${scaleOpts}</select></label>`
      : `<div class="seg wrap ${prefix}-mode">${MODES.map(m => `<button data-m="${m.i}" class="${sel.modeIdx === m.i ? 'on' : ''}">${m.name}</button>`).join('')}</div>`}`;
}

function bindSel(root, sel, prefix, redraw) {
  root.querySelector(`.${prefix}-by`).onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.by === 'modo' && !isPro()) { location.hash = '#/desbloquear'; return; } sel.by = b.dataset.by; redraw(true); };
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
    <div class="card cz"></div>
    <div class="card info"></div>
    <div class="fbx" hidden></div>`;
  const controls = $('.controls', view), info = $('.info', view), czBox = $('.cz', view), fbx = $('.fbx', view);
  let czList = [], czCtx = null, progTimers = [];
  const fb = mountFretboard($('.fb-host', view), {
    frets: settings.frets, hand: settings.hand, marks: [],
    onTap: (s, f) => {
      playNote(midiAt(s, f));
      if (czCtx) { fbState.cz.note = { s, f }; fbState.cz.key = null; draw(false, true); }
    },
  });
  let droneTimer = null;
  const stopProg = () => { progTimers.forEach(clearTimeout); progTimers = []; };
  const stopDrone = () => { clearInterval(droneTimer); droneTimer = null; stopProg(); };

  function draw(rebuild = false, keepScroll = false) {
    if (!isPro()) {
      fbState.by = 'nota'; fbState.cmpOn = false; fbState.arp.i = null; fbState.cz.key = null; fbState.cz.note = null;
      if (fbState.caged && fbState.caged !== FREE_CAGED) fbState.caged = null;
    }
    if (rebuild || !controls.innerHTML) buildControls();
    const r = resolveSelection(fbState);
    const isPent = r.boxRootPc != null;
    if (!isPent || isBass()) fbState.form = null;
    if (isBass()) fbState.caged = null;
    const cmp = fbState.cmpOn ? resolveSelection(fbState.cmp) : null;
    const q = scaleQuality(r);
    if (!q) fbState.caged = null;
    const caged = fbState.caged ? { rootPc: r.pcs[0], quality: q, which: fbState.caged } : null;
    const layer = caged ? cagedLayer(caged.rootPc, q, caged.which, settings.frets) : null;
    fbState.hl = fbState.hl.filter(i => i < r.notes.length);
    const hl = new Set(fbState.hl);
    let marks = scaleMarks(r, { display: fbState.display, form: fbState.form, cmp, caged });
    // Notas resaltadas: se marcan en su zona (forma o CAGED) y el resto queda tenue.
    const found = new Map();
    if (hl.size) {
      marks = marks.map(m => {
        const i = r.pcs.indexOf(mod(midiAt(m.s, m.f), 12));
        const inZone = !/\bdim\b/.test(m.cls);
        if (i >= 0 && hl.has(i) && inZone) {
          if (!found.has(i)) found.set(i, []);
          found.get(i).push(m);
          return { ...m, cls: `${m.cls} hl hl-${i}` };
        }
        return { ...m, cls: /\bdim\b/.test(m.cls) ? m.cls : `${m.cls} dim` };
      });
    }
    // Acordes que caben en la forma CAGED elegida.
    czCtx = null; czList = [];
    if (isPro() && layer && fbState.caged !== 'all' && layer.bands.length) {
      const full = r.notes.length === 7 ? r : resolveSelection({ by: 'nota', tonicPc: fbState.tonicPc, scaleId: fbState.scaleId === 'pent_mayor' ? 'mayor' : 'menor' });
      const chords = diatonicSet(full, settings.notation);
      const seen = new Set();
      for (const b of layer.bands) {
        for (const v of voicingsIn(chords, fbState.cz.kind, b.from - 1, b.to + 1, settings.frets)) {
          const key = v.frets.join(',');
          if (seen.has(key)) continue;
          seen.add(key); v.key = key; czList.push(v);
        }
      }
      czCtx = { r, full, chords };
    }
    const nt = fbState.cz.note;
    const czShown = nt ? czList.filter(v => v.positions.some(p => p.s === nt.s && p.f === nt.f)) : czList;
    const selV = czList.find(v => v.key === fbState.cz.key);
    if (selV) {
      const pos = new Map(selV.positions.map(p => [`${p.s}:${p.f}`, p]));
      marks = marks.filter(m => !pos.has(`${m.s}:${m.f}`)).map(m => ({ ...m, cls: /\bdim\b/.test(m.cls) ? m.cls : `${m.cls} dim`, ring: false }));
      selV.positions.forEach(p => marks.push({ s: p.s, f: p.f, label: p.fn, cls: p.fn === 'R' ? 'root' : 'target' }));
    } else if (nt && czCtx) marks = marks.map(m => (m.s === nt.s && m.f === nt.f ? { ...m, ring: true, ringCls: 'cg-C' } : m));
    let arpScroll = null;
    if (isBass()) {
      const full = r.notes.length === 7 ? r : resolveSelection({ by: 'nota', tonicPc: fbState.tonicPc, scaleId: fbState.scaleId === 'pent_mayor' ? 'mayor' : 'menor' });
      const chords = r.notes.length === 7 || ['pent_menor', 'pent_mayor', 'blues'].includes(fbState.scaleId) ? diatonicSet(full, settings.notation) : [];
      const ch = chords[fbState.arp.i];
      if (ch) {
        const tones = fbState.arp.sev ? ch.seventh : ch.triad;
        const fnOf = new Map(tones.map(t => [t.pc, t.fn]));
        marks = marks.map(m => ({ ...m, cls: /\bdim\b/.test(m.cls) ? m.cls : `${m.cls} dim`, ring: false }));
        for (let st = 0; st < NS(); st++) for (let f = 0; f <= settings.frets; f++) {
          const fn = fnOf.get(mod(midiAt(st, f), 12));
          if (fn) { marks = marks.filter(m => !(m.s === st && m.f === f)); marks.push({ s: st, f, label: fn, cls: fn === 'R' ? 'root' : 'target' }); }
        }
        // Primera raíz desde el traste 1 en la cuerda Mi o La, para ubicar el arpegio.
        const eS = Math.max(0, OPEN_MIDI.findIndex(m => m % 12 === 4));
        const fr = [eS, eS + 1].map(st => mod(ch.rootPc - OPEN_MIDI[st], 12) || 12);
        arpScroll = Math.min(...fr);
      }
      renderArp(chords, full, ch);
    } else renderCZ(czShown, selV);
    fb.update({ frets: settings.frets, hand: settings.hand, bands: layer ? layer.bands : null, marks });
    if (arpScroll != null && !keepScroll) fb.scrollToFret(arpScroll + 1);
    if (!keepScroll) {
      if (layer && fbState.caged !== 'all' && layer.bands[0]) fb.scrollToFret(layer.bands[0].from + 1);
      if (fbState.form != null) { const b = pentBox(r.boxRootPc, fbState.form, settings.frets); if (b) fb.scrollToFret(b[0].f + 1); }
    }
    const rows = r.notes.map((n, i) => `<button class="pill ${i ? '' : 'root'} ${hl.has(i) ? `on hl-${i}` : ''}" data-i="${i}" aria-pressed="${hl.has(i)}"><b>${esc(nn(n))}</b><small>${r.degrees[i]}</small></button>`).join('');
    const degMidi = i => (isBass() ? 28 : 52) + mod(r.pcs[0] - 4, 12) + r.scale.intervals[i];
    let hlInfo = '';
    if (hl.size) {
      const zone = fbState.form != null ? ` en la forma ${fbState.form + 1}` : fbState.caged && fbState.caged !== 'all' ? ` en la forma ${fbState.caged}` : ' en el mástil';
      hlInfo = [...hl].sort((a, b) => a - b).map(i => {
        const ps = found.get(i) || [];
        const bySt = [...OPEN_MIDI.keys()].map(st => { const fs = ps.filter(m => m.s === st).map(m => (m.f === 0 ? 'al aire' : m.f)); return fs.length ? `${STRING_LABEL[st]}: ${fs.join(', ')}` : null; }).filter(Boolean);
        return `<li><span class="sw hl-${i}"></span><b>${esc(nn(r.notes[i]))}</b> (${r.degrees[i]}): ${ps.length} posiciones${zone}<br><small class="muted">${bySt.join(' · ')}</small></li>`;
      }).join('');
      hlInfo = `<ul class="hl-list">${hlInfo}</ul>`;
    }
    const hlBtns = `<div class="row wrap hl-btns"><span class="small muted">Toca una nota para resaltarla.</span><button class="btn sm b-chord">Acorde (1-3-5)</button><button class="btn sm b-clear" ${hl.size ? '' : 'disabled'}>Limpiar</button></div>`;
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
    if (caged) {
      const acc = `${nn(r.tonic)}${q === 'menor' ? ' menor' : ' mayor'}`;
      extra += `<p>Formas CAGED del acorde de <b>${esc(acc)}</b>. El anillo de color marca las notas de ese acorde.</p>
        <p class="small muted">La franja "Forma ${fbState.caged === 'all' ? 'C, A, G, E o D' : esc(fbState.caged)}" indica la <b>figura</b> que usa la mano: ${fbState.caged === 'all' ? 'la del acorde abierto de Do (C), La (A), Sol (G), Mi (E) o Re (D)' : `la del acorde abierto de ${({ C: 'Do (C)', A: 'La (A)', G: 'Sol (G)', E: 'Mi (E)', D: 'Re (D)' })[fbState.caged]}`}, trasladada por el mástil${q === 'menor' ? ' en su versión menor' : ''}. No es el nombre del acorde que suena.</p>`;
      if (fbState.caged !== 'all' && r.boxRootPc != null) {
        const k = cagedBoxFor(fbState.caged, q);
        extra += `<p>La forma ${esc(fbState.caged)}${q === 'menor' ? ' (versión menor)' : ''} coincide con la <b>forma ${k + 1}</b> de la pentatónica.</p>`;
      }
    }
    info.innerHTML = `<div class="info-title">${esc(titleOf(r))}${fbState.form != null ? ` · forma ${fbState.form + 1}` : ''}</div><div class="pills">${rows}</div>${hlBtns}${hlInfo}${extra}`;
    info.querySelector('.pills').onclick = e => {
      const b = e.target.closest('.pill'); if (!b) return;
      const i = Number(b.dataset.i);
      if (fbState.hl.includes(i)) fbState.hl = fbState.hl.filter(x => x !== i);
      else { fbState.hl.push(i); playNote(degMidi(i), 0, 0.6); }
      draw(false, true);
    };
    info.querySelector('.b-chord').onclick = () => {
      const pick = n => { const c = r.degrees.map((d, i) => ({ d, i })).filter(x => x.d.replace(/[♯♭]/g, '') === String(n)); return (c.find(x => x.d === String(n)) || c[0])?.i; };
      fbState.hl = [pick(1), pick(3), pick(5)].filter(i => i != null);
      playChord(fbState.hl.map(degMidi), 0, 'down', 0.3, 0.18);
      draw(false, true);
    };
    info.querySelector('.b-clear').onclick = () => { fbState.hl = []; draw(false, true); };
    if (droneTimer) { stopDrone(); startDrone(); }
    drawBar(r);
  }

  // Pantalla completa con el teléfono en horizontal: solo el diapasón y botones flotantes
  // que abren los controles como panel inferior.
  const SHORT = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
  function setPanel(p) {
    if (p) document.body.dataset.fbp = p; else delete document.body.dataset.fbp;
    fbx.querySelectorAll('button[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === p));
    const x = fbx.querySelector('.fbx-x'); if (x) x.hidden = !p;
    if (p) requestAnimationFrame(fitPanel);
  }
  // El panel ocupa solo el espacio bajo el diapasón (mínimo 130 px si el mástil está acercado).
  function fitPanel() {
    const svg = view.querySelector('.fb-scroll svg'); if (!svg) return;
    const free = window.innerHeight - fbx.offsetHeight - svg.getBoundingClientRect().bottom - 4;
    document.body.style.setProperty('--fbp-max', `${Math.max(130, free)}px`);
  }
  function drawBar(r) {
    const cur = document.body.dataset.fbp || null;
    const btns = [['nota', `🎵 ${titleOf(r)}`]];
    if (!isBass()) btns.push(['caged', `CAGED${fbState.caged ? `: ${fbState.caged === 'all' ? 'todas' : fbState.caged}` : ''}`]);
    btns.push(['acordes', isBass() ? 'Arpegios' : 'Acordes'], ['notas', `Notas${fbState.hl.length ? ` (${fbState.hl.length})` : ''}`]);
    fbx.innerHTML = btns.map(([p, t]) => `<button class="btn sm ${cur === p ? 'on' : ''}" data-p="${p}">${esc(t)}</button>`).join('') + `<button class="btn sm fbx-x" ${cur ? '' : 'hidden'} aria-label="Cerrar panel">✕</button>`;
  }
  $('.fb-host', view).addEventListener('click', e => { if (e.target.closest('.fb-zoom') && document.body.dataset.fbp) requestAnimationFrame(fitPanel); });
  fbx.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('fbx-x')) return setPanel(null);
    const p = b.dataset.p;
    setPanel(document.body.dataset.fbp === p ? null : p);
    const panel = { nota: controls, caged: controls, acordes: czBox, notas: info }[p];
    if (panel) panel.scrollTop = 0;
  });
  function applyFull() {
    const on = SHORT.matches;
    document.body.classList.toggle('fb-full', on);
    fbx.hidden = !on;
    if (!on) setPanel(null);
  }
  SHORT.addEventListener('change', applyFull);

  function buildControls() {
    const r = resolveSelection(fbState);
    const isPent = r.boxRootPc != null;
    const adv = !!settings.fbAdv || !!fbState.caged || fbState.display === 'grados';
    controls.innerHTML = `
      ${selControls(fbState, 'a')}
      ${isPent && !isBass() ? `<div class="seg forms"><button data-k="" class="${fbState.form == null ? 'on' : ''}">Todas</button>${[0, 1, 2, 3, 4].map(k => `<button data-k="${k}" class="${fbState.form === k ? 'on' : ''}">Forma ${k + 1}</button>`).join('')}</div>` : ''}
      <button class="btn sm adv-tg">${adv ? 'Menos opciones ▴' : 'Más opciones: grados, mover y CAGED ▾'}</button>
      <div class="row wrap adv-only">
        <div class="seg disp"><button data-d="notas" class="${fbState.display === 'notas' ? 'on' : ''}">Notas</button><button data-d="grados" class="${fbState.display === 'grados' ? 'on' : ''}">Grados</button></div>
        <div class="seg"><button class="b-dn" title="Bajar un semitono">◀ Mover</button><button class="b-up" title="Subir un semitono">Mover ▶</button></div>
      </div>
      ${isBass() ? '' : `<div class="row wrap cg-row adv-only"><span class="small muted">CAGED</span>
        <div class="seg cgs">${(isPro() ? ['', 'all', ...CAGED] : ['', FREE_CAGED, 'lock']).map(c => c === 'lock' ? '<button class="cgb" data-c="lock">C · A · G · D · Todas 🔒</button>' : `<button class="cgb ${(fbState.caged || '') === c ? 'on' : ''}" data-c="${c}" ${scaleQuality(r) ? '' : 'disabled'}>${c === '' ? 'No' : c === 'all' ? 'Todas' : c}${!isPro() && c && c !== FREE_CAGED ? ' 🔒' : ''}</button>`).join('')}</div>
      </div>`}
      <div class="row wrap">
        <button class="btn b-play">▶ Escala</button>
        <button class="btn b-drone" data-pedal="toggle">${droneTimer ? '■ Detener pista' : '▶ Pista de acompañamiento'}</button>
        ${isPro() ? `<label class="chk"><input type="checkbox" class="c-cmp" ${fbState.cmpOn ? 'checked' : ''}> Comparar con otra escala</label>` : '<a class="btn" href="#/desbloquear">Comparar con otra escala 🔒</a>'}
      </div>
      <div class="cmp-box" ${fbState.cmpOn ? '' : 'hidden'}>${selControls(fbState.cmp, 'b')}</div>`;
    bindSel(controls, fbState, 'a', draw);
    if (fbState.cmpOn) bindSel(controls, fbState.cmp, 'b', draw);
    controls.querySelector('.forms')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fbState.form = b.dataset.k === '' ? null : Number(b.dataset.k); draw(true); });
    controls.classList.toggle('adv', adv);
    controls.querySelector('.adv-tg').onclick = () => { settings.fbAdv = !adv; if (!settings.fbAdv) { fbState.caged = null; fbState.display = 'notas'; } saveSettings(); buildControls(); draw(true); };
    controls.querySelector('.cgs')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (!isPro() && b.dataset.c && b.dataset.c !== FREE_CAGED) { location.hash = '#/desbloquear'; return; } fbState.caged = b.dataset.c || null; fbState.cz.note = null; fbState.cz.key = null; if (document.body.dataset.fbp === 'caged') setPanel(null); draw(true); });
    controls.querySelector('.disp').onclick = e => { const b = e.target.closest('button'); if (!b) return; fbState.display = b.dataset.d; draw(true); };
    controls.querySelector('.b-dn').onclick = () => { fbState.tonicPc = mod(fbState.tonicPc - 1, 12); draw(true); toast(`Ahora: ${titleOf(resolveSelection(fbState))}`); };
    controls.querySelector('.b-up').onclick = () => { fbState.tonicPc = mod(fbState.tonicPc + 1, 12); draw(true); toast(`Ahora: ${titleOf(resolveSelection(fbState))}`); };
    controls.querySelector('.b-play').onclick = () => playScale(resolveSelection(fbState), fbState.form);
    controls.querySelector('.b-drone').onclick = e => {
      if (droneTimer) { stopDrone(); e.target.textContent = '▶ Pista de acompañamiento'; }
      else { startDrone(); e.target.textContent = '■ Detener pista'; }
    };
    controls.querySelector('.c-cmp')?.addEventListener('change', e => { fbState.cmpOn = e.target.checked; draw(true); });
  }
  // Bajo: arpegios de los acordes de la tonalidad sobre todo el mástil.
  function renderArp(chords, full, ch) {
    if (!isPro()) { czBox.innerHTML = `<div class="info-title">Arpegios de la tonalidad</div>${lockedHTML('Ver los arpegios de cada acorde sobre el mástil', true)}`; return; }
    if (!chords.length) { czBox.innerHTML = '<div class="info-title">Arpegios de la tonalidad</div><p class="small muted">Elige una escala mayor, menor, pentatónica o un modo para ver los arpegios de sus acordes.</p>'; return; }
    const sev = fbState.arp.sev;
    const lab = c => (sev ? `${c.sevNumeral} · ${c.sevName}` : `${c.numeral} · ${c.name}`);
    const PROGS = [[0, 3, 4, 0], [5, 3, 0, 4], [1, 4, 0], [0, 5, 3, 4]];
    czBox.innerHTML = `
      <div class="info-title">Arpegios de ${esc(titleOf(full))}</div>
      <div class="seg cz-kind"><button data-k="0" class="${sev ? '' : 'on'}">Tríadas (R-3-5)</button><button data-k="1" class="${sev ? 'on' : ''}">Con 7ª (R-3-5-7)</button></div>
      <div class="row wrap cz-prog"><span class="small muted">Progresiones:</span>${PROGS.map((p, j) => `<button class="btn sm" data-p="${j}">▶ ${esc(p.map(i => (sev ? chords[i].sevNumeral : chords[i].numeral)).join('–'))}</button>`).join('')}</div>
      <p class="small muted">Toca un acorde para ver su arpegio en todo el mástil: R = raíz, 3 = tercera, 5 = quinta, 7 = séptima.</p>
      <div class="row wrap cz-list">${chords.map(c => `<button class="btn sm cz-a ${ch && ch.i === c.i ? 'on' : ''}" data-i="${c.i}">${esc(lab(c))}</button>`).join('')}</div>
      ${ch ? `<p class="small">${esc(lab(ch))}: ${(sev ? ch.seventh : ch.triad).map(t => `<b>${esc(t.fn)}</b>`).join(' · ')} <button class="btn sm cz-play">▶ Escuchar arpegio</button></p>` : ''}`;
    const rootMidi = c => 28 + mod(c.rootPc - 4, 12);
    const arpOf = c => { const tones = sev ? c.seventh : c.triad; const r0 = rootMidi(c); return [...tones.map(t => r0 + mod(t.pc - c.rootPc, 12)), r0 + 12]; };
    const playArp = (c, t0 = ac().currentTime + 0.05) => arpOf(c).forEach((m, k) => playNote(m, t0 + k * 0.3, 0.7, 0.4));
    $('.cz-kind', czBox).onclick = e => { const b = e.target.closest('button'); if (!b) return; fbState.arp.sev = b.dataset.k === '1'; draw(false, true); };
    $('.cz-list', czBox).onclick = e => {
      const b = e.target.closest('.cz-a'); if (!b) return;
      stopProg();
      const i = Number(b.dataset.i);
      fbState.arp.i = fbState.arp.i === i ? null : i;
      if (fbState.arp.i != null) playArp(chords[i]);
      draw();
    };
    $('.cz-play', czBox)?.addEventListener('click', () => playArp(ch));
    $('.cz-prog', czBox).onclick = e => {
      const b = e.target.closest('button[data-p]'); if (!b) return;
      stopProg();
      PROGS[Number(b.dataset.p)].forEach((i, j) => progTimers.push(setTimeout(() => { fbState.arp.i = i; playArp(chords[i]); draw(); }, j * 1800)));
    };
  }

  function renderCZ(list, selV) {
    if (!isPro()) {
      czBox.innerHTML = `<div class="info-title">Acordes en la forma</div>${lockedHTML('Ver los acordes de la tonalidad que caben en cada forma CAGED', true)}${fbState.caged ? '' : `<p class="small muted">Gratis: activa la forma ${FREE_CAGED} en CAGED para verla completa en el mástil.</p>`}`;
      return;
    }
    if (!czCtx) {
      czBox.innerHTML = `<div class="info-title">Acordes en la forma</div><p class="small muted">${scaleQuality(resolveSelection(fbState)) ? 'Elige una forma CAGED (C, A, G, E o D) para ver los acordes de la tonalidad que caben en ella.' : 'Esta escala no tiene formas CAGED.'}</p>`;
      return;
    }
    const { r, full, chords } = czCtx;
    const sev = fbState.cz.kind === 'septima';
    const nt = fbState.cz.note;
    const kinds = [['completo', 'Completos'], ['triada', 'Tríadas'], ['septima', 'Con 7ª']];
    const PROGS = [[0, 3, 4, 0], [5, 3, 0, 4], [1, 4, 0], [0, 5, 3, 4]];
    const progLab = pr => pr.map(i => (sev ? chords[i].sevNumeral : chords[i].numeral)).join('–');
    const groups = chords.map(c => ({ c, vs: list.filter(v => v.chord.i === c.i) })).filter(g => g.vs.length);
    const ntName = nt ? `${nn(spellAt2(nt.s, nt.f, full))}, ${STRING_LABEL[nt.s]} cuerda, ${nt.f ? `traste ${nt.f}` : 'al aire'}` : '';
    czBox.innerHTML = `
      <div class="info-title">Acordes en la forma ${esc(fbState.caged)} · ${esc(titleOf(full))}</div>
      ${full !== r ? `<p class="small muted">La pentatónica es parte de ${esc(titleOf(full))}; estos son los acordes de esa escala.</p>` : ''}
      <div class="seg cz-kind">${kinds.map(([k, t]) => `<button data-k="${k}" class="${fbState.cz.kind === k ? 'on' : ''}">${t}</button>`).join('')}</div>
      <div class="row wrap cz-prog"><span class="small muted">Progresiones:</span>${PROGS.map((p, j) => `<button class="btn sm" data-p="${j}">▶ ${esc(progLab(p))}</button>`).join('')}</div>
      ${nt ? `<p class="small">Acordes que contienen <b>${esc(ntName)}</b>: ${list.length} <button class="btn sm cz-all">Ver todos</button></p>` : '<p class="small muted">Toca un acorde para verlo en el diapasón, o toca una nota del diapasón para ver qué acordes la contienen. R = raíz.</p>'}
      ${fbState.cz.kind === 'completo' ? '<p class="small muted">Las formas completas son de acordes mayores y menores; el disminuido aparece en Tríadas.</p>' : ''}
      <div class="cz-list">${groups.length ? groups.map(g => `<div class="cz-g"><div class="cz-h">${esc(sev ? `${g.c.sevNumeral} · ${g.c.sevName}` : `${g.c.numeral} · ${g.c.name}`)}</div>${g.vs.map(v => {
        const used = v.frets.filter(f => f >= 0);
        return `<button class="btn sm cz-v ${selV && selV.key === v.key ? 'on' : ''}" data-key="${v.key}">${esc(v.detail)} <small>(trastes ${Math.min(...used)}–${Math.max(...used)})</small></button>`;
      }).join('')}</div>`).join('') : '<p class="small muted">Ningún acorde de este tipo cabe en la zona.</p>'}</div>
      <div class="cz-diag"></div>`;
    if (selV) {
      $('.cz-diag', czBox).innerHTML = `<div class="center">${chordSVG({ frets: selV.frets, fingers: null, name: '' }, settings.hand, 1.1)}<div><b>${esc(voicingLabel(selV, sev))}</b> · ${esc(selV.detail)}</div><div class="small muted">${selV.positions.map(p => `${STRING_LABEL[p.s]}: ${p.fn}`).join(' · ')}</div><button class="btn sm cz-play">▶ Escuchar</button></div>`;
      $('.cz-play', czBox).onclick = () => playChord(voicingMidis(selV), 0, 'down', 0.35, 0.04);
    }
    $('.cz-kind', czBox).onclick = e => { const b = e.target.closest('button'); if (!b) return; fbState.cz.kind = b.dataset.k; fbState.cz.key = null; draw(false, true); };
    $('.cz-list', czBox).onclick = e => {
      const b = e.target.closest('.cz-v'); if (!b) return;
      stopProg();
      fbState.cz.key = fbState.cz.key === b.dataset.key ? null : b.dataset.key;
      const v = czList.find(x => x.key === fbState.cz.key);
      if (v) playChord(voicingMidis(v), 0, 'down', 0.35, 0.04);
      draw(false, true);
      if (v) fb.scrollToFret(Math.max(1, v.minF + 1));
    };
    $('.cz-all', czBox)?.addEventListener('click', () => { fbState.cz.note = null; draw(false, true); });
    $('.cz-prog', czBox).onclick = e => {
      const b = e.target.closest('button[data-p]'); if (!b) return;
      stopProg();
      const pr = PROGS[Number(b.dataset.p)];
      const pick = pr.map(i => czList.find(v => v.chord.i === i));
      const missing = pr.filter((i, j) => !pick[j]).map(i => (sev ? chords[i].sevNumeral : chords[i].numeral));
      if (missing.length) toast(`En esta zona no cabe: ${[...new Set(missing)].join(', ')}. Prueba otro tipo o forma.`, 3200);
      fbState.cz.note = null;
      pick.forEach((v, j) => {
        if (!v) return;
        progTimers.push(setTimeout(() => { fbState.cz.key = v.key; playChord(voicingMidis(v), 0, 'down', 0.35, 0.04); draw(false, true); fb.scrollToFret(Math.max(1, v.minF + 1)); }, j * 1300));
      });
    };
  }

  function startDrone() {
    const play = () => playChord(droneMidis(resolveSelection(fbState)), 0, 'down', 0.22, 0.04);
    play();
    droneTimer = setInterval(play, 2400);
  }
  draw(true);
  applyFull();
  return () => {
    stopDrone();
    SHORT.removeEventListener('change', applyFull);
    document.body.classList.remove('fb-full');
    delete document.body.dataset.fbp;
    document.body.style.removeProperty('--fbp-max');
  };
}

// ---------- Pantalla: Afinador ----------
function viewTuner() {
  view.innerHTML = `<h1>Afinador</h1><div class="card tw"></div>
    <p class="muted small">Afinación estándar (${INSTRUMENTS[INSTRUMENT].name}): ${OPEN_MIDI.map(m => latin(spellPc(m % 12))).join(' ')}. Toca un botón de cuerda para escuchar la nota de referencia. Si conectas una pedalera, interfaz o mesa USB por OTG, elígela en la lista de entradas.</p>`;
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
      <button class="btn primary wide b-go" data-pedal="toggle">▶ Empezar</button>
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
// Bajo: diccionario de arpegios (raíz en la cuerda Mi y en la cuerda La).
const arpState = { pc: 0, type: 'mayor' };
function viewArps() {
  const TN = { mayor: 'Mayor', menor: 'Menor', dom7: '7', m7: 'm7', maj7: 'maj7', m7b5: 'm7♭5' };
  view.innerHTML = `<h1>Arpegios</h1>
    <p class="lead">En el bajo los acordes se tocan nota por nota. Elige la raíz y el tipo para ver su arpegio.</p>
    <div class="card controls">
      <div class="tonics ch-ton">${TONIC_BTNS.map(t => `<button data-pc="${t.pc}" class="${arpState.pc === t.pc ? 'on' : ''}">${t.label}</button>`).join('')}</div>
      <div class="seg wrap ch-type">${Object.keys(TN).map(k => `<button data-t="${k}" class="${arpState.type === k ? 'on' : ''}">${TN[k]}</button>`).join('')}</div>
    </div>
    <h2 class="ch-title"></h2>
    <div class="arp-list"></div>`;
  let cl = () => {};
  function draw() {
    cl();
    const iv = ARP_TYPES[arpState.type].iv;
    const minorish = [3].includes(iv[1]);
    const tonic = bestTonic(arpState.pc, minorish ? SCALES.menor : SCALES.mayor);
    const notes = spellScale(tonic, { intervals: iv, letters: [0, 2, 4, 6].slice(0, iv.length) }).map(nn);
    const fns = iv.map(x => ({ 0: 'R', 3: '♭3', 4: '3', 6: '♭5', 7: '5', 10: '♭7', 11: '7' })[x]);
    $('.ch-title', view).textContent = `${nn(tonic)}${ARP_TYPES[arpState.type].suf} · ${notes.map((n, k) => `${n} (${fns[k]})`).join(', ')}`;
    const fE = mod(arpState.pc - 4, 12), fA = mod(arpState.pc - 9, 12);
    cl = renderDemos($('.arp-list', view), [
      { type: 'arp', root: arpState.pc, chord: arpState.type, c: 4, f: fE || 12 },
      { type: 'arp', root: arpState.pc, chord: arpState.type, c: 3, f: fA || 12 },
    ]);
  }
  $('.ch-ton', view).onclick = e => { const b = e.target.closest('button'); if (!b) return; arpState.pc = Number(b.dataset.pc); $$('.ch-ton button', view).forEach(x => x.classList.toggle('on', x === b)); $('.arp-list', view).innerHTML = ''; draw(); };
  $('.ch-type', view).onclick = e => { const b = e.target.closest('button'); if (!b) return; arpState.type = b.dataset.t; $$('.ch-type button', view).forEach(x => x.classList.toggle('on', x === b)); $('.arp-list', view).innerHTML = ''; draw(); };
  draw();
  return () => cl();
}

function viewChords() {
  if (isBass()) return viewArps();
  return viewChordsTab(view, { voicingCard, bindVoicingCards, TONIC_BTNS });
}

// ---------- Pantalla: Ajustes ----------
function viewSettings() {
  view.innerHTML = `
    <h1>Ajustes</h1>
    <div class="card form">
      <label class="fld"><span>Instrumento</span><select class="inst">${Object.entries(INSTRUMENTS).map(([k, v]) => `<option value="${k}" ${k === INSTRUMENT ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>
      <div class="fld"><span>Mano</span><div class="seg hand"><button data-h="diestro" class="${settings.hand !== 'zurdo' ? 'on' : ''}">Diestro</button><button data-h="zurdo" class="${settings.hand === 'zurdo' ? 'on' : ''}">Zurdo</button></div></div>
      <label class="fld"><span>Trastes de tu instrumento</span><select class="frets">${[19, 20, 21, 22, 24].map(n => `<option ${n === settings.frets ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld"><span>Nombres de notas</span><select class="notation">
        <option value="ambas" ${settings.notation === 'ambas' ? 'selected' : ''}>Ambas: Do (C)</option>
        <option value="latina" ${settings.notation === 'latina' ? 'selected' : ''}>Solo Do-Re-Mi</option>
        <option value="americana" ${settings.notation === 'americana' ? 'selected' : ''}>Solo C-D-E</option></select></label>
      <label class="fld"><span>Entrada de audio</span><select class="dev"><option value="">Entrada predeterminada</option></select></label>
      <label class="chk"><input type="checkbox" class="c-atril" ${settings.atril !== false ? 'checked' : ''}> Modo atril al tocar la pista (mástil grande y acorde en grande)</label>
      <label class="chk"><input type="checkbox" class="c-amic" ${settings.autoMic !== false ? 'checked' : ''}> Los ejercicios empiezan a escuchar solos (si ya diste permiso de micrófono)</label>
    </div>
    <div class="card">
      <h2>Conexión USB OTG</h2>
      <p class="small">Conecta tu pedalera, interfaz o mesa al teléfono con un adaptador USB OTG. Debe ser <b>class compliant</b> (funciona sin driver). Android 5.0 o superior la reconoce.</p>
      <ul class="small"><li><b>Entrada:</b> elige el equipo en "Entrada de audio" (los nombres aparecen después de dar permiso de micrófono, por ejemplo en el Afinador).</li>
      <li><b>Salida:</b> Android envía el sonido de la app (metrónomo, pistas) al equipo USB conectado.</li>
      <li><b>Pedal MIDI y monitoreo:</b> se configuran abajo.</li></ul>
    </div>
    <div class="card">
      <h2>Pedal de control</h2>
      <p class="small">Sirve un pedal o controlador MIDI por USB, o un pasapáginas Bluetooth (envía teclas). Asigna cada acción y presiona el pedal.</p>
      <div class="row wrap"><button class="btn b-midi">Activar MIDI</button><span class="small muted midi-st">${midiSupported() ? (settings.midiOn ? 'MIDI activado' : 'MIDI desactivado') : 'Este navegador no tiene Web MIDI; puedes usar teclas.'}</span></div>
      <div class="list pedal-list"></div>
    </div>
    <div class="card">
      <h2>Monitoreo en vivo <span class="tag">experimental</span></h2>
      <p class="small warn">Usa audífonos o la salida a tu mesa. Con el parlante del teléfono y el micrófono abierto se produce acople (pitido).</p>
      <div class="row wrap"><label class="chk"><input type="checkbox" class="c-mon" ${monitor.on ? 'checked' : ''}> Escuchar la entrada</label>
        <label class="small">Volumen <input type="range" class="mon-g" min="0" max="1.5" step="0.05" value="${monitor.gain}"></label></div>
      <p class="small lat lat-rep"></p>
      <p class="small">La medición de ida y vuelta toca clics y los busca en la entrada. Conecta la salida a la entrada con un cable (o al equipo USB con retorno). Si solo acercas el parlante al micrófono, el resultado es aproximado.</p>
      <div class="row wrap"><button class="btn b-lat">Medir latencia</button><span class="small lat lat-res"></span></div>
    </div>
    <a class="card plan-card" href="#/desbloquear"><span class="grow"><b>${isPro() ? '✓ Desbloqueo completo activo' : '🔒 Desbloqueo completo'}</b><br><span class="muted small">${isPro() ? 'Ver lo que incluye o restaurar la compra' : 'Modos, 5 formas CAGED, acordes por forma, comparar escalas, solos en 3D y el plan completo'}</span></span><span class="muted">›</span></a>
    <div class="card"><h2>Progreso y respaldo</h2><p class="small">El progreso, los ajustes y tus tablaturas se guardan solo en este teléfono. Descarga un respaldo y guárdalo fuera (correo, Drive) para recuperarlo si cambias de teléfono o se borran los datos.${settings.lastBackup ? ` Último respaldo: ${esc(settings.lastBackup)}.` : ''}</p>
      <div class="row wrap"><button class="btn primary b-export">Descargar respaldo</button><label class="btn b-import">Restaurar respaldo<input type="file" class="f-import" accept=".json,application/json,text/plain" hidden></label></div>
      <p><button class="btn danger b-reset">Reiniciar progreso</button></p></div>`;
  if ('caches' in window) caches.keys().then(ks => { const v = ks.find(k => k.startsWith('guitarra-v')); if (v && view.isConnected) view.insertAdjacentHTML('beforeend', `<p class="small muted center app-ver">Versión de la app: ${esc(v.replace('guitarra-', ''))}</p>`); }).catch(() => {});
  $('.hand', view).onclick = e => { const b = e.target.closest('button'); if (!b) return; settings.hand = b.dataset.h; saveSettings(); $$('.hand button', view).forEach(x => x.classList.toggle('on', x === b)); toast(`Modo ${settings.hand}`); };
  $('.inst', view).onchange = e => changeInstrument(e.target.value);
  $('.frets', view).onchange = e => { settings.frets = Number(e.target.value); saveSettings(); };
  $('.c-atril', view).onchange = e => { settings.atril = e.target.checked; saveSettings(); };
  $('.c-amic', view).onchange = e => { settings.autoMic = e.target.checked; saveSettings(); };
  $('.notation', view).onchange = e => { settings.notation = e.target.value; saveSettings(); location.reload(); };
  const dev = $('.dev', view);
  listInputs().then(list => {
    dev.innerHTML = '<option value="">Entrada predeterminada</option>' + list.map((d, k) => `<option value="${esc(d.deviceId)}">${esc(d.label || `Entrada ${k + 1}`)}</option>`).join('');
    dev.value = settings.inputDevice || '';
  });
  dev.onchange = () => { settings.inputDevice = dev.value; saveSettings(); };
  // Pedal
  const drawPedal = () => {
    $('.pedal-list', view).innerHTML = Object.entries(ACTIONS).map(([a, lab]) => `<div class="item"><span class="grow">${esc(lab)}<br><small class="muted">${esc(sigLabel(settings.pedal?.[a]))}</small></span>
      <button class="btn sm b-learn" data-a="${a}">Asignar</button><button class="btn sm b-clear" data-a="${a}">Borrar</button></div>`).join('');
  };
  drawPedal();
  $('.pedal-list', view).onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('b-clear')) { clearAction(b.dataset.a); drawPedal(); return; }
    b.textContent = 'Presiona el pedal…';
    await learn(b.dataset.a);
    drawPedal(); toast('Pedal asignado');
  };
  $('.b-midi', view).onclick = async () => {
    try { const ins = await enableMidi(); $('.midi-st', view).textContent = ins.length ? `MIDI: ${ins.join(', ')}` : 'MIDI activado, sin equipos conectados.'; }
    catch (err) { $('.midi-st', view).textContent = `No se pudo activar MIDI: ${err.message || err}`; }
  };
  if (settings.midiOn) setTimeout(() => { const ins = midiInputs(); if (ins.length) $('.midi-st', view).textContent = `MIDI: ${ins.join(', ')}`; }, 500);
  // Monitoreo
  const rep = reportedLatency();
  $('.lat-rep', view).textContent = `Latencia informada por el navegador: base ${rep.base ?? 'no disponible'} ms · salida ${rep.output ?? 'no disponible'} ms · ${rep.sampleRate} Hz.`;
  $('.c-mon', view).onchange = async e => {
    if (e.target.checked) {
      try { await monitor.start(settings.inputDevice || ''); toast('Monitoreo activado'); }
      catch { e.target.checked = false; toast('Sin acceso a la entrada de audio'); }
    } else monitor.stop();
  };
  $('.mon-g', view).oninput = e => monitor.setGain(Number(e.target.value));
  $('.b-lat', view).onclick = async e => {
    const res = $('.lat-res', view);
    e.target.disabled = true; res.textContent = 'Midiendo…';
    try { const r = await loopbackTest(settings.inputDevice || ''); res.textContent = `Ida y vuelta: ${r.median} ms (mediciones: ${r.ms.join(', ')} ms)`; }
    catch (err) { res.textContent = err.message || String(err); }
    e.target.disabled = false;
  };
  const leave = () => cancelLearn();
  $('.b-export', view).onclick = () => { exportBackup(); route(); };
  $('.f-import', view).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importBackup(f); };
  $('.b-reset', view).onclick = () => { if (confirm('¿Borrar todo el progreso de lecciones y ejercicios?')) { resetProgress(); toast('Progreso reiniciado'); } };
  return leave;
}

// ---------- Primer uso: elegir mano ----------
function onboarding() {
  if (settings.hand) return;
  const d = document.createElement('div');
  let exp = 'cero';
  d.className = 'modal';
  d.innerHTML = `<div class="card"><h2>¿Qué tocas?</h2>
    <div class="seg ob-inst">${Object.entries(INSTRUMENTS).map(([k, v]) => `<button data-i="${k}" class="${k === INSTRUMENT ? 'on' : ''}">${esc(v.name)}</button>`).join('')}</div>
    <h2>¿Ya tocas?</h2>
    <div class="seg ob-exp"><button data-x="cero" class="on">Empiezo de cero</button><button data-x="toco">Ya toco</button></div>
    <h2>¿Con qué mano?</h2><p>El diapasón y los diagramas se dibujan según tu mano. Puedes cambiar ambas cosas después en Ajustes.</p>
    <div class="row"><button class="btn primary" data-h="diestro">Diestro</button><button class="btn primary" data-h="zurdo">Zurdo</button></div></div>`;
  d.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.i) { settings.instrument = b.dataset.i; setInstrument(b.dataset.i); $$('.ob-inst button', d).forEach(x => x.classList.toggle('on', x === b)); return; }
    if (b.dataset.x) { exp = b.dataset.x; $$('.ob-exp button', d).forEach(x => x.classList.toggle('on', x === b)); return; }
    settings.hand = b.dataset.h; saveSettings(); d.remove();
    if (exp === 'toco') location.hash = '#/inicio'; else route();
  };
  document.body.appendChild(d);
}

// ---------- Inicio ----------
// Actualización: busca versión nueva en cada apertura y, si se instala, recarga una vez.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadSW = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadSW && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
}
if (!settings.hand) settings.hand = null;
initPedal();
testFromUrl();
onLicense(() => route());
route();
onboarding();
syncLicense();
