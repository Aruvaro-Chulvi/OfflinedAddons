# 4. Almacenamiento y API de Offlined

*[Read in English](../04-storage-and-api.md)* · [Índice del SDK](README.md)

## Guardar los datos de tu addon

Cada addon tiene un sitio propio donde guardar un objeto JSON:

```js
const ID = "my-addon";

// Read — {} if nothing was saved yet
const { data } = await fetch(`/api/addons/${ID}/storage`).then((r) => r.json());

// Write — replaces the whole object (it is not merged)
await fetch(`/api/addons/${ID}/storage`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ data: { count: 4, last: "work" } }),
});
```

| Endpoint | |
|---|---|
| `GET /api/addons/<id>/storage` | `{"data": {...}}`, un objeto vacío si no se guardó nada. |
| `POST /api/addons/<id>/storage` | Cuerpo `{"data": {...}}`. Sustituye el objeto entero. |

Cada perfil de usuario de Offlined tiene su propia copia: `Offlined Data/Users/<usuario>/Addons/<id>/storage.json`
(desde Offlined 4, diciembre de 2026; antes era un archivo por addon para toda la familia en
`Addons/installed/<id>/data/storage.json`, y Offlined lo reparte entre los perfiles la primera vez). Tu panel lee y
escribe siempre la copia del perfil que está dentro, así que no tienes que separar usuarios tú. Si ya guardas un mapa
`users: {<id>: …}` dentro de tu objeto, sigue funcionando: cada archivo contiene solo ese usuario. Offlined guarda
además la versión anterior (`.bak`) y una copia diaria durante una semana, y recupera el archivo solo si se daña.

- **Las actualizaciones lo conservan.** Cuando el usuario instala una versión más reciente de tu addon, los datos se mantienen.
- **Desinstalar pregunta.** Al quitar el addon, Offlined pregunta si eliminar también sus datos. Si se conservan,
  vuelven al reinstalarlo, y se pueden eliminar más tarde en *Liberar espacio*.
- Que sea razonable: es un solo archivo, que se lee y se escribe entero. Para unos cientos de kilobytes es perfecto; para
  muchos megabytes, replantéate lo que necesitas guardar.
- Escribe una `version` dentro de tu objeto si su forma puede cambiar, para que una versión futura de tu addon pueda convertir
  los datos antiguos.

`localStorage` e `IndexedDB` también funcionan dentro de tu panel, pero viven en el perfil del motor del navegador, no
en la carpeta de datos de Offlined del usuario: puede que no viajen con ella cuando el usuario mueva Offlined a otro ordenador
o a una unidad USB, y no están separados por usuario de Offlined. Úsalos solo para preferencias pequeñas que puedas perder.

## Guardar un archivo para el usuario

Tu panel no puede iniciar una descarga (el aislamiento no lo permite). Para darle un archivo al usuario (una exportación,
una imagen, un documento), envíaselo a Offlined, que lo guarda en la carpeta *Exportaciones* de sus datos:

```js
const fd = new FormData();
fd.append("file", blob, "mi-exportacion.pdf");
fd.append("filename", "mi-exportacion.pdf");
const r = await fetch("/api/exports/save-file", { method: "POST", body: fd });
const { name, rel } = await r.json();   // el nombre que recibió (con la fecha si ya existía) y su ruta
```

Hasta 200 MB por archivo. Dile al usuario dónde ha ido, por ejemplo «Guardado en Exportaciones: mi-exportacion.pdf».

## Llamar a Offlined

Tu panel puede llamar a algunos de los endpoints `/api/…` de Offlined con un simple `fetch()`:

```js
const status = await fetch("/api/status").then((r) => r.json());
```

Desde Offlined 5.0, estos son los que puede usar un addon. Cualquier otro responde `403`:

| Endpoint | |
|---|---|
| `GET /api/status`, `GET /api/parental/status` | Si Offlined está listo; si el control parental está puesto. |
| `GET /api/users/session`, `GET /api/user/avatar`, `GET /api/prefs` | Quién juega: nombre, color y foto del perfil, idioma y tema. Nada más. |
| `GET /api/wiki`, `GET /api/wikivoyage`, `GET /proxy/wiki/…` | La Wikipedia instalada y sus wikis hermanas. |
| `/api/addons/<id>/storage` | Tus propios datos (arriba). |
| `POST /api/exports/save-file` | Un archivo para el usuario (arriba). |
| Con un [permiso](02-manifest.md#permisos) | Contactos, archivos o salas de juego. |

Lee esto antes de fiarte de ello:

- Son **endpoints internos de Offlined, no una API pública con versiones.** Pueden cambiar entre versiones. Define
  `min_offlined`, prefiere las llamadas de solo lectura y prueba tu addon con cada nuevo Offlined.
- **Todo lo que llames se revisa.** La comprobación automática lo compara con los permisos que declaras, y el
  mantenedor comprueba que tu addon realmente los necesita. Explica el porqué en tu README.
- Los endpoints que descargan de internet los bloquean el control parental de Offlined y su «modo sin conexión
  total»; tu addon debe saber manejarlo.

## Hablar con Offlined: mensajes

Tu panel puede pedirle a Offlined que haga algunas cosas con `postMessage`:

```js
window.parent.postMessage({ action: "setMode", mode: "calendar" }, location.origin);
```

| Mensaje | Qué hace Offlined |
|---|---|
| `{ action: "setMode", mode }` | Va a otra sección, p. ej. `"home"`, `"calendar"`, `"maps"`, `"library"`. |
| `{ action: "openLibrary", path, section?, select? }` | Abre *Archivos de Offlined* en esa carpeta. Opcional (Offlined 4): `section` abre en su lugar una de las secciones del usuario (`exports`, `personal_files`, `video`, `music`, `images`, `library`) y `select` resalta un archivo de esa carpeta. |
| `{ action: "openImage", rel }` | Abre una imagen de la galería del usuario en el visor de imágenes. |
| `{ action: "openGeoPicker", kind, ref, title? }` | Abre el selector que vincula algo tuyo con un lugar del mapa. |
| `{ action: "openMap", lat, lon }` | Abre **Mapas** centrado en ese lugar. |
| `{ action: "speakText", text }` | Lee un texto en voz alta (hasta 4.000 caracteres). **No hace nada en Offlined 4**, que aún no tiene sección de texto a voz. |
| `{ action: "requestFullscreen" }` | Muestra tu panel a pantalla completa. |
| `{ action: "exitFullscreen" }` | Sale de la pantalla completa. |
| `{ type: "oflAddonBusy", busy, title, msg, stay, leave }` | Hay algo en curso que se perdería si el usuario saliera (Offlined 4, más abajo). |

Y Offlined te envía a ti:

| Mensaje | Cuándo |
|---|---|
| `{ type: "theme", value: "light" \| "dark" }` | El usuario cambia el tema mientras tu addon está abierto. |
| `{ type: "ofl:mute", on }` | Se activa o se quita el silencio general, y cada segundo mientras está puesto (Offlined 4, ver [sonido](03-panel.md#sonido)). |

Comprueba `e.origin === location.origin` en tu receptor de mensajes, para que solo Offlined pueda hablar con tu panel.

### Algo en curso: `oflAddonBusy`

Tu panel [se cierra cuando el usuario sale de él](03-panel.md#cuando-el-usuario-sale). Si al salir se perdiera algo que
no se puede guardar (una partida en curso, una grabación), dilo, y di también cuándo ha terminado:

```js
window.parent.postMessage({
  type: "oflAddonBusy", busy: true,                   // false en cuanto termine (fin de la partida, trabajo guardado)
  title: t("leaveTitle"),                             // «¿Abandonar la partida?»
  msg: t("leaveMsg"),                                 // «No contará para el ranking.»
  stay: t("keepPlaying"), leave: t("leaveAnyway"),    // los dos botones
}, location.origin);
```

Mientras `busy` sea `true`, salir de tu panel muestra una ventanita con tus textos (ya en el idioma del usuario) y dos
botones; *stay* deja al usuario en tu addon. Úsalo solo cuando de verdad se perdería algo (no para datos que ya guardas)
y envía `busy: false` en cuanto termine. Offlined 3 lo ignora.

Es un conjunto pequeño y fijo. No puedes añadir mensajes propios; si tu addon necesita algo de Offlined que no
está aquí, [abre un issue](https://github.com/Aruvaro-Chulvi/OfflinedAddons/issues/new/choose) y explícalo.
