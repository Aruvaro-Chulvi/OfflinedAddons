# 🔭 Edu Games Learn Astronomy (1.1.0)

*[Leer en español](README.es.md)* · **Official Offlined addon** · MIT

An offline game to learn the sky: constellations, bright stars, planets and Messier objects, on its own interactive
sky.

## What it does

- **Title screen, menus and full screen** like the other games in the family. **🚪 Exit**, on the title screen, leaves
  full screen and shows Offlined's menu again. The F key works too.
- **While you play, the sky fills the screen**: the question, streak and XP on top, the answers in big buttons at the
  bottom (or keys 1-4). Esc or P pause the game, and the clock stops.
- **At the end**: stars, hits, record and the list of what you missed, to look at it or practise it again.
- **Explore the sky**: no questions; click a constellation to open its card.
- Everything is always dark, Wikipedia articles included.
- **Filters**: famous, zodiac or all, and the hemisphere you look from (from your city; you can change it).
- **The same difficulty for everyone**: multiple-choice and point-at-the-sky questions, from the best known to the
  least.
- **Spaced review**, XP and levels, streak, daily goal, challenges and achievements, like Edu Games Learn Geography.
- **A card for each object**: its article from your Wikipedia, see it in *Sky* or in 3D in *Universe*, and your notes
  from the *Sky* observation log that mention it (or a new note).

## What it uses from Offlined

Needs **Offlined 4.0.0** or later.

| | What for |
|---|---|
| `/vendor/celestial/` | d3 and the catalogue of stars, constellations and deep-sky objects (the same one *Sky* uses). |
| `/solar/wiki.json`, `/geo/cities.json`, `/i18n-common.js` | Exact Wikipedia titles for each object, the cities (to know which sky you see) and the shared texts. |
| `GET/POST /api/learn/astro/storage` | Your progress, saved by Offlined in your profile: the same progress the game had when it was built into Offlined. |
| `/proxy/wiki`, `/api/wiki…` | Reading an object's article in your downloaded Wikipedia. |
| `/api/media/file` (`sky_observations/observations.json`) | **Your observation log** from Sky, only to show the notes that mention the object. Read only. |
| `/api/prefs`, `/api/user/avatar` | Your name and avatar in the player panel. |

Messages to Offlined: `openSky` (see the object in Sky), `openSolar` (see it in 3D in Universe) and `openSkyLog` (open
an observation or start a new one).

## Credits

- Sky catalogue: the [d3-celestial](https://github.com/ofrohn/d3-celestial) one (BSD-3) that ships with Offlined.
- Ephemerides: JPL formulas (*Approximate Positions of the Planets*).
- `common/` is the Aprende engine, shared with [Edu Games Learn Geography](../learn-geography/): edit it in `shared/learn-kit/`
  and copy it with `python tools/sync_learn_kit.py`.
