// Modo atril / pantalla completa para las pantallas que tocan con pista (Improvisar sobre pistas, Mapas).
// - Con el teléfono en horizontal: solo el diapasón completo y una barra flotante abajo (como en Diapasón).
// - En vertical, al tocar ▶: "modo atril" con el acorde en grande y el mástil acercado, sin tener que bajar.
// Se muestran solo los elementos marcados con .st-show (y sus contenedores .st-path); los paneles se abren
// desde la barra flotante (.stx) como hoja inferior.
const SHORT = window.matchMedia('(orientation: landscape) and (max-height: 500px)');

/**
 * @param {object} o
 * @param {HTMLElement} o.bar  contenedor de la barra flotante (se rellena con renderBar)
 * @param {Object<string,HTMLElement>} o.panels  paneles que se abren desde la barra
 * @param {HTMLElement} o.fb  contenedor del diapasón (mountFretboard)
 * @param {() => string} o.barHTML  botones propios de la pantalla (▶, etc.); los de panel usan data-p
 * @param {() => void} [o.onLayout]  se llama al cambiar de modo (para volver a centrar el mástil)
 */
export function mountStage(o) {
  let atril = false, cur = null, prevZoom = null;
  const zoomBtn = z => o.fb.querySelector(`.fb-zoom button[data-z="${z}"]`);
  const curZoom = () => o.fb.querySelector('.fb-zoom button.on')?.dataset.z || 'fit';

  function render() {
    const on = active();
    o.bar.innerHTML = o.barHTML() + `<button class="btn sm stx-x" ${cur ? '' : 'hidden'} aria-label="Cerrar panel">✕</button>`
      + (on && !SHORT.matches ? '<button class="btn sm stx-out" aria-label="Salir del modo atril">⤡ Salir</button>' : '');
    o.bar.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === cur));
    requestAnimationFrame(() => { if (!o.bar.hidden) document.body.style.setProperty('--stx-h', `${o.bar.offsetHeight}px`); });
  }
  const active = () => SHORT.matches || atril;
  function setPanel(p) {
    cur = p;
    Object.entries(o.panels).forEach(([k, el]) => el.classList.toggle('st-on', k === p));
    document.body.classList.toggle('stp', !!p);
    render();
    if (p) requestAnimationFrame(fit);
  }
  function fit() {
    const svg = o.fb.querySelector('.fb-scroll svg'); if (!svg) return;
    const free = window.innerHeight - o.bar.offsetHeight - svg.getBoundingClientRect().bottom - 4;
    document.body.style.setProperty('--stp-max', `${Math.max(140, free)}px`);
  }
  function apply() {
    const on = active();
    const was = document.body.classList.contains('stage');
    document.body.classList.toggle('stage', on);
    document.body.classList.toggle('stage-port', on && !SHORT.matches);
    o.bar.hidden = !on;
    if (!on) setPanel(null);
    if (on && !was) prevZoom = curZoom();
    const want = !on ? prevZoom : SHORT.matches ? 'fit' : '1.5';
    if (want && want !== curZoom()) zoomBtn(want)?.click();
    if (!on) prevZoom = null;
    render();
    if (on) window.scrollTo(0, 0);
    requestAnimationFrame(() => { o.onLayout?.(); if (cur) fit(); });
  }
  o.bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('stx-x')) return setPanel(null);
    if (b.classList.contains('stx-out')) { atril = false; return apply(); }
    if (b.dataset.p) setPanel(cur === b.dataset.p ? null : b.dataset.p);
  });
  o.fb.addEventListener('click', e => { if (e.target.closest('.fb-zoom') && cur) requestAnimationFrame(fit); });
  SHORT.addEventListener('change', apply);
  apply();
  return {
    setAtril(v) { if (atril === v) return; atril = v; apply(); },
    get active() { return active(); },
    get landscape() { return SHORT.matches; },
    refresh: render,
    setPanel,
    destroy() {
      SHORT.removeEventListener('change', apply);
      document.body.classList.remove('stage', 'stage-port', 'stp');
      document.body.style.removeProperty('--stx-h');
    },
  };
}
