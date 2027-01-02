"""Copia el menú común Classic Games (shared/classic-kit) dentro de cada juego de la familia.

Cada addon se publica como un zip autónomo, así que menu.js y menu.css van copiados en addons/<id>/frontend/.
Se edita siempre shared/classic-kit y luego:  python tools/sync_classic_kit.py
"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KIT = ROOT / "shared" / "classic-kit"
GAMES = ("sudoku", "calcudoku", "minesweeper", "circuit", "chess")


def main(ids):
    for aid in ids or GAMES:
        dst = ROOT / "addons" / aid / "frontend"
        for f in KIT.iterdir():
            if f.is_file():
                (dst / f.name).write_bytes(f.read_bytes())
        print(f"  {aid}: menú copiado")


if __name__ == "__main__":
    main(sys.argv[1:])
