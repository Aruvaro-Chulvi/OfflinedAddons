# Maintaining the catalogue

*[Leer en español](MAINTAINING.es.md)*

For the maintainer: how an approved addon gets into Offlined.

## Once

- Python 3.9+ with `cryptography` (`pip install cryptography`), and [`gh`](https://cli.github.com) logged in.
- Offlined's addon signing key, `offlined_addons_ed25519.pem`. By default `tools/publish.py` looks for it in
  `..\SurvivalAI-phi4\.signing\`; otherwise pass `--key PATH` or set `OFFLINED_SIGNING_KEY`. **Never** commit it,
  upload it to GitHub (not even as an Actions secret) or send it to anyone: whoever has it can sign addons as
  Offlined. Keep a backup outside this computer.
- **Passphrase.** The key can (and should) have a passphrase: `python scripts\protect_signing_key.py` in the
  Offlined repository adds one; `tools/publish.py` then asks for it (or reads `OFFLINED_SIGNING_PASSPHRASE`).
- **Backup key.** Offlined (from 4.0.x, December 2026) also accepts signatures made with a second, backup key
  (`PUBLIC_KEYS` in `backend/addon_sign.py` and `tools/addonkit.py`). Keep it on a USB drive, never on this computer.
  If the main key is lost or stolen, publish with `--key <path to the backup .pem>`. Older Offlined versions only know
  the main key.

## Withdrawing a package for safety

If a signed addon turns out to be harmful, list it in `tools/revoked.json` and publish a new catalogue:

```json
[{"id": "some-addon", "version": "1.2.0", "reason": "deletes files"}]
```

Without `version`, every version of that id is withdrawn; `payload_sha256` (the hash of the signed file list)
withdraws one exact package. Offlined refuses to install it and warns users who have that version installed.

## Approving a pull request

1. The automatic check is green; read its report (errors, warnings, 🔎 endpoints with personal data).
2. Download the test package (check page → *Artifacts*), install it in Offlined and try it.
3. Follow the [review guide](REVIEW.md). Ask for changes in the pull request if needed.
4. Merge. Approving is merging: `main` only accepts pull requests reviewed by the code owner.

## Publishing

```bash
git pull
python tools/publish.py --dry-run   # builds and signs into dist/, shows what changes
python tools/publish.py             # creates release addons-YYYY-MM-DD with every zip + catalog.json
git add catalog.json
git commit -m "Catalogue addons-YYYY-MM-DD"
git push
```

`publish.py` refuses to run if any addon fails the check or if the key is not Offlined's. Each release carries
**every** approved addon and the catalogue, and is marked *latest*; Offlined reads
`releases/latest/download/catalog.json`. Releases are never edited: to fix one, publish a new one (a second
release the same day is `addons-YYYY-MM-DDb`). GitHub can take a minute or two to serve the new *latest*.

The committed `catalog.json` is what the check compares versions against, so commit it after every release.

## Withdrawing an addon

Delete its folder in a pull request (its code stays in the git history), merge, publish.
It disappears from *Available addons*; installed copies keep working.

## Jellyfin for *Share on the local network*

Offlined installs the Jellyfin version listed in `tools/jellyfin.json`, not «the latest». To move to a newer
one: try it with the addon (install, sign in on a TV or phone, folders, PIN, *Repair*), then put its `version`,
`url` (the `stable/vX.Y/amd64/` zip on repo.jellyfin.org), `sha256` (`curl -s "<url>?sha256"`), `size` and
`tested` date in that file and publish. Offlined then offers *Check for updates → Update* in the addon's
*Advanced* section.

## Official addons

`tools/retired.json` lists addons whose code stays here but which are no longer published (for example, because Offlined now includes them): `publish.py` leaves them out and notes them as «Withdrawn».

`tools/official.json` lists the addons made by Offlined; the catalogue marks them «Official». The office apps
(spreadsheet, notes, whiteboard, audio-notes) are built into Offlined 4 and were withdrawn from the catalogue on
27 November 2026; their last addon versions are in the git history (for example, tag `addons-2026-12-03d`).
