from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parents[1]
site = root / "engine-site" / "public"
project = root / "engine-godot"
out = site / "downloads" / "WarworldEngineStarter.zip"
out.parent.mkdir(parents=True, exist_ok=True)
with ZipFile(out, "w", ZIP_DEFLATED) as z:
    for p in project.rglob("*"):
        if p.is_file() and ".godot" not in p.parts:
            z.write(p, Path("WarworldEngineStarter") / p.relative_to(project))
print(f"Built {out} ({out.stat().st_size} bytes)")