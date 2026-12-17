// Reproductor de solos en 3D: mástil en perspectiva y notas que avanzan hacia el traste.
import { NS, OPEN_MIDI, STRING_LABEL, INSTRUMENT, INSTRUMENTS, isBass, chordName, chordSpec, mod, noteName, resolveSelection, specMidis, spellPc, MODES, SCALES, latin } from './theory.js';
import { BUILTIN_SOLOS, buildUserSolo, fitsInstrument, notesFor, formOf, loadUserSolos, parseChords, parseTab, saveUserSolos } from './solos.js';
import { ac, click, playChord, playNote } from './audio.js';
import { input, Stabilizer } from './pitch.js';
import { settings, recordExercise } from './store.js';
import { $, $$, esc, toast } from './ui.js';
import { isPro, canSolo, lockedHTML } from './unlock.js';

const nn = n => noteName(n, settings.notation);
const STRING_COLORS = ['#e4572e', '#f2c14e', '#3d8fd1', '#e3a04f', '#59c27a', '#b07cf0']; // 6ª … 1ª

function getSolo(id) {
  const b = BUILTIN_SOLOS.find(s => s.id === id);
  if (b) return b;
  const u = loadUserSolos().find(s => s.id === id);
  try { return u ? buildUserSolo(u) : null; } catch { return null; }
}

// ---------- Lista de solos ----------
export function viewSolos(view) {
  const users = loadUserSolos().filter(u => fitsInstrument(u, INSTRUMENT));
  const builtins = BUILTIN_SOLOS.filter(s => fitsInstrument(s, INSTRUMENT));
  view.innerHTML = `
    <h1>${isBass() ? 'Líneas de bajo en 3D' : 'Solos en 3D'}</h1>
    <p class="muted small">Instrumento: ${esc(INSTRUMENTS[INSTRUMENT].name)} (se cambia en Ajustes).</p>
    <p class="lead">Las notas vienen hacia ti por el mástil y se encienden en su traste cuando debes tocarlas.</p>
    <h2>Solos de ejemplo</h2>
    <div class="list">${builtins.map(s => `<a class="item" href="${canSolo(s.id) ? `#/solo/${s.id}` : '#/desbloquear'}"><span class="grow"><b>${esc(s.title)}${canSolo(s.id) ? '' : ' 🔒'}</b><br><small class="muted">${esc(s.level)} · ${s.bpm} BPM · ${s.chords.length} compases</small></span><span class="muted">›</span></a>`).join('')}</div>
    <p class="muted small">Solos compuestos para esta app, ligados a los niveles.</p>
    ${isPro() ? '' : `<p class="small muted">${isBass() ? 'La primera línea es gratis' : 'El primer solo (Blues en La) es gratis'}; el resto es parte del desbloqueo completo.</p>`}
    <h2>Mis tablaturas</h2>
    ${isPro() ? '' : lockedHTML('Crear y tocar tus propias tablaturas')}
    ${isPro() ? `<div class="list">${users.length ? users.map(u => `<div class="item"><a class="grow" href="#/solo/${esc(u.id)}"><b>${esc(u.title || 'Mi tablatura')}</b><br><small class="muted">${u.bpm || 80} BPM</small></a><a class="btn sm" href="#/soloedit/${esc(u.id)}">Editar</a></div>`).join('') : '<p class="muted small">Aún no tienes tablaturas.</p>'}</div>
    <a class="btn primary wide" href="#/soloedit/nuevo">+ Nueva tablatura</a>` : ''}`;
}

// ---------- Editor de tablatura ----------
export function viewSoloEdit(view, id) {
  const list = loadUserSolos();
  const isNew = id === 'nuevo';
  const u = isNew ? { id: `u${Date.now()}`, inst: INSTRUMENT, lines: NS(), title: '', bpm: 80, cpb: 4, tab: '', chords: '', sel: { by: 'nota', tonicPc: 9, scaleId: 'pent_menor' } } : list.find(x => x.id === id);
  if (!u) { location.hash = '#/solos'; return; }
  const tonicOpts = [...Array(12).keys()].map(pc => `<option value="${pc}" ${u.sel.tonicPc === pc ? 'selected' : ''}>${esc(nn(spellPc(pc, [1, 3, 6, 8, 10].includes(pc) ? 'flat' : 'sharp')))}</option>`).join('');
  const scaleVal = u.sel.by === 'modo' ? `modo:${u.sel.modeIdx}` : u.sel.scaleId;
  const scaleOpts = [...Object.values(SCALES).map(s => [s.id, s.name]), ...MODES.map(m => [`modo:${m.i}`, `Modo ${m.name.toLowerCase()}`])]
    .map(([v, n]) => `<option value="${v}" ${v === scaleVal ? 'selected' : ''}>${esc(n)}</option>`).join('');
  view.innerHTML = `
    <a class="back" href="#/solos">← Solos</a>
    <h1>${isNew ? 'Nueva tablatura' : 'Editar tablatura'}</h1>
    <div class="card form">
      <label class="fld"><span>Nombre</span><input type="text" class="t-title" value="${esc(u.title)}" placeholder="Mi solo"></label>
      <label class="fld"><span>Tablatura (${u.lines || 6} líneas, 1ª cuerda arriba)</span><textarea class="t-tab" rows="9" spellcheck="false" placeholder="${(u.lines || 6) === 6 ? 'e|-----5-8-----|&#10;B|---5-----8---|&#10;G|-7-----------|&#10;D|-------------|&#10;A|-------------|&#10;E|-------------|' : (u.lines === 5 ? 'G|-------------|&#10;D|-----5-7-----|&#10;A|-5-7---------|&#10;E|-------------|&#10;B|-------------|' : 'G|-------------|&#10;D|-----5-7-----|&#10;A|-5-7---------|&#10;E|-------------|')}">${esc(u.tab)}</textarea></label>
      <div class="row wrap">
        <label class="fld"><span>BPM</span><input type="number" class="t-bpm" min="40" max="220" value="${u.bpm}"></label>
        <label class="fld"><span>Caracteres por pulso</span><input type="number" class="t-cpb" min="1" max="16" value="${u.cpb}"></label>
      </div>
      <p class="small muted">Las tablaturas de texto no indican el ritmo: la app usa la separación entre números. "Caracteres por pulso" ajusta esa equivalencia.</p>
      <label class="fld"><span>Acordes por compás (opcional, para la pista)</span><input type="text" class="t-chords" value="${esc(u.chords)}" placeholder="Am G F G"></label>
      <div class="row wrap">
        <label class="fld"><span>Tónica</span><select class="t-ton">${tonicOpts}</select></label>
        <label class="fld"><span>Escala (para grados y formas)</span><select class="t-scale">${scaleOpts}</select></label>
      </div>
      <div class="t-msg small"></div>
      <div class="row wrap"><button class="btn primary b-save">Guardar y abrir</button>${isNew ? '' : '<button class="btn danger b-del">Eliminar</button>'}</div>
    </div>`;
  const read = () => {
    const sv = $('.t-scale', view).value;
    return {
      ...u,
      title: $('.t-title', view).value.trim(),
      tab: $('.t-tab', view).value,
      bpm: Math.max(40, Math.min(220, Number($('.t-bpm', view).value) || 80)),
      cpb: Math.max(1, Math.min(16, Number($('.t-cpb', view).value) || 4)),
      chords: $('.t-chords', view).value.trim(),
      sel: sv.startsWith('modo:') ? { by: 'modo', tonicPc: Number($('.t-ton', view).value), modeIdx: Number(sv.slice(5)) } : { by: 'nota', tonicPc: Number($('.t-ton', view).value), scaleId: sv },
    };
  };
  $('.b-save', view).onclick = () => {
    const v = read();
    try {
      const notes = parseTab(v.tab, v.cpb, v.lines || 6);
      if (v.chords) parseChords(v.chords);
      const all = loadUserSolos().filter(x => x.id !== v.id);
      all.push(v); saveUserSolos(all);
      toast(`${notes.length} notas leídas`);
      location.hash = `#/solo/${v.id}`;
    } catch (e) { $('.t-msg', view).innerHTML = `<span class="warn">${esc(e.message)}</span>`; }
  };
  $('.b-del', view)?.addEventListener('click', () => {
    if (!confirm('¿Eliminar esta tablatura?')) return;
    saveUserSolos(loadUserSolos().filter(x => x.id !== u.id));
    location.hash = '#/solos';
  });
}

// ---------- Reproductor ----------
export function viewSolo(view, id) {
  const solo = getSolo(id);
  if (!solo || !fitsInstrument(solo, INSTRUMENT)) { location.hash = '#/solos'; return; }
  const r = resolveSelection(solo.sel);
  const notes = notesFor(solo).map(n => ({ ...n, hit: false, played: false }));
  const totalBeats = Math.max(...notes.map(n => n.t + n.d), solo.chords.length * 4);
  const bars = Math.ceil(totalBeats / 4);
  const barOpts = [...Array(bars).keys()].map(b => `<option value="${b}">${b + 1}</option>`).join('');
  view.innerHTML = `
    <a class="back" href="#/solos">← Solos</a>
    <h1>${esc(solo.title)}</h1>
    <p class="muted small">${esc(solo.desc || '')}</p>
    <div class="row wrap s3d-ctl">
      <button class="btn primary b-play" data-pedal="toggle">▶ Reproducir</button>
      <button class="btn b-rew">⏮ Inicio</button>
      <label>Velocidad <select class="sp"><option value="0.5">50 %</option><option value="0.6">60 %</option><option value="0.75">75 %</option><option value="0.9">90 %</option><option value="1" selected>100 %</option></select></label>
    </div>
    <div class="s3d-wrap"><canvas class="s3d"></canvas>
      <div class="s3d-hud"><span class="h-bar"></span><span class="h-chord"></span><span class="h-form"></span><span class="h-score"></span></div>
      <div class="s3d-wait" hidden>Esperando tu nota…</div></div>
    <div class="row wrap">
      <label class="chk"><input type="checkbox" class="c-loop"> Bucle compases</label>
      <select class="lp-a">${barOpts}</select> a <select class="lp-b">${barOpts}</select>
    </div>
    <div class="row wrap">
      <label class="chk"><input type="checkbox" class="c-solo" checked> Sonido del solo</label>
      <label class="chk"><input type="checkbox" class="c-back" ${solo.chords.length ? 'checked' : 'disabled'}> Pista</label>
      <label class="chk"><input type="checkbox" class="c-click"> Clic</label>
    </div>
    <div class="row wrap">
      <label>Etiqueta <select class="lab"><option value="traste">Traste</option><option value="nota">Nota</option><option value="grado" selected>Grado</option></select></label>
      <label>Detección <select class="det"><option value="off">Sin detección</option><option value="score">Puntuar mis notas</option><option value="wait">Esperar mi nota</option></select></label>
      <button class="btn b-mic">🎤 Escuchar</button>
    </div>
    <div class="heard muted small"></div>
    <p class="muted small">Colores por cuerda: ${[...OPEN_MIDI.keys()].reverse().map(s => `<span class="sw" style="background:${STRING_COLORS[s]}"></span>${STRING_LABEL[s]}`).join(' ')}. El número dentro de la nota es la etiqueta elegida; el traste siempre se ve bajo el mástil.</p>`;
  $('.lp-b', view).value = String(bars - 1);

  const canvas = $('.s3d', view), ctx2 = canvas.getContext('2d');
  const st = { pos: -2, playing: false, waiting: null, last: 0, camFret: 7, hits: 0, judged: 0, lastBeat: -99, flashes: [] };
  const stab = new Stabilizer(2);
  let raf = 0, offMic = null;
  const opt = { speed: 1 };
  const spb = () => 60 / (solo.bpm * Number($('.sp', view).value)); // segundos por pulso

  const degreeOf = n => { const i = r.pcs.indexOf(mod(n.midi, 12)); return i >= 0 ? r.degrees[i] : '·'; };
  const noteOf = n => { const i = r.pcs.indexOf(mod(n.midi, 12)); return i >= 0 ? latin(r.notes[i]) : latin(spellPc(mod(n.midi, 12))); };
  const labelOf = n => { const v = $('.lab', view).value; return v === 'traste' ? String(n.f) : v === 'nota' ? noteOf(n) : degreeOf(n); };
  const chordAt = beat => solo.chords[Math.floor(beat / 4) % (solo.chords.length || 1)];

  // Teléfono en horizontal: la cabecera deja de estar fija y se esconden las pestañas (ver .s3d-on en app.css).
  const SHORT = window.matchMedia('(orientation: landscape) and (max-height: 500px)');
  document.body.classList.add('s3d-on');
  const chrome = () => (SHORT.matches ? [0, 0] : [document.querySelector('.top')?.offsetHeight || 0, document.querySelector('.tabs')?.offsetHeight || 0]);
  function resize() {
    const w = canvas.clientWidth;
    // Alto: lo que queda de pantalla entre la cabecera, los botones de arriba y las pestañas (cabe entero al reproducir).
    const [top, tabs] = chrome();
    const ctl = $('.s3d-ctl', view)?.offsetHeight || 0;
    const avail = window.innerHeight - top - tabs - ctl - 18;
    const h = Math.round(Math.max(120, Math.min(w * 1.05, avail)));
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.height = `${h}px`;
    ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Proyección: X = traste, Y = altura de la cuerda, Z = pulsos por delante.
  function draw() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const c = ctx2;
    const L = settings.hand === 'zurdo';
    const D = 3.2, ZS = 2.2, ZFAR = 8 * ZS;
    // Escala: 4,6 trastes a cada lado si cabe; si la pantalla es baja (horizontal), se achica para que
    // el mástil y los números de traste quepan en el alto, y se ven más trastes.
    // En un lienzo ancho y bajo, el mástil sube (más alto para las cuerdas) y se ven hasta 8 trastes por lado;
    // si aún falta alto, se achica solo la escala vertical.
    const hy = h * 0.1;
    const neckTop = (w > h * 1.6 ? 0.46 : 0.56) * h;
    const kx0 = (w / 2) * D / 4.6, kv = D * (h - neckTop - 22) / 3;
    const kx = Math.max(Math.min(kx0, kv), (w / 2) * D / 8), ky = Math.min(kx0, kv, kx);
    const halfW = (w / 2) * D / kx;
    const camY = 2.7 + (neckTop - hy) / (ky / D); // el mástil queda en la parte baja y la pista sube al horizonte
    const P = (X, Y, Z) => { const q = kx / (Z + D), qy = ky / (Z + D); return [w / 2 + (L ? -1 : 1) * (X - st.camFret) * q, hy + (camY - Y) * qy, Math.min(q, qy)]; };
    const Ys = s => s * 0.48;
    const Xf = f => (f === 0 ? -0.35 : f - 0.5);
    c.clearRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d0f12'); g.addColorStop(1, '#1d2026');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const f0 = Math.max(0, Math.floor(st.camFret - halfW - 1)), f1 = Math.min(24, Math.ceil(st.camFret + halfW + 1));
    // Piso: columnas de trastes y líneas de pulso.
    const yFloor = -0.35;
    c.lineWidth = 1;
    for (let f = f0; f <= f1; f++) {
      const [x1, y1] = P(f, yFloor, 0), [x2, y2] = P(f, yFloor, ZFAR);
      c.strokeStyle = f === 0 ? 'rgba(239,232,218,.5)' : 'rgba(185,179,168,.18)';
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
    for (let b = Math.ceil(st.pos); b < st.pos + 8; b++) {
      const z = (b - st.pos) * ZS;
      if (z < 0) continue;
      const [xa, ya] = P(f0, yFloor, z), [xb] = P(f1, yFloor, z);
      c.strokeStyle = b % 4 === 0 ? 'rgba(227,160,79,.45)' : 'rgba(255,255,255,.08)';
      c.lineWidth = b % 4 === 0 ? 2 : 1;
      c.beginPath(); c.moveTo(xa, ya); c.lineTo(xb, ya); c.stroke();
      if (b % 4 === 0 && b >= 0) { c.fillStyle = 'rgba(227,160,79,.8)'; c.font = '11px sans-serif'; c.fillText(String(b / 4 + 1), Math.min(xa, xb) - 16, ya + 4); }
    }
    // Mástil (plano frontal, Z = 0).
    const [bx1, by1] = P(Math.max(0, f0), Ys(NS() - 1) + 0.3, 0), [bx2, by2] = P(f1, Ys(0) - 0.3, 0);
    c.fillStyle = 'rgba(58,42,28,.92)';
    c.fillRect(Math.min(bx1, bx2), by1, Math.abs(bx2 - bx1), by2 - by1);
    for (let f = f0; f <= f1; f++) {
      const [x, ya] = P(f, Ys(NS() - 1) + 0.3, 0), [, yb] = P(f, Ys(0) - 0.3, 0);
      c.strokeStyle = f === 0 ? '#efe8da' : '#b9b3a8'; c.lineWidth = f === 0 ? 5 : 2;
      c.beginPath(); c.moveTo(x, ya); c.lineTo(x, yb); c.stroke();
      if (f > 0) { const [xc, yc] = P(f - 0.5, Ys(0) - 0.3, 0); c.fillStyle = '#8b93a1'; c.font = '12px sans-serif'; c.textAlign = 'center'; c.fillText(String(f), xc, yc + 16); }
    }
    for (let s = 0; s < NS(); s++) {
      const [xa, y] = P(f0, Ys(s), 0), [xb] = P(f1, Ys(s), 0);
      c.strokeStyle = '#d8d2c4'; c.lineWidth = 0.8 + (NS() - 1 - s) * 0.35;
      c.beginPath(); c.moveTo(xa, y); c.lineTo(xb, y); c.stroke();
    }
    // Notas sonando (destello en el mástil).
    for (const n of notes) {
      if (st.pos >= n.t && st.pos < n.t + Math.max(n.d, 0.35)) {
        const [x, y, q] = P(Xf(n.f), Ys(n.s), 0);
        c.fillStyle = STRING_COLORS[n.s]; c.globalAlpha = 0.35; c.beginPath(); c.arc(x, y, q * 0.55, 0, 7); c.fill(); c.globalAlpha = 1;
        c.strokeStyle = n.hit ? '#59c27a' : '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, q * 0.33, 0, 7); c.stroke();
      }
    }
    // Notas que vienen (de lejos a cerca).
    const vis = notes.filter(n => n.t + n.d >= st.pos && n.t - st.pos < 8).sort((a, b) => b.t - a.t);
    c.textAlign = 'center';
    for (const n of vis) {
      const z = Math.max(0, (n.t - st.pos) * ZS);
      const zEnd = Math.max(0, (n.t + n.d - st.pos) * ZS);
      const col = STRING_COLORS[n.s];
      const [x, y, q] = P(Xf(n.f), Ys(n.s), z);
      // cola (duración) y poste hasta el piso
      const [xe, ye] = P(Xf(n.f), Ys(n.s), zEnd);
      c.strokeStyle = col; c.globalAlpha = 0.45; c.lineWidth = Math.max(2, q * 0.12);
      c.beginPath(); c.moveTo(x, y); c.lineTo(xe, ye); c.stroke();
      const [xf, yf] = P(Xf(n.f), yFloor, z);
      c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(xf, yf); c.stroke(); c.globalAlpha = 1;
      if (n.t >= st.pos) {
        // marca de destino en el mástil cuando falta poco
        if (n.t - st.pos < 1.5) { const [tx, ty, tq] = P(Xf(n.f), Ys(n.s), 0); c.strokeStyle = col; c.globalAlpha = 1 - (n.t - st.pos) / 1.5; c.lineWidth = 2; c.beginPath(); c.arc(tx, ty, tq * 0.3, 0, 7); c.stroke(); c.globalAlpha = 1; }
        const rad = Math.max(5, q * 0.32);
        c.fillStyle = col; c.strokeStyle = n === st.waiting ? '#fff' : '#0e1013'; c.lineWidth = n === st.waiting ? 3 : 1.5;
        c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill(); c.stroke();
        if (rad > 7) { c.fillStyle = '#111'; c.font = `bold ${Math.round(rad * 0.85)}px sans-serif`; c.fillText(labelOf(n), x, y + rad * 0.3); }
      }
    }
    // Cámara: sigue las notas de los próximos pulsos.
    const ahead = notes.filter(n => n.t >= st.pos - 0.5 && n.t < st.pos + 3);
    if (ahead.length) {
      const fs = ahead.map(n => n.f).filter(f => f > 0);
      if (fs.length) { const target = (Math.min(...fs) + Math.max(...fs)) / 2; st.camFret += (Math.max(halfW - 1, target) - st.camFret) * 0.04; }
    }
  }

  function hud() {
    const beat = Math.max(0, st.pos);
    $('.h-bar', view).textContent = `Compás ${Math.min(bars, Math.floor(beat / 4) + 1)}/${bars}`;
    const chd = chordAt(beat);
    $('.h-chord', view).textContent = chd ? chordName(chd.pc, chd.type, settings.notation) : '';
    const cur = notes.find(n => n.t >= st.pos - 0.1) || notes[notes.length - 1];
    const k = cur && !isBass() ? formOf(cur.s, cur.f, solo.boxRoot) : null;
    $('.h-form', view).textContent = k != null ? `Forma ${k + 1}` : '';
    $('.h-score', view).textContent = $('.det', view).value !== 'off' ? `✓ ${st.hits}/${st.judged}` : '';
  }

  function onBeat(b) {
    if ($('.c-click', view).checked) click(ac().currentTime, b % 4 === 0 ? 3 : 1);
    const chd = chordAt(b);
    if ($('.c-back', view).checked && chd && b >= 0 && b < solo.chords.length * 4) {
      const ms = specMidis(chordSpec(chd.pc, chd.type, chd.prefer || 'auto'));
      if (b % 4 === 0) playChord(ms, 0, 'down', 0.22); else if (b % 4 === 2) playChord(ms, 0, 'down', 0.14);
    }
  }

  function step(now) {
    const dt = st.last ? Math.min(0.1, (now - st.last) / 1000) : 0;
    st.last = now;
    if (st.playing && !st.waiting) {
      let np = st.pos + dt / spb();
      const loop = $('.c-loop', view).checked;
      const la = Number($('.lp-a', view).value) * 4, lb = (Math.max(Number($('.lp-b', view).value), Number($('.lp-a', view).value)) + 1) * 4;
      const det = $('.det', view).value;
      for (let b = Math.floor(st.pos) + 1; b <= np; b++) onBeat(b);
      for (const n of notes) {
        if (n.played || n.t > np || n.t < st.pos - 1e-6) continue;
        if (det === 'wait' && input.running && !n.hit) { st.waiting = n; np = n.t; $('.s3d-wait', view).hidden = false; break; }
        n.played = true;
        if ($('.c-solo', view).checked) playNote(n.midi, 0, det === 'wait' ? 0.25 : 0.55, n.d * spb() * 1.2);
        if (det === 'score' && input.running) setTimeout(() => { if (!n.hit) { st.judged++; n.judged = true; } }, 600);
      }
      st.pos = np;
      if (loop && st.pos >= lb) resetTo(la, true);
      else if (st.pos >= totalBeats + 1) finishRun();
    }
    draw(); hud();
    raf = requestAnimationFrame(step);
  }

  function resetTo(p, keepPlaying = false) {
    st.pos = p; st.waiting = null; $('.s3d-wait', view).hidden = true;
    notes.forEach(n => { if (n.t >= p - 1e-6) { n.played = false; n.hit = false; n.judged = false; } });
    if (!keepPlaying) { st.hits = 0; st.judged = 0; }
    const first = notes.find(n => n.t >= p);
    if (first) st.camFret = Math.max(3.6, first.f);
  }
  function finishRun() {
    st.playing = false; $('.b-play', view).textContent = '▶ Reproducir';
    if ($('.det', view).value !== 'off' && st.judged) {
      const msg = `Acertaste ${st.hits} de ${st.judged} notas.`;
      toast(msg, 3500);
      if (!solo.user) recordExercise(`solo-${solo.id}`, { score: st.hits / st.judged });
    }
    resetTo(-2);
  }

  // Al reproducir, deja los botones y el mástil completos a la vista.
  const fitView = () => {
    const ctlEl = $('.s3d-ctl', view), r1 = ctlEl.getBoundingClientRect(), r2 = canvas.getBoundingClientRect();
    const [top, tabs] = chrome();
    if (r1.top < top || r2.bottom > window.innerHeight - tabs) window.scrollBy({ top: r1.top - top - 8, behavior: 'smooth' });
  };
  canvas.onclick = () => $('.b-play', view).click();
  $('.b-play', view).onclick = e => {
    st.playing = !st.playing;
    if (st.playing) fitView();
    e.target.textContent = st.playing ? '⏸ Pausa' : '▶ Reproducir';
    if (st.playing && $('.c-loop', view).checked) { const la = Number($('.lp-a', view).value) * 4; if (st.pos < la - 1 || st.pos > (Number($('.lp-b', view).value) + 1) * 4) resetTo(la - 1); }
  };
  $('.b-rew', view).onclick = () => resetTo($('.c-loop', view).checked ? Number($('.lp-a', view).value) * 4 - 1 : -2);
  $('.b-mic', view).onclick = async e => {
    try { await input.start(settings.inputDevice || ''); } catch { toast('Sin acceso a la entrada de audio'); return; }
    e.target.disabled = true;
    $('.heard', view).textContent = `Escuchando: ${input.label}`;
    offMic = input.on(res => {
      const m = stab.push(res);
      if (m == null) return;
      if (st.waiting) {
        if (m === st.waiting.midi) { const n = st.waiting; n.hit = true; n.played = true; st.hits++; st.judged++; st.waiting = null; $('.s3d-wait', view).hidden = true; st.last = 0; }
        return;
      }
      // Puntuar: nota esperada cerca del momento actual (tolerancia por la demora de detección).
      const now = st.pos, sec = spb();
      const cand = notes.find(n => !n.hit && !n.judged && n.midi === m && now - n.t > -0.2 / sec && now - n.t < 0.5 / sec);
      if (cand) { cand.hit = true; cand.judged = true; st.hits++; st.judged++; }
      $('.heard', view).textContent = `Escucho: ${nn(spellPc(mod(m, 12)))}`;
    });
  };
  $('.det', view).onchange = () => { st.hits = 0; st.judged = 0; if ($('.det', view).value !== 'off' && !input.running) toast('Pulsa "Escuchar" para activar el micrófono o la entrada USB'); };

  resize();
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  window.addEventListener('resize', resize);
  SHORT.addEventListener('change', resize);
  resetTo(-2);
  raf = requestAnimationFrame(step);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('resize', resize); SHORT.removeEventListener('change', resize); document.body.classList.remove('s3d-on'); offMic && offMic(); input.stop(); };
}

