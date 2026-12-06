from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "engine-site" / "public"
PROJECT = ROOT / "Godot4"
ASSET_ARCHIVE = ROOT / "WARWORLD-V25-Historique-Render-Postgres.zip"
OUTPUT = SITE / "downloads" / "WarworldEngineStarter.zip"

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
if not (PROJECT / "project.godot").is_file():
    raise SystemExit("Projet Godot WARWORLD introuvable : Godot4/project.godot")

with ZipFile(OUTPUT, "w", ZIP_DEFLATED, compresslevel=6) as archive:
    for path in PROJECT.rglob("*"):
        if not path.is_file() or ".godot" in path.parts or "imported" in path.parts:
            continue
        archive.write(path, Path("WarworldEngineStarter") / "Godot4" / path.relative_to(PROJECT))
    if ASSET_ARCHIVE.is_file():
        archive.write(ASSET_ARCHIVE, Path("WarworldEngineStarter") / ASSET_ARCHIVE.name)
    else:
        raise SystemExit("Archive des ressources historiques WARWORLD absente.")

print(f"Archive du vrai projet WARWORLD créée : {OUTPUT} ({OUTPUT.stat().st_size} octets)")
