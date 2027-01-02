# Offlined Addons

**English** · [Español](README.es.md)

**Addons for [Offlined](https://www.offlined.org) — new tools for the offline library and workspace, made by
the community, reviewed and signed before they reach anyone's computer.**

[![Check addons](https://github.com/Aruvaro-Chulvi/OfflinedAddons/actions/workflows/check.yml/badge.svg)](https://github.com/Aruvaro-Chulvi/OfflinedAddons/actions/workflows/check.yml)
[![Latest catalogue](https://img.shields.io/github/v/release/Aruvaro-Chulvi/OfflinedAddons?label=catalogue)](https://github.com/Aruvaro-Chulvi/OfflinedAddons/releases/latest)
[![SDK](https://img.shields.io/badge/docs-Addon%20SDK-5649ff)](docs/sdk/README.md)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-informational)](LICENSE)

Offlined keeps Wikipedia, maps, your files, mail, calendar and a local AI on your own computer, with no internet
needed. An **addon** adds one more tool to it: a small web page that Offlined opens in its **Addons** menu. Every
addon in this repository can be installed from inside Offlined with one click, in
**Addons → Manage addons → Available addons**.

## Available addons

| | Addon | What it does | |
|---|---|---|---|
| 🔢 | **[Classic Games Sudoku](addons/sudoku/)** | Classic sudoku with eight levels, from very easy to deadly, its own generator, hints that explain each technique, sound and effects. | Official |
| ♟️ | **[Classic Games Chess](addons/chess/)** | Chess against the computer: four levels, optional clock, hints, sliding pieces with sound and our own engine. | Official |
| ⭕ | **[Classic Games Circuit](addons/circuit/)** | Draw one closed loop around the numbers (Slitherlink-style): six levels, its own generator, sound and effects. | Official |
| 💣 | **[Classic Games Minesweeper](addons/minesweeper/)** | Clear the board without stepping on a mine: four levels, boards solvable without guessing, sound and effects. | Official |
| 🧮 | **[Classic Games Calcudoku](addons/calcudoku/)** | Numbers without repeats and cages with + − × ÷: six levels that differ by the technique they ask for, from 4×4 to 9×9. | Official |
| 🔳 | **[QR Generator](addons/qr-generator/)** | QR codes for links, Wi‑Fi, contacts, events and more: colours, shapes, logo, PNG/SVG and label sheets. | Official |
| 🔁 | **[File converter](addons/file-converter/)** | Convert images, audio, video, documents, spreadsheets and PDFs; compress, split or join PDFs. Everything on your computer. | Official |
| ✈️ | **[Arcade Flow Sky Defender](addons/sky-guardians/)** | Air-combat survival over a cartoon-style big city: defend a giant communication tower against an attack that never stops, and see how long it stands. | Official |
| 🏁 | **[Arcade Flow Offlined Karts](addons/offlined-karts/)** | Family kart races on 24 circuits in 16 cartoon sceneries: alone or all together, each driving with their phone and the TV in split screen. Medals, ghosts and cups. | Official |
| 🎉 | **[Edu Games Wiki Party](addons/wikiparty/)** | A family quiz for the living room: the TV or computer shows the board and up to 8 phones are the buttons, without internet. Or play alone against Michael Knowledge. | Official |
| 🔗 | **[Edu Games Wiki Links](addons/wiki-links/)** | Get from one Wikipedia article to another using only its links, in your downloaded Wikipedia: against the clock, fewest hops or free game. | Official |
| 🌍 | **[Edu Games Learn Geography](addons/learn-geography/)** | Countries, capitals, flags, rivers and world wonders on an atlas map, with spaced review, challenges and achievements. | Official |
| 🔭 | **[Edu Games Learn Astronomy](addons/learn-astronomy/)** | Constellations, stars, planets and Messier objects on an interactive sky, with spaced review, challenges and achievements. | Official |

The office apps (spreadsheet, text documents, whiteboard and audio notes) are built into Offlined 4, so they are no
longer addons; their last addon versions are kept in the git history
([tag `addons-2026-12-03d`](https://github.com/Aruvaro-Chulvi/OfflinedAddons/tree/addons-2026-12-03d/withdrawn)).

The full, current list is [`catalog.json`](catalog.json); the signed packages are in the
[latest release](https://github.com/Aruvaro-Chulvi/OfflinedAddons/releases/latest).

### What's new — 2 January 2027 (for Offlined 5)

- **Edu Games Wiki Party (new):** a family quiz where up to 8 phones at home are the buttons. You can also play alone.
- **Arcade Flow Offlined Karts (new):** kart races on 24 circuits, each person driving with their phone.
- **Arcade Flow Sky Defender 3.0:** a cartoon-style city, a single attack that never stops, and family games for up to 4 people with their phones.
- In the three of them, the TV can be the screen without cables: open the address shown in the room in its browser.
- **Share on the local network** is part of Offlined again (Files menu), so it is no longer an addon.
- These three games need **Offlined 5.0.0**. The other addons keep working from Offlined 4.

### What's new — 1 December 2026

- **File converter 1.0 (new):** the file converter of Offlined 4's Office menu is now an addon, so only those who
  want it install it. Once installed, *Convert…* is back in the right-click menu of Offlined Files.
- **Share on the local network 1.0 (new):** the Jellyfin sharing of Offlined 4's Files menu is now an addon.
  Uninstalling it turns Jellyfin off and keeps its settings; installing it again brings everything back as it was.
- **Escoba and Mus withdrawn for now:** they will come back once they are much improved. Copies already installed
  keep working; their code is in the git history
  ([tag `addons-2026-12-03d`](https://github.com/Aruvaro-Chulvi/OfflinedAddons/tree/addons-2026-12-03d/withdrawn)).

### What's new — 27 November 2026

- **Escoba 1.2 and Mus 1.2** (withdrawn since 1 December): the cards move with their sound — dealing, captures, discards and the reveal at the
  end of the hand.
- **Sudoku, Calcudoku, Circuit, Minesweeper and Chess 1.1:** a Sound setting and effects (finished rows light up,
  openings ripple, chess pieces slide). A hint counts once per position, the hint explains the technique, and
  best times only count games without hints.
- **Calcudoku 1.1:** new techniques (hidden pairs, line sums, naked triples, X-Wing); each level now asks for its
  own reasoning, not only a bigger grid.
- **Arcade Flow Sky Defender 1.4:** menus with gamepad or keyboard, elite enemies and a boss that grows, a fairer
  streak, a «Reduce effects» option and a longer training.
- **QR Generator 1.2.1:** fixes for all-day events and for the logo.

## Make your own

If you can write a web page, you can write an addon — no build step, no framework, no server code.

1. Read the **[Addon SDK](docs/sdk/README.md)** — ten minutes to your first addon.
2. Copy [`templates/hello-world`](templates/hello-world/) to `addons/<your-id>/`.
3. Try it in Offlined: `python tools/package.py addons/<your-id>`, then install the `.zip`.
4. Open a pull request. See **[CONTRIBUTING.md](CONTRIBUTING.md)**.

## How an addon reaches Offlined

```
pull request ──► automatic check ──► review by the maintainer ──► merge ──► signed release ──► Offlined
```

- **Automatic check** — [`tools/validate.py`](tools/validate.py) runs on every pull request: the manifest, the
  files, no internet access, version bumps, and a list of the Offlined data the addon uses. It also builds a test
  package to try.
- **Review** — a person reads the code and tries the addon ([review guide](docs/REVIEW.md)). Only the maintainer
  can merge.
- **Signature** — approved addons are packed and signed with Offlined's key, offline, on the maintainer's
  computer. Offlined installs signed addons without a warning, and refuses any package that was changed after
  signing.
- **Catalogue** — each release carries every approved addon and `catalog.json`. Offlined reads the latest one.

Addons that are not in the catalogue can still be shared as `.zip` files; Offlined installs them after a warning
and marks them «Unverified».

## What is here

| | |
|---|---|
| [`addons/`](addons/) | One folder per approved addon: `addon.json`, `frontend/`, `README.md`. |
| [`docs/sdk/`](docs/sdk/README.md) | The Addon SDK: manifest, panel, storage and API, publishing, security. |
| [`templates/`](templates/) | Starting points for new addons. |
| [`tools/`](tools/) | `validate.py` (the check), `package.py` (test packages), `publish.py` (signed release, maintainer only). |
| [`catalog.json`](catalog.json) | The catalogue of the latest release ([format](docs/catalog-format.md)). |

## Licence

The tools, documentation and template are under the [MIT licence](LICENSE). Each addon has its own open licence,
written in its `addon.json` (the official ones are MIT). `catalog.json` is CC0.

Offlined and the Offlined name and logo belong to Álvaro C. Chulvi.

## Part of the Offlined ecosystem

Offlined is a desktop app fed by several open repositories; the [ecosystem page](https://www.offlined.org/en/ecosystem/) shows how they fit together.

- [Offlined](https://github.com/Aruvaro-Chulvi/OFFLINED) — the desktop app itself (README and issues).
- [Offlined Addons](https://github.com/Aruvaro-Chulvi/OfflinedAddons) (this repository) — add-ons and their SDK, for the app's **Addons** menu.
- [Offlined Guided Tours](https://github.com/Aruvaro-Chulvi/OfflinedTours) — guided tours for **3D Map Flight**.
- [Offlined Landmarks 3D](https://github.com/Aruvaro-Chulvi/OfflinedLandmarks3D) — 3D landmarks for **3D Map Flight**.
- [Offlined Sea 3D Models](https://github.com/Aruvaro-Chulvi/OfflinedSea3DModels) — 3D shipwrecks and reefs for **Wiki Submarine**.
- [Offlined Sea Charts](https://github.com/Aruvaro-Chulvi/OfflinedSeaCharts) — OpenStreetMap lighthouses, buoys and beacons for **Seas and Oceans**.
- [Offlined Seafloor](https://github.com/Aruvaro-Chulvi/OfflinedSeafloor) — GEBCO seafloor relief for **Seas and Oceans**.
- [WikiClassroom](https://github.com/Aruvaro-Chulvi/OfflinedWikiClassroom) — interactive school courses for **WikiClassroom** (*WikiAula* in the Spanish app).
- [WikiTrees](https://github.com/Aruvaro-Chulvi/OfflinedWikiTrees) — Wikipedia topic trees for **WikiTrees** (*WikiÁrboles* in the Spanish app).
- [offlined.org](https://www.offlined.org/) — the website: downloads, guides and news.
