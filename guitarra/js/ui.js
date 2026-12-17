// Utilidades de interfaz compartidas.
import { latin, letter, midiAt, mod, pentBox, spellAt } from './theory.js';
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
 * opts: { display:'notas'|'grados', form: null|0..4, cmp: escala resuelta o null }
 */
export function scaleMarks(r, { frets = settings.frets, display = 'notas', form = null, cmp = null } = {}) {
  const marks = [];
  let inBox = null;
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
      marks.push({ s, f, ...lab, cls, ring: iA >= 0 && iB >= 0 });
    }
  }
  return marks;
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
