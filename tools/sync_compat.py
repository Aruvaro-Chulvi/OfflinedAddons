"""Copia shared/compat/offlined-compat.js dentro de cada addon que lo usa.

Un addon lo usa si su panel.html carga «offlined-compat.js». Cada addon se
publica como un zip autónomo, así que el archivo va copiado en
addons/<id>/frontend/. Se edita siempre shared/compat y luego:
    python tools/sync_compat.py
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "shared" / "compat" / "offlined-compat.js"


def main():
    data = SRC.read_bytes()
    for d in sorted(p for p in (ROOT / "addons").iterdir() if p.is_dir()):
        panel = d / "frontend" / "panel.html"
        if panel.is_file() and "offlined-compat.js" in panel.read_text(encoding="utf-8", errors="replace"):
            (d / "frontend" / "offlined-compat.js").write_bytes(data)   # bytes tal cual
            print(f"  {d.name}: offlined-compat.js copiado")


if __name__ == "__main__":
    main()
