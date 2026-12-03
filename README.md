# Messenger Estrellita y Jampier ❤️

Un chat privado solo para ustedes dos: mensajes al instante, fotos, notas de voz, "Te extraño" y notificaciones. Cada uno entra con **su usuario** (`jampier` o `estrellita`) y **el mismo PIN de 4 números**. Es una web (HTML, CSS y JS) que se instala en el celular como una app, en Android, iPhone y computador.

Todo funciona con planes **gratis**: Supabase (la base de datos y el tiempo real) y Cloudflare Pages (la página, en una dirección `.pages.dev`).

> Tiempo total la primera vez: unos 40 minutos, con calma. Haz los pasos en orden y no te saltes ninguno.

> 📍 **Estado actual (miércoles 2 de diciembre de 2026, 11:20 p. m., hora de Colombia) · versión v1.18:** la app está **conectada a Supabase**, publicada en Cloudflare y **funcionando entre los dos**. Trae: entrar con "Soy Jampier / Soy Estrellita" + PIN, mensajes al instante, **fotos en HD y videos** con la **cámara propia de la app**, notas de voz, "Te extraño", avisos, la **Papelera** (que ven los dos, guarda 30 días y se puede vaciar), **Ajustes → Espacio** con cuánto usan ("Usan 120 MB de 1 GB 💾") y un **aviso cuando llegan al 80 %**, y **la foto de ustedes** como ícono, logo y foto de perfil. ✅ **Supabase al día (1 dic, ~6:20 p. m.):** el SQL de la v1.17 ya está ejecutado. La v1.18 agrega el **crédito de JX Enterprise** y no necesita SQL. No queda nada pendiente. Ver [Novedades](#novedades).

---

## Qué hay en esta carpeta

| Carpeta / archivo | Para qué sirve |
|---|---|
| `web/` | **La app.** Esta carpeta (y solo esta) es la que publica Cloudflare. |
| `web/js/config.js` | ✏️ El único archivo que tienes que editar: datos de Supabase, las personas de los botones "Soy …" (`PERSONAS`) y la versión (`VERSION`). |
| `web/img/Juntos/` | Su foto especial (`Estrellita_y_Jampier.webp`) y la imagen que sale al **compartir el enlace** (`Estrellita_y_Jampier_redes.jpg`, 1200 × 630). Ver [Compartir el enlace](#compartir-el-enlace-la-vista-previa-con-su-foto). |
| `web/robots.txt` | Deja fuera a los buscadores (chat privado), pero deja entrar a los robots que arman la vista previa al compartir (WhatsApp, Telegram, Facebook, X…). |
| `web/js/camara.js` | La **cámara propia** de la app: tocar = foto, mantener presionado = video, con el diseño de corazones. |
| `web/js/credito-jx.js` | Pausa el brillo del crédito "Diseño y desarrollo: JX Enterprise" cuando no está en pantalla (la animación está en `web/css/styles.css`, sección 12). |
| `web/img/icono-pareja-*.png` | El **ícono de la app** instalada: la foto de los dos con un corazón (lo arma `npm run iconos` en `desarrollo`). |
| `supabase/04_nombres.sql` | ✏️ Los nombres que se ven en el chat: Estrellita = "Mi Esposita🥰💞" (lo ve Jampier) y Jampier = "Mi Esposito🥰💞" (lo ve Estrellita). |
| `web/papelera/` | La **Papelera**: la página aparte (`/papelera`) con los mensajes que eliminaron del chat. Ver [La Papelera](#la-papelera-los-mensajes-eliminados). |
| `supabase/01_estructura.sql` | Crea la base de datos y todas las reglas de seguridad. |
| `supabase/03_pin.sql` | ✏️ Crea el PIN de los dos (y desbloquea si hubo muchos intentos fallidos). |
| `supabase/02_nueva_contrasena.sql` | Plantilla de emergencia para la contraseña interna de una cuenta (casi nunca se usa). |
| `supabase/functions/entrar-con-pin/index.ts` | La función que revisa el usuario y el PIN para entrar. |
| `supabase/functions/enviar-push/index.ts` | La función que manda las notificaciones. |
| `herramientas/generar-claves-vapid.html` | Crea las claves de las notificaciones (se abre con doble clic). |
| `.github/workflows/despertador.yml` | El despertador automático: GitHub toca la base de datos 2 veces al día para que Supabase nunca "duerma" el proyecto. Ya está funcionando, no hay que hacer nada. |
| `despertador/worker.js` | Otra forma del despertador (en Cloudflare), por si algún día no quieren usar GitHub. |
| `desarrollo/` | Pruebas automáticas (no se publican en la web). |
| `wrangler.toml` | Le dice a Cloudflare que publique solo la carpeta `web`. No hay que tocarlo. |

> 💡 **¿Por qué al abrir la página sale "Casi listo"?** Porque la app todavía no tiene los datos de Supabase (pasos 1 a 4). Apenas los pegues en `web/js/config.js`, aparece la pantalla para entrar con usuario y PIN, y los mensajes van y vienen de verdad entre los dos celulares. No hay respuestas automáticas: lo que uno escribe le llega al otro.

> 🖥️ **Verla en tu computador antes de publicar:** en la carpeta `desarrollo` corre `npm install` (una sola vez) y luego `npm run ver`, y abre **http://localhost:8080**. Sin Supabase entra en modo vista previa: usuario `jampier` o `estrellita` y PIN `1234` (ese PIN solo existe en la vista previa).

---

## Paso 1 · Crear el proyecto en Supabase

1. Entra a [supabase.com](https://supabase.com) → **Sign in** (puedes entrar con GitHub o con correo).
2. **New project**:
   - **Name:** `messenger-eyj`
   - **Database Password:** toca **Generate a password** y guárdala en un lugar seguro (no la vas a usar en la app, pero no la pierdas).
   - **Region:** **South America (São Paulo)**, la más cercana a Colombia: los mensajes llegan más rápido.
3. **Create new project** y espera 1 a 2 minutos a que termine.

> ⚠️ **Usa un proyecto nuevo, solo para el messenger.** La base de datos queda limitada a 2 cuentas, así que no lo mezcles con otro proyecto. El plan gratis permite 2 proyectos; si ya tienes 2, tendrías que pausar uno.

## Paso 2 · Crear la base de datos

1. En el menú de la izquierda: **SQL Editor** → **New query**.
2. Abre `supabase/01_estructura.sql` con el Bloc de notas (o VS Code), copia **todo** y pégalo.
3. **Run**. Si Supabase pregunta si quieres ejecutar una operación "destructiva", confirma: es normal (el archivo limpia reglas viejas antes de crearlas).
4. Abajo debe aparecer **Listo ✅**.

## Paso 3 · Crear las 2 cuentas, el PIN y cerrar el registro

Cada cuenta necesita un correo por dentro, pero **nunca se usa para entrar** ni se envían correos: sirve para sacar el **usuario**. Lo más fácil es usar tu Gmail con un `+`:

| Para | Correo de la cuenta | Usuario para entrar |
|---|---|---|
| Ti | `tucorreo+jampier@gmail.com` | `jampier` |
| Estrellita | `tucorreo+estrellita@gmail.com` | `estrellita` |

(El usuario es lo que va después del `+`. Si usas un correo sin `+`, el usuario es lo que va antes de la `@`.)

1. **Authentication** → **Users** → **Add user** → **Create new user**.
2. Escribe el primer correo, en **Password** pon cualquier clave larga (no se usa nunca; no hace falta recordarla), marca **Auto Confirm User** y toca **Create user**.
3. Repite con el correo de Estrellita.
4. Cierra el registro para siempre: **Authentication** → **Sign In / Providers** → apaga **Allow new users to sign up** → **Save changes**.
5. **Crea el PIN de los dos:** **SQL Editor** → **New query** → pega `supabase/03_pin.sql` → cambia el `0000` por su PIN → **Run**. Debe salir **PIN guardado ✅**.
   - Exactamente 4 números. No se aceptan los fáciles de adivinar (1234, 0000, 1111, 2580…).

✅ Comprueba: **Table Editor** → tabla `perfiles` → 2 filas, con la columna `usuario` en `jampier` y `estrellita`.

> Aunque alguien intentara crear una tercera cuenta, la base de datos la rechaza ("Database error saving new user"). Es la protección funcionando.

> 🔐 **Cómo se protege un PIN de 4 números:** lo revisa solo el servidor. 5 fallos seguidos → hay que esperar 15 minutos; 15 fallos → la cuenta queda bloqueada hasta que la desbloquees con `supabase/03_pin.sql`. Así nadie puede probar las 10.000 combinaciones. Los celulares que ya estaban adentro siguen funcionando aunque haya un bloqueo.

## Paso 4 · Conectar la app con Supabase

1. Copia 2 datos de Supabase:
   - **Project URL** (algo como `https://abcdefghijkl.supabase.co`): está en **Project Settings → Data API**, y también en la página principal del proyecto.
   - **Publishable key** (empieza por `sb_publishable_`): **Project Settings → API Keys**.
2. Abre `web/js/config.js` y pégalos entre las comillas:

```js
SUPABASE_URL: 'https://abcdefghijkl.supabase.co',
SUPABASE_KEY: 'sb_publishable_xxxxxxxxxxxxxxxx',
```

**Hacerlo directo en GitHub (sin instalar nada):** en tu repositorio abre `web` → `js` → `config.js` → toca el lápiz ✏️ (**Edit this file**) → pega los 2 datos → **Commit changes…** → **Commit changes**. Cloudflare publica el cambio solo, en 1 o 2 minutos.

> 🔒 La *publishable key* es pública por diseño (lo que protege los datos son las reglas de seguridad del paso 2). **Nunca** pegues en la web la **secret key** (`sb_secret_…`) ni la **service_role**: esas abren toda la base de datos. Si por error la pegas, la app se niega a usarla y muestra un aviso rojo; en ese caso cámbiala por la publishable y crea una secret nueva en Supabase.

## Paso 5 · Claves de las notificaciones

1. Abre `herramientas/generar-claves-vapid.html` con doble clic (en Chrome, Edge o Safari del computador). Si no lo tienes en el computador: en GitHub abre el archivo → botón **Download raw file** (⬇) → doble clic al archivo descargado.
2. Toca **Generar claves** y escribe tu correo real.
3. En Supabase: **Edge Functions** → **Secrets** → pega lo que copia el botón **Copiar las 3 para Supabase** → **Save**.
   Deben quedar 3 secretos: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT`.
4. En `web/js/config.js`, reemplaza la línea de `VAPID_PUBLIC_KEY` por la que te da el botón **Copiar línea**.

> Genera las claves **una sola vez** y guárdalas. La privada nunca va en la web.

## Paso 6 · Publicar las 2 funciones (entrar y notificaciones)

Se hace lo mismo dos veces, una por cada función:

| Nombre exacto | Archivo que se pega |
|---|---|
| `entrar-con-pin` | `supabase/functions/entrar-con-pin/index.ts` |
| `enviar-push` | `supabase/functions/enviar-push/index.ts` |

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Ponle el nombre exacto de la tabla.
3. Borra el código de ejemplo, pega **todo** el archivo y toca **Deploy function**.
4. Ya publicada, entra a la función y en sus ajustes (**Details**) **apaga "Verify JWT"** y guarda.

> ¿Por qué apagarlo? `entrar-con-pin` la usa alguien que todavía no ha entrado (viene justamente a entrar), y `enviar-push` ya comprueba la sesión por su cuenta. Con las claves nuevas de Supabase, la verificación automática puede rechazar a usuarios válidos; así lo recomienda la propia documentación de Supabase. Ninguna de las dos necesita secretos nuevos para entrar: Supabase ya les da la URL y las claves del servidor.

## Paso 7 · Publicar la app en Cloudflare Pages (conectada a GitHub)

Así, cada cambio que guardes en la rama `main` de GitHub se publica solo.

1. Entra a [dash.cloudflare.com](https://dash.cloudflare.com) (crea la cuenta si no tienes, es gratis).
2. **Workers & Pages** → **Create application** → **Pages** → conecta tu cuenta de GitHub y elige el repositorio `Messenger-love`.
3. Llena la configuración así:

   | Campo | Valor |
   |---|---|
   | Project name | `messenger-estrellita-jampier-18` (será la dirección `nombre.pages.dev`) |
   | Production branch | `main` |
   | Framework preset | `None` |
   | Build command | *(vacío)* |
   | Build output directory | `web` |
   | Root directory (advanced) | *(vacío)* |

4. **Save and Deploy**, espera 1 minuto y abre la dirección `.pages.dev`.

✅ Comprueba: debe salir el logo y la pantalla para entrar con usuario y PIN (o "Casi listo" si aún no hiciste el paso 4).

> 🧭 **El archivo `wrangler.toml` ya se encarga de lo importante:** le dice a Cloudflare que publique solo la carpeta `web`. Por eso en el panel de Cloudflare el *Build output directory* aparece bloqueado: se cambia en ese archivo, no allá. Si algún día cambias el nombre del proyecto en Cloudflare, cambia también la línea `name` de `wrangler.toml`.
>
> Sin ese archivo, Cloudflare publicaría la carpeta completa del proyecto: la página saldría en blanco (error 404) y quedarían a la vista el README y los archivos SQL.

**Para subir cambios en el futuro:** edita los archivos en GitHub (lápiz ✏️) o súbelos con **Add file → Upload files**, siempre en la rama `main`, y Cloudflare publica solo. Cuando cambies algo de la carpeta `web`, sube también la versión en `web/sw.js` (`VERSION`) y en `web/js/config.js` (`VERSION`): así los celulares muestran "Hay una versión nueva de la app ✨". La versión se ve pequeña debajo de "Nuestro rincón privado" y va así: **v1.0, v1.1, v1.2 … hasta v1.50, y después v2.0**.

<details>
<summary>Otra forma: subir la carpeta a mano, sin GitHub</summary>

1. **Workers & Pages** → **Create application** → **Pages** → **Drag and drop your files** (*Upload assets*).
2. Ponle nombre al proyecto, arrastra **solo la carpeta `web`** → **Deploy site**.
3. Para cambios: entra al proyecto → **Create a new deployment** → vuelve a arrastrar la carpeta `web`.

</details>

## Paso 8 · El despertador (ya viene listo)

Supabase gratis pausa el proyecto si pasan 7 días con poca actividad. Si chatean a diario no pasa nada, pero si un día se van de viaje juntos y no escriben, el **despertador** lo mantiene activo.

**Ya está funcionando solo, en GitHub** (`.github/workflows/despertador.yml`): 2 veces al día (12:17 a. m. y 12:17 p. m., hora de Colombia) toca la base de datos con la URL y la clave publicable de `web/js/config.js`. No usa secretos ni cuesta nada.

- **Para ver que funciona:** GitHub → el repositorio → pestaña **Actions** → **Despertador**. Cada vuelta con ✅ verde dice "Supabase despierto". Con **Run workflow** lo pruebas cuando quieras.
- **Si una vuelta sale con ❌ roja:** ábrela y lee el mensaje. Casi siempre es que el proyecto ya estaba pausado: Supabase → el proyecto → **Restore**.
- GitHub apaga lo programado si un repositorio público pasa 60 días sin cambios; por eso el despertador se vuelve a activar solo cada vez que corre. Si algún día aparece "This scheduled workflow is disabled", toca **Enable workflow**.

<details>
<summary>Otra forma: el despertador en Cloudflare (solo si no quieren usar GitHub)</summary>

1. Cloudflare → **Workers & Pages** → **Create application** → empieza desde **Hello World** → **Deploy**.
2. **Edit code** → borra todo → pega `despertador/worker.js` → cambia las 2 líneas de arriba (`SUPABASE_URL` y `SUPABASE_KEY`, las mismas del paso 4) → **Deploy**.
3. En el worker: **Settings** → **Triggers** (o *Trigger events*) → **Cron Triggers** → agrega `0 */6 * * *` (cada 6 horas).
4. Abre la dirección del worker en el navegador: debe decir **✅ Supabase despierto**.

</details>

> Si algún día se pausa igual: Supabase → el proyecto → **Restore** (o *Resume project*). No se pierde nada.

## Paso 9 · Instalar en los celulares

**iPhone (Safari):**
1. Abre la dirección `.pages.dev` en **Safari**.
2. Botón **Compartir** (cuadrito con flecha) → **Agregar a pantalla de inicio** → deja activado **Abrir como app web** → **Agregar**.
3. Abre la app **desde el ícono**, toca **"Soy Estrellita"** (o "Soy Jampier") y escribe el PIN.
4. **Ajustes → Avisos en este dispositivo** → **Permitir**.

**Android (Chrome):**
1. Abre la dirección en **Chrome** → menú **⋮** → **Instalar app** (o *Agregar a la pantalla principal*).
2. Abre la app, toca **"Soy Jampier"**, escribe el PIN y activa los avisos en **Ajustes**.

**Computador (Chrome o Edge):** el ícono de instalar aparece en la barra de direcciones.

> 📱 En iPhone las notificaciones solo funcionan con iOS 16.4 o más nuevo y **abriendo la app desde el ícono**, no desde Safari.
> 🔋 En Android, si los avisos tardan con el celular bloqueado: Ajustes del celular → Batería → quita la optimización de batería a Chrome.

## Paso 10 · Prueba final

- [ ] Escríbele: con la app abierta, le llega al instante y ves ✓✓ y luego ✓✓ de color al leerlo.
- [ ] Que ella cierre la app: escríbele y le debe llegar la notificación.
- [ ] Prueben una foto, una nota de voz y el botón 💌 **Te extraño**.
- [ ] Pon el celular en modo avión y escribe: el mensaje queda con un relojito; quita el modo avión y se envía solo.
- [ ] Pongan un PIN que solo ustedes dos sepan desde **Ajustes → Seguridad → Cambiar PIN** (cambia para los dos).
- [ ] Escribe un PIN equivocado a propósito: debe decir "Usuario o PIN incorrectos".

### Opcional · Blindaje extra del tiempo real

Cuando todo funcione: Supabase → **Realtime** → **Settings** → apaga **Allow public access** → **Save**. Así el "en línea" y el "escribiendo…" solo pueden viajar por el canal privado de ustedes dos. Prueba de nuevo; si algo deja de llegar al instante, vuelve a encenderlo.

---

## Lo que trae la app

- Mensajes al instante en ambos sentidos, con ✓ enviado, ✓✓ entregado y ✓✓ de color leído.
- "En línea", "últ. vez" y "escribiendo…" / "grabando audio…".
- **Cámara propia de la app** (botón 📷): **toca** el corazón para una **foto** o **mantenlo presionado** para grabar un **video** (hasta 1 minuto, 720p; un anillo de corazones se va llenando y arriba sale el tiempo). Botón para cambiar a la cámara de adelante y acceso a la galería. Antes de enviar se ve la foto o el video y se le puede escribir un mensaje.
- Fotos en **HD** (1920 px, WebP, nunca más de 5 MB) y videos de la galería de hasta **1 minuto y 20 MB**. Se abren en grande, **siempre enteras y centradas**, y se pueden descargar. Notas de voz con onda y velocidad 1x / 1.5x / 2x.
- Responder (deslizando el mensaje a la derecha), reaccionar, copiar, editar (15 min) y eliminar para los dos.
- **Borrar mensajes** (menú ⋮ → *Borrar mensajes*), tres opciones:
  - **Uno solo:** mantén presionado tu mensaje → *Eliminar para los dos*.
  - **Vaciar solo para mí:** el chat queda vacío en tu celular (y en tus otros dispositivos), pero tu pareja lo sigue viendo y nada se borra de la nube.
  - **Vaciar para los dos:** con doble confirmación. Se borran los mensajes, fotos, videos y notas de voz de la nube y desaparecen de los dos celulares (también se vacía la Papelera). Además hace una **limpieza a fondo** del depósito: borra cualquier archivo que hubiera quedado suelto (un envío que se cortó, una foto de perfil vieja…). El almacenamiento vuelve a 0, salvo las fotos de perfil que están en uso. No se puede deshacer.
- **Papelera** (menú ⋮ → *Papelera*): lo que cualquiera de los dos elimine del chat queda guardado ahí, con quién lo escribió, qué día lo envió, qué día lo eliminó y qué decía. **La ven los dos por igual.**
- **Nada se reinicia:** tema, fondo, sonido, bloqueo, velocidad de los audios y notificaciones quedan guardados en la base de datos. Aunque cierres sesión, borres los datos o cambies de celular, al entrar todo vuelve como lo dejaste.
- 💌 **Te extraño**: tu pareja recibe una pantalla especial con lluvia de corazones. En Android, dejando presionado el ícono aparece el atajo "Enviar un Te extraño".
- Entrar tocando **"Soy Jampier" / "Soy Estrellita"** y el PIN de 4 números (el mismo para los dos), bloqueo automático con ese PIN y la pantalla se difumina en el selector de apps.
- Tema automático (claro: piel y lila; oscuro: negro y rojo suave) con botón para cambiarlo, y fondo con corazones, liso o con una foto suya.
- Funciona sin internet: los mensajes se guardan y salen solos al volver la conexión.
- Búsqueda en la conversación.

**Detalles que elegí para ustedes** (si alguno no les gusta, se quita): lluvia de corazones cuando mandan solo un ❤️, doble toque para reaccionar con ❤️, emojis grandes cuando el mensaje es solo emojis, separadores de día, sonido suave dentro del chat, borrador guardado, numerito de no leídos en el ícono, aviso de versión nueva, notificaciones **discretas** por defecto (dicen "E ❤ J · Tienes un mensaje nuevo 💌"; cada uno puede activar que se vea el texto en Ajustes), cambio de PIN desde la app y protección contra borrado accidental de la conversación.

---

## Compartir el enlace: la vista previa con su foto

Cuando pegan la dirección `.pages.dev` en WhatsApp, Telegram, Facebook, Messenger, Instagram, X, iMessage o Discord, sale una tarjeta con **su foto especial**, el título "Messenger Estrellita y Jampier ❤️" y el texto "Nuestro rincón privado 💜". Eso se llama **Open Graph** (las etiquetas `og:` del `<head>` de `web/index.html`).

- **La imagen:** `web/img/Juntos/Estrellita_y_Jampier_redes.jpg`, de 1200 × 630 (la medida que piden las redes). La foto va **completa en el centro** sobre un fondo hecho con la misma foto difuminada y los corazones de la app, para que no se corte ni en la vista grande ni en la miniatura cuadrada de WhatsApp o Telegram. Es **JPEG** (y no WebP, como las demás imágenes) porque es el único formato que todas las redes muestran, y pesa menos de 250 KB porque WhatsApp descarta las imágenes pesadas.
- **Cambiar la foto:** en la carpeta `desarrollo` corre `npm run imagen:redes -- --original "C:\ruta\de\la\foto.png"`. Guarda la foto nueva en WebP en `web/img/Juntos/` y vuelve a armar la imagen. Después sube los cambios a GitHub.
- **Si ya habían compartido el enlace antes** (como en Telegram, que mostraba solo el dominio), esa red guarda la vista previa vieja un tiempo:
  - **Telegram:** escríbele al bot oficial **@WebpageBot**, mándale la dirección y responde con la vista previa nueva.
  - **Facebook, Messenger, Instagram:** abre el [Depurador de contenido compartido de Meta](https://developers.facebook.com/tools/debug/), pega la dirección y toca **Volver a extraer** (*Scrape Again*).
  - **Si un enlace se compartió entre la v1.7 y la v1.8,** su imagen apuntaba a `img/Justos/` (la carpeta se llamó así por un error de escritura). Esa dirección vieja ahora lleva sola a `img/Juntos/` (`web/_redirects`), así que esas tarjetas tampoco se rompen.
  - **WhatsApp:** no tiene botón para borrar la caché. Si en un chat sigue saliendo la tarjeta vieja, comparte la dirección con `?v=2` al final (`https://messenger-estrellita-jampier-18.pages.dev/?v=2`): abre la misma app y la tarjeta se arma de nuevo.
- **Privacidad:** la foto, el título y el texto de la tarjeta los ve cualquiera que reciba el enlace (para eso existen). Los mensajes no: siguen detrás del nombre + PIN. Los buscadores siguen bloqueados (`noindex` + `robots.txt`), así que la página no aparece en Google. El repositorio de GitHub es público, así que la foto también se ve ahí.

## La Papelera: los mensajes eliminados

Cuando alguno elimina un mensaje con **Eliminar para los dos**, desaparece del chat… pero no se destruye: queda guardado en la **Papelera**, una página aparte en la misma dirección, [`/papelera`](https://messenger-estrellita-jampier-18.pages.dev/papelera).

- **Se abre** desde el menú ⋮ del chat → **Papelera**, o desde **Ajustes → Mensajes → Papelera**. También escribiendo la dirección.
- **Muestra**, de lo más reciente a lo más viejo: quién escribió el mensaje, qué día y a qué hora lo envió, **qué día y a qué hora lo eliminó**, y **qué decía**. Sirve con todo lo que manda el chat: **texto, fotos, videos, notas de voz y "Te extraño"**. Se puede filtrar por persona.
- **Dura 30 días** (v1.17): cada mensaje dice "Se borra en 12 días", y pasado ese plazo se borra solo, de verdad, con su foto o video (la app lo hace al abrirla, una vez al día). Así la Papelera no se llena para siempre.
- **Vaciar la Papelera** (v1.17): botón en la Papelera y en **Ajustes → Mensajes**. Con doble confirmación borra de verdad todo lo que hay en la Papelera, **para los dos**, y **el chat no se toca**. Queda a la vista quién la vació y cuándo ("Jampier vació la Papelera hoy a las 6:00 p. m."), y en el chat desaparecen también los avisos "Se eliminó este mensaje".
- **Fotos en grande:** toca una foto (o haz clic en el computador) y se abre en pantalla completa. Arriba a la derecha está el botón **Descargar**: en el celular abre el menú del sistema ("Guardar imagen" en iPhone, guardar en la galería en Android) y en el computador la descarga directo, con un nombre como `Foto_eliminada_Messenger_Estrellita_y_Jampier_20261113_094145.webp`. Se cierra con la ✕, con el botón "atrás" del celular o con Esc.
- **Filtros:** **Qué ver** (Todo / Textos / Fotos / Audios; solo salen los tipos que haya) y **De quién** (Todos / Míos / los de tu pareja). Se pueden combinar, por ejemplo "Fotos" + "Estrellita".
- **Solo lo eliminado desde el 10 de noviembre de 2026** (v1.9). Antes, "eliminar para los dos" destruía el texto en el momento, así que de esos mensajes no queda nada que mostrar y la Papelera no los incluye (en el chat siguen saliendo como "Se eliminó este mensaje"). Supabase gratis no guarda copias de seguridad, así que tampoco se pueden recuperar de otra forma.
- **Es de los dos.** Los dos entran igual y ven exactamente lo mismo: no es una página de uno solo para mirar lo del otro a escondidas. Por eso el chat lo avisa al eliminar ("queda guardado en la Papelera") y lo dice también en Ajustes. Así nadie borra algo creyendo que desapareció cuando no es cierto.
- **Protegida igual que el chat:** necesita la sesión de una de las 2 cuentas (la base de datos no se la muestra a nadie más) y, si el dispositivo tiene PIN, lo pide antes de abrir.
- **Para que no quede nada** está **Vaciar todo el chat** (menú ⋮ → *Borrar mensajes*): eso sí borra de verdad los mensajes, las fotos, los videos y las notas de voz, deja la Papelera vacía y limpia el depósito de archivos (el almacenamiento vuelve a 0).

## Privacidad: qué protege y qué no

**Protege:**
- Solo pueden existir 2 cuentas y el registro está cerrado.
- Cada petición pasa por reglas de seguridad (RLS) probadas: nadie sin sesión ve nada, nadie puede escribir a nombre del otro, ni marcar "leído" a mano, ni tocar archivos ajenos.
- Fotos y audios en un depósito privado: se ven con enlaces temporales que vencen en 6 horas.
- El PIN lo revisa el servidor y se guarda cifrado (bcrypt): 5 fallos seguidos → esperar 15 minutos; 15 → cuenta bloqueada. No hay PINs fáciles (1234, 0000…).
- En cada celular, el bloqueo automático pide el mismo PIN (guardado cifrado); 10 fallos → cierra la sesión. Si el PIN se cambia en un celular, el otro pide el nuevo.
- Si alguien intenta borrar una cuenta que tiene mensajes, Supabase lo impide: la conversación no se pierde por un clic equivocado.

**No es:** cifrado de extremo a extremo como WhatsApp o Signal. Quien entre a tu cuenta de Supabase podría ver la base de datos. Por eso:
- Activa la verificación en dos pasos (2FA) en tu cuenta de **Supabase** y de **Cloudflare**.
- No compartas nunca la *secret key*, la *service_role* ni la clave privada VAPID.

---

## Cuánto aguanta el plan gratis

| Recurso (Supabase Free) | Límite | En la práctica |
|---|---|---|
| Base de datos | 500 MB | Cientos de miles de mensajes de texto |
| Archivos | 1 GB | Unas 2.000 fotos en HD, o unos 120 minutos de video (≈ 8 MB por minuto), o unas 70 horas de notas de voz. **Los videos son lo que más llena**: la app avisa al 80 %, y "Vaciar la Papelera" o "Vaciar todo el chat" liberan espacio |
| Tamaño por archivo | 50 MB (la app usa máximo 25 MB) | Los videos de la app pesan unos 6–8 MB |
| Transferencia | 5 GB al mes | De sobra para 2 personas (las fotos se guardan en el celular después de verlas) |
| Funciones | 500.000 al mes | Cada mensaje usa 1 |
| Tiempo real | 2 millones de mensajes y 200 conexiones | De sobra |

Cloudflare Pages: gratis, sin límite de visitas. Para ver el consumo: en la app, **Ajustes → Espacio** (fotos/videos/audios y mensajes, con medidor), o en Supabase → **Organization** → **Usage** (se actualiza con algo de retraso). Si algún día se llena, el plan Pro de Supabase cuesta alrededor de US$25 al mes (revisa el precio actual en su página antes de decidir).

---

## El ícono de la app en los celulares

Desde la v1.13 el ícono es **la foto de los dos con un corazón ❤️** (las caras completas: ni el corazón ni los bordes las tapan).

- **Android (Redmi):** se cambia solo, pero Chrome lo hace cuando la app está cerrada y el celular cargando con WiFi; puede tardar **hasta un día**. Para no esperar: abre en Chrome `about://webapks` → busca E ❤ J → **Update**.
- **iPhone:** Apple **no** cambia el ícono de una app ya agregada. Hay que **borrar el ícono** de la pantalla de inicio y **volver a agregarlo** desde Safari (Compartir → Agregar a pantalla de inicio). No se pierde nada: los mensajes están en la nube y los ajustes vuelven solos.
- Para cambiar la foto del ícono: en la carpeta `desarrollo`, `npm run iconos -- --original "C:\ruta\foto.jpg"`. Si se cambia, hay que **cambiar también el nombre de los archivos** (Chrome solo actualiza el ícono si cambia su dirección).

## Si algo falla

**La dirección `.pages.dev` sale en blanco (o "404")** → revisa que `wrangler.toml` esté en la raíz del repositorio, que su línea `name` sea igual al nombre del proyecto en Cloudflare, y que los cambios estén en la rama `main` (la dirección principal solo publica `main`). Después de guardar, espera 1 o 2 minutos y recarga.

**Sale la pantalla "Casi listo 💜"** → faltan la URL y la *publishable key* de Supabase en `web/js/config.js` (paso 4). Mientras tanto la app no muestra conversaciones de ejemplo; el botón **Ver una vista previa** abre una demo con mensajes de mentira que no salen del celular.

**Sale el aviso rojo "Esa clave no va aquí"** → en `web/js/config.js` pegaste la *secret key* o la *service_role*. Pon la *publishable key* y, por seguridad, crea una secret nueva en Supabase (**Project Settings → API Keys**).

**"Usuario o PIN incorrectos"** → el PIN es el que pusiste en `supabase/03_pin.sql` o en Ajustes. Si cambiaste un usuario, revisa que el `usuario` de **Table Editor → perfiles** sea igual al de `PERSONAS` en `web/js/config.js` (hoy: `jampier` y `estrellita`).

**"Al entrar como Jampier arriba dice Estrellita"** → es lo correcto: arriba sale la persona con la que hablas, como en WhatsApp. Al entrar aparece "Hola, Jampier 💜 Estás hablando con Estrellita", tus mensajes salen a la derecha y la casilla dice "Escríbele a Estrellita…".

**"Demasiados intentos. Espera…"** → hubo 5 fallos seguidos: espera los minutos que dice.

**"Cuenta bloqueada por seguridad"** → hubo 15 fallos. Desbloquéala: corre `supabase/03_pin.sql` (eso pone el PIN y desbloquea) o solo la línea `select privado.desbloquear();` que trae el archivo.

**"Todavía no se ha creado el PIN"** → falta el punto 5 del paso 3.

**"Falta publicar la función «entrar-con-pin»"** → repite el paso 6 con esa función. Si dice que apagues **Verify JWT**, hazlo en los ajustes de la función.

**"Tu cuenta entró, pero no tiene perfil"** → vuelve a ejecutar `supabase/01_estructura.sql` (es seguro repetirlo).

**"Database error deleting user"** al borrar una cuenta → es la protección: tiene mensajes. Para arreglar un problema de acceso nunca borres la cuenta: pon el PIN otra vez con `supabase/03_pin.sql`.

**Los mensajes llegan, pero solo al abrir la app de nuevo** → revisa que el paso 2 haya terminado en "Listo ✅". Si apagaste *Allow public access*, vuelve a encenderlo y prueba.

**No llegan notificaciones:**
1. iPhone: la app debe estar instalada desde Safari y abierta desde el ícono. Mira también Ajustes del iPhone → Notificaciones → E ❤ J.
2. Que los avisos estén activados en **Ajustes** de la app de quien debe recibirlos. Se quedan como los dejes: solo se apagan si tú los apagas ahí.
3. Si la otra persona tiene la app abierta en ese momento, no se manda aviso (ya lo está viendo).
4. Supabase → **Edge Functions** → `enviar-push` → **Logs**:
   - "Faltan los secretos VAPID…" → repite el paso 5.
   - "Aviso rechazado por web.push.apple.com: 403" → el `VAPID_SUBJECT` debe ser `mailto:` + un correo real.
   - Error 401 → apaga "Verify JWT" (paso 6).
5. Si cambiaste las claves VAPID: en cada celular apaga y vuelve a encender los avisos en Ajustes.

**Olvidé el PIN** → es el mismo de los dos: pregúntaselo a tu amor 💜. Si ninguno lo recuerda, pon uno nuevo con `supabase/03_pin.sql`. Los mensajes siguen en la nube.

**Los ajustes o los avisos vuelven a como estaban antes** → falta el SQL de la v1.5: ejecuta otra vez `supabase/01_estructura.sql` en el SQL Editor (es seguro repetirlo). Mientras falte, la app funciona, pero los ajustes solo se guardan en ese celular y "Vaciar todo el chat" da error.

**Cerré sesión y no me llegan avisos** → al cerrar sesión los avisos **siguen** llegando a ese celular (así lo pediste). Si no llegan, revisa la lista de "No llegan notificaciones" de abajo.

**La Papelera dice "Entra primero al chat"** → esa página necesita tu sesión. Abre el chat, entra con tu nombre y el PIN, y vuelve a `/papelera`.

**En la Papelera no aparece algo que eliminé** → la Papelera guarda lo eliminado **desde el 10 de noviembre de 2026** (v1.9); lo de antes se destruía al eliminar y no se puede recuperar. Si lo eliminaste después y aun así no sale, revisa que el SQL de la v1.9 esté ejecutado (vuelve a correr `supabase/01_estructura.sql`: es seguro repetirlo).

**En la Papelera una foto dice "ya no está guardada"** → el archivo ya no existe en el depósito (por ejemplo, si se eliminó el mensaje con una versión vieja de la app antes de ejecutar el SQL de la v1.9). El resto de la Papelera funciona igual.

**Al compartir el enlace no sale la foto** → esa red guarda la vista previa vieja. Refréscala como dice [Compartir el enlace](#compartir-el-enlace-la-vista-previa-con-su-foto) (Telegram: @WebpageBot; Facebook: el depurador de Meta; WhatsApp: agrega `?v=2`). Si cambiaste de dominio, actualiza `og:url`, `og:image` y `twitter:image` en `web/index.html` (y `npm run prueba:redes` te avisa si algo no cuadra).

**Un video no se envía ("no se pudo enviar")** → falta el SQL de la v1.13: ejecuta otra vez `supabase/01_estructura.sql` (agrega el tipo "video" y deja subir videos de hasta 25 MB). Es seguro repetirlo.

**La cámara de la app no abre** → revisa el permiso de la cámara para la app (en el iPhone: Ajustes → Safari → Cámara; en Android: mantén presionado el ícono → Información → Permisos). Si no hay permiso, la app abre la cámara normal del celular.

**Un video de la galería dice que pesa mucho** → la app acepta videos de hasta 1 minuto y 20 MB (el iPhone graba videos muy pesados). Grábalo con la cámara de la app: sale comprimido.

**La app no muestra los cambios que subí** → cambia `VERSION` en `web/sw.js` y en `web/js/config.js` antes de subir; luego en el celular toca **Actualizar** en el aviso "Hay una versión nueva de la app ✨".

---

## Novedades

Numeración: **v1.0, v1.1, v1.2 … hasta v1.50; después v2.0**. Las primeras versiones tenían otro número; aquí van con los dos.

**v1.18 · miércoles 2 de diciembre de 2026, 11:20 p. m. — Crédito de JX Enterprise**
- **"Diseño y desarrollo: JX Enterprise 💼"** al final de la entrada, "Casi listo", Ajustes, la Papelera y la página 404. **Dentro del chat no sale.** "JX Enterprise" y el maletín son un enlace a https://jx-enterprise.pages.dev/ (pestaña nueva).
- **Siempre en el dorado JX**, en tema claro y oscuro. Un brillo cruza las letras de ida y de vuelta cada 10 segundos, y el maletín se mece justo cuando el brillo le pasa por encima. Las letras nunca se mueven. Con el mouse o el teclado encima va más rápido (4 s).
- En tema claro el dorado lleva un contorno finísimo para que se lea bien.
- Se pausa cuando no está en pantalla (ahorra batería) y queda quieto si el celular tiene "reducir movimiento".
- Prueba nueva `prueba_credito.mjs` (58). No hace falta ejecutar SQL.

**v1.17 · martes 1 de diciembre de 2026, 6:10 p. m. — Espacio, vaciar la Papelera y Papelera de 30 días**
- **Ajustes → Espacio:** cuánto usan en fotos, videos y notas de voz ("Usan 120 MB de 1 GB 💾 (12 %)") y en mensajes (de 500 MB), con un medidor lila que se pone rojo desde el 80 %.
- **Vaciar la Papelera:** en la Papelera y en Ajustes → Mensajes. Borra de verdad lo eliminado (con sus fotos, videos y audios), para los dos, sin tocar el chat. Doble confirmación, y queda a la vista quién y cuándo la vació.
- **La Papelera se limpia sola:** lo eliminado dura 30 días (cada mensaje dice cuántos le quedan) y después se borra de verdad, solo.
- **Aviso al 80 %:** una vez al día, si ya usan el 80 % del espacio, sale "Ya casi se llena el espacio 💾" con lo que usan y el botón "Ver el espacio". Nunca sale encima del PIN.
- Al eliminar un mensaje, el aviso ahora dice que queda **30 días** en la Papelera.
- ⚠️ **Hay que volver a ejecutar `supabase/01_estructura.sql`** (agrega `vaciar_papelera`, `limpiar_papelera_vieja`, `espacio_usado` y quién vació la Papelera). No borra nada.
- Pruebas nuevas: `prueba_espacio.mjs` (27) y la sección 21 de `prueba_sql.mjs` (203 en total).
- Los números (1 GB, 500 MB, 80 %, 30 días) están en `web/js/config.js` con ✏️, por si algún día cambian de plan.

**v1.16 · martes 1 de diciembre de 2026, 5:30 p. m. — Vaciar deja el almacenamiento en 0**
- **"Vaciar para los dos" ahora hace limpieza a fondo:** además de borrar los mensajes (con la Papelera) y sus fotos, videos y notas de voz, revisa todo el depósito de archivos de Supabase y borra lo que haya quedado suelto: un envío que se cortó a mitad, un borrado que falló por la señal, fotos de perfil viejas. Así el almacenamiento vuelve a 0 (solo quedan las fotos de perfil actuales).
- Por seguridad no toca lo subido en la última hora (por si el otro está enviando algo justo en ese momento) ni lo que este celular tiene pendiente por enviar; eso se limpia la próxima vez que se vacíe.
- "Eliminar para los dos" (de a un mensaje) **sigue igual**: el mensaje queda en la Papelera con su foto o video.
- Los textos de *Borrar mensajes* ahora mencionan los videos y que no queda nada guardado.
- Nueva prueba automática `prueba_limpieza.mjs`. No hace falta ejecutar SQL nuevo.
- Corrección de la documentación: las horas del 1 de diciembre estaban anotadas 5 horas adelantadas (como si fueran de la noche); ya quedaron en hora de Colombia.

**v1.15 · martes 1 de diciembre de 2026, 4:45 p. m. — Revisión final de la cámara**
- Arreglado: si se tocaba el corazón de la cámara dos veces muy rápido, se podían tomar **dos fotos** y abrir dos vistas previas. Ahora se toma una sola.
- Arreglado: si se tocaba "cambiar de cámara" dos veces seguidas, podía quedar **una cámara encendida por detrás** (gasta batería y deja la luz prendida). Ahora cambia de a una vez, y mientras cambia no se puede disparar.
- Revisión de todo lo publicado: los 39 archivos de la app responden bien, y la seguridad de la página deja usar la cámara, el micrófono y los videos (y nada más).

**v1.14 · martes 1 de diciembre de 2026, 2:15 p. m. — La foto de los dos en todas partes**
- El logo "EJ" (el corazón blanco con las letras) se cambió por **la foto de los dos** en **todas** las pantallas donde salía: la de carga (la que late al abrir la app), la de entrada ("¿Quién eres?"), la de "Casi listo" y la página de error 404. También la **pestaña del navegador** en el computador.
- **Al instalar la app** ya salía la foto desde la v1.13: el aviso de instalar de Android, la pantalla de bienvenida al abrirla y el ícono en el celular usan el ícono nuevo; en el iPhone, "Agregar a pantalla de inicio" muestra la foto.
- Archivos nuevos: `web/img/Juntos/Logo_Estrellita_y_Jampier.webp` (el logo, 12 KB) y `web/img/favicon-pareja-48.png` (la pestaña). Se borraron `favicon.svg` y `favicon-48.png`. Los arma el mismo `npm run iconos`.
- **Cámara más firme:** si al abrirla la cámara está ocupada (se acaba de cerrar u otra app la soltó hace un instante), la app reintenta sola unas veces antes de rendirse; si la imagen se corta mientras está abierta (entra una llamada, por ejemplo), la vuelve a pedir; y no deja tomar una foto hasta que llegue imagen de verdad (así nunca se envía una foto en blanco).
- Lo único que sigue siendo dibujo es el iconito blanco pequeño de las notificaciones de Android (tiene que ser una silueta de un solo color: Android no deja poner fotos ahí).

**v1.13 · martes 1 de diciembre de 2026, 1:45 p. m. — Cámara con videos, fotos HD e ícono con su foto**
- **Ícono nuevo:** la foto de los dos, recortada a sus caras, con un corazón ❤️ en el pecho. Hay versión para Android (se adapta a la forma del celular), iPhone y computador. Ver [El ícono de la app](#el-ícono-de-la-app-en-los-celulares) para que aparezca en los celulares que ya la tienen.
- **Foto de perfil de los dos:** si alguno no ha puesto foto propia, sale la de ustedes (en el chat, en Ajustes, en el PIN y en la Papelera). Cada uno la puede cambiar en Ajustes.
- **Cámara propia de la app** (como WhatsApp, con su diseño): **tocar** el corazón = foto; **mantener** = video de hasta **1 minuto** en 720p, con un **anillo de corazones** que se llena, el tiempo arriba y el borde rojo mientras graba. Botón para la cámara de adelante y para la galería. Si no hay permiso, se abre la cámara normal del celular.
- **Videos en el chat:** burbuja con la imagen del video, ▶ y la duración; se abren en grande con botón para guardarlos. También se pueden enviar videos de la galería (hasta 1 minuto y 20 MB). En la **Papelera** hay filtro "Videos".
- **Fotos en HD:** 1920 px (antes 1600), unos 0,3–0,7 MB cada una.
- **Arreglado: al abrir una foto se veía cortada y con barra para bajar** (sobre todo en el computador). Ahora la foto (o el video) cabe siempre entera y centrada; tocarla hace zoom. Lo mismo en la vista previa antes de enviar.
- **Nombres nuevos (se ponen con `supabase/04_nombres.sql` → SQL Editor → Run):** Jampier ve a Estrellita como **"Mi Esposita🥰💞"** y Estrellita ve a Jampier como **"Mi Esposito🥰💞"**. Como arriba del chat sale el nombre de la OTRA persona, "Mi Esposita" queda guardado en la cuenta de Estrellita y "Mi Esposito" en la de Jampier. (Primero se pidió "Mi Amorcito 💞" para los dos y luego se cambió a estos.) Los botones para entrar siguen diciendo "Soy Jampier" / "Soy Estrellita".
- ⚠️ **Antes de usar videos, ejecuta otra vez `supabase/01_estructura.sql`** (agrega el tipo "video", el depósito acepta MP4/WebM/MOV y sube a 25 MB por archivo). Opcional: volver a publicar la función `enviar-push` para que los avisos con texto digan "🎥 Video".
- Pruebas nuevas: `npm run prueba:camara` (cámara y micrófono simulados: foto, video, visor, ícono y foto de perfil) y la sección 20 de la base de datos. En total: 613 pruebas, todas bien (incluidos sus dos celulares).

**v1.12 · viernes 13 de noviembre de 2026, 11:35 p. m. — La Papelera ya se puede bajar**
- **Arreglado: la página de la Papelera no bajaba.** Con varias fotos no se podía llegar a las de abajo (había que achicar la página con Ctrl + la rueda). La causa: los estilos del chat bloquean el desplazamiento de la página entera (en el chat solo se desplaza la lista de mensajes) y la Papelera los heredaba. Ahora la Papelera se desplaza sola: con la rueda del mouse, la barra lateral o el dedo en el celular, y la cabecera "Papelera" se queda fija arriba.
- Pruebas nuevas: en el computador se baja con la rueda del mouse hasta el último mensaje, y en el celular se comprueba que la página se pueda desplazar.

**v1.11 · viernes 13 de noviembre de 2026, 10:50 p. m. — Fotos en grande y filtros en la Papelera**
- **Las fotos de la Papelera se abren en pantalla completa** al tocarlas (celular) o con un clic (computador), con el mismo visor del chat: se puede acercar tocando la foto y cerrar con la ✕, el "atrás" del celular o Esc.
- **Botón para descargar** la foto dentro del visor. En el celular abre el menú del sistema para guardarla en la galería; en el computador la descarga directo.
- Arreglado también en el chat: en el **computador con Windows**, "Guardar foto" abría la ventana de compartir en vez de descargar. Ahora en el computador descarga directo y en el celular sigue usando el menú del sistema.
- **Filtro "Qué ver"**: Todo, Textos (incluye los "Te extraño"), Fotos y Audios (solo aparecen los tipos que haya). Se combina con el filtro **De quién** (Todos / Míos / Estrellita o Jampier).
- En la vista previa hay una foto eliminada de ejemplo para probarlo.
- No hay SQL nuevo.
- Pruebas: 576 en total, todas bien (`prueba:papelera` pasa de 42 a 50: filtros, foto en pantalla completa en el celular y descarga real en el computador).

**v1.10 · miércoles 11 de noviembre de 2026, 3:35 p. m. — La Papelera, solo con lo nuevo**
- La Papelera ya no muestra lo eliminado **antes** de que existiera (antes del 10 de noviembre): de esos mensajes no quedaba nada (el texto y la foto se destruían al eliminar), así que salían tarjetas vacías con "Eliminado hace tiempo". Ahora solo aparece lo eliminado desde la v1.9, con todo lo que decía.
- Si a un mensaje de la Papelera le falta la foto o la nota de voz, ahora dice "📷 La foto ya no está guardada" en vez de quedar un hueco vacío.
- Las fechas se leen más natural: "Eliminado ayer", "Eliminado el lunes", "Enviado el 7 de noviembre a las…".
- Arreglado: en la Papelera, si una parte de la página se volvía a preparar (por ejemplo al reintentar), un mismo intento de PIN podía contarse dos veces.
- La hoja **Borrar mensajes** y la confirmación de **Vaciar para los dos** ahora también lo dicen claro: lo que se elimina de a uno queda en la Papelera (que ven los dos), y vaciar el chat borra todo, Papelera incluida.
- Confirmado: sirve con texto, fotos, notas de voz y "Te extraño". Videos el chat todavía no manda.
- No hay SQL nuevo.
- Pruebas: 567 en total, todas bien. Revisado también todo lo publicado: los 34 archivos de la app responden bien, la página 404 funciona y las cabeceras de seguridad están.

**v1.9 · martes 10 de noviembre de 2026, 7:55 a. m. — La Papelera**
- **Página nueva `/papelera`** (carpeta `web/papelera/`), con el mismo diseño del chat, el mismo tema claro/oscuro y el fondo de corazones. Se abre desde el menú ⋮ → **Papelera** o desde **Ajustes → Mensajes**.
- **"Eliminar para los dos" ya no destruye el mensaje:** lo saca del chat y lo guarda en la Papelera con la fecha y la hora en que se eliminó, el texto completo y la foto o la nota de voz. Para borrar de verdad está **Vaciar todo el chat**.
- **La Papelera es de los dos**, no de uno solo: los dos la abren igual y ven exactamente lo mismo. El chat lo avisa al eliminar y Ajustes también lo dice, para que nadie elimine algo creyendo que desapareció.
- Protegida como el chat: necesita la sesión de una de las 2 cuentas y pide el PIN del dispositivo. Sin sesión no muestra ni un mensaje.
- Se puede filtrar por persona, y los mensajes van agrupados por el día en que se eliminaron.
- **Hay que volver a ejecutar `supabase/01_estructura.sql`** en Supabase (agrega la columna `borrado_en` y cambia `borrar_mensaje`). Es seguro repetirlo.
- Pruebas nuevas: `npm run prueba:papelera` (39 en la v1.9, 42 desde la v1.10, en el navegador) y la sección 19 de la base de datos.
- Pruebas: más de 560 en total, todas bien (incluidos sus dos celulares).

**v1.8 · domingo 8 de noviembre de 2026, 4:00 p. m. — La carpeta se llama "Juntos"**
- La carpeta de la foto se llama ahora **`web/img/Juntos/`** (en la v1.7 quedó "Justos" por un error de escritura). Se actualizaron las etiquetas Open Graph, el generador, las pruebas y la documentación.
- Nuevo `web/_redirects`: la dirección vieja `img/Justos/…` lleva a `img/Juntos/…` (301), por si alguna red ya la había guardado.
- Si ya refrescaron la vista previa en Telegram con @WebpageBot, mándenle el enlace otra vez para que tome la dirección nueva (la foto es la misma).
- Pruebas: 508 en total, todas bien.

**v1.7 · domingo 8 de noviembre de 2026, 3:45 p. m. — Al compartir el enlace sale su foto**
- **Vista previa al compartir (Open Graph):** al pegar el enlace en WhatsApp, Telegram, Facebook, Messenger, Instagram, X, iMessage o Discord sale una tarjeta con **su foto especial**, el título y "Nuestro rincón privado 💜".
- La foto vive en la carpeta nueva **`web/img/Justos/`**: la original en WebP y la imagen para compartir en JPEG de 1200 × 630 (146 KB). La foto va completa en el centro con un fondo difuminado y los corazones de la app.
- **Arreglado: en Telegram el enlace salía solo con el nombre del dominio.** Además de faltar las etiquetas, `robots.txt` le cerraba la puerta a **todos** los robots, también a los que arman las vistas previas. Ahora los buscadores siguen fuera, pero los robots de vista previa (Telegram, Facebook/WhatsApp, X, LinkedIn, Slack, Discord…) pueden leer la portada y la imagen.
- Nuevos: `npm run imagen:redes` (rehace la imagen o la cambia por otra foto) y la prueba `npm run prueba:redes` (39 revisiones: etiquetas, imagen, robots.txt y respuesta como en Cloudflare).
- Si ya habían compartido el enlace antes, mira cómo refrescar la vista previa en [Compartir el enlace](#compartir-el-enlace-la-vista-previa-con-su-foto).
- Pruebas: 507 en total, todas bien (39 nuevas de la vista previa; sus dos celulares y los 10 tamaños de pantalla siguen sin errores).

**v1.6 · domingo 8 de noviembre de 2026, 3:25 p. m. — Vaciar el chat solo para ti**
- En el menú ⋮ → *Borrar mensajes* ahora hay dos botones: **Vaciar solo para mí** (el chat queda vacío en tu celular; tu pareja lo sigue viendo y todo queda guardado en la nube) y **Vaciar para los dos** (como en la v1.5, con doble confirmación).
- "Solo para mí" se guarda en tus ajustes de la nube: también queda vacío en tus otros dispositivos y no vuelve a aparecer aunque cierres sesión. Los mensajes nuevos sí se ven, y la búsqueda no muestra los que vaciaste.
- El SQL de la v1.5 ya quedó ejecutado en Supabase (comprobado: la función `vaciar_chat`, la tabla `chat_estado` y la columna `preferencias` existen y nadie sin sesión puede usarlas). La v1.6 no necesita SQL nuevo.
- Pruebas: 469 en total, todas bien (32 de la app, con una nueva que revisa que los 3 botones se vean completos en el celular sin deslizar).

**v1.5 · domingo 8 de noviembre de 2026, 3:15 p. m. — Nada se reinicia, cámara, vaciar el chat y despertador**
- **Arreglado: al volver a entrar, las notificaciones aparecían apagadas.** Había dos causas: cerrar sesión (o un PIN cambiado) apagaba los avisos, y al abrir la app la suscripción no se renovaba. Ahora los avisos se quedan como los dejes, se renuevan solos cada vez que entras y **solo se apagan si los apagas en Ajustes**. Al cerrar sesión siguen llegando.
- **Los ajustes quedan guardados en la base de datos** (columna nueva `perfiles.preferencias`): tema, fondo, sonido, tiempo de bloqueo, velocidad de los audios y avisos. Si cambias algo sin señal, se sube solo al volver la conexión. Celular nuevo o datos borrados → al entrar todo vuelve como estaba.
- **Cerrar sesión ya no borra nada** del celular (mensajes guardados, borrador, ajustes): solo olvida el PIN guardado, para que haya que poner el PIN de nuevo.
- **Cámara 📷**: botón nuevo junto al de la galería (solo en celulares) que abre la cámara directo. Las fotos se comprimen hasta quedar **por debajo de 5 MB** (si una sale pesada, se reduce más hasta que quepa).
- **Borrar mensajes**: en el menú ⋮ → *Borrar mensajes* se explica cómo borrar uno solo y está el botón **Vaciar todo el chat** (para los dos, con doble confirmación). Borra mensajes, fotos y notas de voz de la nube y el otro celular se vacía al instante (o apenas se conecte).
- **Despertador automático en GitHub** (`.github/workflows/despertador.yml`): 2 veces al día toca la base de datos para que Supabase nunca pause el proyecto. Probado contra el proyecto real: responde "ok".
- Arreglado: dos diálogos seguidos (como la doble confirmación) podían sacar la app a una página en blanco por un cruce con el botón "atrás".
- **Hay que volver a ejecutar `supabase/01_estructura.sql`** en Supabase (añade `preferencias`, la tabla `chat_estado`, la función `vaciar_chat` y el permiso para borrar archivos que ya nadie usa). Es seguro repetirlo.
- Pruebas: 462 en total, todas bien (158 de base de datos, 59 de ingreso, 26 de la app, 70 de sus dos celulares, 90 de pantallas…).

**v1.4 · domingo 8 de noviembre de 2026, 2:05 a. m. — "Soy Jampier / Soy Estrellita" y revisión completa**
- Para entrar ya no se escribe ningún nombre: primero **"¿Quién eres?"** con los botones "Soy Jampier" y "Soy Estrellita"; después solo el PIN (entra sola al 4.º número). "No soy yo" vuelve a elegir. Los botones salen de `PERSONAS` en `web/js/config.js`.
- La versión se ve pequeña debajo de "Nuestro rincón privado" (v1.4).
- Más claro quién entró: al entrar sale "Hola, Jampier 💜 Estás hablando con Estrellita" y la casilla dice "Escríbele a Estrellita…" (arriba siempre va la persona con la que hablas, como en WhatsApp; no era que entrara a la otra cuenta).
- Arreglado: al deslizar, las fechas pegadas arriba se montaban una encima de otra ("Ayer" sobre "Viernes"); ahora solo se ve la del día que estás mirando.
- Arreglado: al bloquear justo después de un "Te extraño", la lluvia de corazones y los avisos quedaban encima del teclado del PIN.
- En el iPhone el teclado de números se abre solo al tocar tu nombre.
- Revisión completa: sus dos celulares (Redmi Note 14 Pro+ con Chrome, iPhone 12 Pro Max con el motor de Safari, notch y barra de inicio) y 10 tamaños más (desde 280 px de ancho hasta monitor grande). Nada se sale de la pantalla y no hay errores.
- Pruebas nuevas: `prueba_celulares.mjs` y `prueba_pantallas.mjs`.

**v1.3 (antes 1.1.1) · 8 de noviembre de 2026, 1:08 a. m. — Conectada a Supabase**
- `web/js/config.js` ya tiene la Project URL, la publishable key y la clave pública VAPID del proyecto `messenger-eyj` (todas públicas por diseño; las secretas solo están en Supabase).
- Supabase configurado: base de datos (`01_estructura.sql`), cuentas `jampier` y `estrellita` con sus correos reales, registro cerrado, PIN creado, secretos VAPID y funciones `entrar-con-pin` y `enviar-push` con Verify JWT apagado.
- Comprobado en el proyecto real: sin sesión no se ve nada (perfiles, mensajes ni la revisión del PIN), y la app conectada responde bien al entrar.

**v1.2 (antes 1.1.0) · 7 de noviembre de 2026, 1:21 a. m. — Entrar con usuario + PIN**
- Cada uno entra con su usuario (`jampier` o `estrellita`) y el mismo PIN de 4 números. Ya no hay correo ni contraseña en la app.
- El PIN lo revisa el servidor y se guarda cifrado: 5 fallos seguidos → esperar 15 minutos; 15 → cuenta bloqueada hasta desbloquearla con `supabase/03_pin.sql`. No se aceptan PINs fáciles.
- Nueva función de Supabase `entrar-con-pin` y nueva plantilla `supabase/03_pin.sql` (crear el PIN y desbloquear).
- El bloqueo automático del celular usa el mismo PIN. **Ajustes → Cambiar PIN** lo cambia para los dos, y el otro celular pide el nuevo.
- Se quitó "Cambiar contraseña" y el paso de crear un PIN aparte al entrar por primera vez.
- Pruebas: todas en Node, corren en Windows sin instalar nada más (`npm test` en `desarrollo`). Se pueden ver los cambios en el computador con `npm run ver` (http://localhost:8080).

**v1.1 (antes 1.0.1) · 6 de noviembre de 2026, 12:13 p. m. — La página ya se ve**
- `wrangler.toml`: Cloudflare publica solo la carpeta `web` (antes salía en blanco con error 404 y se veían el README y los SQL).
- Sin Supabase, la página muestra "Casi listo" en vez de la conversación de ejemplo con respuestas automáticas. El demo solo abre con el botón "Ver una vista previa".
- La app instalada vuelve a abrir sin señal (arreglo del service worker para Cloudflare).
- Si se pega por error la clave secreta de Supabase, la app se niega a usarla y muestra un aviso rojo.

**v1.0 (antes 1.0.0) · 6 de noviembre de 2026, 11:15 a. m. — Primera versión**
- Chat completo: mensajes al instante, fotos, notas de voz, "Te extraño", notificaciones, modo sin señal, tema claro/oscuro y búsqueda.

---

## Ideas para la versión 2

- 📞 Llamadas de voz y videollamadas entre los dos.
- 🗓️ Contador de días juntos y recordatorio de fechas especiales.
- 📸 Álbum con todas sus fotos y "un día como hoy".
- ⏰ Mensajes programados (para que llegue un "buenos días" a la hora exacta).
- 💾 Botón para descargar toda la conversación como copia de seguridad.
- 🌐 Dominio propio (por ejemplo, `estrellitayjampier.com`), que se conecta a Cloudflare en minutos.

---

## Fuentes consultadas (documentación oficial, noviembre de 2026)

- [Supabase · Variables de entorno de Edge Functions](https://supabase.com/docs/guides/functions/secrets)
- [Supabase · Seguridad de Edge Functions](https://supabase.com/docs/guides/functions/auth)
- [Supabase · Cabeceras de autorización](https://supabase.com/docs/guides/functions/auth-headers)
- [Supabase · Migrar a las claves publishable y secret](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)
- [Supabase · JWT Signing Keys](https://supabase.com/docs/guides/auth/signing-keys)
- [Supabase · Crear funciones desde el panel](https://supabase.com/docs/guides/functions/quickstart-dashboard)
- [Supabase · Pausa de proyectos gratis](https://supabase.com/docs/guides/platform/free-project-pausing)
- [GitHub Actions · Desactivar y activar flujos (60 días sin actividad)](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)
- [The Open Graph protocol (og:title, og:image…)](https://ogp.me/)
- [Meta · Buenas prácticas para compartir (webmasters) y Depurador](https://developers.facebook.com/docs/sharing/webmasters/)
- [X · Etiquetas de las tarjetas (summary_large_image)](https://developer.x.com/en/docs/x-for-websites/cards/overview/markup)
- [RFC 9309 · Cómo leen los robots el archivo robots.txt](https://www.rfc-editor.org/rfc/rfc9309)
- [Supabase · Facturación y límites del plan gratis](https://supabase.com/docs/guides/platform/billing-on-supabase)
- [Supabase · auth.admin.generateLink](https://supabase.com/docs/reference/javascript/auth-admin-generatelink)
- [Supabase · auth.verifyOtp](https://supabase.com/docs/reference/javascript/auth-verifyotp)
- [Supabase · Inicio sin contraseña (token_hash)](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- [Cloudflare Pages · Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)
- [Cloudflare Pages · Conectar con GitHub](https://developers.cloudflare.com/pages/get-started/git-integration/)
- [Cloudflare Pages · Configuración de compilación](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Cloudflare Pages · Cabeceras (`_headers`)](https://developers.cloudflare.com/pages/configuration/headers/)
