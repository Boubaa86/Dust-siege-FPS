# WARWORLD — état réel de la migration Godot 4

## Branche de travail
- Projet : Godot4/
- Branche : migration/godot4-combat-core-v1
- PR : https://github.com/Boubaa86/Dust-siege-FPS/pull/76
- Moteur ciblé : Godot 4.3.
- La version web, le Hub, Render et Supabase ne sont pas remplacés par cette PR.

## Systèmes natifs déjà portés dans cette branche

### Menu et profils
- Menu principal natif avec l'identité visuelle WARWORLD (bleu nuit, cyan, accents or), dossier de combat, briefing, commandes PC/mobile et les 18 modes.
- Navigation Avatar, Arsenal, Paramètres, Boutique, Social et Commentaires.
- Profil local persistant : camouflage, équipement, arme, peinture, accessoires et paramètres.
- Aperçu 3D de vestiaire avec rotation tactile/souris. Le modèle détaillé original est utilisé lorsque les ressources sont importées.

### Soldats, armes et combat
- Contrôleur FPS clavier/souris et tactile, sprint, saut, tir, recharge, viseur, santé et réapparition locale.
- Fusil d'assaut de première personne utilisant le modèle 3D original avec bras, peintures et accessoires.
- Soldats ennemis et joueurs distants utilisant le modèle riggé original lorsque disponible.
- Script SoldierAnimation pour retargeter les animations Bip01 marche/course sur le soldat.
- IA ennemie, dégâts, vagues, boss et comportement renforcé pour Survie extrême et Infection.
- Les autres armes que le fusil d'assaut conservent encore des visuels provisoires.

### Modes et environnements
- Catalogue de 18 modes conservé : Survie, Blitz, Contrôle de zone, Infection, Campagne, Boss Rush, Duel, Arène, Coop, Coop serveur, Parcours, Créatif, Real World, Survie extrême, Extraction, Guerre totale, Opérations spéciales et Entraînement.
- Entraînement avec cibles fixes ; vagues de combat pour les modes concernés ; extraction, capture de zones, parcours et construction créative en première version.
- Cartes procédurales : forêt, neige (conifères), désert et ville (routes, bâtiments et fenêtres).
- Real World : recherche manuelle de lieu, relief IGN, imagerie aérienne et objets OSM ; bâtiments extrudés et zones forestières.
- La géolocalisation GPS Android n'est pas encore intégrée.

### Services en ligne
- Authentification Supabase, sauvegarde cloud, statistiques de score et connexion WebSocket.
- Arène avec état serveur ; synchronisation des joueurs distants et des ennemis.
- Social : pseudo, recherche de joueurs, demandes d'amis, équipes, invitations, messages et présence périodique.
- Boutique connectée aux routes de catalogue/achat du serveur ; les déblocages sont appliqués au profil quand les données d'achat contiennent un identifiant reconnu.
- Commentaires envoyés au serveur depuis le jeu.
- La console développeur admin-site/admin.html affiche maintenant les commentaires reçus depuis /api/admin/player-feedback, derrière l'authentification développeur.
- Paramètres graphiques, sensibilité, inversion verticale et volume sauvegardés localement.

## Ressources 3D originales
L'archive WARWORLD-V25-Historique-Render-Postgres.zip contient les quatre GLB historiques. Préparation automatisée :
1. python3 Godot4/scripts/import_legacy_assets.py
2. npm install --global @gltf-transform/cli@4.5.0
3. python3 Godot4/scripts/convert_meshopt_assets.py

Les fichiers convertis sont placés dans Godot4/assets/imported/assets/. Le pipeline CI exécute ces étapes avant l'import Godot.

## Validation et limites actuelles
- Workflow de validation Godot 4.3 headless avec contrôle des erreurs GDScript et import des quatre GLB.
- Sonde automatisée des modèles, du squelette Bip01 et des clips marche/course ; un test supplémentaire vérifie maintenant le retarget réel de l'animation.
- Workflow de compilation Windows x64 et Android ARM64 ajouté. Les exports doivent être vérifiés sur la révision finale et installés sur les appareils cibles.
- Aucun test visuel réel sur Samsung A53 n'a encore été effectué.
- Le menu est proche de l'identité du jeu web, mais il n'est pas certifié pixel-perfect : police, espacements et rendu doivent encore être comparés sur captures.
- Le modèle de vestiaire est détaillé mais reste statique ; les variantes d'équipement doivent être vérifiées sur le modèle importé.
- Les 18 modes existent dans le catalogue, mais tous n'ont pas encore la parité complète des règles, cartes, véhicules, économie et multijoueur de la version web.
- Paiements Premium et soutien volontaire non activés.
- Aucun APK/EXE n'est déclaré prêt à publier tant que la compilation finale, les tests en jeu et l'installation réelle ne sont pas validés.

## Barrière de publication
PR #76 reste en brouillon et non fusionnée. Ne pas remplacer le jeu web, les liens du Hub ni les versions natives déjà distribuées avant validation complète et approbation de publication.
