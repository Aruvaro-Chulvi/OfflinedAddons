"""Copia el motor común de Aprende (shared/learn-kit) dentro de cada addon Aprende.

Cada addon se publica como un zip autónomo, así que el motor va copiado en addons/<id>/frontend/common/.
Se edita siempre shared/learn-kit y luego:  python tools/sync_learn_kit.py
Por defecto, todos los addons cuyo id empieza por «learn-»; o los ids que se pasen.
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KIT = ROOT / "shared" / "learn-kit"


def main(ids):
    if not ids:
        ids = sorted(p.name for p in (ROOT / "addons").iterdir() if p.is_dir() and p.name.startswith("learn-"))
    for aid in ids:
        dst = ROOT / "addons" / aid / "frontend" / "common"
        if not dst.parent.is_dir():
            print(f"  {aid}: no existe, se salta")
            continue
        dst.mkdir(exist_ok=True)
        files = [f for f in KIT.iterdir() if f.is_file()]
        for f in files:
            # bytes tal cual: sin cambiar saltos de línea
            (dst / f.name).write_bytes(f.read_bytes())
        print(f"  {aid}: motor Aprende copiado ({len(files)} archivos)")


if __name__ == "__main__":
    main(sys.argv[1:])
