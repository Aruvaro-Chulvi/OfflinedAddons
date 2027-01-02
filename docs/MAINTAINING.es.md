# Mantener el catálogo

*[Read in English](MAINTAINING.md)*

Para el mantenedor: cómo entra en Offlined un addon aprobado.

## Una sola vez

- Python 3.9+ con `cryptography` (`pip install cryptography`) y [`gh`](https://cli.github.com) con la sesión iniciada.
- La clave de firma de addons de Offlined, `offlined_addons_ed25519.pem`. Por defecto `tools/publish.py` la busca en
  `..\SurvivalAI-phi4\.signing\`; si no, pasa `--key RUTA` o define `OFFLINED_SIGNING_KEY`. **Nunca** la subas a un
  commit, ni a GitHub (ni siquiera como secreto de Actions), ni se la envíes a nadie: quien la tenga puede firmar addons
  como si fuera Offlined. Guarda una copia de seguridad fuera de este ordenador.
- **Contraseña.** La clave puede (y debe) tener contraseña: `python scripts\protect_signing_key.py` en el repositorio
  de Offlined se la pone; después `tools/publish.py` la pide (o la lee de `OFFLINED_SIGNING_PASSPHRASE`).
- **Clave de reserva.** Offlined (desde la 4.0.x, diciembre de 2026) acepta también las firmas de una segunda clave de
  reserva (`PUBLIC_KEYS` en `backend/addon_sign.py` y `tools/addonkit.py`). Guárdala en un USB, nunca en este
  ordenador. Si la principal se pierde o la roban, publica con `--key <ruta al .pem de reserva>`. Las versiones
  anteriores de Offlined solo conocen la principal.

## Retirar un paquete por seguridad

Si un addon firmado resulta dañino, añádelo a `tools/revoked.json` y publica un catálogo nuevo:

```json
[{"id": "algun-addon", "version": "1.2.0", "reason": "borra archivos"}]
```

Sin `version` se retiran todas las versiones de ese id; `payload_sha256` (la huella de la lista de archivos firmada)
retira un paquete exacto. Offlined se niega a instalarlo y avisa a quien tenga esa versión instalada.

## Aprobar una pull request

1. La comprobación automática está en verde; lee su informe (errores, advertencias, endpoints 🔎 con datos personales).
2. Descarga el paquete de prueba (página de la comprobación → *Artifacts*), instálalo en Offlined y pruébalo.
3. Sigue la [guía de revisión](REVIEW.es.md). Pide cambios en la pull request si hace falta.
4. Haz el merge. Aprobar es hacer el merge: `main` solo acepta pull requests revisadas por el propietario del código.

## Publicar

```bash
git pull
python tools/publish.py --dry-run   # builds and signs into dist/, shows what changes
python tools/publish.py             # creates release addons-YYYY-MM-DD with every zip + catalog.json
git add catalog.json
git commit -m "Catalogue addons-YYYY-MM-DD"
git push
```

`publish.py` se niega a ejecutarse si algún addon no pasa la comprobación o si la clave no es la de Offlined. Cada
versión publicada incluye **todos** los addons aprobados y el catálogo, y se marca como *latest*; Offlined lee
`releases/latest/download/catalog.json`. Las versiones publicadas nunca se editan: para corregir una, publica una nueva
(una segunda versión el mismo día es `addons-YYYY-MM-DDb`). GitHub puede tardar uno o dos minutos en servir el nuevo *latest*.

El `catalog.json` del repositorio es con el que la comprobación compara las versiones, así que súbelo en un commit después de cada versión publicada.

## Retirar un addon

Borra su carpeta en una pull request (su código sigue en el historial de git), haz el merge y publica.
Desaparece de *Addons disponibles*; las copias instaladas siguen funcionando.

## Jellyfin para *Compartir en la red local*

Offlined instala la versión de Jellyfin que pone `tools/jellyfin.json`, no «la última». Para pasar a una más
nueva: pruébala con el addon (instalar, entrar desde una tele o un móvil, carpetas, clave, *Reparar*), después pon
su `version`, `url` (el zip de `stable/vX.Y/amd64/` en repo.jellyfin.org), `sha256` (`curl -s "<url>?sha256"`),
`size` y la fecha `tested` en ese archivo y publica. Offlined ofrece entonces *Buscar actualización → Actualizar*
en *Avanzado* del addon.

## Addons oficiales

`tools/retired.json` lista los addons cuyo código sigue aquí pero que ya no se publican (por ejemplo, porque ahora vienen con Offlined): `publish.py` los deja fuera y los anota como «Withdrawn».

`tools/official.json` lista los addons hechos por Offlined; el catálogo los marca como «Oficial». Las apps de
oficina (hoja de cálculo, notas, pizarra y notas de audio) vienen integradas en Offlined 4 y se retiraron del
catálogo el 27 de noviembre de 2026; sus últimas versiones como addon están en el historial de git (por ejemplo, en la etiqueta `addons-2026-12-03d`).