"""Copia el kit común Arcade Flow (shared/arcade-flow-kit) dentro de cada addon Arcade Flow.

Cada addon se publica como un zip autónomo, así que el kit va copiado en addons/<id>/frontend/kit/.
Se edita siempre shared/arcade-flow-kit y luego:  python tools/sync_arcade_kit.py
Por defecto, todos los addons cuyo id empieza por «arcade-flow-»; o los ids que se pasen.
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KIT = ROOT / "shared" / "arcade-flow-kit"


def main(ids):
    if not ids:
        ids = sorted(p.name for p in (ROOT / "addons").iterdir() if p.is_dir() and p.name.startswith("arcade-flow-"))
    for aid in ids:
        dst = ROOT / "addons" / aid / "frontend" / "kit"
        if not dst.parent.is_dir():
            print(f"  {aid}: no existe, se salta")
            continue
        dst.mkdir(exist_ok=True)
        for f in KIT.iterdir():
            if f.is_file():
                # bytes tal cual: sin cambiar saltos de línea
                (dst / f.name).write_bytes(f.read_bytes())
        print(f"  {aid}: kit copiado ({len(list(KIT.iterdir()))} archivos)")


if __name__ == "__main__":
    main(sys.argv[1:])
