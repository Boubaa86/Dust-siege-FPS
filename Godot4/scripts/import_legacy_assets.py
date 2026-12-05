#!/usr/bin/env python3
"""Safely inventory and extract reusable WARWORLD assets from the historical ZIP."""
from pathlib import Path, PurePosixPath
from zipfile import ZipFile
import json

ROOT = Path(__file__).resolve().parents[2]
ARCHIVE = ROOT / "WARWORLD-V25-Historique-Render-Postgres.zip"
OUT = Path(__file__).resolve().parents[1] / "assets" / "imported"
ALLOWED = {".glb", ".gltf", ".bin", ".png", ".jpg", ".jpeg", ".webp", ".ogg", ".wav", ".mp3", ".ttf", ".otf"}
MAX_FILE = 250 * 1024 * 1024

def main() -> None:
    if not ARCHIVE.exists():
        raise SystemExit(f"Archive introuvable : {ARCHIVE}")
    OUT.mkdir(parents=True, exist_ok=True)
    report = []
    with ZipFile(ARCHIVE) as archive:
        for item in archive.infolist():
            rel = PurePosixPath(item.filename)
            if item.is_dir() or rel.is_absolute() or ".." in rel.parts:
                continue
            if Path(rel.name).suffix.lower() not in ALLOWED or item.file_size > MAX_FILE:
                continue
            destination = (OUT / Path(*rel.parts)).resolve()
            if OUT.resolve() not in destination.parents:
                continue
            destination.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(item) as source, destination.open("wb") as target:
                target.write(source.read())
            report.append({"path": str(destination.relative_to(OUT)), "bytes": item.file_size})
    (OUT / "asset-inventory.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"{len(report)} ressources extraites dans {OUT}")

if __name__ == "__main__":
    main()
