#!/usr/bin/env python3
"""Keep external browser-game modules inside the legacy Render source archive."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import os

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "WARWORLD-V25-Historique-Render-Postgres.zip"
MODULES = (
    ROOT / "warworld-feature-pack-v26.js",
    ROOT / "warworld-tactical-editor-v26.js",
)

if not ARCHIVE.is_file():
    raise SystemExit(f"Archive Render introuvable: {ARCHIVE.name}")
for module in MODULES:
    if not module.is_file():
        raise SystemExit(f"Module WARWORLD manquant: {module.name}")

with ZipFile(ARCHIVE, "r") as source:
    names = set(source.namelist())
    changed = any(
        name not in names or source.read(name) != module.read_bytes()
        for module in MODULES
        for name in (module.name,)
    )
    if not changed:
        print("Render archive already contains the latest WARWORLD modules.")
        raise SystemExit(0)

    temporary = ARCHIVE.with_suffix(".zip.tmp")
    replacements = {module.name: module.read_bytes() for module in MODULES}
    with ZipFile(temporary, "w", compression=ZIP_DEFLATED, compresslevel=8) as target:
        for info in source.infolist():
            if info.filename in replacements:
                continue
            target.writestr(info, source.read(info.filename))
        for name, payload in replacements.items():
            target.writestr(name, payload, compress_type=ZIP_DEFLATED, compresslevel=8)

os.replace(temporary, ARCHIVE)
print("Updated Render archive with:", ", ".join(module.name for module in MODULES))
