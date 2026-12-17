// Control con pedal: MIDI (Web MIDI) o teclado / pasapáginas Bluetooth.
// Cada acción pulsa el botón visible de la pantalla marcado con data-pedal="acción".
import { settings, saveSettings } from './store.js';

export const ACTIONS = { toggle: 'Iniciar / detener (metrónomo, pista)', next: 'Siguiente (nota, frase)' };

let midi = null;
let learnCb = null;

const same = (a, b) => a && b && a.kind === b.kind && (a.kind === 'key' ? a.code === b.code : a.t === b.t && a.n === b.n);

export const sigLabel = sig => !sig ? 'Sin asignar'
  : sig.kind === 'key' ? `Tecla ${sig.code}`
  : sig.t === 'note' ? `MIDI nota ${sig.n}` : sig.t === 'cc' ? `MIDI CC ${sig.n}` : `MIDI programa ${sig.n}`;

function fire(action) {
  const b = [...document.querySelectorAll(`#view [data-pedal="${action}"]`)].find(x => !x.disabled && !x.hidden && x.offsetParent !== null);
  if (b) b.click();
  window.dispatchEvent(new CustomEvent('pedal', { detail: { action } }));
}

function handle(sig) {
  if (learnCb) { const cb = learnCb; learnCb = null; cb(sig); return true; }
  for (const [a, m] of Object.entries(settings.pedal || {})) if (same(m, sig)) { fire(a); return true; }
  return false;
}

function onMidi(e) {
  const [st, d1, d2] = e.data;
  const type = st & 0xf0;
  let sig = null;
  if (type === 0x90 && d2 > 0) sig = { kind: 'midi', t: 'note', n: d1 };
  else if (type === 0xb0 && d2 >= 64) sig = { kind: 'midi', t: 'cc', n: d1 };
  else if (type === 0xc0) sig = { kind: 'midi', t: 'pc', n: d1 };
  if (sig) handle(sig);
}

export const midiSupported = () => !!navigator.requestMIDIAccess;

// Pide permiso MIDI (Chrome lo solicita una vez) y escucha todas las entradas.
export async function enableMidi() {
  if (!midiSupported()) throw new Error('Este navegador no tiene Web MIDI.');
  midi = await navigator.requestMIDIAccess();
  const bind = () => midi.inputs.forEach(i => { i.onmidimessage = onMidi; });
  bind();
  midi.onstatechange = bind;
  settings.midiOn = true; saveSettings();
  return midiInputs();
}
export const midiInputs = () => (midi ? [...midi.inputs.values()].map(i => i.name || 'Entrada MIDI') : []);

export function learn(action) {
  return new Promise(res => {
    learnCb = sig => { settings.pedal = { ...(settings.pedal || {}), [action]: sig }; saveSettings(); res(sig); };
  });
}
export function cancelLearn() { learnCb = null; }
export function clearAction(action) { const p = { ...(settings.pedal || {}) }; delete p[action]; settings.pedal = p; saveSettings(); }

export function initPedal() {
  document.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input, select, textarea')) return;
    if (e.repeat) return;
    if (handle({ kind: 'key', code: e.code })) e.preventDefault();
  });
  if (settings.midiOn && midiSupported()) enableMidi().catch(() => {});
}
