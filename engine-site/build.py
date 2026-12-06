from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "engine-site" / "public"
OUTPUT = SITE / "downloads" / "EngineStudioStandalone.zip"

if not (SITE / "index.html").is_file() or not (SITE / "app.js").is_file():
    raise SystemExit("Fichiers de l'editeur independant introuvables.")

README = """WARWORLD ENGINE STUDIO - KIT INDEPENDANT

Ce kit contient uniquement l'editeur web autonome.
Il ne contient aucun fichier du jeu Warworld et ne necessite aucun serveur Warworld.

Demarrage:
1. Extraire cette archive.
2. Ouvrir index.html dans un navigateur moderne avec acces Internet.
3. Le viewport 3D charge sa couche graphique web depuis jsDelivr.
4. Importer des modeles GLB, construire une scene, puis exporter JSON ou le projet proprietaire .wproj.

Limites actuelles:
- Les exports natifs APK et EXE ne sont pas encore integres.
- Le fichier .wproj est un conteneur JSON versionne propre au studio.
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
FILES = ("index.html", "app.js", "icon.svg", "manifest.webmanifest", "sw.js")
with ZipFile(OUTPUT, "w", ZIP_DEFLATED, compresslevel=6) as archive:
    for name in FILES:
        path = SITE / name
        if path.is_file():
            archive.write(path, Path("EngineStudio") / name)
    archive.writestr("EngineStudio/README.txt", README)
    archive.writestr("EngineStudio/sample-scene.json", SAMPLE_SCENE)

print(f"Kit independant cree : {OUTPUT} ({OUTPUT.stat().st_size} octets)")
