// Desbloqueo completo: pago único con Google Play Billing.
// Solo funciona dentro de la app Android (Trusted Web Activity con playBilling activado):
// usa la Digital Goods API (precio y compras del usuario) y la Payment Request API (pago),
// según la guía de Chrome "Use Google Play Billing in your Trusted Web Activity".
// Cada compra se verifica y se reconoce (acknowledge) en el servidor de android/servidor:
// Google la reembolsa si no se reconoce en 3 días.
import { today } from './store.js';
import { $, esc, toast } from './ui.js';

export const PRODUCT_ID = 'desbloqueo_completo';
export const PLAY_BILLING = 'https://play.google.com/billing';
// URL del servidor de verificación una vez desplegado (ver android/servidor/LEEME.md). Vacío = no configurado.
export const VERIFY_URL = '';

const KL = 'guitarra.licencia.v1';
let lic = (() => { try { return JSON.parse(localStorage.getItem(KL)) || {}; } catch { return {}; } })();
const subs = new Set();
function setLic(v) {
  const was = !!lic.pro;
  lic = v; localStorage.setItem(KL, JSON.stringify(v));
  if (was !== !!v.pro) subs.forEach(fn => fn(!!v.pro));
}
export const isPro = () => !!lic.pro;
export const onLicense = fn => { subs.add(fn); return () => subs.delete(fn); };

// Muestras gratuitas de los solos en 3D (la de guitarra es parte de la semana 1 del plan).
export const FREE_SOLOS = ['blues-la', 'bajo-raiz-quinta'];
export const FREE_CAGED = 'E';
export const FREE_PLAN_SESSIONS = 5;
export const canSolo = id => isPro() || FREE_SOLOS.includes(id);

// Qué incluye cada parte (se muestra en la pantalla de desbloqueo).
export const FREE_LIST = [
  'Niveles con lecciones y ejercicios que escuchan lo que tocas (micrófono o interfaz USB)',
  'Afinador, metrónomo y diccionario de acordes con add9, sus2, sus4 e inversiones (arpegios en bajo)',
  'Acordes de la tonalidad básicos y "con color" con progresiones, y tríadas por cuerdas (guitarra)',
  'Improvisar sobre pistas (guitarra): 8 progresiones en cualquier tonalidad, con escucha, puntaje y grabación en "Mis improvisaciones"',
  'Compartir tus improvisaciones en video con el diapasón (guitarra)',
  'Mapas para improvisar: la posición con el acorde debajo, notas de aterrizaje y paso al siguiente acorde; oído, tonalidad, acompañamiento y tarjetas',
  'Diapasón con escalas por nota y las 5 formas de la pentatónica',
  'Una forma CAGED completa (la forma E)',
  'Semana 1 del plan "Improvisa sobre un blues en 4 semanas"',
  'Un solo de ejemplo en 3D (una línea en bajo)',
  'Respaldo del progreso',
];
export const PRO_LIST = [
  'Diapasón por modo y nota (jónico, dórico, frigio, lidio, mixolidio, eólico, locrio)',
  'Las 5 formas CAGED y la vista de todas juntas',
  'Los acordes de la tonalidad que caben en cada forma CAGED, con progresiones',
  'Comparar dos escalas sobre el mástil',
  'Todos los solos en 3D, tus propias tablaturas y convertir tus improvisaciones en tablatura',
  'Semanas 2 a 4 del plan y el desafío final que te escucha',
  'En bajo: arpegios de la tonalidad sobre el diapasón, todas las líneas en 3D y tus tablaturas',
];

// ---------- Google Play ----------
let svcP = null;
export function billing() {
  if (!svcP) {
    svcP = (async () => {
      if (!('getDigitalGoodsService' in window)) return null;
      try { return (await window.getDigitalGoodsService(PLAY_BILLING)) || null; } catch { return null; }
    })();
  }
  return svcP;
}

export async function productInfo() {
  const s = await billing(); if (!s) return null;
  try {
    const [it] = await s.getDetails([PRODUCT_ID]);
    if (!it) return null;
    const price = new Intl.NumberFormat(navigator.language, { style: 'currency', currency: it.price.currency }).format(Number(it.price.value));
    return { title: it.title, description: it.description, price };
  } catch { return null; }
}

// Respuesta del servidor: { ok: true } si la compra está pagada (y quedó reconocida),
// o { ok: false, reason: 'pending' | 'canceled' | 'invalid' }. 'error' = sin respuesta.
async function verify(purchaseToken) {
  if (!VERIFY_URL || !purchaseToken) return 'error';
  try {
    const r = await fetch(VERIFY_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productId: PRODUCT_ID, purchaseToken }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.ok) return 'ok';
    if (['pending', 'canceled', 'invalid'].includes(j.reason)) return j.reason;
    return 'error';
  } catch { return 'error'; }
}

const grant = (token, verified) => setLic({ pro: true, token, since: lic.since || today(), verified });

export async function buy() {
  const s = await billing();
  if (!s || typeof PaymentRequest === 'undefined') return { ok: false, msg: 'La compra se hace en la app de Android instalada desde Google Play.' };
  const req = new PaymentRequest(
    [{ supportedMethods: PLAY_BILLING, data: { sku: PRODUCT_ID } }],
    { total: { label: 'Total', amount: { currency: 'USD', value: '0' } } }, // obligatorio, Google Play lo ignora
  );
  let res;
  try { res = await req.show(); } catch (e) {
    return { ok: false, msg: e && e.name === 'AbortError' ? 'Compra cancelada.' : 'No se pudo abrir el pago de Google Play.' };
  }
  const token = res.details && res.details.purchaseToken;
  const v = await verify(token);
  if (v === 'ok') { await res.complete('success'); grant(token, true); return { ok: true, msg: '¡Listo! Desbloqueo completo activado.' }; }
  if (v === 'error') {
    // Sin respuesta del servidor: Google Play ya registró el pago. Se activa y se reintenta la verificación al abrir la app.
    await res.complete('success'); grant(token, false);
    return { ok: true, msg: 'Desbloqueo activado. La confirmación con el servidor se completará la próxima vez que abras la app con internet.' };
  }
  if (v === 'pending') { await res.complete('unknown'); return { ok: false, msg: 'El pago está pendiente. Se desbloquea cuando Google Play lo confirme; vuelve a abrir la app más tarde.' }; }
  await res.complete('fail');
  return { ok: false, msg: 'Google Play no confirmó la compra.' };
}

// Al abrir la app y con "Restaurar compra": consulta las compras de la cuenta de Google Play.
// Devuelve 'pro', 'free' o null (fuera de la app Android, o sin respuesta de Google Play).
export async function sync() {
  const s = await billing(); if (!s) return null;
  let list;
  try { list = await s.listPurchases(); } catch { return null; }
  const p = list.find(x => x.itemId === PRODUCT_ID);
  if (!p) { if (lic.pro) setLic({}); return 'free'; } // nunca comprada en esta cuenta, o reembolsada
  if (lic.pro && lic.verified && lic.token === p.purchaseToken) return 'pro';
  const v = await verify(p.purchaseToken);
  if (v === 'ok') grant(p.purchaseToken, true);
  else if (v === 'error') grant(p.purchaseToken, false);
  else setLic({});
  return isPro() ? 'pro' : 'free';
}

// ---------- Interfaz ----------
export function lockedHTML(what, small = false) {
  return `<div class="${small ? '' : 'card '}locked"><span class="lk">🔒</span> <span class="grow">${esc(what)} es parte del <b>desbloqueo completo</b>.</span> <a class="btn sm" href="#/desbloquear">Ver qué incluye</a></div>`;
}
export const lockTag = () => (isPro() ? '' : ' 🔒');

export function viewUnlock(view) {
  view.innerHTML = `<h1>Desbloqueo completo</h1>
    <div class="card"><h2>Siempre gratis</h2><p class="small muted">Todo esto lo usas sin pagar:</p><ul class="small">${FREE_LIST.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div class="card unlock-st"></div>
    <div class="card"><h2>El desbloqueo completo suma</h2><ul class="small pro-list">${PRO_LIST.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <p class="small muted">Pago único, sin suscripción, cobrado por Google Play. El desbloqueo queda en tu cuenta de Google Play: si reinstalas la app o cambias de teléfono, usa "Restaurar compra" con la misma cuenta. El respaldo del progreso no incluye la compra.</p>`;
  const box = $('.unlock-st', view);
  let busy = false;
  const draw = async () => {
    if (lic.test) {
      box.innerHTML = '<p class="done-box"><b>🧪 Modo prueba activo.</b> Todo está desbloqueado en este teléfono o navegador, sin compra. <a href="#/prueba">Desactivar</a></p>';
      return;
    }
    if (isPro()) {
      box.innerHTML = `<p class="done-box"><b>✓ Tienes el desbloqueo completo.</b>${lic.since ? ` Activado el ${esc(lic.since.split('-').reverse().join('-'))}.` : ''}</p>`;
      return;
    }
    const s = await billing();
    if (!s) {
      box.innerHTML = '<p>La compra se hace dentro de la <b>app de Android</b> instalada desde Google Play. En el navegador puedes usar todo lo gratuito.</p>';
      return;
    }
    box.innerHTML = '<p class="muted small">Consultando Google Play…</p>';
    const info = await productInfo();
    box.innerHTML = `${info ? `<p><b>${esc(info.price)}</b> · pago único</p>` : '<p class="small muted">No se pudo leer el precio desde Google Play.</p>'}
      <div class="row wrap"><button class="btn primary b-buy" ${info ? '' : 'disabled'}>Desbloquear</button><button class="btn b-restore">Restaurar compra</button></div>
      <p class="small unlock-msg"></p>`;
    const msg = $('.unlock-msg', box);
    $('.b-buy', box).onclick = async () => {
      if (busy) return; busy = true; msg.textContent = 'Abriendo Google Play…';
      const r = await buy(); busy = false;
      msg.textContent = r.msg; if (r.ok) { toast(r.msg, 3500); draw(); }
    };
    $('.b-restore', box).onclick = async () => {
      if (busy) return; busy = true; msg.textContent = 'Buscando tus compras…';
      const r = await sync(); busy = false;
      if (r === 'pro') { toast('Compra restaurada', 3000); draw(); }
      else msg.textContent = r === 'free' ? 'No hay una compra del desbloqueo en esta cuenta de Google Play.' : 'Google Play no respondió. Revisa la conexión e inténtalo otra vez.';
    };
  };
  draw();
}

// ---------- Modo prueba (enlace oculto #/prueba) ----------
// El APK de prueba abre la app con ?prueba=1: activa el modo prueba en ese teléfono.
export function testFromUrl() {
  if (new URLSearchParams(location.search).get('prueba') === '1' && !lic.pro) setLic({ pro: true, test: true, since: today() });
}
// Desbloquea todo en este teléfono o navegador para revisar las funciones pagadas sin comprar.
// Dentro de la app de Google Play, sync() lo anula si la cuenta no tiene la compra.
export function viewTest(view) {
  const draw = () => {
    const on = !!lic.test;
    view.innerHTML = `<h1>Modo prueba</h1>
      <div class="card"><p>${on ? '🧪 <b>Activo:</b> todas las funciones pagadas están abiertas en este teléfono o navegador.' : 'Abre todas las funciones pagadas en este teléfono o navegador, sin compra, para revisarlas.'}</p>
      <p class="small muted">Solo afecta a este dispositivo. En la app instalada desde Google Play se desactiva solo si la cuenta no tiene la compra.</p>
      <div class="row wrap"><button class="btn ${on ? 'danger' : 'primary'} b-test">${on ? 'Desactivar modo prueba' : 'Activar modo prueba'}</button>
      <a class="btn" href="#/aprender">Ir al inicio</a></div></div>`;
    $('.b-test', view).onclick = () => {
      if (lic.test) setLic({}); else if (!lic.pro) setLic({ pro: true, test: true, since: today() });
      toast(lic.test ? 'Modo prueba activado' : 'Modo prueba desactivado');
      draw();
    };
  };
  draw();
}
