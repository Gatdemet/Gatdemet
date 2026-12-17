// Mis improvisaciones: grabaciones hechas sobre las pistas, guardadas solo en este teléfono (IndexedDB),
// y su conversión a tablatura (parte del desbloqueo completo).
import { midiAt, NS, pentBox, isBass } from './theory.js';
import { loadUserSolos, saveUserSolos } from './solos.js';
import { settings } from './store.js';
import { $, esc, toast } from './ui.js';
import { isPro, lockedHTML } from './unlock.js';

const DB = 'guitarra-impros', STORE = 'takes';
let dbP = null;
function db() {
  if (!dbP) {
    dbP = new Promise((res, rej) => {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => { dbP = null; rej(r.error); };
    });
  }
  return dbP;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => res(out?.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('Operación cancelada'));
  });
}
export const saveTake = take => tx('readwrite', s => s.put(take));
export const getTake = id => tx('readonly', s => s.get(id));
export const deleteTake = id => tx('readwrite', s => s.delete(id));
export async function listTakes() { return ((await tx('readonly', s => s.getAll())) || []).sort((a, b) => b.id.localeCompare(a.id)); }

// Pide al navegador que no borre las grabaciones si falta espacio (Chrome lo concede a apps instaladas).
export function askPersist() { try { navigator.storage?.persist?.(); } catch { /* sin soporte */ } }

// Formato de grabación que admite este teléfono ('' = el que elija el navegador; null = no se puede grabar).
export function recMime() {
  if (typeof MediaRecorder === 'undefined') return null;
  return ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported?.(m)) || '';
}

// ---------- Notas detectadas → tablatura ----------
// notes: [{b: pulso desde el compás 1, d: duración en pulsos, m: midi}]. Se cuantiza a semicorcheas.
export function quantize(notes, grid = 0.25) {
  const out = [];
  const used = new Set();
  for (const n of [...notes].sort((a, b) => a.b - b.b)) {
    const q = Math.round(n.b / grid) * grid;
    if (q < 0 || used.has(q)) continue; // dos notas en la misma semicorchea: queda la primera
    used.add(q);
    out.push({ t: q, m: n.m, d: Math.max(grid, Math.round((n.d || grid) / grid) * grid) });
  }
  return out;
}

// Elige cuerda y traste para cada nota minimizando los saltos de la mano (Viterbi).
// box: rango de trastes de la forma elegida al tocar (se prefiere), o null.
export function fingerings(midis, { maxFret = 22, box = null } = {}) {
  const cand = midis.map(m => {
    const c = [];
    for (let s = 0; s < NS(); s++) for (let f = 0; f <= maxFret; f++) if (midiAt(s, f) === m) c.push({ s, f });
    return c;
  });
  if (cand.some(c => !c.length)) throw new Error('Hay notas fuera del rango de la guitarra.');
  const own = p => (box ? (p.f >= box[0] && p.f <= box[1] ? -3 : p.f >= box[0] - 1 && p.f <= box[1] + 1 ? -1 : 0) : 0) + (p.f === 0 ? 0.5 : 0.05 * p.f) + (p.f > 15 ? 0.3 * (p.f - 15) : 0);
  const move = (a, b) => {
    if (!a.f || !b.f) return 1.5 + 0.2 * Math.abs(a.s - b.s); // cuerda al aire: la mano casi no se mueve
    const df = Math.abs(a.f - b.f);
    // Hasta 3 trastes los dedos alcanzan sin mover la mano; más que eso es un desplazamiento.
    return (df <= 3 ? 0.3 * df : df + 2) + 0.2 * Math.abs(a.s - b.s);
  };
  let cost = cand[0].map(own), back = [];
  for (let i = 1; i < cand.length; i++) {
    const nc = [], nb = [];
    cand[i].forEach(p => {
      let best = Infinity, arg = 0;
      cand[i - 1].forEach((q, j) => { const v = cost[j] + move(q, p); if (v < best) { best = v; arg = j; } });
      nc.push(best + own(p)); nb.push(arg);
    });
    cost = nc; back.push(nb);
  }
  let k = cost.indexOf(Math.min(...cost));
  const path = [cand[cand.length - 1][k]];
  for (let i = cand.length - 1; i > 0; i--) { k = back[i - 1][k]; path.unshift(cand[i - 1][k]); }
  return path;
}

// Texto de tablatura (8 caracteres por pulso: semicorchea = 2 caracteres, cabe un traste de 2 cifras).
// Bloques de 2 compases para que se lea en el teléfono. Sin barras internas: el lector cuenta caracteres.
export const TAB_CPB = 8;
export function tabText(qnotes, pos, bars) {
  const n = NS();
  const total = Math.max(bars, Math.ceil(Math.max(0, ...qnotes.map(x => x.t + 0.01)) / 4)) * 4 * TAB_CPB;
  const rows = Array.from({ length: n }, () => Array(total).fill('-'));
  qnotes.forEach((q, i) => {
    const row = n - 1 - pos[i].s; // fila 0 = 1ª cuerda (la más aguda)
    const x = Math.round(q.t * TAB_CPB);
    String(pos[i].f).split('').forEach((ch, j) => { if (x + j < total) rows[row][x + j] = ch; });
  });
  const labels = ['e', 'B', 'G', 'D', 'A', 'E'].slice(0, n);
  const per = 2 * 4 * TAB_CPB;
  const blocks = [];
  for (let a = 0; a < total; a += per) blocks.push(rows.map((r, i) => `${labels[i]}|${r.slice(a, a + per).join('')}`).join('\n'));
  return blocks.join('\n\n');
}

// Convierte una toma en una tablatura de "Mis tablaturas" y la guarda. Devuelve el id.
export function takeToSolo(take) {
  if (!take.notes?.length) throw new Error('Esta grabación no tiene notas detectadas.');
  const q = quantize(take.notes);
  if (!q.length) throw new Error('Esta grabación no tiene notas dentro de la pista.');
  let box = null;
  if (take.boxRootPc != null && take.form != null) {
    const b = pentBox(take.boxRootPc, take.form, settings.frets);
    if (b) box = [Math.min(...b.map(p => p.f)), Math.max(...b.map(p => p.f))];
  }
  const pos = fingerings(q.map(x => x.m), { maxFret: Math.min(22, settings.frets), box });
  const bars = Math.max(1, Math.ceil(Math.max(...q.map(x => x.t + 0.01)) / 4));
  const chords = (take.chords || []).slice(0, bars);
  const id = `i${take.id.replace(/\D/g, '')}`;
  const solo = {
    id, inst: 'guitarra', lines: 6, keepStart: true,
    title: `Impro · ${take.progName} en ${take.keyName} (${fmtDate(take.id)})`,
    bpm: take.bpm, cpb: TAB_CPB, tab: tabText(q, pos, bars), chords: chords.join(' '), sel: take.sel,
  };
  saveUserSolos([...loadUserSolos().filter(x => x.id !== id), solo]);
  return id;
}

const fmtDate = id => { const d = new Date(Number(id.replace(/\D/g, ''))); return isNaN(d) ? '' : `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const pct = x => `${Math.round(x * 100)} %`;
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

// ---------- Vista: Mis improvisaciones ----------
export function viewImpros(view) {
  const urls = [];
  view.innerHTML = `
    <a class="back" href="#/pistas">← Pistas</a>
    <h1>Mis improvisaciones</h1>
    <p class="lead small">Lo que grabas en "Improvisar sobre pistas" queda aquí para escucharlo y ver cómo avanzas. Se guarda solo en este teléfono: no se sube a ningún servidor y no entra en el respaldo del progreso.</p>
    <div class="impro-list"><p class="muted small">Cargando…</p></div>`;
  const draw = async () => {
    let takes;
    try { takes = await listTakes(); } catch { $('.impro-list', view).innerHTML = '<p class="warn small">Este navegador no permite guardar grabaciones.</p>'; return; }
    const box = $('.impro-list', view);
    if (!box) return;
    urls.splice(0).forEach(u => URL.revokeObjectURL(u));
    if (!takes.length) { box.innerHTML = '<p class="muted small">Aún no tienes grabaciones. En "Improvisar sobre pistas" activa "Escuchar y medir" y "Guardar grabación".</p><a class="btn primary" href="#/pistas">Ir a las pistas</a>'; return; }
    const solos = new Set(loadUserSolos().map(s => s.id));
    box.innerHTML = takes.map(t => {
      let audio = '';
      if (t.audio) { const u = URL.createObjectURL(t.audio); urls.push(u); audio = `<audio controls preload="none" src="${u}"></audio>`; }
      const s = t.score || {};
      const hasTab = t.tabId && solos.has(t.tabId);
      const conv = isBass() ? '' : !isPro() ? `<a class="btn sm" href="#/desbloquear">🔒 Convertir en tablatura</a>`
        : hasTab ? `<a class="btn sm" href="#/solo/${esc(t.tabId)}">Ver tablatura en 3D</a><a class="btn sm" href="#/soloedit/${esc(t.tabId)}">Editar</a>`
          : `<button class="btn sm primary b-tab" data-id="${esc(t.id)}" ${t.notes?.length ? '' : 'disabled'}>Convertir en tablatura</button>`;
      return `<div class="card impro" data-id="${esc(t.id)}">
        <b>${esc(t.progName)} en ${esc(t.keyName)}</b> · ${t.bpm} BPM<br>
        <small class="muted">${esc(fmtDate(t.id))} · ${esc(t.scLabel || '')}${t.dur ? ` · ${mmss(t.dur)}` : ''}</small>
        <p class="small">${s.notes || 0} notas · ${pct(s.inPct || 0)} en la escala o el acorde · ${s.hits || 0}/${s.judged || 0} compases empezando en nota del acorde</p>
        ${audio || '<p class="small muted">Sin audio (este teléfono no permitió grabar sonido); se guardaron las notas.</p>'}
        <div class="row wrap">${t.audio && !isBass() ? `<button class="btn sm b-vid" data-id="${esc(t.id)}">📤 Compartir video</button>` : ''}${conv}<button class="btn sm danger b-del" data-id="${esc(t.id)}">Eliminar</button></div>
        <div class="vid-box"></div>
      </div>`;
    }).join('') + (isPro() || isBass() ? '' : `<p class="small muted">Convertir una improvisación en tablatura es parte del desbloqueo completo.</p>`);
  };
  let job = null; // video en preparación
  const videos = new Map(); // id → File ya generado
  async function makeVid(id, box) {
    const sv = await import('./sharevideo.js');
    if (!sv.canMakeVideo()) { box.innerHTML = '<p class="small warn">Este navegador no permite generar video. En Chrome para Android sí se puede.</p>'; return; }
    if (job) { toast('Ya se está generando un video'); return; }
    const t = await getTake(id);
    box.innerHTML = `<p class="small">Generando video… <b class="v-pct">0 %</b> (tarda lo mismo que dura la grabación)</p><div class="vprog"><i></i></div><button class="btn sm b-vcancel">Cancelar</button>`;
    job = sv.makeVideo(t, { onProgress: p => { const el = $('.v-pct', box); if (el) { el.textContent = `${Math.round(p * 100)} %`; $('.vprog i', box).style.width = `${p * 100}%`; } } });
    $('.b-vcancel', box).onclick = () => { job?.abort(); box.dataset.cancel = '1'; };
    try {
      const v = await job.promise;
      if (box.dataset.cancel) { delete box.dataset.cancel; box.innerHTML = ''; return; }
      const d = new Date(Number(t.id.replace(/\D/g, '')));
      const file = new File([v.blob], `improvisacion-${d.toISOString().slice(0, 10)}.${v.ext}`, { type: v.mime });
      videos.set(id, file);
      const u = URL.createObjectURL(v.blob); urls.push(u);
      const canShare = !!navigator.canShare?.({ files: [file] });
      box.innerHTML = `<video controls playsinline src="${u}"></video>
        <div class="row wrap">${canShare ? `<button class="btn sm primary b-share" data-id="${esc(id)}">📤 Compartir</button>` : ''}<a class="btn sm" href="${u}" download="${esc(file.name)}">⬇ Descargar</a></div>
        <p class="small muted">${/mp4a/.test(v.codecs) ? 'Video MP4 vertical (9:16), H.264 con audio AAC.' : v.ext === 'mp4' ? 'Video MP4 vertical (9:16), con audio Opus porque este teléfono no graba AAC: si una red social lo rechaza, compártelo por WhatsApp o descárgalo.' : 'Este teléfono generó el video en WebM: algunas redes sociales podrían no aceptarlo; prueba compartirlo o descárgalo.'}${v.truncated ? ` Se usaron los primeros ${Math.round(v.seconds)} segundos.` : ''}${canShare ? '' : ' Este navegador no permite compartir archivos directamente: descárgalo y súbelo desde la galería.'}</p>`;
    } catch (err) {
      box.innerHTML = `<p class="small warn">No se pudo generar el video: ${esc(err.message || String(err))}</p>`;
    } finally { job = null; }
  }
  view.onclick = async e => {
    const del = e.target.closest('.b-del'), tab = e.target.closest('.b-tab'), vid = e.target.closest('.b-vid'), sh = e.target.closest('.b-share');
    if (vid) { makeVid(vid.dataset.id, vid.closest('.impro').querySelector('.vid-box')); return; }
    if (sh) {
      const f = videos.get(sh.dataset.id);
      try { await navigator.share({ files: [f], title: 'Mi improvisación', text: 'Mi improvisación sobre una pista 🎸' }); }
      catch (err) { if (err?.name !== 'AbortError') toast('No se pudo compartir: descárgalo y súbelo desde la galería'); }
      return;
    }
    if (del) {
      if (!confirm('¿Eliminar esta grabación?')) return;
      await deleteTake(del.dataset.id); toast('Grabación eliminada'); draw();
    } else if (tab) {
      try {
        const t = await getTake(tab.dataset.id);
        const id = takeToSolo(t);
        t.tabId = id; await saveTake(t);
        toast('Tablatura creada: revísala, es un borrador');
        location.hash = `#/solo/${id}`;
      } catch (err) { toast(err.message || 'No se pudo convertir'); }
    }
  };
  draw();
  return () => { job?.abort(); view.onclick = null; urls.forEach(u => URL.revokeObjectURL(u)); };
}

