// Utilidades de interfaz compartidas.
import { CAGED, cagedShape, latin, letter, midiAt, mod, pentBox, spellAt } from './theory.js';
import { settings } from './store.js';

export const $ = (sel, el = document) => el.querySelector(sel);
export const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function noteLabel(n) {
  const nt = settings.notation;
  if (nt === 'latina') return { label: latin(n) };
  if (nt === 'americana') return { label: letter(n) };
  return { label: latin(n), sub: letter(n) };
}

export function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/**
 * Marcas del diapasón para una escala resuelta.
 * opts: { display:'notas'|'grados', form: null|0..4, cmp: escala resuelta o null,
 *         caged: null | { rootPc, quality, which: 'all'|'C'|'A'|'G'|'E'|'D' } }
 */
export function scaleMarks(r, { frets = settings.frets, display = 'notas', form = null, cmp = null, caged = null } = {}) {
  const marks = [];
  let inBox = null;
  const cg = caged ? cagedLayer(caged.rootPc, caged.quality, caged.which, frets) : null;
  if (form != null && r.boxRootPc != null) {
    const box = pentBox(r.boxRootPc, form, frets);
    if (box) inBox = new Set(box.map(p => `${p.s}:${p.f}`));
  }
  for (let s = 0; s < 6; s++) {
    for (let f = 0; f <= frets; f++) {
      const pc = mod(midiAt(s, f), 12);
      const iA = r.pcs.indexOf(pc);
      const iB = cmp ? cmp.pcs.indexOf(pc) : -1;
      if (iA < 0 && iB < 0) continue;
      const src = iA >= 0 ? r : cmp;
      const info = spellAt(s, f, src);
      let lab;
      if (display === 'grados') lab = { label: info.degree };
      else lab = noteLabel(info.note);
      let cls = iA >= 0 ? (iA === 0 ? 'root' : 'note') : (iB === 0 ? 'cmp-root' : 'cmp');
      if (inBox && !inBox.has(`${s}:${f}`)) cls += ' dim';
      const m = { s, f, ...lab, cls, ring: iA >= 0 && iB >= 0 };
      if (cg) {
        const L = cg.pos.get(`${s}:${f}`);
        if (L) { m.ring = true; m.ringCls = `cg-${L}`; }
        if (caged.which !== 'all' && !cg.inSpan(f)) m.cls += ' dim';
      }
      marks.push(m);
    }
  }
  return marks;
}

// Capa CAGED: franjas por forma y posiciones del acorde. which = 'all' o una letra.
export function cagedLayer(rootPc, quality, which = 'all', frets = settings.frets) {
  const bands = [], pos = new Map(), spans = [];
  for (const L of CAGED) {
    if (which !== 'all' && which !== L) continue;
    for (const add of [0, 12]) {
      const sh = cagedShape(rootPc, L, quality, 99);
      const fr = sh.frets.map(f => (f < 0 ? -1 : f + add));
      const used = fr.filter(f => f >= 0);
      if (!used.length || Math.max(...used) > frets) continue;
      const from = Math.min(...used), to = Math.max(...used);
      bands.push({ from, to, cls: `cg-${L}`, label: quality === 'menor' ? `${L}m` : L });
      spans.push([from, to]);
      fr.forEach((f, s) => { if (f >= 0 && !pos.has(`${s}:${f}`)) pos.set(`${s}:${f}`, L); });
    }
  }
  return { bands, pos, inSpan: f => spans.some(([a, b]) => f >= Math.max(0, a - 1) && f <= b + 1) };
}

// Calidad del acorde de la tónica según la 3ª de la escala (null si no aplica, ej. locrio).
export function scaleQuality(r) {
  const has = iv => r.scale.intervals.includes(iv);
  if (!has(7)) return null;
  if (has(4) && !has(3)) return 'mayor';
  if (has(3)) return 'menor';
  return null;
}

export function toast(msg, ms = 2200) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), ms);
}

export function fillHand(html) {
  return html
    .replaceAll('{mastil}', settings.hand === 'zurdo' ? 'derecha si eres zurdo' : 'izquierda si eres diestro')
    .replaceAll('{rasgueo}', settings.hand === 'zurdo' ? 'izquierda si eres zurdo' : 'derecha si eres diestro');
}
