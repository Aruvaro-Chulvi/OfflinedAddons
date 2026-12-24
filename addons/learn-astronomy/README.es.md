# 🔭 Edu Games Aprende Astronomía (1.1.0)

*[Read in English](README.md)* · **Addon oficial de Offlined** · MIT

Juego para aprender el cielo sin conexión: constelaciones, estrellas brillantes, planetas y objetos Messier, sobre un
cielo interactivo propio.

## Qué hace

- **Portada, menús y pantalla completa** como los demás juegos de la familia. **🚪 Salir**, en la portada, quita la
  pantalla completa y vuelves a ver el menú de Offlined. También va con la tecla F.
- **En la partida, el cielo ocupa toda la pantalla**: arriba, la pregunta, la racha y los XP; abajo, las respuestas en
  botones grandes (o teclas 1-4). Esc o P ponen la pausa, y el tiempo se para.
- **Al terminar**: estrellas, aciertos, récord y la lista de lo que has fallado, para verlo o practicarlo otra vez.
- **Explorar el cielo**: sin preguntas; pulsas una constelación y sale su ficha.
- Todo se ve siempre en oscuro, también los artículos de Wikipedia.
- **Filtros**: famosas, zodiaco o todas, y el hemisferio desde el que miras (por tu ciudad; puedes cambiarlo).
- **La misma dificultad para todos**: preguntas con opciones y de señalar en el cielo, de lo más conocido a lo menos.
- **Repaso espaciado**, XP y niveles, racha, meta diaria, retos y logros, como Edu Games Aprende Geografía.
- **Ficha de cada objeto**: su artículo de tu Wikipedia, verlo en *Cielo* o en 3D en *Universo*, y tus notas del
  cuaderno de observaciones de *Cielo* que lo mencionan (o una nota nueva).

## Qué usa de Offlined

Necesita **Offlined 4.0.0** o posterior.

| | Para qué |
|---|---|
| `/vendor/celestial/` | d3 y el catálogo de estrellas, constelaciones y objetos de cielo profundo (el mismo de *Cielo*). |
| `/solar/wiki.json`, `/geo/cities.json`, `/i18n-common.js` | Títulos exactos de Wikipedia de cada astro, las ciudades (para saber qué cielo ves) y los textos comunes. |
| `GET/POST /api/learn/astro/storage` | Tu progreso, guardado por Offlined en tu perfil: el mismo que tenía el juego cuando venía dentro de Offlined. |
| `/proxy/wiki`, `/api/wiki…` | Leer el artículo de un astro en tu Wikipedia descargada. |
| `/api/media/file` (`sky_observations/observations.json`) | **Tu cuaderno de observaciones** de Cielo, solo para enseñar las notas que mencionan el objeto. Solo se lee. |
| `/api/prefs`, `/api/user/avatar` | Tu nombre y tu avatar en el panel del jugador. |

Mensajes a Offlined: `openSky` (ver el objeto en Cielo), `openSolar` (verlo en 3D en Universo) y `openSkyLog` (abrir
una observación o empezar una nueva).

## Créditos

- Catálogo del cielo: el de [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD-3) que incluye Offlined.
- Efemérides: fórmulas de JPL (*Approximate Positions of the Planets*).
- `common/` es el motor de Aprende, compartido con [Edu Games Aprende Geografía](../learn-geography/): se edita en
  `shared/learn-kit/` y se copia con `python tools/sync_learn_kit.py`.
