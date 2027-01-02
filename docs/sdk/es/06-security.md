# 6. Seguridad y privacidad

*[Read in English](../06-security.md)* · [Índice del SDK](README.md)

Desde Offlined 5.0, cada addon funciona **aislado de Offlined y de los demás addons**: puede usar una lista corta de
cosas, y los datos personales solo si lo declara y el usuario acepta. Esta página dice claramente qué protege al
usuario y qué no.

## Lo que Offlined hace cumplir

- **Sin internet para los addons.** La Content Security Policy de Offlined solo deja que un panel cargue archivos y haga peticiones
  al propio Offlined (más `data:` y `blob:`). El motor del navegador bloquea las peticiones a otros servidores.
- **Firmas.** Los addons del catálogo van firmados; Offlined rechaza un paquete firmado que se haya modificado y avisa
  antes de instalar uno sin firmar.
- **Dirección propia.** Cada addon se sirve desde su propia dirección (`http://<id>.localhost:<puerto>`), así que para
  el navegador es otro sitio: no puede leer ni cambiar la ventana de Offlined ni la de otro addon, solo
  [mandarle avisos](04-storage-and-api.md#hablar-con-offlined-mensajes). No puede abrir ventanas ni
  iniciar descargas (los archivos para el usuario van por [`/api/exports/save-file`](04-storage-and-api.md#guardar-un-archivo-para-el-usuario)).
- **Permisos.** Un addon solo puede llamar a [una lista corta de endpoints](04-storage-and-api.md#llamar-a-offlined). Los
  contactos, los archivos del usuario y las salas de juego necesitan un [permiso](02-manifest.md#permisos), que se
  enseña en la tarjeta del addon; Offlined pregunta al usuario la primera vez que se usa. Todo lo demás responde `403`.
- **Nunca, con ningún permiso:** la Caja fuerte, el correo, los chats, el calendario, los ajustes y los datos de otros addons.
- **Los addons sin firmar** funcionan, pero no reciben permisos, declaren lo que declaren.
- **Rutas seguras.** Los paquetes no pueden escribir fuera de su carpeta (el recorrido de rutas se bloquea al instalar), y un
  panel no puede leer archivos fuera de su carpeta `frontend/` a través de `/addon-panels/`.
- **Control parental.** Cuando está activado, no se pueden instalar ni quitar addons.
- Los paquetes están limitados a 200 MB al instalar (50 MB en este repositorio).

## Lo que Offlined no hace cumplir

- **Las versiones anteriores a la 5.0 no tienen este aislamiento**: en ellas, un panel puede llamar a cualquier endpoint.
- Un permiso es todo o nada: `files` enseña todas las fotos, vídeos y documentos del usuario, no solo algunos.
- Un addon puede seguir siendo de mala calidad o enseñarle al usuario algo falso.

Por eso cada addon del catálogo lo sigue leyendo una persona antes de firmarse, y por eso, fuera del catálogo,
conviene instalar solo addons de alguien de confianza.

## Qué mira la revisión

- Cada petición que hace el código, y por qué; que declare solo los permisos que necesita. La comprobación automática lista los endpoints con datos personales.
- Cualquier cosa que oculte lo que hace el código: ofuscación, cadenas largas codificadas, `eval`, código descargado y ejecutado en
  tiempo de ejecución.
- Escrituras o borrados en los datos del usuario que el usuario no haya pedido.
- Librerías: proyectos conocidos, versión indicada, una licencia que permita el uso comercial.
- Que realmente funcione sin conexión, en modo claro y oscuro, y no rompa Offlined.

Consulta la [guía de revisión](../../REVIEW.es.md) completa.

## Informar de un problema

Si encuentras un problema de seguridad en un addon o en cómo Offlined ejecuta los addons, **no abras un issue público**. Usa
el informe privado de GitHub: [*Security → Report a vulnerability*](https://github.com/Aruvaro-Chulvi/OfflinedAddons/security/advisories/new).
Mira [SECURITY.md](../../../SECURITY.md).
