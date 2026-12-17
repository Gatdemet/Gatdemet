// Pestaña Acordes (guitarra): diccionario con inversiones, acordes de la tonalidad "con color" y tríadas por cuerdas.
// Todas las digitaciones las calcula la app (theory.js: chordVoicings, genVoicings, stringTriads).
import {
  CHORD_TYPES, TONE_NAME, SCALES, bestTonic, spellScale, chordTones, chordVoicings, genVoicings, chordSpec, specMidis,
  stringTriads, latin, letter, pcOf, mod, midiAt,
} from './theory.js';
import { settings } from './store.js';
import { mountFretboard } from './fretboard.js';
import { playChord } from './audio.js';
import { $, $$, esc } from './ui.js';

const MINORISH = ['menor', 'm7', 'dism'];
const BTN = { mayor: 'Mayor', menor: 'Menor', dom7: '7', m7: 'm7', maj7: 'maj7', add9: 'add9', sus2: 'sus2', sus4: 'sus4', pow5: '5 (quinta)', dism: '° (dism.)' };
const st = {
  mode: 'dic',
  dic: { pc: 0, type: 'mayor', bass: 0 },
  key: { pc: 0, color: true, i4: 'add9', sel: 0, bass: 0 },
  tri: { pc: 0, rs: 1, open: true, sel: null },
};

// Nombre escrito de un acorde (y su bajo, si es inversión) según la notación elegida.
const fmt = (lat, am) => (settings.notation === 'latina' ? lat : settings.notation === 'americana' ? am : `${lat} (${am})`);
const short = n => (settings.notation === 'americana' ? letter(n) : latin(n));
function nameOf(root, type, bass = null) {
  const t = CHORD_TYPES[type];
  return fmt(latin(root) + t.latSuf + (bass ? `/${latin(bass)}` : ''), letter(root) + t.suf + (bass ? `/${letter(bass)}` : ''));
}
const rootNoteFor = (pc, type) => bestTonic(pc, MINORISH.includes(type) ? SCALES.menor : SCALES.mayor);

// Selector de bajo (inversiones) + tarjetas de digitación.
function voicingsBlock(box, root, type, bassIdx, h, onBass) {
  const t = CHORD_TYPES[type];
  const tones = chordTones(root, type);
  const pc = pcOf(root);
  const bass = bassIdx > 0 ? tones[bassIdx] : null;
  const name = nameOf(root, type, bass);
  let list;
  if (!bass) {
    list = chordVoicings(pc, type);
    const keys = new Set(list.map(v => v.frets.join(',')));
    const more = list.some(v => v.shape) ? genVoicings(pc, type).filter(v => !keys.has(v.frets.join(',')) && !v.open) : [];
    list = [...list.map(v => ({ ...v, group: 'main' })), ...more.map(v => ({ ...v, group: 'more' }))];
  } else list = genVoicings(pc, type, { bassPc: pcOf(bass) });
  const cards = g => list.filter(v => (g ? v.group === g : true)).map(v => h.voicingCard(v, name, v.kind)).join('');
  box.innerHTML = `
    <div class="seg wrap ch-bass">${tones.map((n, i) => `<button data-i="${i}" class="${i === bassIdx ? 'on' : ''}">${i === 0 ? 'Raíz en el bajo' : `/${esc(short(n))} (${TONE_NAME[t.iv[i]]})`}</button>`).join('')}</div>
    <h2 class="ch-title">${esc(name)} · ${tones.map(n => esc(short(n))).join(', ')}</h2>
    ${!list.length ? '<p class="muted">No encontré una digitación cómoda con esa nota en el bajo.</p>'
      : !bass && list.some(v => v.group === 'more') ? `<div class="voicings">${cards('main')}</div><h3>Más digitaciones por el mástil</h3><div class="voicings">${cards('more')}</div>`
        : `<div class="voicings">${cards()}</div>`}`;
  h.bindVoicingCards(box);
  $('.ch-bass', box).onclick = e => { const b = e.target.closest('button'); if (b) onBass(Number(b.dataset.i)); };
}

// ---------- Modo 1: diccionario ----------
function drawDic(box, h) {
  const d = st.dic;
  box.innerHTML = `<div class="card controls">
      <div class="tonics ch-ton">${h.TONIC_BTNS.map(x => `<button data-pc="${x.pc}" class="${d.pc === x.pc ? 'on' : ''}">${x.label}</button>`).join('')}</div>
      <div class="seg wrap ch-type">${Object.entries(CHORD_TYPES).map(([k, x]) => `<button data-t="${k}" title="${x.name}" class="${d.type === k ? 'on' : ''}">${BTN[k]}</button>`).join('')}</div>
    </div>
    <div class="ch-body"></div>
    <p class="muted small">Las cejillas usan la forma de Mi (E, raíz en la 6ª cuerda) y la forma de La (A, raíz en la 5ª). El número a la izquierda del diagrama es el traste inicial. Las inversiones ponen otra nota del acorde en el bajo (por ejemplo Do/Sol = C/G). En algunos cancioneros el sus2 aparece como "sus9".</p>`;
  const body = () => voicingsBlock($('.ch-body', box), rootNoteFor(d.pc, d.type), d.type, d.bass, h, i => { d.bass = i; body(); });
  $('.ch-ton', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; d.pc = Number(b.dataset.pc); d.bass = 0; drawDic(box, h); };
  $('.ch-type', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; d.type = b.dataset.t; d.bass = 0; drawDic(box, h); };
  body();
}

// ---------- Modo 2: acordes de la tonalidad con color ----------
const BASIC = ['mayor', 'menor', 'menor', 'mayor', 'mayor', 'menor', 'dism'];
const DEGS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const PROGS = [['I – V – vi – IV', [0, 4, 5, 3]], ['I – vi – IV – V', [0, 5, 3, 4]], ['vi – IV – I – V', [5, 3, 0, 4]], ['ii – V – I', [1, 4, 0]], ['I – IV – V – I', [0, 3, 4, 0]]];
let timers = [];
const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

function keyChords() {
  const k = st.key;
  const notes = spellScale(bestTonic(k.pc, SCALES.mayor), SCALES.mayor);
  const types = k.color ? [k.i4, 'm7', 'm7', k.i4, 'sus4', 'm7', 'dism'] : BASIC;
  return notes.map((n, i) => ({ n, type: types[i], deg: DEGS[i], pc: pcOf(n) }));
}
function drawKey(box, h) {
  const k = st.key;
  const ch = keyChords();
  const tonic = ch[0].n, rel = ch[5].n;
  box.innerHTML = `<div class="card controls">
      <div class="tonics ch-ton">${h.TONIC_BTNS.map(x => `<button data-pc="${x.pc}" class="${k.pc === x.pc ? 'on' : ''}">${x.label}</button>`).join('')}</div>
      <div class="row wrap"><div class="seg k-color"><button data-c="0" class="${k.color ? '' : 'on'}">Básicos</button><button data-c="1" class="${k.color ? 'on' : ''}">Con color</button></div>
      ${k.color ? `<div class="seg k-i4"><span class="seg-l">I y IV:</span><button data-v="add9" class="${k.i4 === 'add9' ? 'on' : ''}">add9</button><button data-v="sus2" class="${k.i4 === 'sus2' ? 'on' : ''}">sus2</button></div>` : ''}</div>
    </div>
    <p class="small">Tonalidad de <b>${esc(short(tonic))} mayor</b> (y su relativa <b>${esc(short(rel))} menor</b>, que usa los mismos acordes). Toca un acorde para oírlo y ver sus digitaciones.</p>
    <div class="kchips">${ch.map((c, i) => `<button class="kc ${i === k.sel ? 'on' : ''}" data-i="${i}"><small>${c.deg}</small><b>${esc(short(c.n) + CHORD_TYPES[c.type][settings.notation === 'americana' ? 'suf' : 'latSuf'])}</b></button>`).join('')}</div>
    <div class="row wrap k-progs">${PROGS.map(([l], i) => `<button class="btn sm" data-p="${i}">▶ ${l}</button>`).join('')}</div>
    <div class="k-body"></div>
    <p class="muted small">${k.color ? 'Con color: el I y el IV llevan la 9ª (add9) o cambian la 3ª por la 2ª (sus2); los menores ii, iii y vi llevan 7ª (m7); el V cambia la 3ª por la 4ª (sus4). El vii° se usa poco; está para completar la tonalidad.' : 'Los siete acordes básicos de la escala mayor: I, IV y V mayores; ii, iii y vi menores; vii° disminuido.'}</p>`;
  const body = () => { const c = ch[k.sel]; voicingsBlock($('.k-body', box), c.n, c.type, k.bass, h, i => { k.bass = i; body(); }); };
  const sel = i => { k.sel = i; k.bass = 0; $$('.kc', box).forEach((x, j) => x.classList.toggle('on', j === i)); body(); };
  $('.ch-ton', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; k.pc = Number(b.dataset.pc); k.bass = 0; stopTimers(); drawKey(box, h); };
  $('.k-color', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; k.color = b.dataset.c === '1'; k.bass = 0; stopTimers(); drawKey(box, h); };
  const i4 = $('.k-i4', box); if (i4) i4.onclick = e => { const b = e.target.closest('button'); if (!b) return; k.i4 = b.dataset.v; k.bass = 0; drawKey(box, h); };
  $('.kchips', box).onclick = e => {
    const b = e.target.closest('.kc'); if (!b) return;
    const i = Number(b.dataset.i); sel(i);
    playChord(specMidis(chordSpec(ch[i].pc, ch[i].type)), 0, 'down', 0.4);
  };
  $('.k-progs', box).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    stopTimers();
    const seq = PROGS[Number(b.dataset.p)][1];
    seq.forEach((i, j) => timers.push(setTimeout(() => {
      $$('.kc', box).forEach((x, q) => x.classList.toggle('play', q === i));
      playChord(specMidis(chordSpec(ch[i].pc, ch[i].type)), 0, 'down', 0.35);
    }, j * 1300)));
    timers.push(setTimeout(() => $$('.kc', box).forEach(x => x.classList.remove('play')), seq.length * 1300));
  };
  body();
}

// ---------- Modo 3: tríadas por cuerdas ----------
function drawTri(box, h) {
  const T = st.tri;
  const list = stringTriads(T.pc, T.rs, T.open);
  const maxF = Math.max(...list.flatMap(t => t.frets));
  const nameT = t => short(t.note) + (t.type === 'menor' ? 'm' : t.type === 'dism' ? '°' : '');
  box.innerHTML = `<div class="card controls">
      <div class="tonics ch-ton">${h.TONIC_BTNS.map(x => `<button data-pc="${x.pc}" class="${T.pc === x.pc ? 'on' : ''}">${x.label}</button>`).join('')}</div>
      <div class="row wrap"><div class="seg t-rs"><button data-r="1" class="${T.rs === 1 ? 'on' : ''}">Raíz en 5ª cuerda</button><button data-r="2" class="${T.rs === 2 ? 'on' : ''}">Raíz en 4ª cuerda</button></div>
      <div class="seg t-open"><button data-o="1" class="${T.open ? 'on' : ''}">Abiertas</button><button data-o="0" class="${T.open ? '' : 'on'}">Cerradas</button></div></div>
    </div>
    <p class="small">Las 7 tríadas de <b>${esc(short(list.find(t => t.deg === 'I').note))} mayor</b> con la raíz en la ${T.rs === 1 ? '5ª' : '4ª'} cuerda, desde la cejuela hacia arriba. ${T.open ? 'Abiertas: raíz, quinta en la cuerda siguiente y la tercera una octava arriba, saltando una cuerda (suenan más amplias).' : 'Cerradas: raíz, tercera y quinta en tres cuerdas seguidas.'}</p>
    <div class="kchips t-chips">${list.map((t, i) => `<button class="kc ${i === T.sel ? 'on' : ''}" data-i="${i}"><small>${t.deg} · traste ${t.root}</small><b>${esc(nameT(t))}</b></button>`).join('')}</div>
    <div class="row wrap"><button class="btn primary t-run">▶ Recorrer la tonalidad</button><button class="btn t-all">Ver todas</button></div>
    <div class="fbw t-fb"></div>
    <div class="voicings t-cards">${list.map(t => h.voicingCard({ frets: t.frets, fingers: null }, nameT(t), `${t.deg} · traste ${t.root}`)).join('')}</div>`;
  h.bindVoicingCards($('.t-cards', box));
  const fb = mountFretboard($('.t-fb', box), { frets: Math.max(settings.frets, maxF + 1), hand: settings.hand, marks: [] });
  const marks = () => list.flatMap((t, i) => {
    const tones = chordTones(t.note, t.type === 'dism' ? 'dism' : t.type);
    return t.frets.map((f, s) => {
      if (f < 0) return null;
      const pc = mod(midiAt(s, f), 12);
      const n = tones.find(x => pcOf(x) === pc);
      const on = T.sel == null || T.sel === i;
      return { s, f, cls: `${pc === t.pc ? 'root' : 'note'}${on ? '' : ' dim'}`, label: short(n), sub: s === T.rs ? t.deg : undefined };
    }).filter(Boolean);
  });
  const draw = () => { fb.update({ marks: marks() }); $$('.t-chips .kc', box).forEach((x, j) => x.classList.toggle('on', j === T.sel)); };
  const pick = i => { T.sel = i; draw(); playChord(specMidis({ frets: list[i].frets }), 0, 'down', 0.4); };
  $('.ch-ton', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; T.pc = Number(b.dataset.pc); T.sel = null; stopTimers(); drawTri(box, h); };
  $('.t-rs', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; T.rs = Number(b.dataset.r); T.sel = null; stopTimers(); drawTri(box, h); };
  $('.t-open', box).onclick = e => { const b = e.target.closest('button'); if (!b) return; T.open = b.dataset.o === '1'; T.sel = null; stopTimers(); drawTri(box, h); };
  $('.t-chips', box).onclick = e => { const b = e.target.closest('.kc'); if (b) pick(Number(b.dataset.i)); };
  $('.t-all', box).onclick = () => { stopTimers(); T.sel = null; draw(); };
  $('.t-run', box).onclick = () => { stopTimers(); list.forEach((_, i) => timers.push(setTimeout(() => pick(i), i * 1100))); };
  draw();
}

// h: { voicingCard, bindVoicingCards, TONIC_BTNS } (de app.js)
export function viewChordsTab(view, h) {
  const MODES = [['dic', 'Diccionario'], ['key', 'De la tonalidad'], ['tri', 'Tríadas']];
  view.innerHTML = `<h1>Acordes</h1>
    <div class="seg wrap ch-mode">${MODES.map(([k, l]) => `<button data-m="${k}" class="${st.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="ch-box"></div>`;
  const box = $('.ch-box', view);
  const draw = () => { stopTimers(); (st.mode === 'key' ? drawKey : st.mode === 'tri' ? drawTri : drawDic)(box, h); };
  $('.ch-mode', view).onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    st.mode = b.dataset.m; $$('.ch-mode button', view).forEach(x => x.classList.toggle('on', x === b)); draw();
  };
  draw();
  return stopTimers;
}
