#!/usr/bin/env python3
"""Safely extract the original WARWORLD asset bundle for Godot 4."""
from __future__ import annotations
from pathlib import Path, PurePosixPath
from zipfile import ZipFile
import hashlib
import json

ROOT = Path(__file__).resolve().parents[2]
ARCHIVE = ROOT / "WARWORLD-V25-Historique-Render-Postgres.zip"
OUT = Path(__file__).resolve().parents[1] / "assets" / "imported"
ALLOWED = {".glb", ".gltf", ".bin", ".png", ".jpg", ".jpeg", ".webp", ".tga", ".ogg", ".wav", ".mp3"}
MAX_FILE = 250 * 1024 * 1024
MAX_TOTAL = 1024 * 1024 * 1024

def main() -> None:
    if not ARCHIVE.is_file():
        OUT.mkdir(parents=True, exist_ok=True)
        manifest = {"source_archive": None, "asset_count": 0, "total_bytes": 0, "assets": [], "status": "archive_not_provided"}
        (OUT / "legacy-assets-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        print("Archive historique absente : export du prototype procédural sans anciens modèles.")
        return
    OUT.mkdir(parents=True, exist_ok=True)
    entries = []
    total = 0
    with ZipFile(ARCHIVE) as archive:
        bad = archive.testzip()
        if bad:
            raise SystemExit(f"CRC invalide dans l'archive : {bad}")
        for item in archive.infolist():
            if item.is_dir():
                continue
            rel = PurePosixPath(item.filename)
            if len(rel.parts) < 2 or rel.parts[0].lower() != "assets":
                continue
            if rel.is_absolute() or ".." in rel.parts or rel.suffix.lower() not in ALLOWED:
                continue
            if item.file_size > MAX_FILE:
                raise SystemExit(f"Ressource trop volumineuse : {item.filename}")
            total += item.file_size
            if total > MAX_TOTAL:
                raise SystemExit("Extraction refusée : limite totale de 1 Gio dépassée.")
            relative_output = Path(*rel.parts)
            # Godot 4.3 cannot import the source archive's meshopt-compressed GLBs.
            # Preserve them as deferred source assets until a compatible conversion step is added.
            if rel.suffix.lower() == ".glb":
                relative_output = relative_output.with_suffix(".glb.pending")
            destination = (OUT / relative_output).resolve()
            if OUT.resolve() not in destination.parents:
                raise SystemExit(f"Chemin d'archive refusé : {item.filename}")
            destination.parent.mkdir(parents=True, exist_ok=True)
            digest = hashlib.sha256()
            with archive.open(item) as source, destination.open("wb") as target:
                while True:
                    chunk = source.read(1024 * 1024)
                    if not chunk:
                        break
                    digest.update(chunk)
                    target.write(chunk)
            entries.append({
                "archive_path": item.filename,
                "path": destination.relative_to(OUT).as_posix(),
                "import_status": "deferred_gltf_compression" if rel.suffix.lower() == ".glb" else "copied",
                "bytes": item.file_size,
                "sha256": digest.hexdigest(),
                "extension": rel.suffix.lower()
            })
    models = {Path(entry["archive_path"]).name for entry in entries if entry["extension"] in {".glb", ".gltf"}}
    required = {"Military_Male_03.glb", "m_walk_neutral_01.glb", "m_run_neutral_01.glb"}
    missing = sorted(required - models)
    if missing:
        raise SystemExit("Modèles/animations requis absents : " + ", ".join(missing))
    manifest = {"source_archive": ARCHIVE.name, "asset_count": len(entries), "total_bytes": total, "assets": entries}
    (OUT / "legacy-assets-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"{len(entries)} ressources extraites ({total} octets) dans {OUT}")
    print("Modèles GLB/GLTF :", ", ".join(sorted(models)))

if __name__ == "__main__":
    main()
