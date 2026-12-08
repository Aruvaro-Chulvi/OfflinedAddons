# 🌍 Aprende Geografía

*[Read in English](README.md)* · **Addon oficial de Offlined** · MIT

Juego para aprender geografía sin conexión: países, capitales, banderas, ciudades, montañas, ríos, islas, desiertos
y maravillas del mundo, sobre un mapa propio estilo atlas.

## Qué hace

- **Temáticas**: el mundo (países, capitales, banderas, ciudades, maravillas) y la naturaleza (montañas, cordilleras,
  ríos, lagos y mares, islas, desiertos y glaciares), con filtro por continente.
- **Tres dificultades**: en Fácil eliges entre opciones; en las demás, señalas en el mapa.
- **Repaso espaciado** (cajas de Leitner): lo que fallas vuelve antes; un repaso diario con lo que toca.
- **Progreso**: XP y niveles, racha de días, meta diaria, retos y logros.
- **Ficha de cada lugar**: su artículo de tu Wikipedia y tu Wikivoyage, tus fotos tomadas cerca y botones para verlo en
  *Mapas* o abrir la *ficha del país* de Offlined.

## Qué usa de Offlined

Necesita **Offlined 4.0.0** o posterior.

| | Para qué |
|---|---|
| `/geo/countries.json`, `/geo/places.json`, `/geo/titles_*.json` | Los países y lugares del juego y sus títulos exactos de Wikipedia y Wikivoyage. Son los mismos que usan *Mapas* y la ficha de país, por eso no van dentro del addon. |
| `/vendor/maplibre-5.5.0/`, `/vendor/flag-icons/`, `/i18n-common.js` | El mapa, las banderas y los textos comunes. |
| `GET/POST /api/learn/geo/storage` | Tu progreso, guardado por Offlined en tu perfil. Es el mismo progreso que tenía el juego cuando venía dentro de Offlined, y la ficha de país también suma a él con su mini quiz. |
| `/proxy/wiki`, `/proxy/wikivoyage`, `/api/wiki…`, `/api/wikivoyage…` | Leer el artículo de un lugar en tus wikis descargadas. |
| `/api/media/geo-all`, `/api/media/thumb` | **Tus fotos con ubicación**: la ficha de un lugar enseña las que hiciste cerca. Solo se leen; no salen de tu equipo. |
| `/api/prefs`, `/api/user/avatar` | Tu nombre y tu avatar en el panel del jugador. |

Mensajes a Offlined: `openMap` (ver un lugar en Mapas), `openImage` (abrir una de tus fotos) y `openCountry` (la ficha
del país de Offlined).

## Créditos

- Datos geográficos: [Natural Earth](https://www.naturalearthdata.com/) (dominio público), preparados con
  `scripts/geo_game/build.py` de Offlined. `data/base.json` (ríos y lagos del mapa) sale de ahí.
- Banderas: [flag-icons](https://github.com/lipis/flag-icons) (MIT), las de Offlined.
- `common/` es el motor de Aprende, compartido con [Aprende Astronomía](../learn-astronomy/): se edita en
  `shared/learn-kit/` y se copia con `python tools/sync_learn_kit.py`.
