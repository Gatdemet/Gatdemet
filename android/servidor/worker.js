// Servidor mínimo de verificación de compras de Google Play (Cloudflare Worker, sin dependencias).
// Recibe { productId, purchaseToken } desde la app, consulta la compra en la Google Play Developer API
// (purchases.products.get) y, si está pagada y sin reconocer, la reconoce (purchases.products.acknowledge).
// Google reembolsa y revoca las compras que no se reconocen en 3 días.
//
// Variables (wrangler.toml): PACKAGE_NAME, PRODUCT_ID, ALLOWED_ORIGIN.
// Secreto (wrangler secret put SERVICE_ACCOUNT_JSON): el JSON de la clave de la cuenta de servicio.
// Nunca subas ese JSON al repositorio.

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/androidpublisher';
const API = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications';

let cached = null; // { token, exp } del access token de Google

const b64url = buf => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const enc = s => new TextEncoder().encode(s);

function pemToDer(pem) {
  const body = pem.replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '');
  const bin = atob(body);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

// JWT firmado con RS256 según "Using OAuth 2.0 for Server to Server Applications" (Google Identity).
export async function signJwt(sa, now = Math.floor(Date.now() / 1000)) {
  const header = { alg: 'RS256', typ: 'JWT', ...(sa.private_key_id ? { kid: sa.private_key_id } : {}) };
  const claims = { iss: sa.client_email, scope: SCOPE, aud: TOKEN_URL, iat: now, exp: now + 3600 };
  const input = `${b64url(enc(JSON.stringify(header)))}.${b64url(enc(JSON.stringify(claims)))}`;
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc(input));
  return `${input}.${b64url(sig)}`;
}

async function accessToken(env) {
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - 60 > now) return cached.token;
  const sa = JSON.parse(env.SERVICE_ACCOUNT_JSON);
  const body = new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: await signJwt(sa, now) });
  const r = await fetch(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
  if (!r.ok) throw new Error(`token ${r.status}`);
  const j = await r.json();
  cached = { token: j.access_token, exp: now + (j.expires_in || 3600) };
  return cached.token;
}

const cors = origin => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Cache-Control': 'no-store',
});
const json = (data, status, origin) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...cors(origin) } });

export default {
  async fetch(req, env) {
    const origin = env.ALLOWED_ORIGIN;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (req.method !== 'POST') return json({ ok: false, reason: 'method' }, 405, origin);
    let b;
    try { b = await req.json(); } catch { return json({ ok: false, reason: 'invalid' }, 400, origin); }
    const { productId, purchaseToken } = b || {};
    if (productId !== env.PRODUCT_ID || typeof purchaseToken !== 'string' || !/^[\w.\-]{10,1000}$/.test(purchaseToken)) {
      return json({ ok: false, reason: 'invalid' }, 400, origin);
    }
    try {
      const at = await accessToken(env);
      const url = `${API}/${encodeURIComponent(env.PACKAGE_NAME)}/purchases/products/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(purchaseToken)}`;
      const auth = { Authorization: `Bearer ${at}` };
      const g = await fetch(url, { headers: auth });
      if (g.status === 400 || g.status === 404 || g.status === 410) return json({ ok: false, reason: 'invalid' }, 200, origin);
      if (!g.ok) return json({ ok: false, reason: 'error' }, 502, origin);
      const p = await g.json();
      // purchaseState: 0 pagada, 1 cancelada, 2 pendiente. acknowledgementState: 0 sin reconocer, 1 reconocida.
      if (p.purchaseState === 1) return json({ ok: false, reason: 'canceled' }, 200, origin);
      if (p.purchaseState === 2) return json({ ok: false, reason: 'pending' }, 200, origin);
      if (p.purchaseState !== 0) return json({ ok: false, reason: 'invalid' }, 200, origin);
      if (p.acknowledgementState === 0) {
        const a = await fetch(`${url}:acknowledge`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: '{}' });
        if (!a.ok) return json({ ok: false, reason: 'error' }, 502, origin);
      }
      return json({ ok: true, test: p.purchaseType === 0 }, 200, origin);
    } catch {
      return json({ ok: false, reason: 'error' }, 502, origin);
    }
  },
};
