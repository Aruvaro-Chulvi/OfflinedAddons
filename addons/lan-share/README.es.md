# 📺 Compartir en la red local

*[Read in English](README.md)* · **Addon oficial de Offlined** · MIT

Mira lo que tienes en Offlined —vídeos, música, fotos y libros— en la tele, el móvil, la tablet o la consola de casa,
con la app gratuita [Jellyfin](https://jellyfin.org) o simplemente con un navegador. Solo lo ven los aparatos de tu
propia red wifi o de cable.

## Qué hace

- **Descarga e instala Jellyfin** cuando se lo pides (unos 209 MB de descarga, unos 430 MB instalado), lo configura y
  lo enciende o apaga. No va en el instalador de Offlined.
- **Un único usuario para toda la casa** («Casa»), solo para ver y con una **clave de 4 números** que se crea sola
  (se ve en el panel y se puede cambiar o quitar). No se sincronizan los perfiles de Offlined. Si «Casa» se bloquea
  por muchos intentos con la clave mal, *Avanzado → Reparar* la vuelve a activar.
- **Solo en tus redes de confianza**: al encender en una red, Offlined la recuerda. Si el equipo arranca o se mueve a
  otra red (un hotel, la oficina), deja de compartir solo y vuelve a hacerlo al regresar a casa. La lista está en
  *Avanzado*.
- **Cortafuegos de Windows**: al instalar (y con *Ajustar Windows* si hace falta) Windows pide permiso una vez para
  dejar pasar a Jellyfin solo en redes privadas, y la red de confianza en la que estás se marca como privada. Al
  desinstalar se quitan esas reglas.
- **Versión probada de Jellyfin**: se instala la versión que hemos probado (no «la última») y se comprueba su
  huella SHA-256 antes de usarla. *Avanzado → Buscar actualización* la pone al día cuando hay una nueva probada,
  conservando carpetas, clave y ajustes; si la versión nueva no arranca, vuelve a la anterior.
- **Eliges las carpetas** que ven los otros aparatos: Vídeo, Música, Imágenes y Libros de Media de Offlined (de serie solo Vídeo y Música). La Caja
  fuerte, «Otros archivos», Exportaciones y tus chats no se comparten nunca.
- **Conectar un dispositivo**: la dirección de este equipo, un código QR para el móvil y pasos para Smart TV,
  Android TV / Fire TV / Roku, móviles, Xbox y navegador.
- **Avanzado**: carpetas propias de Películas y Series; carátulas e información de internet (apagado de serie, solo
  se ve en las apps de Jellyfin, nunca dentro de Offlined, y se rechaza en el modo sin conexión total de Offlined).
- Notas de privacidad, problemas frecuentes, tema claro y oscuro y los 10 idiomas de Offlined.

## Cómo funciona

El panel es el addon. Jellyfin es un programa aparte (GPL-2.0) que **Offlined** descarga, enciende y apaga con su
servicio `/api/lanshare/*`, porque un addon no puede llevar código de servidor. Jellyfin vive en
`Offlined Data/Jellyfin`, nunca dentro del addon, y se cierra cuando se cierra Offlined. Si estaba encendido, vuelve a
encenderse la próxima vez que abres Offlined.

**Desinstalar o desactivar el addon** apaga Jellyfin y lo deja todo como estaba (programa, ajustes, carpetas). Si
vuelves a instalar o activar el addon, Jellyfin vuelve tal cual, ya encendido si lo estaba. Para quitar Jellyfin del
todo, usa antes *Avanzado → Desinstalar* dentro del addon.

El control parental bloquea descargar, encender o apagar, cambiar carpetas y desinstalar.

## Requisitos y API de Offlined

Offlined 4.0 o posterior, en Windows. El addon usa:

- `/api/lanshare/*`: el servicio de Jellyfin de Offlined (estado, instalar, encender/apagar, carpetas, buscar archivos
  nuevos, opciones avanzadas).
- `/api/parental/status`: solo para avisar antes de una acción que bloquea el control parental.
- `/api/open_url`: para abrir Jellyfin, o un enlace a jellyfin.org / su código fuente, en el navegador del sistema (los
  enlaces a internet preguntan antes).
