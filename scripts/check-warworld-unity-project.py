from pathlib import Path
import json
root = Path(__file__).resolve().parents[1] / "Unity6"
required = [
    "ProjectSettings/ProjectVersion.txt",
    "Packages/manifest.json",
    "Assets/Warworld/Scripts/NativeBootstrap.cs",
    "Assets/Warworld/Scripts/NativeWalkController.cs",
    "Assets/Warworld/Editor/NativeSceneSetup.cs",
    "Assets/Warworld/Editor/NativeBuild.cs",
]
missing = [p for p in required if not (root / p).is_file()]
if missing:
    raise SystemExit("Missing Unity project files: " + ", ".join(missing))
version = (root / required[0]).read_text()
if "6000." not in version:
    raise SystemExit("Unity 6 editor version is not configured")
manifest = json.loads((root / "Packages/manifest.json").read_text())
if "com.unity.ugui" not in manifest["dependencies"]:
    raise SystemExit("UGUI package is required by the bootstrap UI")
for p in required[2:]:
    source = (root / p).read_text()
    if "https://dust-siege-game-v9.onrender.com" in source:
        raise SystemExit("Native Unity runtime must not wrap the browser game")
print("Unity native project structure: OK")
print("Unity editor version:", version.splitlines()[0])
print("Packages:", len(manifest["dependencies"]))
