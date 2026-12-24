# 🔗 Edu Games Wiki Links (1.1.1)

*[Read in English](README.md)* · **Addon oficial de Offlined** · MIT

Llega de un artículo de Wikipedia a otro usando solo sus enlaces, en tu Wikipedia descargada y sin conexión.

## Qué hace

- **Portada, menús y pantalla completa** como los demás juegos de la familia. **🚪 Salir**, en la portada, quita la
  pantalla completa y vuelves a ver el menú de Offlined. También va con la tecla F.
- **En la partida, el artículo ocupa casi toda la pantalla**: arriba ves la llegada, el tiempo y los saltos, y debajo
  tu camino. Se lee siempre en oscuro. Esc o P ponen la pausa: el reloj se para y el artículo se tapa.
- **Tres modos**: *Contrarreloj* (llega cuanto antes), *Mínimos saltos* (con los menos clics posibles) y *Partida
  libre* (tú eliges la salida y la llegada).
- **La misma dificultad para todos**, con salidas y llegadas sacadas de una lista de artículos muy conocidos en los 10 idiomas de
  Offlined. Antes de usarlos se comprueba que existen en tu Wikipedia (también en las «mini»).
- **Reglas**: solo valen los enlaces del artículo, sin buscador; *Atrás* cuenta como un salto. Puedes ver un resumen
  de la llegada y buscar texto dentro del artículo (Ctrl+F).
- **Progreso**: XP y niveles, racha, récords por modo, logros e historial de las últimas partidas.
- Si sales del addon con una carrera en marcha, Offlined te pregunta antes, porque esa partida se perdería.

Necesita la **Wikipedia descargada en tu idioma**; sin ella, el juego te lo dice.

## Qué usa de Offlined

Necesita **Offlined 4.0.0** o posterior.

| | Para qué |
|---|---|
| `/proxy/wiki/content/…` | Los artículos de tu Wikipedia descargada, que se juegan dentro del addon. |
| `POST /api/wikirace/resolve` | Comprobar que los artículos de la lista existen en tu Wikipedia (sigue redirecciones y descarta desambiguaciones). |
| `GET/POST /api/learn/race/storage` | Tu progreso, guardado por Offlined en tu perfil: el mismo que tenía el juego cuando venía dentro de Offlined. |
| `/api/prefs`, `/api/user/avatar` | Tu nombre y tu avatar en el panel del jugador. |
| `/i18n-common.js`, `/vendor/lucide/sprite.svg` | Textos comunes e iconos de Offlined. |

Mensaje a Offlined: `openWikiArticle` (al terminar, «Leer» abre el artículo de llegada en el visor de Offlined).

## Archivos

- `game.js` — el juego. `ofl.js` — tema, idioma, jugador, avisos y diálogo (lo que antes daba la app).
- `articles.js` — la lista de salidas y llegadas, con su título en los 10 idiomas.
- `wiki-links.css` — los estilos. `home.webp` — la ilustración de la portada. `mk-*.webp` — Michael Knowledge.
