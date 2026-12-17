# Publicar la app en Google Play (guía paso a paso)

La app web (https://gatdemet.github.io/Gatdemet/guitarra/) se empaqueta como **Trusted Web Activity (TWA)** con
**Bubblewrap**, la herramienta de Google para ese fin. La app Android abre la web a pantalla completa y se actualiza
sola cada vez que se publica la web.

Fuentes revisadas (17-12-2026):
- Bubblewrap: https://github.com/GoogleChromeLabs/bubblewrap/tree/main/packages/cli
- Cobro con Google Play en una TWA: https://developer.chrome.com/docs/android/trusted-web-activity/receive-payments-play-billing
- Requisito de pruebas para cuentas personales nuevas: https://support.google.com/googleplay/android-developer/answer/14151465

## Lo que haces tú (no se puede hacer desde esta sesión)

1. **Crear la cuenta de desarrollador** en https://play.google.com/console
   - Pago único de inscripción (US$25 según fuentes de terceros; confírmalo en la pantalla de pago) y verificación de identidad.
   - Si cobras, también la **cuenta de comerciante** (Google Payments) desde Play Console.
2. **Prueba cerrada obligatoria** (cuentas personales creadas después del 13-11-2023):
   - Mínimo **12 testers** que se mantengan inscritos **14 días seguidos** antes de poder pedir acceso a producción.
   - Conviene invitar 15 o más por si alguien se sale. Sirven amigos, la banda, la iglesia, alumnos.
3. **Crear el repositorio `Gatdemet.github.io`** en GitHub (sitio raíz de GitHub Pages). Hoy https://gatdemet.github.io/
   responde 404, y Google exige el archivo de verificación justo ahí:
   `https://gatdemet.github.io/.well-known/assetlinks.json`.
   - Copia el contenido de `android/sitio-raiz/` (incluye `.nojekyll`, necesario para que GitHub publique la carpeta `.well-known`).
   - Activa Pages en ese repositorio.
   - Si me das acceso a ese repositorio, lo puedo subir yo.

## Generar la app Android (en tu computador)

Requisito: Node.js 18 o superior. Bubblewrap ofrece descargar solo el JDK y el Android SDK la primera vez.

```bash
npm i -g @bubblewrap/cli
mkdir guitarra-android && cd guitarra-android
bubblewrap init --manifest https://gatdemet.github.io/Gatdemet/guitarra/manifest.webmanifest
```

Responde con los valores de `android/twa-manifest.json` (archivo de referencia):

| Pregunta | Valor |
|---|---|
| Domain | gatdemet.github.io |
| URL path | /Gatdemet/guitarra/#/aprender |
| Application name | Guitarra: un patrón, todas las tonalidades (o el nombre comercial que elijas) |
| Short name | Guitarra |
| Application ID | io.github.gatdemet.guitarra |
| Play Billing | Sí (enable) |
| Signing key | crear una nueva; **guarda el archivo `.keystore` y sus contraseñas fuera del repositorio** |

Luego:

```bash
bubblewrap build            # genera app-release-bundle.aab (para Play) y un .apk para probar
bubblewrap install          # opcional: instala el .apk en un teléfono conectado por USB
```

## Verificación del dominio (para que no aparezca la barra del navegador)

1. Sube el `.aab` a Play Console y activa **Firma de apps de Google Play**.
2. En Play Console → *Integridad de la app* → *Firma de apps*, copia la **huella SHA-256** del certificado de firma de la app.
3. Pégala en `android/sitio-raiz/.well-known/assetlinks.json` (reemplaza `REEMPLAZAR_POR_LA_HUELLA_SHA256_DE_PLAY_CONSOLE`).
   Si también vas a probar el `.apk` firmado con tu clave local, agrega esa huella como segundo elemento
   (`bubblewrap fingerprint add <huella>` y `bubblewrap fingerprint generateAssetLinks` lo generan).
4. Publica el archivo en el repositorio `Gatdemet.github.io`.

## Ficha en Play Console

- Ficha de la tienda: descripción, ícono 512×512, capturas de pantalla.
- Formularios: clasificación de contenido, público objetivo, *Seguridad de los datos* y política de privacidad.
  La app no pide cuenta y el progreso queda en el teléfono. Al comprar, envía el token de la compra al servidor de
  verificación (`android/servidor/`); decláralo con exactitud en *Seguridad de los datos*.
- Producto de compra única `desbloqueo_completo` en *Monetizar → Productos*, con su precio por país.

## Cobro dentro de la app (ya programado)

- **Producto:** crea en Play Console un producto integrado de compra única con el ID exacto `desbloqueo_completo`.
- **Pantalla `#/desbloquear`** (también desde Ajustes y desde cada candado):
  - Muestra el precio que entrega Google Play, los botones "Desbloquear" y "Restaurar compra", y qué es gratis y qué es de pago.
  - En el navegador explica que la compra se hace en la app de Android.
- **Gratis:**
  - Niveles, lecciones y ejercicios.
  - Afinador, metrónomo y diccionario de acordes.
  - Diapasón con escalas por nota y las 5 formas de la pentatónica.
  - La forma CAGED E.
  - Semana 1 del plan (sesiones 1 a 5).
  - Un solo 3D de muestra: "Blues en La" en guitarra, "Raíz, quinta y octava" en bajo.
- **De pago:**
  - Diapasón por modo y nota.
  - Las otras formas CAGED y la vista de todas juntas.
  - Acordes de la tonalidad en cada forma.
  - Comparar escalas.
  - Arpegios sobre el diapasón en bajo.
  - El resto de los solos 3D y las tablaturas propias.
  - Sesiones 6 a 20 y el desafío final.
- **Compra** (`guitarra/js/unlock.js`):
  - La Digital Goods API lee el precio y las compras; la Payment Request API cobra, según la guía de Chrome.
  - La compra no se consume, porque es de una sola vez.
- **Reconocimiento obligatorio:** lo hace el servidor de `android/servidor/` (ver su `LEEME.md`). Hay que desplegarlo y
  poner su URL en `VERIFY_URL` antes de publicar con cobro.
- **Restaurar:**
  - Al abrir la app se consultan las compras de la cuenta de Google Play (`listPurchases`).
  - Si se reinstala, el desbloqueo vuelve solo.
  - Si hubo un reembolso, vuelve al modo gratis.
- **Pruebas antes de publicar:**
  - Usa una cuenta de *Pruebas de licencia* de Play Console.
  - Prueba en un teléfono real el cobro, el micrófono y la detección.
- **Límite conocido:** en el navegador el estado del desbloqueo se guarda en el teléfono, así que alguien con conocimientos
  técnicos podría alterarlo. En la app Android se vuelve a comprobar con Google Play cada vez que se abre.

## Comisión de Google Play

Google Play cobra una comisión sobre cada venta. Un artículo de julio de 2026 (ppc.land) informa un esquema nuevo
(20 % a 25 % en compras únicas, o 15 % a 20 % con programas de inscripción) que parte en EE. UU., Reino Unido y EEE
y se extiende al resto del mundo hacia septiembre de 2027. **Revisa la tarifa vigente para tus países en Play Console**
antes de fijar el precio.
