from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "engine-site" / "public"
OUTPUT = SITE / "downloads" / "EngineStudioStandalone.zip"

if not (SITE / "index.html").is_file() or not (SITE / "app.js").is_file():
    raise SystemExit("Fichiers de l'editeur independant introuvables.")

README = """WARWORLD ENGINE STUDIO - KIT INDEPENDANT

Ce kit contient l'editeur TITAN et le snapshot source HTML du vrai jeu WARWORLD.
Le client conserve son backend WARWORLD existant ; les secrets serveur ne sont pas inclus. Le projet Godot est livré avec l’archive historique des ressources 3D/audio pour son importeur.

Demarrage:
1. Extraire cette archive.
2. Ouvrir index.html dans un navigateur moderne avec acces Internet.
3. Le viewport 3D charge sa couche graphique web depuis jsDelivr.
4. Ouvrir Projet WARWORLD dans la navigation pour parcourir le vrai code, l’editer localement et exporter une copie.
5. Importer des modeles GLB, construire une scene, puis exporter JSON ou le projet proprietaire .wproj.

Limites actuelles:
- Les exports natifs APK et EXE ne sont pas encore integres.
- Le fichier .wproj est un conteneur JSON versionne propre au studio.
- Le snapshot WARWORLD est le client web d’origine ; la migration native vers Titan reste en cours.
- Les modeles GLB sont des ressources a conserver separement.
- Le runtime natif et les compilateurs APK/EXE restent a developper.
"""

SAMPLE_SCENE = """{
  "format": "indie-engine-scene",
  "version": 1,
  "objects": [
    {"name": "Cube_1", "type": "cube", "position": [0, 0.8, 0], "rotation": [0, 0, 0], "scale": [1, 1, 1]},
    {"name": "Sphere_1", "type": "sphere", "position": [2, 0.8, 0], "rotation": [0, 0, 0], "scale": [1, 1, 1]}
  ]
}
"""

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
FILES = ("index.html", "app.js", "warworld-mission-studio.js", "icon.svg", "manifest.webmanifest", "sw.js", "projects/wild-frontier/index.html", "projects/wild-frontier/game.js", "projects/wild-frontier/wild-frontier.project.json", "projects/wild-frontier/README.md", "projects/wild-frontier/AAA_PRODUCTION_BLUEPRINT.md", "projects/wild-frontier/asset-pipeline.json", "projects/wild-frontier/manifest.webmanifest", "projects/wild-frontier/icon.svg", "projects/wild-frontier/sw.js", "projects/warworld/warworld.html", "projects/warworld/v20_login_fix.js", "projects/warworld/warworld.project.json", "projects/warworld/WARWORLD_CHANGELOG.md", "projects/warworld/WARWORLD_TEST_REPORT.md", "projects/warworld/TITAN_INTEGRATION_REPORT.md", "projects/warworld/godot4-combat-core/titan.project.json")
with ZipFile(OUTPUT, "w", ZIP_DEFLATED, compresslevel=6) as archive:
    for name in FILES:
        path = SITE / name
        if path.is_file():
            archive.write(path, Path("EngineStudio") / name)
    for path in sorted((SITE / "projects" / "warworld" / "godot4-combat-core").rglob("*")):
        if path.is_file() and ".godot" not in path.parts and "builds" not in path.parts:
            archive.write(path, Path("EngineStudio/projects/warworld/godot4-combat-core") / path.relative_to(SITE / "projects" / "warworld" / "godot4-combat-core"))
    legacy_archive = ROOT / "WARWORLD-V25-Historique-Render-Postgres.zip"
    if legacy_archive.is_file():
        archive.write(legacy_archive, "EngineStudio/projects/warworld/WARWORLD-V25-Historique-Render-Postgres.zip")
    archive.writestr("EngineStudio/README.txt", README)
    archive.writestr("EngineStudio/sample-scene.json", SAMPLE_SCENE)

# Package the editable Godot migration source separately so it can be opened in Godot 4.3.
GODOT_ROOT = SITE / "projects" / "warworld" / "godot4-combat-core"
GODOT_MANIFEST = GODOT_ROOT / "titan.project.json"
GODOT_OUTPUT = SITE / "downloads" / "WARWORLD-Godot4-source.zip"
if not (GODOT_ROOT / "project.godot").is_file() or not GODOT_MANIFEST.is_file():
    raise SystemExit("Projet source WARWORLD Godot 4 incomplet : project.godot ou titan.project.json absent.")
with ZipFile(GODOT_OUTPUT, "w", ZIP_DEFLATED, compresslevel=6) as archive:
    for path in sorted(GODOT_ROOT.rglob("*")):
        if path.is_file() and ".godot" not in path.parts and "builds" not in path.parts:
            archive.write(path, Path("WARWORLD-Godot4-Combat-Core") / path.relative_to(GODOT_ROOT))
    legacy_archive = ROOT / "WARWORLD-V25-Historique-Render-Postgres.zip"
    if not legacy_archive.is_file():
        raise SystemExit("Archive historique des assets WARWORLD introuvable.")
    archive.write(legacy_archive, legacy_archive.name)
print(f"Kit independant cree : {OUTPUT} ({OUTPUT.stat().st_size} octets)")
print(f"Projet Godot 4 cree : {GODOT_OUTPUT} ({GODOT_OUTPUT.stat().st_size} octets)")
