# WARWORLD ENGINE STUDIO — Godot starter

Projet de départ Godot 4 : environnement 3D, ciel, lumière directionnelle, sol et grille, hiérarchie, ajout de primitives, inspecteur de transformation et sauvegarde JSON.

## Importer sur PC
1. Extraire l'archive WarworldEngineStarter.zip.
2. Installer Godot 4 depuis https://godotengine.org/download/windows/.
3. Dans le gestionnaire de projets Godot, cliquer sur Importer.
4. Sélectionner le fichier project.godot, puis ouvrir le projet et lancer la scène (F6/F5).

## Importer sur Android
1. Installer l'éditeur Godot Android depuis https://godotengine.org/download/android/.
2. Extraire l'archive dans les fichiers du téléphone.
3. Ouvrir Godot Android, autoriser l'accès aux fichiers, puis importer project.godot.
4. Un clavier et une souris Bluetooth améliorent fortement l'utilisation de l'éditeur.

## Contrôles
- Molette : zoom de la caméra.
- WASD : déplacer la caméra.
- Barre supérieure : ajouter des cubes, sphères et arbres.
- Hiérarchie : sélectionner un objet et modifier ses transformations.
- Save JSON : enregistrer user://warworld_scene.json.

## Limites de cette première version
C'est un prototype importable, pas un remplacement complet d'Unreal Engine 5. Les outils avancés de terrain, animations, matériaux, import d'assets, compilation multiplateforme et collaboration restent à développer et tester par étapes.

Le projet démarre avec le moteur de rendu Mobile de Godot 4. Sur un PC puissant, Forward+ peut être testé pour obtenir les fonctionnalités graphiques de bureau plus avancées. Les performances dépendent du GPU et des pilotes.