# 🔭 Learn Astronomy

*[Leer en español](README.es.md)* · **Official Offlined addon** · MIT

An offline game to learn the sky: constellations, bright stars, planets and Messier objects, on its own interactive
sky.

## What it does

- **Filters**: famous, zodiac or all, and the hemisphere you look from (from your city; you can change it).
- **Three difficulty levels**: on Easy you pick between three candidates marked on the sky; on the others, you point
  at it yourself.
- **Minigames**: *Look tonight…* (what you can see today from your city), *Connect the dots*, *Moon phases*,
  *Which planet is it?*, *Pairs* and *True or false*.
- **Spaced review**, XP and levels, streak, daily goal, challenges and achievements, like Learn Geography.
- **A card for each object**: its article from your Wikipedia, see it in *Sky* or in 3D in *Universe*, and your notes
  from the *Sky* observation log that mention it (or a new note).

## What it uses from Offlined

Needs **Offlined 4.0.0** or later.

| | What for |
|---|---|
| `/vendor/celestial/` | d3 and the catalogue of stars, constellations and deep-sky objects (the same one *Sky* uses). |
| `/solar/wiki.json`, `/geo/cities.json`, `/i18n-common.js` | Exact Wikipedia titles for each object, the cities (for "tonight") and the shared texts. |
| `GET/POST /api/learn/astro/storage` | Your progress, saved by Offlined in your profile: the same progress the game had when it was built into Offlined. |
| `/proxy/wiki`, `/api/wiki…` | Reading an object's article in your downloaded Wikipedia. |
| `/api/media/file` (`sky_observations/observations.json`) | **Your observation log** from Sky, only to show the notes that mention the object. Read only. |
| `/api/prefs`, `/api/user/avatar` | Your name and avatar in the player panel. |

Messages to Offlined: `openSky` (see the object in Sky), `openSolar` (see it in 3D in Universe) and `openSkyLog` (open
an observation or start a new one).

## Credits

- Sky catalogue: the [d3-celestial](https://github.com/ofrohn/d3-celestial) one (BSD-3) that ships with Offlined.
- Ephemerides: JPL formulas (*Approximate Positions of the Planets*).
- `common/` is the Aprende engine, shared with [Learn Geography](../learn-geography/): edit it in `shared/learn-kit/`
  and copy it with `python tools/sync_learn_kit.py`.
