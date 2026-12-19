// Mapas para improvisar (gratis): la posición de la pentatónica con el acorde que suena debajo.
// Por cada acorde: su forma en la zona (ancla), las notas de la posición que son del acorde (con su función),
// la nota del acorde que la posición no tiene (nueva), dónde terminar la frase (la 3ª) y el paso más corto
// a una nota del acorde siguiente. Además: oído, tonalidad, acompañamiento y tarjetas de repaso.
import { CAGED, CHORD_TYPES, SCALES, STRING_LABEL, bestTonic, cagedShape, chordName, chordSpec, isBass, midiAt, mod, noteName, NS, pentBox, spellScale, specMidis } from './theory.js';
import { mountFretboard, chordSVG } from './fretboard.js';
import { mountStage } from './stage.js';
import { ac, click, playChord, playNote } from './audio.js';
import { settings, progress, saveProgress } from './store.js';
import { $, esc, shuffle, toast } from './ui.js';

const nn = n => noteName(n, settings.notation);
const FN = { 0: '1', 3: '♭3', 4: '3', 5: '4', 6: '♭5', 7: '5', 8: '♭6', 9: '6', 10: '♭7', 11: '7', 2: '2' };
const ROMAN = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♭V', 'V', '♭VI', 'VI', '♭VII', 'VII'];

// ---------- Progresiones (teoría estándar) ----------
// o = semitonos desde la tónica, t = tipo de acorde.
const X = (o, t, n = 1) => Array(n).fill({ o, t });
export const MPROGS = [
  { id: 'blues', name: 'Blues de 12 compases', deg: 'I7–IV7–V7', minor: false, box: 'menor', key: 9,
    bars: [...X(0, 'dom7', 4), ...X(5, 'dom7', 2), ...X(0, 'dom7', 2), ...X(7, 'dom7'), ...X(5, 'dom7'), ...X(0, 'dom7'), ...X(7, 'dom7')] },
  { id: 'bluesm', name: 'Blues menor de 12 compases', deg: 'i7–iv7–v7', minor: true, box: 'menor', key: 9,
    bars: [...X(0, 'm7', 4), ...X(5, 'm7', 2), ...X(0, 'm7', 2), ...X(7, 'm7'), ...X(5, 'm7'), ...X(0, 'm7'), ...X(7, 'm7')] },
  { id: 'i45', name: 'I–IV–V', deg: 'I–IV–V–I', minor: false, box: 'mayor', key: 9, bars: [...X(0, 'mayor'), ...X(5, 'mayor'), ...X(7, 'mayor'), ...X(0, 'mayor')] },
  { id: 'pop', name: 'I–V–vi–IV', deg: 'I–V–vi–IV', minor: false, box: 'mayor', key: 7, bars: [...X(0, 'mayor'), ...X(7, 'mayor'), ...X(9, 'menor'), ...X(5, 'mayor')] },
  { id: 'b3', name: 'I–♭III–IV', deg: 'I–♭III–IV–IV', minor: false, box: 'menor', key: 4, bars: [...X(0, 'mayor'), ...X(3, 'mayor'), ...X(5, 'mayor', 2)] },
  { id: 'b7', name: 'I–♭VII–IV', deg: 'I–♭VII–IV–I', minor: false, box: 'menor', key: 2, bars: [...X(0, 'mayor'), ...X(10, 'mayor'), ...X(5, 'mayor'), ...X(0, 'mayor')] },
  { id: 'jazz', name: 'ii7–V7–Imaj7', deg: 'ii7–V7–Imaj7', minor: false, box: 'mayor', key: 0, bars: [...X(2, 'm7'), ...X(7, 'dom7'), ...X(0, 'maj7', 2)] },
  { id: 'menor', name: 'i–♭VII–♭VI–♭VII', deg: 'i–♭VII–♭VI–♭VII', minor: true, box: 'menor', key: 9, bars: [...X(0, 'menor'), ...X(10, 'mayor'), ...X(8, 'mayor'), ...X(10, 'mayor')] },
];
const keyName = (pc, minor) => `${nn(bestTonic(pc, minor ? SCALES.menor : SCALES.mayor))}${minor ? ' menor' : ''}`;
const cName = (pc, t) => chordName(pc, t, settings.notation);
const isMinorType = t => t === 'menor' || t === 'm7' || t === 'dism';
const tonesIv = t => CHORD_TYPES[t].iv.map(i => i % 12);
const tonesPc = (pc, t) => tonesIv(t).map(i => mod(pc + i, 12));
function spelled(pc, t) {
  const root = bestTonic(pc, isMinorType(t) ? SCALES.menor : SCALES.mayor);
  const ct = CHORD_TYPES[t];
  return spellScale(root, { intervals: ct.iv.map(i => i % 12), letters: ct.lt.map(l => l % 7) });
}
const thirdIv = t => tonesIv(t).find(i => i === 3 || i === 4);
const strName = s => `${STRING_LABEL[s]} cuerda`;
const fretName = f => (f === 0 ? 'al aire' : `traste ${f}`);

// Raíz de la pentatónica menor que da la posición (la mayor usa la de su relativa menor).
const boxRoot = (key, box) => (box === 'mayor' ? mod(key - 3, 12) : mod(key, 12));
// Las 2 notas que una escala de 7 notas suma a la pentatónica.
const extraPcs = (key, box) => (box === 'mayor' ? [mod(key + 5, 12), mod(key + 11, 12)] : [mod(key + 2, 12), mod(key + 9, 12)]);
const extraLabel = box => (box === 'mayor' ? 'escala mayor (suma la 4 y la 7)' : 'dórica o mixolidia (suma la 2 y la 6)');

// Forma CAGED del acorde que más cae dentro de la zona.
function anchorShape(pc, t, lo, hi, frets) {
  const q = isMinorType(t) && t !== 'dism' ? 'menor' : 'mayor';
  let best = null;
  for (const L of CAGED) {
    const sh = cagedShape(pc, L, q, frets + 12);
    if (!sh) continue;
    for (const d of [-12, 0, 12]) {
      const fr = sh.frets.map(f => (f < 0 ? -1 : f + d));
      if (fr.some(f => f > frets) || fr.some((f, i) => f < 0 && sh.frets[i] >= 0)) continue;
      const used = fr.filter(f => f >= 0);
      const inside = used.filter(f => f >= lo - 1 && f <= hi + 1).length;
      const outside = used.length - inside;
      const score = inside * 2 - outside * 3;
      if (!best || score > best.score) best = { score, letter: L, frets: fr, outside };
    }
  }
  return best && best.outside <= 1 ? best : null;
}

/** Mapa de un acorde sobre una posición. */
export function chordMap({ key, box, k, chord, next, frets = settings.frets, extra = false, display = 'fn' }) {
  const pos = pentBox(boxRoot(key, box), k, frets);
  if (!pos) return null;
  const lo = Math.min(...pos.map(p => p.f)), hi = Math.max(...pos.map(p => p.f));
  const boxPcs = new Set(pos.map(p => mod(p.midi, 12)));
  const ivs = tonesIv(chord.t), pcs = tonesPc(chord.pc, chord.t), sp = spelled(chord.pc, chord.t);
  const fnOf = pc => FN[mod(pc - chord.pc, 12)];
  const nameOf = pc => { const j = pcs.indexOf(pc); return j >= 0 ? nn(sp[j]) : nn(bestTonic(pc, SCALES.mayor)); };
  const lab = pc => (display === 'nota' ? nameOf(pc) : fnOf(pc));
  const shapeOf = pc => { const iv = mod(pc - chord.pc, 12); return iv === 0 ? 'sq' : iv === 10 || iv === 11 ? 'dia' : null; };
  const clsOf = pc => { const iv = mod(pc - chord.pc, 12); return iv === 0 ? 'm-1' : iv === 3 || iv === 4 ? 'm-3' : iv === 10 || iv === 11 ? 'm-7' : 'm-5'; };
  const th = thirdIv(chord.t), thirdPc = th != null ? mod(chord.pc + th, 12) : null;
  const marks = [];
  const anc = anchorShape(chord.pc, chord.t, lo, hi, frets);
  if (anc) anc.frets.forEach((f, s) => { if (f >= 0) marks.push({ s, f, cls: 'm-anc', size: 1.3 }); });
  const lit = [], pass = [];
  const at = new Set();
  for (const p of pos) {
    const pc = mod(p.midi, 12);
    at.add(`${p.s}:${p.f}`);
    if (pcs.includes(pc)) { lit.push(p); marks.push({ s: p.s, f: p.f, cls: clsOf(pc), shape: shapeOf(pc), label: lab(pc), ring2: pc === thirdPc }); }
    else if (th === 4 && pc === mod(chord.pc + 3, 12)) { pass.push(p); marks.push({ s: p.s, f: p.f, cls: 'm-bn', label: '♭3', size: 0.8 }); }
    else { pass.push(p); marks.push({ s: p.s, f: p.f, cls: 'm-pass', size: 0.42 }); }
  }
  // Notas del acorde que la posición no tiene: a un traste de una nota de la posición, en la misma cuerda.
  // Se prefieren las que quedan dentro de la zona; si no hay, las de un traste afuera.
  const missing = pcs.filter(pc => !boxPcs.has(pc));
  const news = [];
  for (const pc of missing) {
    const cand = [];
    for (let s = 0; s < NS(); s++) for (let f = Math.max(0, lo - 1); f <= Math.min(frets, hi + 1); f++) {
      if (mod(midiAt(s, f), 12) !== pc || at.has(`${s}:${f}`)) continue;
      if (!pos.some(p => p.s === s && Math.abs(p.f - f) === 1)) continue;
      cand.push({ s, f, pc, inZ: f >= lo && f <= hi });
    }
    const pick = cand.some(c => c.inZ) ? cand.filter(c => c.inZ) : cand;
    pick.sort((a, b) => Math.abs(a.s - 2.5) - Math.abs(b.s - 2.5));
    for (const n of pick) {
      news.push(n);
      marks.push({ s: n.s, f: n.f, cls: `${clsOf(pc)} m-new`, shape: shapeOf(pc), label: lab(pc), star: true, ring2: pc === thirdPc });
    }
  }
  if (extra) for (const pc of extraPcs(key, box)) for (let s = 0; s < NS(); s++) for (let f = Math.max(0, lo - 1); f <= Math.min(frets, hi + 1); f++) {
    if (mod(midiAt(s, f), 12) !== pc || at.has(`${s}:${f}`) || news.some(n => n.s === s && n.f === f) || pcs.includes(pc)) continue;
    if (!pos.some(p => p.s === s && Math.abs(p.f - f) <= 2)) continue;
    marks.push({ s, f, cls: 'm-add', label: `+${FN[mod(pc - key, 12)]}`, size: 0.8 });
  }
  // Puente: la nota del acorde que suena más cerca (1-2 trastes, misma cuerda) de la 3ª del siguiente.
  let bridge = null, common = null;
  if (next && (next.pc !== chord.pc || next.t !== chord.t)) {
    const nth = thirdIv(next.t), nPc = nth != null ? mod(next.pc + nth, 12) : next.pc;
    if (pcs.includes(nPc)) common = { pc: nPc, name: nameOf(nPc), fn: fnOf(nPc) };
    else {
      const here = [...lit, ...news.map(n => ({ s: n.s, f: n.f, midi: midiAt(n.s, n.f) }))];
      for (const p of here) for (const d of [-2, -1, 1, 2]) {
        const f = p.f + d;
        if (f < 0 || f > frets || mod(midiAt(p.s, f), 12) !== nPc) continue;
        const score = Math.abs(d) * 10 + (f < lo || f > hi ? 15 : 0) + (p.f < lo || p.f > hi ? 15 : 0) + (mod(midiAt(p.s, p.f), 12) === chord.pc ? 1 : 0);
        if (!bridge || score < bridge.score) bridge = { score, from: { s: p.s, f: p.f }, to: { s: p.s, f }, d, fromPc: mod(midiAt(p.s, p.f), 12), toPc: nPc };
      }
    }
    if (bridge) {
      const nsp = spelled(next.pc, next.t), npcs = tonesPc(next.pc, next.t);
      bridge.toName = nn(nsp[npcs.indexOf(bridge.toPc)]);
      bridge.fromName = nameOf(bridge.fromPc);
      bridge.fromFn = fnOf(bridge.fromPc);
      bridge.toFn = FN[mod(bridge.toPc - next.pc, 12)];
    }
  }
  const arrows = bridge ? [{ from: bridge.from, to: bridge.to, label: `${Math.abs(bridge.d)} tr.` }] : [];
  if (bridge && !marks.some(x => x.s === bridge.to.s && x.f === bridge.to.f && x.cls !== 'm-anc' && x.cls !== 'm-pass')) {
    const i = marks.findIndex(x => x.s === bridge.to.s && x.f === bridge.to.f && x.cls === 'm-pass');
    if (i >= 0) marks.splice(i, 1);
    marks.push({ s: bridge.to.s, f: bridge.to.f, cls: 'm-to', label: display === 'nota' ? bridge.toName.split(' (')[0] : bridge.toFn });
  }
  return {
    pos, lo, hi, marks, arrows, anchor: anc, bridge, common,
    litNames: [...new Set(lit.map(p => mod(p.midi, 12)))].sort((a, b) => ivs.indexOf(mod(a - chord.pc, 12)) - ivs.indexOf(mod(b - chord.pc, 12))).map(pc => `${nameOf(pc)} (${fnOf(pc)})`),
    news: [...new Set(news.map(n => n.pc))].map(pc => ({ pc, name: nameOf(pc), fn: fnOf(pc), at: news.filter(n => n.pc === pc).map(n => `${strName(n.s)}, ${fretName(n.f)}`) })),
    third: thirdPc != null ? { pc: thirdPc, name: nameOf(thirdPc), fn: fnOf(thirdPc), inBox: boxPcs.has(thirdPc) } : null,
  };
}

// Texto del mapa, con palabras propias.
function mapText(m, chord, next, degree) {
  const parts = [];
  parts.push(`<b>${esc(cName(chord.pc, chord.t))}</b>${degree ? ` (${esc(degree)})` : ''}${m.anchor ? ` · forma de ${m.anchor.letter} (gris)` : ''}`);
  parts.push(`<b>Encendidas:</b> ${esc(m.litNames.join(', ') || '—')}.`);
  if (m.news.length) parts.push(`<b>Nueva ★:</b> ${m.news.map(n => `${esc(n.name)} (${esc(n.fn)}) en ${esc(n.at[0])}`).join('; ')}. La posición no la tiene: está a un traste.`);
  if (m.third) parts.push(`<b>Aterriza</b> (doble anillo) en ${esc(m.third.name)}, la ${esc(m.third.fn)}: es la nota que dice si el acorde es mayor o menor.`);
  else parts.push('Este acorde no tiene 3ª: termina en la fundamental (1).');
  if (next) {
    if (m.bridge) parts.push(`<b>Hacia ${esc(cName(next.pc, next.t))}:</b> desde ${esc(m.bridge.fromName)} (${esc(m.bridge.fromFn)}) ${m.bridge.d < 0 ? 'baja' : 'sube'} ${Math.abs(m.bridge.d)} traste${Math.abs(m.bridge.d) > 1 ? 's' : ''} a ${esc(m.bridge.toName)} (${esc(m.bridge.toFn)} del siguiente), ${esc(strName(m.bridge.from.s))}. Es la flecha naranja.`);
    else if (m.common) parts.push(`<b>Hacia ${esc(cName(next.pc, next.t))}:</b> ${esc(m.common.name)} está en los dos acordes. Sostenla cuando cambie.`);
  }
  return parts.map(p => `<p class="small">${p}</p>`).join('');
}

const LEGEND = `<div class="mp-legend small">
  <span><i class="lg-sq"></i>1 fundamental</span><span><i class="lg-3"></i>3 / ♭3 (aterriza)</span><span><i class="lg-5"></i>5</span>
  <span><i class="lg-7"></i>♭7 / 7</span><span><i class="lg-new">★</i>nueva: del acorde, fuera de la posición</span>
  <span><i class="lg-bn">♭3</i>blue note: de paso</span><span><i class="lg-pass"></i>de paso</span><span><i class="lg-anc"></i>forma del acorde</span><span><i class="lg-arw">↷</i><i class="lg-to"></i>paso a la nota del acorde siguiente</span></div>`;

// ---------- Reloj de la pista (pasos por pulso: 2 corcheas o 3 tresillos) ----------
class Looper {
  constructor() { this.bpm = 80; this.sub = 2; this.cb = null; this.onStep = null; this.on = false; }
  start() { const c = ac(); this.i = 0; this.next = c.currentTime + 0.15; this.on = true; this.t = setInterval(() => this.tick(), 25); }
  tick() {
    const c = ac(), dur = 60 / this.bpm / this.sub;
    while (this.next < c.currentTime + 0.12) {
      const i = this.i, t = this.next;
      this.cb?.(i, t);
      setTimeout(() => { if (this.on) this.onStep?.(i, t); }, Math.max(0, (t - c.currentTime) * 1000));
      this.next += dur; this.i++;
    }
  }
  stop() { this.on = false; clearInterval(this.t); }
}
const bassOf = pc => 40 + mod(pc - 4, 12);
const chordMidis = (pc, t) => specMidis(chordSpec(pc, t));

const zoomIn = el => el.querySelector('.fb-zoom button[data-z="1"]')?.click();

// ---------- Estado compartido ----------
const st = { tab: 'mapa', prog: 'blues', key: 9, box: 'menor', k: 0, extra: false, display: 'fn', bpm: 75, custom: null, cardsProg: 'blues', cardsKey: 9 };
const progOf = id => (id === 'custom' && st.custom ? st.custom : MPROGS.find(p => p.id === id) || MPROGS[0]);
const barChord = (p, key, b) => ({ pc: mod(key + b.o, 12), t: b.t });
const degreeOf = (p, b) => { let r = ROMAN[b.o]; if (isMinorType(b.t)) r = r.replace(/[IV]+/, x => x.toLowerCase()); return r + ({ dom7: '7', m7: '7', maj7: 'maj7', dism: '°' }[b.t] || ''); };

export function viewMapas(view, tab) {
  if (tab) st.tab = tab;
  const TABS = [['mapa', 'Mapa'], ['oido', 'Oído'], ['tono', 'Tonalidad'], ['acomp', 'Acompañar'], ['tarjetas', 'Tarjetas']];
  view.innerHTML = `<h1>Mapas para improvisar</h1>
    <div class="seg wrap mp-tabs">${TABS.map(([k, t]) => `<button data-t="${k}" class="${st.tab === k ? 'on' : ''}">${t}</button>`).join('')}</div>
    <div class="mp-body"></div>`;
  let cleanup = () => {};
  const body = $('.mp-body', view);
  const show = t => {
    cleanup(); cleanup = () => {};
    st.tab = t;
    view.querySelectorAll('.mp-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    body.innerHTML = '';
    const needs6 = ['mapa', 'acomp', 'tarjetas'].includes(t);
    if (needs6 && isBass()) { body.innerHTML = '<p class="lead">Esta parte usa las posiciones de la guitarra de 6 cuerdas. En bajo puedes usar Oído y Tonalidad.</p>'; return; }
    const fn = { mapa: tabMapa, oido: tabOido, tono: tabTono, acomp: tabAcomp, tarjetas: tabCards }[t];
    const c = fn(body, show);
    if (typeof c === 'function') cleanup = c;
  };
  $('.mp-tabs', view).onclick = e => { const b = e.target.closest('button'); if (b) { history.replaceState(null, '', `#/mapas/${b.dataset.t}`); show(b.dataset.t); } };
  show(st.tab);
  return () => cleanup();
}

// ---------- Mapa ----------
function tabMapa(el) {
  let bar = 0, playing = false;
  const lp = new Looper();
  el.innerHTML = `
    <p class="lead small">La posición de la pentatónica que ya conoces, con el acorde que está sonando debajo. Toca un compás para ver su mapa, o ▶ para recorrerlo con la pista.</p>
    <div class="row wrap mp-play"></div>
    <div class="mp-strip"></div>
    <div class="st-head st-head-only st-show mp-head"></div>
    <div class="mp-fb st-show"></div>
    <div class="card mp-txt"></div>
    ${LEGEND}
    <div class="card mp-ctl"></div>
    <details class="card small mp-steps"><summary><b>Cómo practicar con el mapa</b></summary>
      <ol><li><b>Nombra el acorde</b> y mira su forma gris antes de tocar.</li>
      <li><b>Toca solo notas con número</b> en la posición; las grises son de paso.</li>
      <li><b>Termina cada frase en el doble anillo</b> (la 3ª del acorde). Primero sobre un solo acorde, en bucle.</li>
      <li><b>Cuando cambie el acorde, sigue la flecha:</b> 1 o 2 trastes y ya estás en el acorde nuevo.</li></ol>
      <p>Una cosa a la vez: primero aterrizar, después la flecha. Sube el tempo solo cuando te salga sin pensar.</p></details>
    <div class="stx" hidden></div>
    <details class="card small"><summary><b>¿Te perdiste en medio de la canción?</b></summary>
      <ul><li>Toca la fundamental de la tonalidad y escucha: si choca, el acorde cambió.</li>
      <li>En un blues, el compás 9 (el V) es el más fácil de reconocer: vuelve a contar desde ahí.</li>
      <li>Si no sabes si el acorde es mayor o menor, quédate en la 1 y la 5: sirven para los dos.</li>
      <li>Si una nota choca, muévete un traste: casi siempre llegas a una nota del acorde.</li>
      <li>Si el acorde no está en la lista, busca la nota que comparte con el anterior y sostenla.</li></ul></details>`;
  const fb = mountFretboard($('.mp-fb', el), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  zoomIn($('.mp-fb', el));
  el.classList.add('st-path');
  const stage = mountStage({
    bar: $('.stx', el), fb: $('.mp-fb', el),
    panels: { bars: $('.mp-strip', el), song: $('.mp-ctl', el), txt: $('.mp-txt', el), opc: $('.mp-play', el) },
    barHTML: () => { const p = progOf(st.prog); return `<button class="btn sm primary stx-go">${playing ? '■ Detener' : '▶ Recorrer'}</button><button class="btn sm" data-p="bars">Compases</button><button class="btn sm" data-p="song">🎵 ${esc(keyName(st.key, p.minor))} · posición ${st.k + 1}</button><button class="btn sm" data-p="txt">Explicación</button><button class="btn sm" data-p="opc">⏱ ${st.bpm}</button>`; },
    onLayout: () => draw(true),
  });
  $('.stx', el).addEventListener('click', e => { if (e.target.closest('.stx-go')) (playing ? stop() : play()); });

  function ctl() {
    const p = progOf(st.prog);
    $('.mp-ctl', el).innerHTML = `
      <b>Elige la canción</b>
      <label class="fld">Progresión <select class="m-prog">${MPROGS.map(x => `<option value="${x.id}" ${x.id === st.prog ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}${st.custom ? `<option value="custom" ${st.prog === 'custom' ? 'selected' : ''}>Tu lista: ${esc(st.custom.name)}</option>` : ''}</select></label>
      <div class="small muted">Tonalidad: <b>${esc(keyName(st.key, p.minor))}</b></div>
      <div class="tonics m-key">${[...Array(12).keys()].map(pc => `<button data-pc="${pc}" class="${pc === st.key ? 'on' : ''}">${esc(nn(bestTonic(pc, p.minor ? SCALES.menor : SCALES.mayor)))}</button>`).join('')}</div>
      <div class="row wrap"><div class="seg m-box"><button data-b="menor" class="${st.box === 'menor' ? 'on' : ''}">Pentatónica menor de ${esc(nn(bestTonic(st.key, SCALES.menor)))}</button><button data-b="mayor" class="${st.box === 'mayor' ? 'on' : ''}">Pentatónica mayor de ${esc(nn(bestTonic(st.key, SCALES.mayor)))}</button></div></div>
      <div class="seg m-k">${[0, 1, 2, 3, 4].map(k => `<button data-k="${k}" class="${st.k === k ? 'on' : ''}">Posición ${k + 1}</button>`).join('')}</div>
      <div class="row wrap"><div class="seg m-disp"><button data-d="fn" class="${st.display === 'fn' ? 'on' : ''}">Función (1-3-5)</button><button data-d="nota" class="${st.display === 'nota' ? 'on' : ''}">Notas</button></div>
        <label class="chk"><input type="checkbox" class="m-extra" ${st.extra ? 'checked' : ''}> + 2 notas: ${esc(extraLabel(st.box))}</label></div>`;
    $('.mp-play', el).innerHTML = `<button class="btn primary m-go" data-pedal="toggle">${playing ? '■ Detener' : '▶ Recorrer con la pista'}</button>
        <label>Tempo <select class="m-bpm">${[60, 70, 75, 80, 90, 100, 110].map(b => `<option ${b === st.bpm ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
        <button class="btn m-hear">🔊 Acorde</button><span class="small muted">${esc(progOf(st.prog).name)} en ${esc(keyName(st.key, progOf(st.prog).minor))}</span>`;
    $('.m-prog', el).onchange = e => { stop(); st.prog = e.target.value; const n = progOf(st.prog); st.key = n.key; st.box = n.box; bar = 0; ctl(); draw(true); };
    $('.m-key', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; st.key = Number(b.dataset.pc); ctl(); draw(true); };
    $('.m-box', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; st.box = b.dataset.b; ctl(); draw(true); };
    $('.m-k', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; st.k = Number(b.dataset.k); ctl(); draw(true); };
    $('.m-disp', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; st.display = b.dataset.d; ctl(); draw(); };
    $('.m-extra', el).onchange = e => { st.extra = e.target.checked; draw(); };
    $('.m-bpm', el).onchange = e => { st.bpm = Number(e.target.value); lp.bpm = st.bpm; stage?.refresh(); };
    $('.m-go', el).onclick = () => (playing ? stop() : play());
    $('.m-hear', el).onclick = () => { const p = progOf(st.prog), c = barChord(p, st.key, p.bars[bar]); playChord(chordMidis(c.pc, c.t), 0, 'down', 0.35); playNote(bassOf(c.pc), 0, 0.4, 1.2); };
  }
  function strip() {
    const p = progOf(st.prog);
    $('.mp-strip', el).innerHTML = `<div class="mp-bars">${p.bars.map((b, i) => { const c = barChord(p, st.key, b); return `<button class="mp-bar ${i === bar ? 'on' : ''}" data-i="${i}"><small>${i + 1}</small><b>${esc(cName(c.pc, c.t).split(' (')[0])}</b><small>${esc(degreeOf(p, b))}</small></button>`; }).join('')}</div>`;
    $('.mp-bars', el).onclick = e => { const b = e.target.closest('.mp-bar'); if (!b || playing) return; bar = Number(b.dataset.i); strip(); draw(); };
  }
  function draw(scroll = false) {
    const p = progOf(st.prog);
    const cur = barChord(p, st.key, p.bars[bar]);
    let j = bar + 1; while (j < bar + p.bars.length && p.bars[j % p.bars.length] === p.bars[bar]) j++;
    const nb = p.bars[j % p.bars.length], next = barChord(p, st.key, nb);
    const m = chordMap({ key: st.key, box: st.box, k: st.k, chord: cur, next, extra: st.extra, display: st.display });
    if (!m) { $('.mp-txt', el).innerHTML = '<p class="small">Esta posición no cabe en tu mástil; elige otra.</p>'; fb.update({ marks: [], arrows: [], range: null }); return; }
    fb.update({ frets: settings.frets, hand: settings.hand, marks: m.marks, arrows: m.arrows, range: [m.lo, m.hi] });
    if (scroll) fb.scrollToFret(m.lo + 2);
    const nextBars = j - bar;
    $('.mp-head', el).innerHTML = `<span class="muted">Compás ${bar + 1}/${p.bars.length}</span><span class="big">${esc(cName(cur.pc, cur.t).split(' (')[0])}</span><span class="muted">${m.third ? `aterriza en ${esc(m.third.name.split(' (')[0])} (${esc(m.third.fn)})` : 'termina en la 1'} · luego ${esc(cName(next.pc, next.t).split(' (')[0])}</span>`;
    $('.mp-txt', el).innerHTML = `<div class="small muted">Compás ${bar + 1} de ${p.bars.length} · ${esc(keyName(st.key, p.minor))} · posición ${st.k + 1}, trastes ${m.lo}–${m.hi}${nextBars > 1 ? ` · dura ${nextBars} compases` : ''}</div>${mapText(m, cur, next, degreeOf(p, p.bars[bar]))}`;
  }
  // Pista: compás de cuenta, luego acorde en 1 y 3 con el bajo en la fundamental.
  lp.cb = (i, t) => {
    const p = progOf(st.prog), b = Math.floor(i / 8) - 1, step = i % 8;
    if (b < 0) { if (step % 2 === 0) click(t, step ? 1 : 3); return; }
    const c = barChord(p, st.key, p.bars[b % p.bars.length]);
    if (step === 0) { playChord(chordMidis(c.pc, c.t), t, 'down', 0.24); playNote(bassOf(c.pc), t, 0.42, 0.9); }
    else if (step === 4) { playChord(chordMidis(c.pc, c.t), t, 'down', 0.15); playNote(bassOf(c.pc) + 7, t, 0.3, 0.8); }
  };
  lp.onStep = i => {
    if (!playing || i % 8) return;
    const p = progOf(st.prog), b = Math.floor(i / 8) - 1;
    if (b < 0) return;
    bar = b % p.bars.length; strip(); draw();
  };
  function play() { playing = true; lp.bpm = st.bpm; bar = 0; lp.start(); ctl(); strip(); if (!stage.landscape && settings.atril !== false) stage.setAtril(true); stage.setPanel(null); draw(true); }
  function stop() { if (!playing) return; playing = false; lp.stop(); ctl(); stage.setAtril(false); stage.refresh(); }
  ctl(); strip(); draw(true);
  return () => { stop(); stage.destroy(); el.classList.remove('st-path'); };
}

// ---------- Oído ----------
const EAR_MODES = [
  { id: 'i4', name: '¿I o IV?', opts: [0, 5] },
  { id: 'i5', name: '¿I o V?', opts: [0, 7] },
  { id: 'i45', name: '¿I, IV o V?', opts: [0, 5, 7] },
  { id: 'mm', name: '¿Mayor o menor?' },
  { id: 'ya', name: '¡Ya! Cuándo cambia' },
  { id: 'qc', name: 'Blues: ¿cambio rápido?' },
];
function tabOido(el) {
  const ear = progress.oido || (progress.oido = { best: {} });
  let mode = 'i45', q = 0, ok = 0, cur = null, busy = false;
  const lp = new Looper();
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const N = 10;
  el.innerHTML = `
    <p class="lead small">Para aterrizar a tiempo tienes que oír cuándo cambia el acorde. Escucha con audífonos o parlante; la app genera los ejercicios en una tonalidad al azar.</p>
    <div class="seg wrap e-modes">${EAR_MODES.map(m => `<button data-m="${m.id}" class="${m.id === mode ? 'on' : ''}">${esc(m.name)}</button>`).join('')}</div>
    <div class="card e-box"></div>
    <details class="card small"><summary><b>Pistas para el oído</b></summary><ul>
      <li>Escucha el <b>bajo</b>, no la guitarra: cuando el bajo salta, cambió el acorde.</li>
      <li>El <b>IV</b> suena a que la canción se abre o se aleja; el <b>V</b> suena a tensión que pide volver al I.</li>
      <li>En el blues de 12 compases el IV llega en el compás 5 (o en el 2 si hay cambio rápido) y el V en el 9.</li>
      <li>Mayor suena abierto y estable; menor, más oscuro. Compara cantando la 3ª.</li></ul></details>`;
  const box = $('.e-box', el);
  $('.e-modes', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; stopAll(); mode = b.dataset.m; el.querySelectorAll('.e-modes button').forEach(x => x.classList.toggle('on', x === b)); intro(); };
  function stopAll() { lp.stop(); timers.forEach(clearTimeout); timers.length = 0; busy = false; }
  const M = () => EAR_MODES.find(m => m.id === mode);
  function intro() {
    const best = ear.best[mode];
    const how = { i4: 'Suena el I dos veces y luego un acorde: ¿volvió el I o pasó al IV?', i5: 'Suena el I dos veces y luego un acorde: ¿es el I o el V?', i45: 'Suena el I dos veces y luego un acorde: ¿I, IV o V?', mm: 'Suena un acorde: ¿mayor o menor?', ya: 'Suena el I y en algún momento cambia. Toca "¡Ya!" justo cuando lo oigas cambiar; después dices a cuál fue.', qc: 'Suenan los 4 primeros compases de un blues. ¿El compás 2 pasa al IV (cambio rápido) o se queda en el I?' }[mode];
    box.innerHTML = `<p>${esc(how)}</p><p class="small muted">${N} preguntas${best != null ? ` · tu mejor resultado: ${best}/${N}` : ''}</p><button class="btn primary e-start">▶ Empezar</button>`;
    $('.e-start', box).onclick = () => { q = 0; ok = 0; ask(); };
  }
  function playProgression(chords, spb, onChange) {
    // chords: [{pc,t}] un acorde por compás de 4 pulsos; devuelve el tiempo de inicio de cada compás.
    const c = ac(), t0 = c.currentTime + 0.15, starts = [];
    chords.forEach((ch, i) => {
      const t = t0 + i * 4 * spb; starts.push(t);
      for (const k of [0, 2]) { playChord(chordMidis(ch.pc, ch.t), t + k * spb, 'down', k ? 0.16 : 0.26); playNote(bassOf(ch.pc) + (k ? 7 : 0), t + k * spb, 0.42, spb * 1.8); }
    });
    onChange?.(starts);
    return t0 + chords.length * 4 * spb;
  }
  function ask() {
    stopAll();
    if (q >= N) return finish();
    q++;
    const key = Math.floor(Math.random() * 12);
    const spb = 60 / 96;
    const head = `<div class="small muted">Pregunta ${q} de ${N} · aciertos ${ok}</div>`;
    if (mode === 'mm') {
      const pc = Math.floor(Math.random() * 12), t = Math.random() < 0.5 ? 'mayor' : 'menor';
      cur = { ans: t, play: () => { playChord(chordMidis(pc, t), 0, 'down', 0.35); playNote(bassOf(pc), 0, 0.4, 1.4); } };
      box.innerHTML = `${head}<p>¿Mayor o menor?</p><div class="row wrap e-ans"><button class="btn" data-a="mayor">Mayor</button><button class="btn" data-a="menor">Menor</button><button class="btn e-rep">🔁 Otra vez</button></div><p class="e-fb small"></p>`;
    } else if (mode === 'qc') {
      const quick = Math.random() < 0.5;
      const ch = [0, quick ? 5 : 0, 0, 0].map(o => ({ pc: mod(key + o, 12), t: 'dom7' }));
      cur = { ans: quick ? 'si' : 'no', play: () => playProgression(ch, spb) };
      box.innerHTML = `${head}<p>¿Hubo cambio rápido (el IV en el compás 2)?</p><div class="row wrap e-ans"><button class="btn" data-a="si">Sí, compás 2 al IV</button><button class="btn" data-a="no">No, siguió en el I</button><button class="btn e-rep">🔁 Otra vez</button></div><p class="e-fb small"></p>`;
    } else if (mode === 'ya') {
      const nI = 2 + Math.floor(Math.random() * 3), to = Math.random() < 0.5 ? 5 : 7;
      const ch = [...Array(nI).fill({ pc: key, t: 'mayor' }), { pc: mod(key + to, 12), t: 'mayor' }, { pc: mod(key + to, 12), t: 'mayor' }];
      let changeAt = 0, tapped = null;
      cur = { ans: String(to), stage: 'tap' };
      box.innerHTML = `${head}<p>Toca <b>¡Ya!</b> cuando cambie el acorde.</p><button class="btn primary wide e-ya">¡Ya!</button><p class="e-fb small"></p>`;
      const end = playProgression(ch.slice(0, nI + 1), spb * 0.85, s => { changeAt = s[nI]; });
      const lat = () => ac().outputLatency || ac().baseLatency || 0;
      $('.e-ya', box).onclick = () => {
        if (tapped != null) return;
        tapped = ac().currentTime - lat() - changeAt;
        const good = tapped > -0.12 && tapped < spb * 1.3;
        $('.e-fb', box).textContent = tapped < -0.12 ? 'Muy pronto: todavía no cambiaba.' : good ? `¡Bien! ${tapped < spb * 0.6 ? 'Justo a tiempo.' : 'Un poco tarde, pero lo oíste.'}` : 'Tarde: el cambio fue antes.';
        cur.tapOk = good;
      };
      later(() => {
        if (tapped == null) $('.e-fb', box).textContent = 'No tocaste ¡Ya!: el cambio fue en el compás ' + (nI + 1) + '.';
        box.insertAdjacentHTML('beforeend', `<p>¿A cuál cambió?</p><div class="row wrap e-ans"><button class="btn" data-a="5">IV</button><button class="btn" data-a="7">V</button></div>`);
        bindAns();
      }, (end - ac().currentTime) * 1000 + 200);
      return;
    } else {
      const opts = M().opts, to = opts[Math.floor(Math.random() * opts.length)];
      const ch = [{ pc: key, t: 'mayor' }, { pc: key, t: 'mayor' }, { pc: mod(key + to, 12), t: 'mayor' }];
      cur = { ans: String(to), play: () => playProgression(ch, spb) };
      box.innerHTML = `${head}<p>I, I y … ¿cuál?</p><div class="row wrap e-ans">${opts.map(o => `<button class="btn" data-a="${o}">${o === 0 ? 'I' : o === 5 ? 'IV' : 'V'}</button>`).join('')}<button class="btn e-rep">🔁 Otra vez</button></div><p class="e-fb small"></p>`;
    }
    cur.play();
    $('.e-rep', box).onclick = () => cur.play();
    bindAns();
  }
  function bindAns() {
    const a = $('.e-ans', box); if (!a) return;
    a.onclick = e => {
      const b = e.target.closest('button[data-a]'); if (!b || busy) return;
      busy = true;
      const right = b.dataset.a === cur.ans && (mode !== 'ya' || cur.tapOk === true);
      if (right) ok++;
      b.classList.add(b.dataset.a === cur.ans ? 'ok' : 'bad');
      a.querySelector(`[data-a="${cur.ans}"]`)?.classList.add('ok');
      const fb = box.querySelector('.e-fb') || box.appendChild(document.createElement('p'));
      if (mode !== 'ya') fb.textContent = right ? '¡Correcto!' : 'No: mira la respuesta marcada en verde.';
      later(() => { busy = false; ask(); }, 1400);
    };
  }
  function finish() {
    const prev = ear.best[mode];
    if (prev == null || ok > prev) ear.best[mode] = ok;
    saveProgress();
    box.innerHTML = `<p class="big">${ok}/${N}</p><p>${ok >= 9 ? 'Excelente oído para esto: pasa al siguiente ejercicio.' : ok >= 6 ? 'Vas bien: repite hasta llegar a 9.' : 'Repite con calma; escucha el bajo.'}</p><button class="btn primary e-again">Otra ronda</button>`;
    $('.e-again', box).onclick = () => { q = 0; ok = 0; ask(); };
  }
  intro();
  return stopAll;
}

// ---------- Tonalidad ----------
const ROOTS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function parseChordList(text) {
  const out = [];
  for (const raw of (text || '').replace(/[,|–-]+/g, ' ').trim().split(/\s+/).filter(Boolean)) {
    const tok = raw.replace(/^Do/i, 'C').replace(/^Re/i, 'D').replace(/^Mi/i, 'E').replace(/^Fa/i, 'F').replace(/^Sol/i, 'G').replace(/^La/i, 'A').replace(/^Si/i, 'B');
    const m = tok.match(/^([A-G])([#b♯♭]?)([^/]*)(\/.*)?$/);
    if (!m) throw new Error(`No reconozco "${raw}". Escribe acordes como Am, G, F#m, Bb7, Cmaj7, Dsus4.`);
    const pc = mod(ROOTS[m[1]] + (/[#♯]/.test(m[2]) ? 1 : /[b♭]/.test(m[2]) ? -1 : 0), 12);
    const s = m[3].toLowerCase();
    let t = 'mayor';
    if (/^(dim|°|o|m7b5|m7♭5|ø)/.test(s)) t = 'dism';
    else if (/^maj7|^m?aj7|^Δ/.test(m[3])) t = 'maj7';
    else if (/^(m|min|-)(?!aj)/.test(m[3])) t = /7/.test(s) ? 'm7' : 'menor';
    else if (/^7|^9|^13/.test(s)) t = 'dom7';
    out.push({ pc, t, raw });
  }
  return out;
}
const MAJ = [[0, 'mayor'], [2, 'menor'], [4, 'menor'], [5, 'mayor'], [7, 'mayor'], [9, 'menor'], [11, 'dism']];
const triadOf = t => (t === 'm7' ? 'menor' : t === 'dom7' || t === 'maj7' ? 'mayor' : t);
function fitIn(key, minor, c) {
  // Devuelve { deg, kind: 'diat'|'prest' } o null. Las menores usan la escala de su relativa mayor.
  const rel = minor ? mod(key + 3, 12) : key;
  const o = mod(c.pc - rel, 12), tr = triadOf(c.t);
  const d = MAJ.find(([iv, ty]) => iv === o && ty === tr);
  const oK = mod(c.pc - key, 12);
  const deg = ROMAN[oK];
  const label = (isMinorType(c.t) ? deg.replace(/[IV]+/, x => x.toLowerCase()) : deg) + (c.t === 'dom7' || c.t === 'm7' ? '7' : c.t === 'maj7' ? 'maj7' : c.t === 'dism' ? '°' : '');
  if (d) {
    const sev = c.t === 'dom7' ? o === 7 : c.t === 'maj7' ? o === 0 || o === 5 : true;
    return { label, kind: sev ? 'diat' : 'prest' };
  }
  if (!minor && tr === 'mayor' && [10, 3, 8].includes(oK)) return { label, kind: 'prest' };
  if (!minor && tr === 'menor' && oK === 5) return { label, kind: 'prest' };
  if (minor && tr === 'mayor' && oK === 7) return { label, kind: 'prest' };
  return null;
}
export function analyzeKey(chords) {
  if (!chords.length) return null;
  const pcs = chords.map(c => c.pc);
  const count = new Map(); chords.forEach(c => { const k = `${c.pc}:${triadOf(c.t)}`; count.set(k, (count.get(k) || 0) + 1); });
  const most = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
  // Blues: todos de séptima sobre I, IV y V.
  const allDom = chords.every(c => c.t === 'dom7');
  const cands = [];
  for (let k = 0; k < 12; k++) for (const minor of [false, true]) {
    const tonicT = minor ? 'menor' : 'mayor';
    const bluesOk = !minor && allDom && chords.every(c => [0, 5, 7].includes(mod(c.pc - k, 12))) && pcs.includes(k) && new Set(pcs).size > 1;
    const mBluesOk = minor && chords.some(c => c.t === 'm7') && chords.every(c => ([0, 5].includes(mod(c.pc - k, 12)) ? c.t === 'm7' : mod(c.pc - k, 12) === 7 && (c.t === 'm7' || c.t === 'dom7'))) && pcs.includes(k) && pcs.includes(mod(k + 5, 12));
    if (bluesOk || mBluesOk) {
      cands.push({ key: k, minor, blues: true, fits: chords.map(c => ({ label: ROMAN[mod(c.pc - k, 12)].replace(/[IV]+/, x => (isMinorType(c.t) ? x.toLowerCase() : x)) + (c.t === 'dom7' || c.t === 'm7' ? '7' : ''), kind: 'diat' })), score: 20 + (chords[0].pc === k ? 2 : 0) });
      continue;
    }
    const fits = chords.map(c => fitIn(k, minor, c));
    if (fits.some(f => !f)) continue;
    const isHome = c => c.pc === k && triadOf(c.t) === tonicT;
    const tests = { abre: isHome(chords[0]), cierra: isHome(chords[chords.length - 1]), descansa: most === `${k}:${tonicT}` };
    const has = chords.some(isHome);
    const borrowed = fits.filter(f => f.kind === 'prest').length;
    const score = (has ? 4 : 0) + (tests.abre ? 4 : 0) + (tests.cierra ? 3 : 0) + (tests.descansa ? 3 : 0) - borrowed * 3 + (minor ? -0.5 : 0);
    cands.push({ key: k, minor, fits, tests, has, borrowed, score });
  }
  cands.sort((a, b) => b.score - a.score);
  return cands.slice(0, 3);
}

function tabTono(el, show) {
  const EX = ['D A Bm G', 'E7 A7 E7 B7 A7 E7', 'Am G F G', 'C Am F G', 'Em7 A7 Dmaj7', 'G F C G', 'A C D', 'Dm C Bb C'];
  el.innerHTML = `
    <p class="lead small">Escribe los acordes de la canción y la app te dice en qué tonalidad está, el grado de cada acorde y cuáles son prestados. Con eso abres el mapa correcto.</p>
    <div class="card"><label class="fld"><span>Acordes (separados por espacio)</span><input class="t-in" placeholder="Ej.: D A Bm G" autocomplete="off"></label>
      <div class="row wrap small">${EX.map(x => `<button class="btn sm t-ex">${esc(x)}</button>`).join('')}</div>
      <div class="row wrap"><button class="btn primary t-go">Buscar tonalidad</button></div><div class="t-out"></div></div>
    <details class="card small"><summary><b>Cómo se reconoce la tonalidad</b></summary><ul>
      <li>La tonalidad es el acorde <b>"casa"</b>: suele abrir la canción, cerrarla y ser el que más suena.</li>
      <li>Si todos los acordes caben en una escala mayor, esa es la familia. La menor relativa usa los mismos acordes: decide cuál es la casa.</li>
      <li><b>Prestados:</b> en el rock son comunes el ♭VII, el ♭III y el ♭VI; no cambian la tonalidad.</li>
      <li><b>Blues:</b> tres acordes de séptima (I7, IV7, V7). La tonalidad es la del I.</li>
      <li><b>Sus, add, 9 y barras</b> (Dsus4, Cadd9, G/B): mira la letra de la raíz, antes de la barra.</li></ul></details>
    <div class="card"><b>Capo</b><p class="small muted">Con capo, la forma que ves no es la tonalidad que suena: suena tantos semitonos más arriba como el traste del capo.</p>
      <div class="row wrap"><label>Formas de <select class="c-shape">${[...Array(12).keys()].map(pc => `<option value="${pc}" ${pc === 7 ? 'selected' : ''}>${esc(nn(bestTonic(pc, SCALES.mayor)))}</option>`).join('')}</select></label>
      <label>Capo en <select class="c-fret">${[...Array(10).keys()].map(f => `<option ${f === 2 ? 'selected' : ''}>${f}</option>`).join('')}</select></label></div>
      <p class="c-out"></p><table class="c-tab small"></table></div>
    <div class="card"><b>Practica</b><p class="small muted">Una lista al azar: elige su tonalidad.</p><div class="t-pr"></div></div>`;
  const out = $('.t-out', el);
  const run = () => {
    let chords;
    try { chords = parseChordList($('.t-in', el).value); } catch (e) { out.innerHTML = `<p class="small bad-t">${esc(e.message)}</p>`; return; }
    if (!chords.length) { out.innerHTML = ''; return; }
    const res = analyzeKey(chords);
    if (!res.length) { out.innerHTML = '<p class="small">Estos acordes no caben juntos en una tonalidad mayor o menor (ni como blues). Revisa si alguno está mal escrito.</p>'; return; }
    const top = res[0];
    const kn = top.blues ? `Blues en ${nn(bestTonic(top.key, SCALES.mayor))}${top.minor ? ' menor' : ''}` : keyName(top.key, top.minor) + (top.minor ? '' : ' mayor');
    const why = top.blues ? 'Son acordes del blues de 12 compases sobre el I.' : ['abre', 'cierra', 'descansa'].filter(k => top.tests[k]).map(k => ({ abre: 'abre la lista', cierra: 'la cierra', descansa: 'es el que más suena' })[k]).join(', ');
    out.innerHTML = `<p class="big">${esc(kn)}</p>
      <p class="small">${top.blues ? esc(why) : why ? `El acorde casa ${esc(why)}.` : 'El acorde casa no abre ni cierra la lista: revisa la alternativa.'}${top.borrowed ? ` ${top.borrowed} acorde${top.borrowed > 1 ? 's' : ''} prestado${top.borrowed > 1 ? 's' : ''}.` : ''}</p>
      <div class="mp-bars">${chords.map((c, i) => `<span class="mp-bar ${top.fits[i].kind === 'prest' ? 'prest' : ''}"><b>${esc(c.raw)}</b><small>${esc(top.fits[i].label)}${top.fits[i].kind === 'prest' ? ' · prestado' : ''}</small></span>`).join('')}</div>
      ${res[1] ? `<p class="small muted">Otra posibilidad: ${esc(res[1].blues ? 'blues en ' + nn(bestTonic(res[1].key, SCALES.mayor)) : keyName(res[1].key, res[1].minor) + (res[1].minor ? '' : ' mayor'))}.</p>` : ''}
      <button class="btn t-map">Ver el mapa de esta lista ›</button>`;
    $('.t-map', out).onclick = () => {
      const minor = top.minor;
      const box = top.blues || minor || chords.some(c => [3, 10, 8].includes(mod(c.pc - top.key, 12)) && !minor) ? 'menor' : 'mayor';
      st.custom = { id: 'custom', name: chords.map(c => c.raw).join(' '), minor, box, key: top.key, bars: chords.map(c => ({ o: mod(c.pc - top.key, 12), t: c.t === 'dism' ? 'dism' : c.t })) };
      st.prog = 'custom'; st.key = top.key; st.box = box;
      history.replaceState(null, '', '#/mapas/mapa');
      show('mapa');
    };
  };
  $('.t-go', el).onclick = run;
  $('.t-in', el).onkeydown = e => { if (e.key === 'Enter') run(); };
  el.querySelectorAll('.t-ex').forEach(b => { b.onclick = () => { $('.t-in', el).value = b.textContent; run(); }; });
  const capo = () => {
    const sh = Number($('.c-shape', el).value), f = Number($('.c-fret', el).value);
    $('.c-out', el).innerHTML = `Formas de <b>${esc(nn(bestTonic(sh, SCALES.mayor)))}</b> con capo en el ${f} → suena en <b>${esc(nn(bestTonic(mod(sh + f, 12), SCALES.mayor)))}</b>. Abre el mapa en ${esc(nn(bestTonic(mod(sh + f, 12), SCALES.mayor)))}.`;
    const shapes = [0, 2, 4, 7, 9];
    $('.c-tab', el).innerHTML = `<tr><th>Capo</th>${shapes.map(s => `<th>${esc(nn(bestTonic(s, SCALES.mayor)).split(' (')[0])}</th>`).join('')}</tr>${[1, 2, 3, 4, 5, 7].map(c => `<tr><td>${c}</td>${shapes.map(s => `<td>${esc(nn(bestTonic(mod(s + c, 12), SCALES.mayor)).split(' (')[0])}</td>`).join('')}</tr>`).join('')}`;
  };
  $('.c-shape', el).onchange = capo; $('.c-fret', el).onchange = capo; capo();
  // Práctica: una progresión conocida, rotada, en una tonalidad al azar.
  const pr = $('.t-pr', el);
  const newQ = () => {
    const p = MPROGS[Math.floor(Math.random() * MPROGS.length)], key = Math.floor(Math.random() * 12);
    const uniq = []; p.bars.forEach((b, i) => { if (!i || p.bars[i - 1] !== b) uniq.push(b); });
    const list = uniq.map(b => { const c = barChord(p, key, b); return chordName(c.pc, c.t, 'americana'); });
    const minor = p.minor;
    pr.innerHTML = `<p class="big">${esc(list.join('  '))}</p><div class="tonics p-k">${[...Array(12).keys()].map(pc => `<button data-pc="${pc}">${esc(nn(bestTonic(pc, SCALES.mayor)).split(' (')[0])}</button>`).join('')}</div>
      <div class="seg p-q"><button data-m="0" class="on">Mayor</button><button data-m="1">Menor</button></div><div class="row wrap"><button class="btn p-ok">Comprobar</button><button class="btn p-new">Otra lista</button></div><p class="p-fb small"></p>`;
    let pick = null, pm = false;
    $('.p-k', pr).onclick = e => { const b = e.target.closest('button'); if (!b) return; pick = Number(b.dataset.pc); pr.querySelectorAll('.p-k button').forEach(x => x.classList.toggle('on', x === b)); };
    $('.p-q', pr).onclick = e => { const b = e.target.closest('button'); if (!b) return; pm = b.dataset.m === '1'; pr.querySelectorAll('.p-q button').forEach(x => x.classList.toggle('on', x === b)); };
    $('.p-new', pr).onclick = newQ;
    $('.p-ok', pr).onclick = () => {
      if (pick == null) { $('.p-fb', pr).textContent = 'Elige una nota.'; return; }
      const right = pick === key && pm === minor;
      $('.p-fb', pr).innerHTML = right ? `¡Correcto! ${esc(p.name)} en ${esc(keyName(key, minor))}.` : `No. Es <b>${esc(keyName(key, minor))}${minor ? '' : ' mayor'}</b> (${esc(p.name)}).`;
    };
  };
  newQ();
}

// ---------- Acompañar ----------
// Tríadas en 3 cuerdas vecinas y acordes de 7 en las 4 agudas, calculados para cualquier acorde.
function closeVoicings(pc, t, strings, maxFret = 15) {
  const tones = tonesPc(pc, t), need = new Set(tones);
  const res = [], seen = new Set();
  const rec = (i, fr) => {
    if (i === strings.length) {
      const pcsHere = fr.map((f, j) => mod(midiAt(strings[j], f), 12));
      if (new Set(pcsHere).size !== need.size || ![...need].every(x => pcsHere.includes(x))) return;
      const used = fr.filter(f => f > 0), span = used.length ? Math.max(...used) - Math.min(...used) : 0;
      if (span > 3 || (fr.includes(0) && Math.max(...fr) > 4)) return;
      const key = fr.join(','); if (seen.has(key)) return; seen.add(key);
      const bassIv = mod(pcsHere[0] - pc, 12);
      res.push({ fr, strings, lo: Math.min(...fr), bassIv, inv: bassIv === 0 ? 'Fundamental' : bassIv === 3 || bassIv === 4 ? '1ª inversión (3 abajo)' : bassIv === 7 ? '2ª inversión (5 abajo)' : '3ª inversión (7 abajo)' });
      return;
    }
    for (let f = 0; f <= maxFret; f++) {
      if (!tones.includes(mod(midiAt(strings[i], f), 12))) continue;
      if (fr.length && Math.abs(f - fr[0]) > 4 && f && fr[0]) continue;
      rec(i + 1, [...fr, f]);
    }
  };
  rec(0, []);
  return res.sort((a, b) => a.lo - b.lo);
}
const fullFrets = v => { const fr = Array(NS()).fill(-1); v.strings.forEach((s, j) => { fr[s] = v.fr[j]; }); return fr; };
const vMidis = v => v.strings.map((s, j) => midiAt(s, v.fr[j]));

const RHYTHMS = [
  { id: 'rock', name: 'Rock en corcheas', sub: 2, how: 'Todas las corcheas hacia abajo, más fuerte en 2 y 4.', at: (b, k) => ({ g: k % 4 === 2 ? 0.3 : 0.2, dir: 'down', len: 0.22 }) },
  { id: 'shuffle', name: 'Shuffle', sub: 3, how: 'Pulso en tresillos: largo-corto (1.ª y 3.ª del tresillo).', at: (b, k) => (k % 3 === 1 ? null : { g: k % 3 === 0 ? 0.26 : 0.16, dir: k % 3 ? 'up' : 'down', len: 0.18 }) },
  { id: 'balada', name: 'Balada', sub: 2, how: '↓ · ↓↑ · ↑↓↑: abierto y sin apuro.', at: (b, k) => ([0, 2, 3, 5, 6, 7].includes(k) ? { g: k === 0 ? 0.28 : 0.17, dir: [3, 5, 7].includes(k) ? 'up' : 'down', len: 0.5 } : null) },
  { id: 'pm', name: 'Corcheas con palm mute', sub: 2, how: 'Corcheas cortas y apagadas con el canto de la mano, en las cuerdas graves.', pm: true, at: (b, k) => ({ g: k % 2 ? 0.2 : 0.28, dir: 'down', len: 0.09 }) },
  { id: 'arpegio', name: 'Balada punteada', sub: 2, how: 'Una cuerda por corchea: grave, media, aguda, media.', arp: [0, 1, 2, 1, 0, 1, 2, 1] },
  { id: 'stop', name: 'Cortes (stop-time)', sub: 2, how: 'Un golpe en el 1 y silencio el resto del compás; el solo llena el hueco. El último compás de cada 4 va completo.', at: (b, k) => (b % 4 === 3 ? (k % 2 ? null : { g: 0.24, dir: 'down', len: 0.3 }) : k === 0 ? { g: 0.32, dir: 'down', len: 0.25 } : null) },
  { id: 'boogie', name: 'Boogie en dos cuerdas', sub: 3, how: 'Fundamental + 5ª y fundamental + 6ª, alternando, en las 2 cuerdas graves, con shuffle.', boogie: true },
  { id: '128', name: 'Blues lento en 12/8', sub: 3, how: 'Cuatro pulsos de tres: acorde suave en cada tresillo, acento en el pulso.', at: (b, k) => ({ g: k % 3 ? 0.12 : 0.22, dir: 'down', len: 0.3 }) },
];

function tabAcomp(el) {
  const sa = { pc: 9, t: 'mayor', set: 'gbe', prog: 'blues', key: 9, rh: 'shuffle', bpm: 85 };
  const lp = new Looper();
  let playing = false, bar = 0, prevV = null;
  el.innerHTML = `
    <p class="lead small">Cuando no es tu solo, tocas detrás de otro. Tríadas en las cuerdas agudas: el acorde completo en tres notas, sin pisar al bajo ni al solista.</p>
    <div class="card a-ctl"></div><div class="a-fb"></div><div class="a-cards row wrap"></div>
    <div class="card"><b>Ritmo sobre una progresión</b><div class="a-rctl"></div><p class="a-now big center"></p></div>
    <details class="card small"><summary><b>Cómo acompañar un solo</b></summary><ul>
      <li><b>Deja espacio:</b> si el solista toca en la zona media, sube a las tríadas agudas o baja el volumen.</li>
      <li><b>No dobles al bajo:</b> el bajo ya hace la fundamental grave; tú pon la 3ª y la 5ª arriba.</li>
      <li><b>Ritmo constante y simple:</b> el solista se apoya en ti para no perderse.</li>
      <li><b>Sube y baja con el solo:</b> más suave al comenzar, más intenso cuando el solo crece.</li>
      <li><b>Pasar el turno:</b> termina tu vuelta en la fundamental al final de la forma, mira al siguiente y baja tu volumen.</li></ul></details>`;
  const fb = mountFretboard($('.a-fb', el), { frets: settings.frets, hand: settings.hand, marks: [], onTap: (s, f) => playNote(midiAt(s, f)) });
  zoomIn($('.a-fb', el));
  const SETS = { gbe: [3, 4, 5], dgb: [2, 3, 4], dgbe: [2, 3, 4, 5] };
  const voices = () => closeVoicings(sa.pc, sa.t, SETS[sa.t === 'dom7' || sa.t === 'm7' ? 'dgbe' : sa.set]);
  function ctl() {
    const sev = sa.t === 'dom7' || sa.t === 'm7';
    $('.a-ctl', el).innerHTML = `<div class="tonics a-key">${[...Array(12).keys()].map(pc => `<button data-pc="${pc}" class="${pc === sa.pc ? 'on' : ''}">${esc(nn(bestTonic(pc, SCALES.mayor)).split(' (')[0])}</button>`).join('')}</div>
      <div class="row wrap"><div class="seg a-t">${[['mayor', 'Mayor'], ['menor', 'Menor'], ['dom7', '7'], ['m7', 'm7']].map(([k, n]) => `<button data-t="${k}" class="${sa.t === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${sev ? '<span class="small muted">Acordes de 7 en las 4 cuerdas agudas (4-3-2-1)</span>' : `<div class="seg a-set"><button data-s="gbe" class="${sa.set === 'gbe' ? 'on' : ''}">Cuerdas 3-2-1</button><button data-s="dgb" class="${sa.set === 'dgb' ? 'on' : ''}">Cuerdas 4-3-2</button></div>`}</div>`;
    $('.a-key', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; sa.pc = Number(b.dataset.pc); ctl(); draw(); };
    $('.a-t', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; sa.t = b.dataset.t; ctl(); draw(); };
    $('.a-set', el)?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; sa.set = b.dataset.s; ctl(); draw(); });
  }
  const fnLab = (v, j) => FN[mod(midiAt(v.strings[j], v.fr[j]) - sa.pc, 12)];
  function draw() {
    const vs = voices();
    const marks = [];
    vs.forEach(v => v.strings.forEach((s, j) => { if (!marks.some(m => m.s === s && m.f === v.fr[j])) { const l = fnLab(v, j); marks.push({ s, f: v.fr[j], label: l, cls: l === '1' ? 'm-1' : /3/.test(l) ? 'm-3' : /7/.test(l) ? 'm-7' : 'm-5', shape: l === '1' ? 'sq' : /7/.test(l) ? 'dia' : null }); } }));
    fb.update({ marks, arrows: [], range: null });
    $('.a-cards', el).innerHTML = vs.length ? vs.map((v, i) => `<div class="card center a-v"><div><b>${esc(v.inv)}</b></div>${chordSVG({ frets: fullFrets(v), fingers: null, name: '' }, settings.hand, 0.8)}<div class="small muted">${v.strings.map((s, j) => fnLab(v, j)).join(' · ')} (de grave a aguda)</div><button class="btn sm a-play" data-i="${i}">▶</button></div>`).join('') : '<p class="small">No hay formas cómodas para este acorde en esas cuerdas.</p>';
    $('.a-cards', el).onclick = e => { const b = e.target.closest('.a-play'); if (!b) return; playChord(vMidis(vs[Number(b.dataset.i)]), 0, 'down', 0.35, 0.05); };
  }
  // Voz más cercana a la anterior (para que las tríadas se muevan poco).
  function nearest(pc, t, near) {
    const vs = closeVoicings(pc, t, t === 'dom7' || t === 'm7' ? SETS.dgbe : SETS[sa.set], 14);
    if (!vs.length) return null;
    const c = near ? near.lo : 5;
    return vs.sort((a, b) => Math.abs(a.lo - c) - Math.abs(b.lo - c))[0];
  }
  function rctl() {
    const R = RHYTHMS.find(r => r.id === sa.rh);
    $('.a-rctl', el).innerHTML = `<div class="row wrap"><label>Progresión <select class="r-prog">${MPROGS.map(p => `<option value="${p.id}" ${p.id === sa.prog ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label>en <select class="r-key">${[...Array(12).keys()].map(pc => `<option value="${pc}" ${pc === sa.key ? 'selected' : ''}>${esc(nn(bestTonic(pc, SCALES.mayor)).split(' (')[0])}</option>`).join('')}</select></label></div>
      <div class="seg wrap r-rh">${RHYTHMS.map(r => `<button data-r="${r.id}" class="${r.id === sa.rh ? 'on' : ''}">${esc(r.name)}</button>`).join('')}</div>
      <p class="small muted">${esc(R.how)}</p>
      <div class="row wrap"><button class="btn primary r-go" data-pedal="toggle">${playing ? '■ Detener' : '▶ Tocar'}</button><label>Tempo <select class="r-bpm">${[60, 70, 80, 85, 90, 100, 110, 120].map(b => `<option ${b === sa.bpm ? 'selected' : ''}>${b}</option>`).join('')}</select></label></div>`;
    $('.r-prog', el).onchange = e => { stop(); sa.prog = e.target.value; rctl(); };
    $('.r-key', el).onchange = e => { stop(); sa.key = Number(e.target.value); rctl(); };
    $('.r-rh', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; stop(); sa.rh = b.dataset.r; rctl(); };
    $('.r-bpm', el).onchange = e => { sa.bpm = Number(e.target.value); lp.bpm = sa.bpm; };
    $('.r-go', el).onclick = () => (playing ? stop() : play());
  }
  const pr = () => MPROGS.find(p => p.id === sa.prog);
  lp.cb = (i, t) => {
    const R = RHYTHMS.find(r => r.id === sa.rh), per = 4 * R.sub, b = Math.floor(i / per) - 1, k = i % per;
    if (b < 0) { if (k % R.sub === 0) click(t, k ? 1 : 3); return; }
    const p = pr(), c = barChord(p, sa.key, p.bars[b % p.bars.length]);
    const dur = 60 / sa.bpm / R.sub;
    if (k === 0) { const v = nearest(c.pc, c.t, prevV); if (v) prevV = v; playNote(bassOf(c.pc) - 12, t, 0.5, dur * per * 0.9); }
    if (R.boogie) {
      if (k % 3 === 1) return;
      const r0 = bassOf(c.pc), six = mod(Math.floor(k / 3), 4) >= 2;
      playNote(r0, t, 0.32, dur * 1.6); playNote(r0 + (six ? 9 : 7), t, 0.26, dur * 1.6);
      return;
    }
    if (R.arp) { if (prevV) { const m = vMidis(prevV); playNote(m[R.arp[k] % m.length], t, 0.3, dur * 2.5); } return; }
    const a = R.at(b, k);
    if (!a) return;
    const m = R.pm ? [bassOf(c.pc), bassOf(c.pc) + 7, bassOf(c.pc) + 12] : prevV ? vMidis(prevV) : chordMidis(c.pc, c.t);
    m.forEach((x, j) => playNote(x, t + j * (a.dir === 'up' ? -0.01 : 0.012) + 0.012 * (a.dir === 'up' ? m.length : 0), a.g, a.len));
  };
  lp.onStep = i => {
    if (!playing) return;
    const R = RHYTHMS.find(r => r.id === sa.rh), per = 4 * R.sub;
    if (i % per) return;
    const b = Math.floor(i / per) - 1;
    if (b < 0) { $('.a-now', el).textContent = 'Cuenta…'; return; }
    const p = pr(); bar = b % p.bars.length;
    const c = barChord(p, sa.key, p.bars[bar]);
    $('.a-now', el).textContent = `${bar + 1}: ${cName(c.pc, c.t)}`;
    if (prevV) { const l = (v, j) => FN[mod(midiAt(v.strings[j], v.fr[j]) - c.pc, 12)]; fb.update({ marks: prevV.strings.map((s, j) => ({ s, f: prevV.fr[j], label: l(prevV, j), cls: l(prevV, j) === '1' ? 'm-1' : 'm-3', shape: l(prevV, j) === '1' ? 'sq' : null })), arrows: [] }); fb.scrollToFret(prevV.lo + 1); }
  };
  function play() { playing = true; prevV = null; lp.bpm = sa.bpm; lp.sub = RHYTHMS.find(r => r.id === sa.rh).sub; lp.start(); rctl(); }
  function stop() { if (!playing) return; playing = false; lp.stop(); rctl(); $('.a-now', el).textContent = ''; draw(); }
  ctl(); draw(); rctl();
  return stop;
}

// ---------- Tarjetas ----------
function tabCards(el) {
  const tj = progress.tarjetas || (progress.tarjetas = { ok: 0, seen: 0 });
  let deck = [], cur = null, fb = null, done = 0, right = 0;
  el.innerHTML = `
    <p class="lead small">Repaso con la guitarra en la mano: la tarjeta dice qué acorde suena y a cuál va. Toca, aterriza y piensa el paso; luego da vuelta la tarjeta para comprobar.</p>
    <div class="card k-ctl"></div><div class="card k-card"></div>
    <p class="small muted k-stat"></p>`;
  const ctl = () => {
    $('.k-ctl', el).innerHTML = `<div class="row wrap"><label>Progresión <select class="k-prog"><option value="all" ${st.cardsProg === 'all' ? 'selected' : ''}>Todas mezcladas</option>${MPROGS.map(p => `<option value="${p.id}" ${p.id === st.cardsProg ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label>Tonalidad <select class="k-key"><option value="-1" ${st.cardsKey === -1 ? 'selected' : ''}>Al azar</option>${[...Array(12).keys()].map(pc => `<option value="${pc}" ${pc === st.cardsKey ? 'selected' : ''}>${esc(nn(bestTonic(pc, SCALES.mayor)).split(' (')[0])}</option>`).join('')}</select></label>
      <button class="btn k-new">Nuevo mazo</button></div>`;
    $('.k-prog', el).onchange = e => { st.cardsProg = e.target.value; build(); };
    $('.k-key', el).onchange = e => { st.cardsKey = Number(e.target.value); build(); };
    $('.k-new', el).onclick = build;
  };
  function build() {
    const progs = st.cardsProg === 'all' ? MPROGS : [progOf(st.cardsProg)];
    deck = [];
    for (const p of progs) {
      const key = st.cardsKey >= 0 ? st.cardsKey : Math.floor(Math.random() * 12);
      const seen = new Set();
      p.bars.forEach((b, i) => {
        let j = i + 1; while (j < i + p.bars.length && p.bars[j % p.bars.length] === b) j++;
        const nb = p.bars[j % p.bars.length];
        if (nb === b) return;
        const id = `${b.o}${b.t}>${nb.o}${nb.t}`; if (seen.has(id)) return; seen.add(id);
        deck.push({ p, key, b, nb, bar: i });
      });
    }
    deck = shuffle(deck); done = 0; right = 0;
    nextCard();
  }
  function nextCard() {
    cur = deck.shift();
    const box = $('.k-card', el);
    if (!cur) { box.innerHTML = `<p class="big">Mazo terminado</p><p>${right} de ${done} a la primera.</p><button class="btn primary k-again">Otro mazo</button>`; $('.k-again', box).onclick = build; stat(); return; }
    const { p, key, b, nb, bar } = cur, c = barChord(p, key, b), n = barChord(p, key, nb);
    const k = p.box === 'mayor' ? 1 : 0;
    cur.k = k;
    box.innerHTML = `<div class="small muted">${esc(p.name)} en ${esc(keyName(key, p.minor))} · posición ${k + 1}</div>
      <p class="big">${esc(cName(c.pc, c.t))} <small class="muted">(${esc(degreeOf(p, b))})</small> → ${esc(cName(n.pc, n.t))} <small class="muted">(${esc(degreeOf(p, nb))})</small></p>
      <p class="small">¿Qué notas se encienden, dónde aterrizas y cuál es el paso más corto al siguiente acorde?</p>
      <div class="row wrap"><button class="btn k-hear">🔊 Escuchar el cambio</button><button class="btn primary k-flip">Dar vuelta</button></div>
      <div class="k-back" hidden><div class="k-fb"></div><div class="k-txt"></div><div class="row wrap"><button class="btn k-good">✓ Me salió</button><button class="btn k-bad">↻ Repasar</button></div></div>`;
    $('.k-hear', box).onclick = () => { const t = ac().currentTime + 0.05; playChord(chordMidis(c.pc, c.t), t, 'down', 0.3); playNote(bassOf(c.pc), t, 0.4, 1.4); playChord(chordMidis(n.pc, n.t), t + 1.6, 'down', 0.3); playNote(bassOf(n.pc), t + 1.6, 0.4, 1.4); };
    $('.k-flip', box).onclick = () => {
      $('.k-back', box).hidden = false; $('.k-flip', box).hidden = true;
      const m = chordMap({ key, box: p.box, k, chord: c, next: n });
      fb = mountFretboard($('.k-fb', box), { frets: settings.frets, hand: settings.hand, marks: m.marks, arrows: m.arrows, range: [m.lo, m.hi], onTap: (s, f) => playNote(midiAt(s, f)) });
      zoomIn($('.k-fb', box));
      fb.scrollToFret(m.lo + 2);
      $('.k-txt', box).innerHTML = mapText(m, c, n, degreeOf(p, b));
    };
    $('.k-good', box).onclick = () => { done++; if (!cur.again) right++; tj.ok++; tj.seen++; saveProgress(); nextCard(); };
    $('.k-bad', box).onclick = () => { done++; tj.seen++; saveProgress(); deck.push({ ...cur, again: true }); toast('Vuelve al final del mazo'); nextCard(); };
    stat();
  }
  const stat = () => { $('.k-stat', el).textContent = `Quedan ${deck.length + (cur ? 1 : 0)} tarjetas · en total has repasado ${tj.seen} (${tj.ok} bien).`; };
  ctl(); build();
}
