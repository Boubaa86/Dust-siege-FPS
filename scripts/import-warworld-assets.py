#!/usr/bin/env python3
"""Safely package local art/audio assets from the legacy WARWORLD archive for Unity builds."""
from __future__ import annotations
import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import zipfile

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "WARWORLD-V25-Historique-Render-Postgres.zip"
DEST = ROOT / "Unity6" / "Assets" / "StreamingAssets" / "Warworld"
ALLOWED = {".glb", ".gltf", ".bin", ".png", ".jpg", ".jpeg", ".webp", ".tga", ".wav", ".ogg", ".mp3"}
MAX_FILE = 250 * 1024 * 1024
MAX_TOTAL = 1024 * 1024 * 1024

def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--clean", action="store_true", help="remove the previous generated import before copying")
    args = parser.parse_args()
    if not ARCHIVE.is_file():
        raise SystemExit(f"Legacy archive not found: {ARCHIVE}")
    if args.clean and DEST.exists():
        import shutil
        shutil.rmtree(DEST)
    DEST.mkdir(parents=True, exist_ok=True)

    entries = []
    total = 0
    with zipfile.ZipFile(ARCHIVE) as archive:
        bad = archive.testzip()
        if bad:
            raise SystemExit(f"Archive CRC check failed at: {bad}")
        for info in archive.infolist():
            if info.is_dir():
                continue
            rel = PurePosixPath(info.filename)
            if len(rel.parts) < 2 or rel.parts[0].lower() != "assets":
                continue
            if rel.suffix.lower() not in ALLOWED:
                continue
            if info.file_size > MAX_FILE:
                raise SystemExit(f"Refusing oversized asset ({info.file_size} bytes): {info.filename}")
            total += info.file_size
            if total > MAX_TOTAL:
                raise SystemExit("Legacy asset extraction exceeds the 1 GiB safety limit")
            # Keep the original assets/ relative path inside StreamingAssets.
            target = (DEST / Path(*rel.parts)).resolve()
            if DEST.resolve() not in target.parents:
                raise SystemExit(f"Unsafe archive path rejected: {info.filename}")
            target.parent.mkdir(parents=True, exist_ok=True)
            digest = hashlib.sha256()
            with archive.open(info) as source, target.open("wb") as output:
                while True:
                    chunk = source.read(1024 * 1024)
                    if not chunk:
                        break
                    digest.update(chunk)
                    output.write(chunk)
            entries.append({
                "archive_path": info.filename,
                "streaming_assets_path": target.relative_to(ROOT).as_posix(),
                "bytes": info.file_size,
                "sha256": digest.hexdigest(),
                "extension": rel.suffix.lower(),
            })

    models = {Path(e["archive_path"]).name for e in entries if e["extension"] in {".glb", ".gltf"}}
    required_models = {"Military_Male_03.glb", "m_walk_neutral_01.glb", "m_run_neutral_01.glb"}
    missing = sorted(required_models - models)
    if missing:
        raise SystemExit("Required soldier model/animation assets missing from legacy archive: " + ", ".join(missing))

    manifest = {
        "source_archive": ARCHIVE.name,
        "asset_count": len(entries),
        "total_bytes": total,
        "assets": entries,
    }
    (DEST / "legacy-assets-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    counts = {}
    for entry in entries:
        counts[entry["extension"]] = counts.get(entry["extension"], 0) + 1
    print(f"Packaged {len(entries)} local assets ({total} bytes) in Unity StreamingAssets")
    print("Extensions:", json.dumps(counts, sort_keys=True))
    print("Models:", ", ".join(sorted(models)))

if __name__ == "__main__":
    main()
