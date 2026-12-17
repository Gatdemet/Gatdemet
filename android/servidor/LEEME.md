# Servidor de verificación de compras (Cloudflare Worker)

Google exige **reconocer (acknowledge)** cada compra en un plazo de 3 días. Si no se reconoce, Google reembolsa
el pago y revoca la compra. La API web que usa la app (Digital Goods API v2) no trae `acknowledge`, solo `consume`,
y consumir dejaría volver a comprar e impediría restaurar la compra. Por eso la app envía el token de la compra
a este servidor. El servidor:

1. Consulta la compra en la Google Play Developer API (`purchases.products.get`).
2. Si está **pagada** (`purchaseState` 0) y sin reconocer, la reconoce (`purchases.products.acknowledge`).
3. Responde `{ ok: true }`, o `{ ok: false, reason: 'pending' | 'canceled' | 'invalid' }`.

No guarda datos ni pide cuenta al usuario: solo recibe el identificador del producto y el token de la compra.

Fuentes revisadas (17-12-2026):
- Cobro con Google Play en una TWA: https://developer.chrome.com/docs/android/trusted-web-activity/receive-payments-play-billing
- Digital Goods API (interfaz v2.1, sin `acknowledge`): https://github.com/WICG/digital-goods/blob/main/explainer.md
- Google Play Developer API, primeros pasos y permisos de la cuenta de servicio: https://developers.google.com/android-publisher/getting_started
- Métodos `purchases.products.get` y `acknowledge`: documento de descubrimiento `androidpublisher v3`
- Autenticación con cuenta de servicio (JWT RS256): https://developers.google.com/identity/protocols/oauth2/service-account
- Web Crypto en Cloudflare Workers (RSASSA-PKCS1-v1_5 soportado): https://developers.cloudflare.com/workers/runtime-apis/web-crypto/

## Pasos (los haces tú, una vez)

1. **Cuenta de servicio en Google Cloud**
   - Crea un proyecto en Google Cloud Console.
   - Habilita la *Google Play Developer API* (Google Play Android Developer API).
   - En *IAM → Cuentas de servicio*, crea una cuenta de servicio y descarga una **clave JSON**.
   - **No subas ese JSON al repositorio ni lo compartas.**
2. **Permisos en Play Console**
   - Ve a *Usuarios y permisos → Invitar usuarios nuevos* y usa el correo de la cuenta de servicio.
   - Para las APIs de cobro, Google pide estos permisos:
     - *Ver datos financieros, pedidos y respuestas a encuestas de cancelación*
     - *Gestionar pedidos y suscripciones*
3. **Desplegar el Worker** (cuenta de Cloudflare; requiere Node.js en tu computador):

   ```bash
   cd android/servidor
   npx wrangler login
   npx wrangler secret put SERVICE_ACCOUNT_JSON   # pega el contenido completo de la clave JSON
   npx wrangler deploy
   ```

   `wrangler deploy` entrega una URL del tipo `https://guitarra-compras.<tu-subdominio>.workers.dev`.
4. **Conectar la app**
   - Pega esa URL en `guitarra/js/unlock.js`, en `VERIFY_URL`.
   - Sube a `guitarra-v11` la versión del service worker (`guitarra/sw.js`).
   - Publica la web.
   - Avísame y lo hago yo.

Revisa los planes y límites vigentes de Cloudflare Workers antes de desplegar. Esta guía no los afirma.

## Qué hace la app si el servidor no responde

- Google Play ya cobró y la compra aparece en `listPurchases`. La app activa el desbloqueo y marca la compra como
  "pendiente de verificar".
- Cada vez que se abre la app con internet, reintenta la verificación. El reconocimiento debe ocurrir antes de 3 días.
- Si Google Play deja de listar la compra (por ejemplo, por un reembolso), la app vuelve al modo gratis al abrirse.

## Prueba

`worker.js` se probó localmente con Node 22 contra un Google simulado:
- Firma RS256 verificable y campos del JWT.
- Compra pagada sin reconocer: se llama a `acknowledge`.
- Compra ya reconocida: no se vuelve a reconocer y se reutiliza el token de acceso.
- Compras pendientes, canceladas o inexistentes, y producto o token inválidos.
- Respuesta CORS de verificación previa.

No se ha probado contra Google real. Eso requiere tu cuenta de servicio y una compra de prueba con una cuenta de
*Pruebas de licencia* de Play Console.
