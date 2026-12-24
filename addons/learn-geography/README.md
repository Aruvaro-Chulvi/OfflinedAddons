# 🌍 Edu Games Learn Geography (1.1.0)

*[Leer en español](README.es.md)* · **Official Offlined addon** · MIT

An offline game to learn geography: countries, capitals, flags, cities, mountains, rivers, islands, deserts and world
wonders, on its own atlas-style map.

## What it does

- **Title screen, menus and full screen** like the other games in the family. **🚪 Exit**, on the title screen, leaves
  full screen and shows Offlined's menu again. The F key works too.
- **While you play, the map fills the screen**: the question, streak and XP on top, the answers in big buttons at the
  bottom (or keys 1-4). Esc or P pause the game, and the clock stops.
- **At the end**: stars, hits, record and the list of what you missed, to look at it or practise it again.
- **Explore the map**: no questions; click a country or a place to open its card.
- Everything is always dark, Wikipedia articles included.
- **Topics**: the world (countries, capitals, flags, cities, wonders) and nature (mountains, ranges, rivers, lakes and
  seas, islands, deserts and glaciers), with a continent filter.
- **The same difficulty for everyone**: multiple-choice and point-on-the-map questions, from the best known to the least.
- **Spaced review** (Leitner boxes): what you miss comes back sooner; a daily review with what is due.
- **Progress**: XP and levels, day streak, daily goal, challenges and achievements.
- **A card for each place**: its article from your Wikipedia and Wikivoyage, your photos taken nearby, and buttons to
  see it in *Maps* or open Offlined's *country card*.

## What it uses from Offlined

Needs **Offlined 4.0.0** or later.

| | What for |
|---|---|
| `/geo/countries.json`, `/geo/places.json`, `/geo/titles_*.json` | The game's countries and places and their exact Wikipedia and Wikivoyage titles. *Maps* and the country card use the same files, so they are not shipped inside the addon. |
| `/vendor/maplibre-5.5.0/`, `/vendor/flag-icons/`, `/i18n-common.js` | The map, the flags and the shared texts. |
| `GET/POST /api/learn/geo/storage` | Your progress, saved by Offlined in your profile. It is the same progress the game had when it was built into Offlined, and the country card's mini quiz adds to it too. |
| `/proxy/wiki`, `/proxy/wikivoyage`, `/api/wiki…`, `/api/wikivoyage…` | Reading a place's article in your downloaded wikis. |
| `/api/media/geo-all`, `/api/media/thumb` | **Your geotagged photos**: a place's card shows the ones you took nearby. Read only; they never leave your computer. |
| `/api/prefs`, `/api/user/avatar` | Your name and avatar in the player panel. |

Messages to Offlined: `openMap` (see a place in Maps), `openImage` (open one of your photos) and `openCountry`
(Offlined's country card).

## Credits

- Geographic data: [Natural Earth](https://www.naturalearthdata.com/) (public domain), prepared with Offlined's
  `scripts/geo_game/build.py`. `data/base.json` (the map's rivers and lakes) comes from there.
- Flags: [flag-icons](https://github.com/lipis/flag-icons) (MIT), Offlined's copy.
- `common/` is the Aprende engine, shared with [Edu Games Learn Astronomy](../learn-astronomy/): edit it in `shared/learn-kit/`
  and copy it with `python tools/sync_learn_kit.py`.
