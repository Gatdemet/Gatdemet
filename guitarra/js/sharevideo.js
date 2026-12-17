// Video para compartir una improvisación: diapasón vertical (9:16) con la escala, las notas del acorde que suena
// y la nota que tocaste encendida, sobre el audio grabado. Se genera en el teléfono, en tiempo real.
// Formato: MP4 (H.264 + AAC) si el navegador lo graba (Chrome 126 o posterior); si no, WebM.
import { CHORD_TYPES, NS, midiAt, mod, resolveSelection, spellAt, pentBox } from './theory.js';
import { parseChords } from './solos.js';
import { quantize, fingerings } from './impros.js';
import { ac } from './audio.js';
import { settings } from './store.js';
import { noteLabel } from './ui.js';

export const W = 720, H = 1280, FPS = 30, MAX_SECONDS = 90;
const C = { bg: '#14161b', wood: '#2a211a', fret: '#8a8f99', nut: '#e8e2d0', string: '#c9c2b0', scale: '#3b4352', scaleTx: '#c9ced8', chord: '#e4572e', play: '#59c27a', text: '#f2f2f2', muted: '#9aa3b2', accent: '#e3a04f' };

export function videoMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  // H.264 + AAC es lo que recomiendan las redes; sin AAC, H.264 + Opus; si no hay H.264, WebM.
  // No se usa 'video/mp4' a secas: el navegador podría elegir VP9 dentro de MP4.
  return ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4;codecs=avc1,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    .find(m => MediaRecorder.isTypeSupported?.(m)) ?? null;
}
export const canMakeVideo = () => !!videoMime() && typeof HTMLCanvasElement !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream;

// Prepara todo lo que no depende del tiempo: posiciones de las notas, rango de trastes, acordes por compás.
export function plan(take) {
  const r = resolveSelection(take.sel);
  const spb = 60 / take.bpm;
  const q = quantize(take.notes || []);
  let box = null;
  if (take.boxRootPc != null && take.form != null) {
    const b = pentBox(take.boxRootPc, take.form, settings.frets);
    if (b) box = [Math.min(...b.map(p => p.f)), Math.max(...b.map(p => p.f))];
  }
  const pos = q.length ? fingerings(q.map(x => x.m), { maxFret: Math.min(22, settings.frets), box }) : [];
  // Rango visible: la forma usada o las notas tocadas, con margen; entre 8 y 13 trastes.
  const fs = pos.map(p => p.f).filter(f => f > 0);
  let lo = box ? box[0] - 1 : fs.length ? Math.min(...fs) - 1 : 0;
  let hi = box ? box[1] + 2 : fs.length ? Math.max(...fs) + 1 : 9;
  if (fs.length) { lo = Math.min(lo, Math.min(...fs) - 1); hi = Math.max(hi, Math.max(...fs) + 1); }
  lo = Math.max(0, lo); if (lo <= 2) lo = 0;
  if (hi - lo < 8) hi = lo + 8;
  if (hi - lo > 13) hi = lo + 13;
  const chords = (take.chords || []).map(name => { try { return { name, ...parseChords(name)[0] }; } catch { return null; } });
  const notes = q.map((n, i) => ({ t: n.t, d: n.d, m: n.m, ...pos[i] }));
  const lead = take.lead ?? 0.12 + 4 * spb; // segundos de audio antes del compás 1 (cuenta)
  return { r, spb, lo, hi, chords, notes, lead };
}

function roundRect(g, x, y, w, h, rad) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h); }

// Dibuja un cuadro en el segundo `sec` del audio.
export function drawFrame(g, take, P, sec) {
  const beat = (sec - P.lead) / P.spb;
  const barIdx = Math.floor(beat / 4);
  const chord = barIdx >= 0 ? P.chords[barIdx] : null;
  const next = barIdx >= 0 ? P.chords[barIdx + 1] : P.chords[0];
  const tones = chord ? CHORD_TYPES[chord.type].iv.map(iv => mod(chord.pc + iv, 12)) : [];
  g.fillStyle = C.bg; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // Encabezado
  g.fillStyle = C.muted; g.font = '600 30px system-ui, sans-serif';
  g.fillText(`${take.progName} · ${take.keyName} · ${take.bpm} BPM`, W / 2, 70);
  g.fillStyle = C.text; g.font = '800 96px system-ui, sans-serif';
  g.fillText(barIdx < 0 ? 'Cuenta…' : chord?.name || '', W / 2, 185);
  g.fillStyle = C.muted; g.font = '500 30px system-ui, sans-serif';
  g.fillText(barIdx < 0 ? `Empieza en ${P.chords[0]?.name || ''}` : `Compás ${barIdx + 1}${next ? ` · sigue ${next.name}` : ''}`, W / 2, 235);
  // Diapasón vertical
  const top = 290, bottom = 1130, n = NS(), span = P.hi - P.lo + 1, fh = (bottom - top) / span;
  const left = 130, right = 610, sx = i => left + (i * (right - left)) / (n - 1);
  const col = s => (settings.hand === 'zurdo' ? sx(n - 1 - s) : sx(s)); // s = 0 es la cuerda más grave
  const yOf = f => top + (f - P.lo + 0.5) * fh;
  g.fillStyle = C.wood; g.fillRect(left - 40, top + (P.lo === 0 ? fh : 0), right - left + 80, bottom - top - (P.lo === 0 ? fh : 0));
  for (const f of [3, 5, 7, 9, 15, 17, 19, 21]) if (f > P.lo && f <= P.hi) { g.fillStyle = '#3a2f25'; g.beginPath(); g.arc(W / 2, yOf(f), 14, 0, 7); g.fill(); }
  if (12 > P.lo && 12 <= P.hi) { g.fillStyle = '#3a2f25'; [W / 2 - 60, W / 2 + 60].forEach(x => { g.beginPath(); g.arc(x, yOf(12), 14, 0, 7); g.fill(); }); }
  for (let f = P.lo; f <= P.hi; f++) {
    const y = top + (f - P.lo + 1) * fh; // traste bajo la casilla f
    if (f === 0) { g.fillStyle = C.nut; g.fillRect(left - 40, y - 5, right - left + 80, 10); }
    else { g.fillStyle = C.fret; g.fillRect(left - 40, y - 2, right - left + 80, 4); }
    if (f > 0) { g.fillStyle = C.muted; g.font = '500 26px system-ui, sans-serif'; g.textAlign = 'right'; g.fillText(String(f), left - 55, yOf(f) + 9); g.textAlign = 'center'; }
  }
  for (let s = 0; s < n; s++) { g.fillStyle = C.string; g.fillRect(col(s) - (1 + (n - 1 - s) * 0.5), top, 2 + (n - 1 - s), bottom - top); }
  // Notas de la escala y del acorde
  for (let s = 0; s < n; s++) for (let f = P.lo; f <= P.hi; f++) {
    const pc = mod(midiAt(s, f), 12);
    const isChord = tones.includes(pc), isScale = P.r.pcs.includes(pc);
    if (!isChord && !isScale) continue;
    const x = col(s), y = yOf(f);
    g.fillStyle = isChord ? C.chord : C.scale; g.beginPath(); g.arc(x, y, isChord ? 27 : 22, 0, 7); g.fill();
    g.fillStyle = isChord ? '#fff' : C.scaleTx; g.font = `700 ${isChord ? 22 : 19}px system-ui, sans-serif`;
    g.fillText(noteLabel(spellAt(s, f, P.r).note).label, x, y + 7);
  }
  // Nota tocada: encendida mientras suena y se apaga en 0,4 s
  let cur = null;
  for (const nt of P.notes) {
    if (nt.t > beat) break;
    const end = nt.t + Math.max(nt.d, 0.5);
    const fade = (beat - end) * P.spb;
    if (beat >= nt.t && fade < 0.4) cur = { nt, a: fade <= 0 ? 1 : 1 - fade / 0.4 };
  }
  if (cur && cur.nt.f >= P.lo && cur.nt.f <= P.hi) {
    const x = col(cur.nt.s), y = yOf(cur.nt.f);
    g.globalAlpha = cur.a;
    g.fillStyle = 'rgba(89,194,122,.35)'; g.beginPath(); g.arc(x, y, 50, 0, 7); g.fill();
    g.fillStyle = C.play; g.beginPath(); g.arc(x, y, 33, 0, 7); g.fill();
    g.fillStyle = '#0d1a12'; g.font = '800 24px system-ui, sans-serif';
    g.fillText(noteLabel(spellAt(cur.nt.s, cur.nt.f, P.r).note).label, x, y + 8);
    g.globalAlpha = 1;
  }
  // Pie: leyenda, puntaje y marca
  g.font = '500 24px system-ui, sans-serif';
  const leg = [[C.play, 'tu nota'], [C.chord, 'nota del acorde'], [C.scale, take.scLabel || 'escala']];
  let lx = 70;
  leg.forEach(([c, t]) => { g.fillStyle = c; g.beginPath(); g.arc(lx, 1175, 12, 0, 7); g.fill(); g.fillStyle = C.muted; g.textAlign = 'left'; g.fillText(t, lx + 22, 1183); lx += 44 + g.measureText(t).width + 20; });
  g.textAlign = 'center';
  const s = take.score || {};
  g.fillStyle = C.accent; g.font = '700 26px system-ui, sans-serif';
  g.fillText(`${Math.round((s.inPct || 0) * 100)} % en la escala · ${s.hits || 0}/${s.judged || 0} compases en nota del acorde`, W / 2, 1230);
  g.fillStyle = C.muted; g.font = '500 22px system-ui, sans-serif';
  g.fillText('Improvisado con la app Guitarra', W / 2, 1265);
  // barra de avance del compás
  if (barIdx >= 0) { g.fillStyle = C.accent; roundRect(g, 60, 262, (W - 120) * ((beat % 4) / 4), 6, 3); g.fill(); }
}

// Genera el video. onProgress(0..1). Devuelve { blob, mime, ext }. abort() lo cancela.
export function makeVideo(take, { onProgress = () => {} } = {}) {
  let cancel = null;
  const promise = (async () => {
    const mime = videoMime();
    if (mime == null) throw new Error('Este teléfono no permite generar video.');
    if (!take.audio) throw new Error('Esta grabación no tiene audio.');
    const c = ac();
    const buf = await c.decodeAudioData(await take.audio.arrayBuffer());
    const P = plan(take);
    const dur = Math.min(buf.duration, MAX_SECONDS);
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d');
    drawFrame(g, take, P, 0);
    const dest = c.createMediaStreamDestination();
    const src = c.createBufferSource(); src.buffer = buf; src.connect(dest);
    const vtrack = canvas.captureStream(FPS).getVideoTracks()[0];
    const stream = new MediaStream([vtrack, ...dest.stream.getAudioTracks()]);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_500_000, audioBitsPerSecond: 128_000 });
    const chunks = [];
    rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
    const done = new Promise(res => { rec.onstop = res; });
    let raf = 0, stopped = false;
    const finish = () => { if (stopped) return; stopped = true; cancelAnimationFrame(raf); clearInterval(tick); try { src.stop(); } catch { /* ya terminó */ } if (rec.state !== 'inactive') rec.stop(); vtrack.stop(); };
    cancel = () => { finish(); };
    rec.start(1000);
    const t0 = c.currentTime + 0.05;
    src.start(t0, 0, dur);
    // Dibuja con requestAnimationFrame y, por si la pestaña limita los cuadros, también con un intervalo.
    const frame = () => {
      const sec = c.currentTime - t0;
      if (sec >= dur) { finish(); return; }
      drawFrame(g, take, P, Math.max(0, sec));
      onProgress(Math.max(0, sec) / dur);
      raf = requestAnimationFrame(frame);
    };
    const tick = setInterval(() => { if (!stopped && c.currentTime - t0 >= dur) finish(); }, 250);
    raf = requestAnimationFrame(frame);
    await done;
    try { src.disconnect(); } catch { /* sin conexión */ }
    const type = mime.split(';')[0];
    onProgress(1);
    return { blob: new Blob(chunks, { type }), mime: type, codecs: mime, ext: type === 'video/mp4' ? 'mp4' : 'webm', seconds: dur, truncated: buf.duration > MAX_SECONDS };
  })();
  return { promise, abort: () => cancel?.() };
}

// Comparte con la hoja nativa de Android si se puede; si no, devuelve false (se ofrece descargar).
export async function shareVideo(file, text) {
  if (!navigator.canShare?.({ files: [file] })) return false;
  await navigator.share({ files: [file], title: 'Mi improvisación', text });
  return true;
}
