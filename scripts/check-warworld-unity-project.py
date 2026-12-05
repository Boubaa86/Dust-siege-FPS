from pathlib import Path
import json

root = Path(__file__).resolve().parents[1] / "Unity6"
required = [
    "ProjectSettings/ProjectVersion.txt",
    "Packages/manifest.json",
    "Assets/Warworld/Scripts/NativeBootstrap.cs",
    "Assets/Warworld/Scripts/NativeWalkController.cs",
    "Assets/Warworld/Scripts/NativeCombatController.cs",\n    "Assets/Warworld/Scripts/NativeEnvironmentBuilder.cs",
    "Assets/Warworld/Scripts/NativeTargetDummy.cs",
    "Assets/Warworld/Editor/NativeSceneSetup.cs",
    "Assets/Warworld/Editor/NativeBuild.cs",
]
missing = [path for path in required if not (root / path).is_file()]
if missing:
    raise SystemExit("Missing Unity project files: " + ", ".join(missing))

version = (root / required[0]).read_text(encoding="utf-8")
if "6000." not in version:
    raise SystemExit("Unity 6 editor version is not configured")

manifest = json.loads((root / "Packages/manifest.json").read_text(encoding="utf-8"))
if "com.unity.ugui" not in manifest["dependencies"]:
    raise SystemExit("UGUI package is required by the bootstrap UI")
if "com.unity.cloud.gltfast" not in manifest["dependencies"]:
    raise SystemExit("glTFast is required for packaged soldier models")

for path in required[2:]:
    source = (root / path).read_text(encoding="utf-8")
    if "https://dust-siege-game-v9.onrender.com" in source:
        raise SystemExit("Native Unity runtime must not wrap the browser game")

combat = (root / "Assets/Warworld/Scripts/NativeCombatController.cs").read_text(encoding="utf-8")
for feature in ("Physics.Raycast", "KeyCode.R", "NativeTargetDummy", "GUI.Button", "RECHARGER", "TIR"):
    if feature not in combat:
        raise SystemExit("Native training combat is missing: " + feature)

print("Unity native project structure: OK")
print("Unity editor version:", version.splitlines()[0])
print("Packages:", len(manifest["dependencies"]))
\nenvironment = (root / "Assets/Warworld/Scripts/NativeEnvironmentBuilder.cs").read_text(encoding="utf-8")\nfor feature in ("CreateGrass", "CreateRocks", "CreateFieldBarriers", "RenderSettings.fog", "CreateSoilTexture"):\n    if feature not in environment:\n        raise SystemExit("Native environment is missing: " + feature)\n\nprint("Native training combat source checks: OK")\nprint("Native procedural environment source checks: OK")
