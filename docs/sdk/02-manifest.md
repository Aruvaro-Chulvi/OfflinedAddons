# 2. The manifest — `addon.json`

*[Leer en español](es/02-manifest.md)* · [SDK index](README.md)

Every addon has an `addon.json` at the root of its folder: UTF-8, without BOM. This is the real manifest of the
Sudoku addon (shortened):

```json
{
  "id": "sudoku",
  "name": "Sudoku",
  "version": "1.0.1",
  "author": "Álvaro C. Chulvi",
  "description": "Classic 9×9 sudoku with eight levels, from very easy to deadly, and its own generator that grades every puzzle by the techniques it needs.",
  "icon": "🔢",
  "license": "MIT",
  "category": "games",
  "min_offlined": "3.0.0",
  "permissions": [],
  "name_i18n": { "en": "Sudoku", "es": "Sudoku", "zh": "数独", "ar": "سودوكو" },
  "description_i18n": { "en": "Classic 9×9 sudoku…", "es": "Sudoku clásico de 9×9…" },
  "menu_description": "Classic sudoku, 8 levels",
  "menu_description_i18n": { "en": "Classic sudoku, 8 levels", "es": "Sudoku clásico, 8 niveles" }
}
```

## Required fields

| Field | Type | Rules |
|---|---|---|
| `id` | text | 2–40 characters: lowercase letters, digits and hyphens. **The same as the folder name.** It becomes the install folder and the address of your panel (`/addon-panels/<id>/…`), and it can never change once published. |
| `name` | text | Up to 40 characters. Shown when the user's language is not in `name_i18n`. |
| `version` | text | `MAJOR.MINOR.PATCH`, e.g. `1.0.0`. Raise it for every change you publish: `1.0.1` for a fix, `1.1.0` for something new, `2.0.0` when you break something (for example, old saved data). |
| `author` | text | Your name or nickname, as you want it shown in Offlined and in the catalogue. |
| `description` | text | Up to 300 characters, in English. One sentence that says what it does. |
| `icon` | text | **One emoji.** Shown in the Addons menu, on the Home card and in the catalogue. |
| `license` | text | The addon's licence (SPDX id): `MIT` (recommended), `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `MPL-2.0`, `Zlib`, `0BSD`, `Unlicense` or `CC0-1.0`. |
| `min_offlined` | text | The oldest Offlined version your addon works with, e.g. `3.0.0`. Older Offlined versions show the addon as «needs a newer Offlined» instead of installing it; from Offlined 5.0.0 a hand-installed `.zip` is refused too, and an installed addon that needs a newer version doesn't open. Above `4.0.0`, also load `offlined-compat.js` as the first script of `panel.html` (`<script src="offlined-compat.js" data-min="…"></script>`, same version; copy it with `python tools/sync_compat.py`), so that Offlined 4.0.0 shows a notice instead of opening it. |

## Optional fields

| Field | Type | Meaning |
|---|---|---|
| `category` | text | Where it is listed: `office`, `productivity`, `education`, `games`, `media`, `tools`, `lifestyle` or `reference`. Default `tools`. |
| `name_i18n` | object | The name in Offlined's languages: `en`, `es`, `fr`, `pt`, `it`, `de`, `zh`, `hi`, `ar`, `ru`. Missing languages fall back to `name`. Strongly recommended. |
| `description_i18n` | object | The description in the same languages; missing ones fall back to `description`. |
| `menu_description` | string | A very short line (40 characters at most) shown in grey under the addon's button in the Addons menu. Say what it does, not what it is called. Longer text is cut. Users can hide these lines in Settings. |
| `menu_description_i18n` | object | The short line in the same languages (40 characters at most each); missing ones fall back to English, then to `menu_description`. |
| `image` | text | A picture to use as icon instead of the emoji: a file inside `frontend/` (square PNG or WebP, 128×128). |
| `homepage` | text | An `https://` page about your addon. |
| `author_url` | text | An `https://` page about you (your GitHub profile, for example). |
| `permissions` | list | The personal things your addon uses: `contacts`, `files`, `rooms` ([below](#permissions)). `[]` if none. |

## Permissions

From Offlined 5.0, an addon only gets what it declares here. The user sees the list on the addon's card, and
Offlined asks them the first time the addon uses each one (just this once, always or no). An unsigned addon gets none of them.

| Permission | What it opens |
|---|---|
| `contacts` | Reading the contacts and their photos (`GET /api/contacts`). |
| `files` | Seeing the user's photos, videos, music and documents (`GET /api/media/…`) and converting them (`/api/converter/…`). |
| `rooms` | Opening a game room on the home network (`/api/party/…`, `/api/race/…`) and showing the family's profiles. |

Declare only what you use: the review checks it. If your addon can work without one, handle the `403`.

## Fields you must not write

`_dir`, `signed`, `_has_panel` and `_has_image` are written by Offlined itself when it installs or lists an
addon. `enabled` is the user's on/off switch: you may leave it out.

## Languages

Offlined speaks ten languages. Your addon does not have to — but if you translate at least the name and the
description, the addon is listed in the user's language. If you are not sure of a translation, leave that
language out rather than guessing: a reviewer or another contributor can add it later.

The texts *inside* your panel are up to you: see [languages in the panel](03-panel.md#language).
