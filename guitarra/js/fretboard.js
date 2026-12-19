// Dibujo del diapasón completo (SVG) y de diagramas de acordes. Modo diestro y zurdo.
import { STRING_LABEL, NS, OPEN_MIDI, isBass, latin, spellPc } from './theory.js';

const W0 = 46;   // zona de cuerdas al aire
const FW = 58;   // ancho de traste
const SS = 32;   // separación de cuerdas
const TOP = 30;
const PAD = 14;
const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];

export function fbGeometry(frets) {
  const width = W0 + frets * FW + PAD;
  const height = TOP + (NS() - 1) * SS + 34;
  return { width, height };
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

/**
 * opts: { frets, hand, marks:[{s,f,label,sub,cls,ring,ringCls}], range:[f1,f2] (zona resaltada),
 *         bands:[{from,to,cls,label}] (formas CAGED), mini }
 */
export function fretboardSVG(opts) {
  const { frets, hand = 'diestro', marks = [], range = null, bands = null, mini = false } = opts;
  const { width } = fbGeometry(frets);
  const height = fbGeometry(frets).height + (bands && bands.length && !mini ? 16 : 0);
  const L = hand === 'zurdo';
  const X = x => (L ? width - x : x);
  const xc = f => (f === 0 ? W0 / 2 : W0 + (f - 0.5) * FW);
  const y = s => TOP + 14 + (NS() - 1 - s) * SS;
  const p = [];
  p.push(`<svg class="fb-svg" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Diapasón">`);
  // madera
  p.push(`<rect x="${L ? PAD : W0}" y="${TOP}" width="${frets * FW}" height="${(NS() - 1) * SS + 28}" rx="4" class="fb-wood"/>`);
  if (range) {
    const x1 = W0 + (Math.max(0, range[0] - 1)) * FW, x2 = W0 + range[1] * FW;
    const a = Math.min(X(x1), X(x2)), b = Math.max(X(x1), X(x2));
    p.push(`<rect x="${a}" y="${TOP - 4}" width="${b - a}" height="${(NS() - 1) * SS + 36}" class="fb-range"/>`);
  }
  // formas CAGED: franjas de color con su letra abajo
  if (bands) {
    const bottom = TOP + (NS() - 1) * SS + 28;
    bands.forEach(b => {
      const x1 = W0 + Math.max(0, b.from - 1) * FW, x2 = W0 + Math.min(frets, b.to) * FW;
      if (x2 <= x1) return;
      const a = Math.min(X(x1), X(x2)), w = Math.abs(X(x2) - X(x1));
      p.push(`<rect x="${a + 1}" y="${TOP}" width="${w - 2}" height="${(NS() - 1) * SS + 28}" class="fb-band ${b.cls}"/>`);
      if (!mini) p.push(`<rect x="${a + 1}" y="${bottom + 2}" width="${w - 2}" height="12" rx="3" class="fb-band-tag ${b.cls}"/><text x="${a + w / 2}" y="${bottom + 11.5}" class="fb-band-l">${esc(b.label)}</text>`);
    });
  }
  // marcadores
  if (!mini) {
    for (const f of INLAYS) if (f <= frets) p.push(`<circle cx="${X(xc(f))}" cy="${TOP + 14 + ((NS() - 1) / 2) * SS}" r="6" class="fb-inlay"/>`);
    if (frets >= 12) { p.push(`<circle cx="${X(xc(12))}" cy="${TOP + 14 + ((NS() - 1) / 2 - 1) * SS}" r="6" class="fb-inlay"/>`, `<circle cx="${X(xc(12))}" cy="${TOP + 14 + ((NS() - 1) / 2 + 1) * SS}" r="6" class="fb-inlay"/>`); }
    if (frets >= 24) { p.push(`<circle cx="${X(xc(24))}" cy="${TOP + 14 + ((NS() - 1) / 2 - 1) * SS}" r="6" class="fb-inlay"/>`, `<circle cx="${X(xc(24))}" cy="${TOP + 14 + ((NS() - 1) / 2 + 1) * SS}" r="6" class="fb-inlay"/>`); }
  }
  // trastes
  for (let f = 0; f <= frets; f++) {
    const x = X(W0 + f * FW);
    p.push(`<line x1="${x}" y1="${TOP}" x2="${x}" y2="${TOP + (NS() - 1) * SS + 28}" class="${f === 0 ? 'fb-nut' : 'fb-fret'}"/>`);
    if (!mini && f > 0) p.push(`<text x="${X(xc(f))}" y="${TOP - 10}" class="fb-num">${f}</text>`);
  }
  // cuerdas
  for (let s = 0; s < NS(); s++) {
    const x1 = X(4), x2 = X(W0 + frets * FW);
    p.push(`<line x1="${Math.min(x1, x2)}" y1="${y(s)}" x2="${Math.max(x1, x2)}" y2="${y(s)}" class="fb-string" stroke-width="${(0.9 + (NS() - 1 - s) * 0.32).toFixed(2)}"/>`);
    if (!mini) p.push(`<text x="${X(W0 + frets * FW + 8)}" y="${y(s) + 4}" class="fb-slabel" text-anchor="${L ? 'end' : 'start'}">${STRING_LABEL[s].replace('ª', '')}</text>`);
  }
  // zonas tocables
  if (!mini) {
    for (let s = 0; s < NS(); s++) for (let f = 0; f <= frets; f++) {
      const x1 = f === 0 ? 0 : W0 + (f - 1) * FW, w = f === 0 ? W0 : FW;
      const xa = L ? width - x1 - w : x1;
      p.push(`<rect x="${xa}" y="${y(s) - SS / 2}" width="${w}" height="${SS}" class="fb-hit" data-s="${s}" data-f="${f}"/>`);
    }
  }
  // notas
  for (const m of marks) {
    if (m.f > frets) continue;
    const cx = X(xc(m.f)), cy = y(m.s);
    const r = (mini ? 9 : 13) * (m.size || 1);
    p.push(`<g class="fb-mark ${m.cls || 'note'}" data-s="${m.s}" data-f="${m.f}">`);
    if (m.shape === 'sq') p.push(`<rect x="${cx - r + 1}" y="${cy - r + 1}" width="${2 * r - 2}" height="${2 * r - 2}" rx="3"/>`);
    else if (m.shape === 'dia') p.push(`<polygon points="${cx},${cy - r - 1} ${cx + r + 1},${cy} ${cx},${cy + r + 1} ${cx - r - 1},${cy}"/>`);
    else p.push(`<circle cx="${cx}" cy="${cy}" r="${r}"/>`);
    if (m.ring2) p.push(`<circle cx="${cx}" cy="${cy}" r="${r + 3.5}" class="fb-ring2"/><circle cx="${cx}" cy="${cy}" r="${r + 6.5}" class="fb-ring2"/>`);
    if (m.star && !mini) p.push(`<text x="${cx + r - 1}" y="${cy - r + 5}" class="fb-star">★</text>`);
    if (m.ring) p.push(`<circle cx="${cx}" cy="${cy}" r="${r + 3.5}" class="fb-ring ${m.ringCls || ''}"/>`);
    if (!mini && m.label != null) {
      if (m.sub) {
        p.push(`<text x="${cx}" y="${cy + 0.5}" class="fb-l1">${esc(m.label)}</text>`);
        p.push(`<text x="${cx}" y="${cy + 9}" class="fb-l2">${esc(m.sub)}</text>`);
      } else p.push(`<text x="${cx}" y="${cy + 4}" class="fb-l0">${esc(m.label)}</text>`);
    }
    p.push('</g>');
  }
  // flechas (de una nota a otra, p. ej. el paso al acorde siguiente)
  if (!mini && opts.arrows) for (const a of opts.arrows) {
    if (a.from.f > frets || a.to.f > frets) continue;
    const x1 = X(xc(a.from.f)), y1 = y(a.from.s), x2 = X(xc(a.to.f)), y2 = y(a.to.s);
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len, r0 = 15;
    const ax = x1 + ux * r0, ay = y1 + uy * r0, bx = x2 - ux * (r0 + 4), by = y2 - uy * (r0 + 4);
    const mx = (ax + bx) / 2 - uy * 0 + 0, my = Math.min(ay, by) - 18;
    const ang = Math.atan2(by - my, bx - mx);
    const h1x = bx - 8 * Math.cos(ang - 0.45), h1y = by - 8 * Math.sin(ang - 0.45), h2x = bx - 8 * Math.cos(ang + 0.45), h2y = by - 8 * Math.sin(ang + 0.45);
    p.push(`<g class="fb-arrow"><path d="M${ax},${ay} Q${mx},${my} ${bx},${by}"/><path d="M${h1x},${h1y} L${bx},${by} L${h2x},${h2y}"/>${a.label ? `<text x="${mx}" y="${my - 3}">${esc(a.label)}</text>` : ''}</g>`);
  }
  p.push('</svg>');
  return p.join('');
}

/**
 * Monta un diapasón interactivo con zoom y minimapa en `el`.
 * Devuelve { update(opts) }.
 */
export function mountFretboard(el, opts) {
  el.classList.add('fb');
  el.innerHTML = `
    <div class="fb-tools">
      <div class="seg fb-zoom" role="group" aria-label="Acercar">
        <button data-z="fit" class="on">Completo</button><button data-z="1">Acercar</button><button data-z="1.5">Más</button>
      </div>
      <span class="fb-hint">Gira el teléfono para verlo más grande</span>
    </div>
    <div class="fb-mini" hidden></div>
    <div class="fb-scroll"></div>`;
  const scroll = el.querySelector('.fb-scroll');
  const mini = el.querySelector('.fb-mini');
  let state = { zoom: 'fit', ...opts };

  function draw() {
    const { width } = fbGeometry(state.frets);
    scroll.innerHTML = fretboardSVG(state);
    const svg = scroll.querySelector('svg');
    if (state.zoom === 'fit') { svg.style.width = '100%'; mini.hidden = true; }
    else {
      svg.style.width = `${width * Number(state.zoom)}px`;
      mini.hidden = false;
      mini.innerHTML = fretboardSVG({ ...state, mini: true }) + '<div class="fb-view"></div>';
      syncMini();
    }
  }
  function syncMini() {
    if (mini.hidden) return;
    const v = mini.querySelector('.fb-view');
    const sw = scroll.scrollWidth || 1;
    v.style.left = `${(scroll.scrollLeft / sw) * 100}%`;
    v.style.width = `${(scroll.clientWidth / sw) * 100}%`;
  }
  scroll.addEventListener('scroll', syncMini, { passive: true });
  mini.addEventListener('click', e => {
    const r = mini.getBoundingClientRect();
    const frac = (e.clientX - r.left) / r.width;
    scroll.scrollTo({ left: frac * scroll.scrollWidth - scroll.clientWidth / 2, behavior: 'smooth' });
  });
  el.querySelector('.fb-zoom').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    el.querySelectorAll('.fb-zoom button').forEach(x => x.classList.toggle('on', x === b));
    state.zoom = b.dataset.z;
    draw();
    if (lastFret != null) requestAnimationFrame(() => api.scrollToFret(lastFret));
  });
  scroll.addEventListener('click', e => {
    const t = e.target.closest('[data-s]');
    if (!t || !state.onTap) return;
    state.onTap(Number(t.dataset.s), Number(t.dataset.f));
  });
  let lastFret = null;
  draw();
  const api = {
    update(o) { state = { ...state, ...o }; const x = scroll.scrollLeft; draw(); scroll.scrollLeft = x; },
    scrollToFret(f) {
      lastFret = f;
      if (state.zoom === 'fit') return;
      const { width } = fbGeometry(state.frets);
      const scale = scroll.scrollWidth / width;
      let x = (W0 + (f - 0.5) * FW) * scale;
      if (state.hand === 'zurdo') x = scroll.scrollWidth - x;
      scroll.scrollTo({ left: x - scroll.clientWidth / 2, behavior: 'smooth' });
    },
  };
  return api;
}

// Diagrama vertical de acorde: cuerdas verticales (6ª a la izquierda en diestro), 5 trastes.
// chord = { frets:[6], fingers:[6], name }. Si el acorde está arriba del traste 4 se indica el traste inicial.
export function chordSVG(chord, hand = 'diestro', size = 1) {
  const w = 140, h = 170, x0 = 30, y0 = 36, sx = 17, fy = 22;
  const L = hand === 'zurdo';
  const n = chord.frets.length;
  const X = s => (L ? x0 + (n - 1 - s) * sx : x0 + s * sx);
  const pressed = chord.frets.filter(f => f > 0);
  const maxF = pressed.length ? Math.max(...pressed) : 0;
  const minF = pressed.length ? Math.min(...pressed) : 1;
  const base = maxF > 5 ? minF : 1;
  const p = [`<svg class="chord-svg" viewBox="0 0 ${w} ${h}" width="${w * size}" height="${h * size}" role="img" aria-label="Diagrama ${esc(chord.name || '')}">`];
  if (base === 1) p.push(`<rect x="${x0}" y="${y0 - 4}" width="${(n - 1) * sx}" height="4" class="cd-nut"/>`);
  else p.push(`<text x="${L ? x0 + (n - 1) * sx + 11 : x0 - 11}" y="${y0 + fy * 0.5 + 4}" class="cd-base" text-anchor="${L ? 'start' : 'end'}">${base}</text>`);
  for (let f = 0; f <= 5; f++) p.push(`<line x1="${x0}" y1="${y0 + f * fy}" x2="${x0 + (n - 1) * sx}" y2="${y0 + f * fy}" class="cd-fret"/>`);
  for (let s = 0; s < n; s++) p.push(`<line x1="${X(s)}" y1="${y0}" x2="${X(s)}" y2="${y0 + 5 * fy}" class="cd-string"/>`);
  // Cejilla: el dedo 1 pisa varias cuerdas en el mismo traste.
  const ones = chord.frets.map((f, s) => ({ f, s })).filter(x => x.f > 0 && chord.fingers?.[x.s] === 1);
  if (ones.length > 1 && ones.every(x => x.f === ones[0].f)) {
    const ss = ones.map(x => x.s), a = Math.min(...ss), b = Math.max(...ss);
    const xa = Math.min(X(a), X(b)), xb = Math.max(X(a), X(b));
    p.push(`<rect x="${xa - 7.5}" y="${y0 + (ones[0].f - base + 0.5) * fy - 7.5}" width="${xb - xa + 15}" height="15" rx="7.5" class="cd-dot"/>`);
  }
  chord.frets.forEach((f, s) => {
    if (f < 0) p.push(`<text x="${X(s)}" y="${y0 - 10}" class="cd-top">✕</text>`);
    else if (f === 0) p.push(`<circle cx="${X(s)}" cy="${y0 - 14}" r="4.5" class="cd-open"/>`);
    else {
      const cy = y0 + (f - base + 0.5) * fy;
      p.push(`<circle cx="${X(s)}" cy="${cy}" r="7.5" class="cd-dot"/>`);
      if (chord.fingers?.[s]) p.push(`<text x="${X(s)}" y="${cy + 3.5}" class="cd-finger">${chord.fingers[s]}</text>`);
    }
  });
  for (let s = 0; s < n; s++) p.push(`<text x="${X(s)}" y="${y0 + 5 * fy + 14}" class="cd-sname">${n - s}</text>`);
  p.push('</svg>');
  return p.join('');
}

// Tablatura simple en texto: steps [{s,f}]. Línea superior = 1ª cuerda.
export function tabHTML(steps) {
  const names = OPEN_MIDI.map((m, k) => { const t = latin(spellPc(m % 12)); return !isBass() && k === OPEN_MIDI.length - 1 ? t.toLowerCase() : t; });
  const lines = [];
  for (let s = OPEN_MIDI.length - 1; s >= 0; s--) {
    let line = names[s].padEnd(3, ' ') + '|-';
    steps.forEach(st => { const t = st.s === s ? String(st.f) : '-'; line += t.padEnd(3, '-'); });
    lines.push(line + '|');
  }
  return `<pre class="tab">${lines.join('\n')}</pre>`;
}
