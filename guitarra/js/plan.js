// Plan "Improvisa sobre un blues en 4 semanas" (guitarra): 20 sesiones de unos 15 minutos,
// 5 por semana, armadas con lecciones, ejercicios y solos que ya existen, y un desafío final con detección.
import { progress, saveProgress, today, lessonPassed, exerciseDone } from './store.js';
import { findLesson, findExercise } from './content.js';
import { BUILTIN_SOLOS } from './solos.js';
import { runChallenge, scoreChallenge, CH_GOAL, CH_BARS, keyName } from './challenge.js';
import { isBass } from './theory.js';
import { $, $$, esc, toast } from './ui.js';
import { isPro, lockedHTML, FREE_PLAN_SESSIONS } from './unlock.js';

const L = (id, t) => ({ k: 'lesson', id, t });
const E = (id, t) => ({ k: 'exercise', id, t });
const S = (id, t) => ({ k: 'solo', id, t });
const C = t => ({ k: 'challenge', t });

export const PLAN = {
  id: 'blues4',
  title: 'Improvisa sobre un blues en 4 semanas',
  promise: 'En 4 semanas, con 5 sesiones de unos 15 minutos por semana, improvisas 2 vueltas de un blues en La: con la pentatónica, frases que preguntan y responden, y cayendo en las notas de cada acorde. Al final, la app te escucha y mide el resultado.',
  weeks: [
    { title: 'Semana 1 · La forma 1 y el blues', sessions: [
      { title: 'La pentatónica y la forma 1', steps: [L('3-1', 'Qué es la pentatónica'), L('3-2', 'La forma 1'), E('3-e1', 'Súbela y bájala nota por nota')] },
      { title: 'El blues de 12 compases', steps: [L('8-1', 'Cómo se ordenan los 12 compases'), E('8-e1', 'Toca los acordes con la pista')] },
      { title: 'Pentatónica sobre el blues', steps: [L('8-2', 'La pentatónica sirve en los 12 compases; la ♭5 es nota de paso'), E('3-e1', 'Repite la forma 1, ahora con metrónomo a 60 BPM')] },
      { title: 'Primera improvisación', steps: [E('8-e2', 'Una vuelta completa con la forma 1. Pocas notas, con espacio entre frases')] },
      { title: 'Escucha un solo y tócalo lento', steps: [S('blues-la', 'Mira el solo en 3D a velocidad lenta y copia 2 frases'), E('8-e2', 'Improvisa usando esas 2 frases')] },
    ] },
    { title: 'Semana 2 · Frases', sessions: [
      { title: 'Pregunta y respuesta', steps: [L('8-4', 'Frases que preguntan y responden'), E('8-e3', 'Responde 5 frases de la app')] },
      { title: 'Frases sobre la pista', steps: [E('8-e3', 'Otra ronda de pregunta y respuesta'), E('8-e2', 'Improvisa: una frase de pregunta, una de respuesta')] },
      { title: 'Salir de la forma 1', steps: [L('3-5', 'Las 5 formas'), E('3-e4', 'Conecta las formas 1 y 2')] },
      { title: 'Dos formas en un solo', steps: [S('forma-2', 'Mira cómo pasa de la forma 1 a la 2'), E('8-e2', 'Improvisa usando las formas 1 y 2')] },
      { title: 'Repaso de la semana', steps: [E('8-e2', 'Dos vueltas seguidas sin parar'), C('Prueba el desafío para ver dónde estás (no cuenta como final)')] },
    ] },
    { title: 'Semana 3 · Notas del acorde', sessions: [
      { title: 'Apuntar a las notas del acorde', steps: [L('8-3', 'Las notas que mejor suenan en cada acorde'), E('8-e4', 'Al empezar cada compás, toca una nota naranja')] },
      { title: 'El acorde dentro de la forma', steps: [L('4-4', 'Cada forma de la pentatónica tiene un acorde adentro'), E('8-e4', 'Repite, mirando la nota que cambia de La7 a Re7')] },
      { title: 'Notas del acorde con frases', steps: [E('8-e3', 'Pregunta y respuesta, terminando en una nota del acorde'), E('8-e4', 'Otra vuelta contando aciertos')] },
      { title: 'Cómo lo hace el solo de ejemplo', steps: [S('blues-la', 'Con etiqueta "grado": fíjate en qué nota empieza cada cambio'), E('8-e4', 'Imita esa idea')] },
      { title: 'Medir el avance', steps: [C('Haz el desafío de práctica y anota qué te falta'), E('8-e4', 'Practica lo más débil')] },
    ] },
    { title: 'Semana 4 · Tu solo', sessions: [
      { title: 'Más tempo', steps: [E('8-e4', 'Notas del acorde a 90 BPM'), E('8-e3', 'Pregunta y respuesta')] },
      { title: 'Construye tu solo', steps: [E('8-e2', 'Arma un solo de 2 vueltas: empieza tranquilo y sube al final')] },
      { title: 'Ensayo general', steps: [C('Haz el desafío completo, como si fuera el final'), E('8-e4', 'Repasa los compases en que fallaste')] },
      { title: 'Solo de ejemplo a tempo', steps: [S('blues-la', 'Tócalo a velocidad completa'), E('8-e2', 'Tu solo, una vez más')] },
      { title: 'Desafío final', final: true, steps: [C('2 vueltas del blues en La. La app te escucha y mide el resultado')] },
    ] },
  ],
};
export const SESSIONS = PLAN.weeks.flatMap((w, wi) => w.sessions.map((s, si) => ({ ...s, n: wi * 5 + si + 1, week: wi + 1 })));

const st = () => {
  if (!progress.plan || progress.plan.id !== PLAN.id) progress.plan = { id: PLAN.id, start: null, done: {}, attempts: [], passed: null };
  return progress.plan;
};
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const nextSession = () => SESSIONS.find(s => !st().done[s.n]) || null;
const fmt = iso => { const [y, m, d] = iso.split('-'); return `${d}-${m}-${y}`; };
const pct = x => `${Math.round(x * 100)} %`;

function stepHTML(p) {
  if (p.k === 'lesson') { const f = findLesson(p.id); const ok = lessonPassed(p.id); return `<a class="item" href="#/leccion/${p.id}"><span class="ck ${ok ? 'on' : ''}">${ok ? '✓' : ''}</span><span class="grow"><b>Lección:</b> ${esc(f ? f.lesson.title : p.id)}<br><small class="muted">${esc(p.t)}</small></span><span class="muted">›</span></a>`; }
  if (p.k === 'exercise') { const f = findExercise(p.id); const ok = exerciseDone(p.id); return `<a class="item" href="#/ejercicio/${p.id}"><span class="ck ${ok ? 'on' : ''}">${ok ? '✓' : ''}</span><span class="grow"><b>Ejercicio:</b> ${esc(f ? f.exercise.title : p.id)}<br><small class="muted">${esc(p.t)}</small></span><span class="muted">›</span></a>`; }
  if (p.k === 'solo') { const so = BUILTIN_SOLOS.find(x => x.id === p.id); return `<a class="item" href="#/solo/${p.id}"><span class="ck"></span><span class="grow"><b>Solo 3D:</b> ${esc(so ? so.title : p.id)}<br><small class="muted">${esc(p.t)}</small></span><span class="muted">›</span></a>`; }
  return `<a class="item" href="#/desafio"><span class="ck ${st().passed ? 'on' : ''}">${st().passed ? '✓' : ''}</span><span class="grow"><b>Desafío:</b> blues en ${esc(keyName())}<br><small class="muted">${esc(p.t)}</small></span><span class="muted">›</span></a>`;
}

function certHTML() {
  const p = st().passed; if (!p) return '';
  const n = st().start ? days(st().start, p.date) + 1 : null;
  return `<div class="card cert"><div class="cert-t">🏅 Meta cumplida</div><p>Improvisaste 2 vueltas de un blues en ${esc(keyName())} a ${p.bpm} BPM${n ? (n === 1 ? ', el mismo día que empezaste el plan' : `, ${n} días después de empezar el plan`) : ''}.</p>
    <p class="small">${p.notes} notas · ${pct(p.inPct)} dentro de la escala · ${p.hits}/${p.judged} compases empezando en nota del acorde · ${fmt(p.date)}</p>
    <button class="btn sm b-share">Compartir</button></div>`;
}

function shareCert() {
  const p = st().passed; if (!p) return;
  const text = `Cumplí el plan "${PLAN.title}": improvisé 2 vueltas de un blues en ${keyName()} a ${p.bpm} BPM (${pct(p.inPct)} de notas en la escala, ${p.hits}/${p.judged} compases en nota del acorde).`;
  if (navigator.share) navigator.share({ text }).catch(() => {});
  else navigator.clipboard?.writeText(text).then(() => toast('Texto copiado'), () => toast(text));
}

// Lo que toca hoy en el plan, para el botón "Practicar hoy" del inicio (null si no aplica).
const stepHref = x => (x.k === 'lesson' ? `#/leccion/${x.id}` : x.k === 'exercise' ? `#/ejercicio/${x.id}` : x.k === 'solo' ? `#/solo/${x.id}` : '#/desafio');
export function todayPlan() {
  if (isBass()) return null;
  const s = st();
  if (s.passed) return null;
  if (!s.start) return { start: true, href: '#/plan', label: 'Empezar el plan de 4 semanas', sub: `${PLAN.title}: 20 sesiones de 15 minutos.` };
  const nx = nextSession();
  if (!nx) return { href: '#/desafio', label: 'Desafío final', sub: '2 vueltas del blues: la app te escucha.' };
  if (!isPro() && nx.n > FREE_PLAN_SESSIONS) return { href: '#/plan', label: `Sesión ${nx.n}: ${nx.title}`, sub: 'Esta sesión es parte del desbloqueo completo.' };
  const step = nx.steps.find(x => (x.k === 'lesson' ? !lessonPassed(x.id) : x.k === 'exercise' ? !exerciseDone(x.id) : false)) || nx.steps[0];
  return { href: stepHref(step), label: `Sesión ${nx.n} de 20: ${nx.title}`, sub: step.t };
}

export function planCard() {
  if (isBass()) return '';
  const s = st();
  if (s.passed) return `<a class="card plan-card" href="#/plan"><span class="grow"><b>🏅 ${esc(PLAN.title)}</b><br><span class="muted small">Meta cumplida el ${fmt(s.passed.date)}</span></span><span class="muted">›</span></a>`;
  if (!s.start) return `<a class="card plan-card" href="#/plan"><span class="grow"><b>Plan: ${esc(PLAN.title)}</b><br><span class="muted small">20 sesiones de 15 minutos y un desafío final que te escucha.</span></span><span class="muted">›</span></a>`;
  const nx = nextSession();
  const doneN = Object.keys(s.done).length;
  return `<a class="card plan-card" href="#/plan"><span class="grow"><b>Plan blues · ${doneN}/20 sesiones</b><br><span class="muted small">${nx ? `Sigue con la sesión ${nx.n}: ${esc(nx.title)}` : 'Te queda el desafío final'}</span><div class="bar"><i style="width:${(doneN / 20) * 100}%"></i></div></span><span class="muted">›</span></a>`;
}

export function viewPlan(view) {
  if (isBass()) {
    view.innerHTML = `<a class="back" href="#/aprender">← Niveles</a><h1>${esc(PLAN.title)}</h1><p class="lead">Este plan es para guitarra. Cambia el instrumento en Ajustes o en Aprender para usarlo.</p>`;
    return;
  }
  const s = st();
  if (!s.start) {
    view.innerHTML = `<a class="back" href="#/aprender">← Niveles</a><h1>${esc(PLAN.title)}</h1>
      <p class="lead">${esc(PLAN.promise)}</p>
      <div class="card"><h2>Cómo funciona</h2><ul class="small">
        <li>4 semanas, 5 sesiones por semana. Cada sesión dice qué lección, ejercicio o solo hacer.</li>
        <li>Puedes adelantarte o atrasarte: la app te muestra si vas al día.</li>
        <li>Al final, el desafío: 2 vueltas del blues (${CH_BARS} compases). Se cumple con al menos ${CH_GOAL.notes} notas, ${pct(CH_GOAL.inScale)} dentro de la escala o del acorde y la mitad de los compases empezando en una nota del acorde.</li>
        <li>Conviene saber tus primeros acordes. Necesitas micrófono, mejor con audífonos o entrada USB.</li>
        ${isPro() ? '' : '<li>La semana 1 es gratis. Las semanas 2 a 4 y el desafío final son parte del <a href="#/desbloquear">desbloqueo completo</a>.</li>'}</ul>
        <button class="btn primary wide b-start">Empezar hoy</button></div>`;
    $('.b-start', view).onclick = () => { s.start = today(); saveProgress(); viewPlan(view); };
    return;
  }
  const doneN = Object.keys(s.done).length;
  const elapsed = days(s.start, today());
  const expected = Math.min(20, Math.floor(((elapsed + 1) * 5) / 7)); // 5 sesiones cada 7 días
  const pace = s.passed ? '' : doneN >= expected ? 'Vas al día.' : `Vas ${expected - doneN} ${expected - doneN === 1 ? 'sesión' : 'sesiones'} atrás según el calendario; no importa, sigue con la próxima.`;
  const nx = nextSession();
  view.innerHTML = `<a class="back" href="#/aprender">← Niveles</a><h1>${esc(PLAN.title)}</h1>
    ${certHTML()}
    <div class="stats"><div><b>${doneN}/20</b><span>sesiones</span></div><div><b>${Math.min(4, Math.floor(elapsed / 7) + 1)}/4</b><span>semana del calendario</span></div><div><b>${s.attempts.length}</b><span>intentos del desafío</span></div></div>
    <p class="small muted">Empezaste el ${fmt(s.start)}. ${pace}</p>
    ${PLAN.weeks.map((w, wi) => `<h2>${esc(w.title)}</h2><div class="plan-week">${w.sessions.map((x, si) => {
      const n = wi * 5 + si + 1; const ok = !!s.done[n]; const cur = nx && nx.n === n;
      const lk = !isPro() && n > FREE_PLAN_SESSIONS;
      return `<details class="card sess ${cur ? 'cur' : ''}" ${cur ? 'open' : ''}><summary><span class="ck ${ok ? 'on' : ''}">${ok ? '✓' : n}</span> <b>${esc(x.title)}</b>${lk ? ' 🔒' : ''}${cur ? ' <span class="tag">siguiente</span>' : ''}</summary>
        ${lk ? lockedHTML(`La sesión ${n}`, true) : `<div class="list">${x.steps.map(stepHTML).join('')}</div>
        ${x.final ? '' : `<button class="btn ${ok ? '' : 'primary'} b-sess" data-n="${n}">${ok ? 'Marcar como pendiente' : 'Terminé esta sesión'}</button>`}`}</details>`;
    }).join('')}</div>`).join('')}
    <p class="small muted"><button class="btn sm danger b-restart">Reiniciar el plan</button></p>`;
  $$('.b-sess', view).forEach(b => { b.onclick = () => { const n = Number(b.dataset.n); if (s.done[n]) delete s.done[n]; else s.done[n] = today(); saveProgress(); viewPlan(view); }; });
  $('.b-share', view)?.addEventListener('click', shareCert);
  $('.b-restart', view).onclick = () => { if (confirm('¿Reiniciar el plan? Se borran las sesiones marcadas y los intentos del desafío (las lecciones y ejercicios aprobados se mantienen).')) { delete progress.plan; saveProgress(); viewPlan(view); } };
}

export function viewChallenge(view) {
  if (isBass()) { location.hash = '#/plan'; return; }
  const s = st();
  view.innerHTML = `<a class="back" href="#/plan">← Plan</a><h1>Desafío: blues en ${esc(keyName())}</h1><div class="card ch"></div><div class="ch-res"></div>${s.attempts.length ? `<h2>Intentos anteriores</h2><div class="list small">${s.attempts.slice().reverse().map(a => `<div class="item"><span class="ck ${a.pass ? 'on' : ''}">${a.pass ? '✓' : ''}</span><span class="grow">${fmt(a.date)} · ${a.bpm} BPM · ${a.notes} notas · ${pct(a.inPct)} en la escala · ${a.hits}/${a.judged} compases</span></div>`).join('')}</div>` : ''}`;
  return runChallenge($('.ch', view), r => {
    const a = { ...r, date: today() };
    s.attempts.push(a); if (s.attempts.length > 20) s.attempts = s.attempts.slice(-20);
    const first = r.pass && !s.passed;
    if (r.pass && (!s.passed || r.inPct + r.landPct > s.passed.inPct + s.passed.landPct)) s.passed = a;
    if (r.pass) SESSIONS.filter(x => x.final).forEach(x => { s.done[x.n] = s.done[x.n] || today(); });
    saveProgress();
    const miss = [];
    if (r.notes < CH_GOAL.notes) miss.push(`tocar más notas (${r.notes} de ${CH_GOAL.notes})`);
    if (r.inPct < CH_GOAL.inScale) miss.push(`más notas dentro de la escala (${pct(r.inPct)} de ${pct(CH_GOAL.inScale)})`);
    if (r.landPct < CH_GOAL.landing) miss.push(`empezar más compases en nota del acorde (${r.hits}/${r.judged}, meta ${pct(CH_GOAL.landing)})`);
    $('.ch-res', view).innerHTML = r.pass
      ? `<div class="done-box"><b>${first ? '¡Meta cumplida!' : '¡Desafío cumplido otra vez!'}</b> ${r.notes} notas, ${pct(r.inPct)} en la escala y ${r.hits}/${r.judged} compases en nota del acorde. <a href="#/plan">Ver tu logro</a></div>`
      : `<div class="card"><b>Aún no.</b> Te falta: ${esc(miss.join('; '))}. Sigue con las sesiones del plan y vuelve a intentarlo.</div>`;
  });
}

