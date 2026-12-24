# 🔗 Edu Games Wiki Links (1.1.1)

*[Leer en español](README.es.md)* · **Official Offlined addon** · MIT

Get from one Wikipedia article to another using only its links, in your downloaded Wikipedia, offline.

## What it does

- **Title screen, menus and full screen** like the other games in the family. **🚪 Exit**, on the title screen, leaves
  full screen and brings back the Offlined menu. The F key works too.
- **During a game, the article fills almost the whole screen**: the finish, the time and the hops are at the top, with
  your path below. It is always dark. Esc or P pauses: the clock stops and the article is covered.
- **Three modes**: *Against the clock* (get there as fast as you can), *Fewest hops* (with as few clicks as
  possible) and *Free game* (you choose the start and the goal).
- **The same difficulty for everyone**, with starts and goals taken from a list of very well-known articles in Offlined's 10
  languages. Before using them, the game checks that they exist in your Wikipedia (the "mini" ones too).
- **Rules**: only the article's links count, no search box; *Back* counts as a hop. You can see a summary of the goal
  and search for text in the article (Ctrl+F).
- **Progress**: XP and levels, streak, records per mode, achievements and a history of your last games.
- If you leave the addon in the middle of a race, Offlined asks first, because that game would be lost.

Needs **Wikipedia downloaded in your language**; without it, the game tells you.

## What it uses from Offlined

Needs **Offlined 4.0.0** or later.

| | What for |
|---|---|
| `/proxy/wiki/content/…` | The articles of your downloaded Wikipedia, played inside the addon. |
| `POST /api/wikirace/resolve` | Checking that the listed articles exist in your Wikipedia (follows redirects, skips disambiguation pages). |
| `GET/POST /api/learn/race/storage` | Your progress, saved by Offlined in your profile: the same progress the game had when it was built into Offlined. |
| `/api/prefs`, `/api/user/avatar` | Your name and avatar in the player panel. |
| `/i18n-common.js`, `/vendor/lucide/sprite.svg` | Offlined's shared texts and icons. |

Message to Offlined: `openWikiArticle` (when you finish, "Read" opens the goal article in Offlined's viewer).

## Files

- `game.js` — the game. `ofl.js` — theme, language, player, notices and dialog (what the app used to provide).
- `articles.js` — the list of starts and goals, with their titles in the 10 languages.
- `wiki-links.css` — the styles. `home.webp` — the title illustration. `mk-*.webp` — Michael Knowledge.
