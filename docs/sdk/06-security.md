# 6. Security and privacy

*[Leer en español](es/06-security.md)* · [SDK index](README.md)

From Offlined 5.0, every addon runs **isolated from Offlined and from the other addons**: it can use a short list of
things, and personal data only if it declares it and the user agrees. This page says plainly what protects the user
and what does not.

## What Offlined enforces

- **No internet from addons.** Offlined's Content Security Policy only lets a panel load files and make requests
  to Offlined itself (plus `data:` and `blob:`). Requests to other servers are blocked by the browser engine.
- **Signatures.** Catalogue addons are signed; Offlined refuses a signed package that was changed, and warns
  before installing an unsigned one.
- **Own address.** Each addon is served from its own address (`http://<id>.localhost:<port>`), so for the browser it
  is another site: it cannot read or change Offlined's window or another addon's, only
  [send it messages](04-storage-and-api.md#talking-to-offlined-messages). It cannot open windows or start downloads (files for the user go through [`/api/exports/save-file`](04-storage-and-api.md#saving-a-file-for-the-user)).
- **Permissions.** An addon can only call [a short list of endpoints](04-storage-and-api.md#calling-offlined). Contacts,
  the user's files and game rooms need a [permission](02-manifest.md#permissions), shown on the addon's card;
  Offlined asks the user the first time it is used. Anything else answers `403`.
- **Never, with any permission:** the Safe, mail, chats, calendar, settings, other addons' data.
- **Unsigned addons** run, but get no permissions, whatever they declare.
- **Safe paths.** Packages cannot write outside their folder (path traversal is blocked at install time), and a
  panel cannot read files outside its `frontend/` folder through `/addon-panels/`.
- **Parental control.** When it is on, addons cannot be installed or removed.
- Packages are limited to 200 MB at install time (50 MB in this repository).

## What Offlined does not enforce

- **Versions before 5.0 have none of this isolation**: there, a panel can call any Offlined endpoint.
- A permission is all or nothing: `files` shows all of the user's photos, videos and documents, not only some.
- An addon may still be of poor quality, or show the user something false.

That is why every catalogue addon is still read by a person before it is signed, and why, outside the catalogue,
people should prefer addons from someone they trust.

## What the review looks at

- Every request the code makes, and why; that it declares only the permissions it needs. The automatic check lists the endpoints with personal data.
- Anything that hides what the code does: obfuscation, long encoded strings, `eval`, code downloaded and run at
  runtime.
- Writes or deletions in the user's data that the user did not ask for.
- Libraries: known projects, a stated version, a licence that allows commercial use.
- That it really works offline, in light and dark mode, and does not break Offlined.

See the full [review guide](../REVIEW.md).

## Reporting a problem

If you find a security problem in an addon or in how Offlined runs addons, **do not open a public issue**. Use
GitHub's private report: [*Security → Report a vulnerability*](https://github.com/Aruvaro-Chulvi/OfflinedAddons/security/advisories/new).
See [SECURITY.md](../../SECURITY.md).
