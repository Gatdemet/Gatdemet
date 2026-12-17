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
  La app no pide cuenta ni envía datos a servidores: el progreso queda en el teléfono (dato a declarar con exactitud).
- Producto de compra única (desbloqueo) en *Monetizar → Productos*, con su precio por país.

## Lo que falta programar en la app antes de cobrar

- Pantalla de desbloqueo y control de qué está gratis y qué es de pago:
  - Gratis: lo que dice la oferta probada en el panel, incluidas la semana 1 del plan y una forma CAGED.
  - De pago: lo demás.
- Integración con la **Digital Goods API** (consulta del producto y de compras) y la **Payment Request API** para comprar,
  según la guía de Chrome citada arriba.
- Restaurar la compra al reinstalar (consultando las compras del usuario en Google Play).
- Probar micrófono y detección dentro de la app Android en teléfonos reales.

## Comisión de Google Play

Google Play cobra una comisión sobre cada venta. Un artículo de julio de 2026 (ppc.land) informa un esquema nuevo
(20 % a 25 % en compras únicas, o 15 % a 20 % con programas de inscripción) que parte en EE. UU., Reino Unido y EEE
y se extiende al resto del mundo hacia septiembre de 2027. **Revisa la tarifa vigente para tus países en Play Console**
antes de fijar el precio.
