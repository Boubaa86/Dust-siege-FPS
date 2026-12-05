# WARWORLD — migration Godot 4

## Référentiel source examiné
- Jeu navigateur : `warworld-v26.2-index.html` (Three.js 0.128, GLTFLoader, Supabase JS, API Render et WebSocket).
- Archive historique : `WARWORLD-V25-Historique-Render-Postgres.zip`.
- Prototype natif Unity 6 : déplacement, combat local, décor procédural et chargement de modèle GLB.
- Render : `https://dust-siege-server-1.onrender.com`.
- Supabase : `https://bkafwwkfosdqrhgummff.supabase.co`.

## Fonctionnalités présentes dans cette fondation Godot
- Catalogue de 18 modes.
- Menu Godot et sélection de mode.
- Scène 3D de test : terrain, herbe instanciée, arbres, rochers, obstacles, lumière et ombres.
- Contrôleur FPS clavier/souris et tactile à deux pouces.
- Sprint, saut, tir hitscan, recharge, cibles destructibles et viseur.
- Sauvegarde locale de secours versionnée.
- Adaptateur Supabase Auth REST, API Render et WebSocket de base.
- Script d'inventaire/extraction des modèles, textures, sons et polices depuis l'archive historique.

## Catalogue à conserver
Survie, Blitz, Contrôle de zone, Infection, Campagne, Boss Rush, Duel, Arène, Coop, Coop serveur, Parcours, Créatif, Real World, Survie extrême, Extraction, Guerre totale, Opérations spéciales et Entraînement.

## Éléments NON migrés / non certifiés
- Règles spécifiques, cartes, missions, IA, boss, véhicules, inventaire, économie, boutique, skins et vestiaires 3D.
- Synchronisation de profils/inventaires avec toutes les routes exactes de production.
- Protocole WebSocket complet (messages, rooms, validation serveur et présence).
- Géolocalisation et flux cartographiques Real World.
- Publication automatique sur le Hub et génération d'APK/EXE signés.
- Modèles et animations de l'archive à importer et inspecter.

## Barrières de publication
Ne pas remplacer le site, le Hub ni les APK/EXE existants. Ne pas modifier les URLs de téléchargement de production. Une version native ne peut être publiée qu'après compilation Godot, tests Android/Windows/Web et vérification de parité de chaque mode et service.


## Dernier incrément — combat natif Godot
- Branche de travail : `migration/godot4-combat-core-v1`.
- Ajout de `scenes/enemy.tscn` et `scripts/enemy_ai.gd`.
- Les modes de combat utilisent désormais des soldats ennemis actifs ; Entraînement conserve ses cibles fixes.
- Ajout d'une barre de santé textuelle et de la gestion des dégâts côté joueur.
- Correction de l'ordre d'initialisation : le joueur est créé avant les ennemis afin que leur cible soit valide.
- Vérification locale Godot non exécutée dans cet environnement (binaire Godot absent). Cette branche doit être ouverte dans Godot 4.3 pour validation parser/runtime avant fusion.


## Interface principale Godot — alignement WARWORLD V26.2
- Recréation native Godot de la composition du menu d'origine : titre, dossier de combat, briefing terrain, consignes PC/mobile, sélection des 18 modes et grille d'actions.
- Ajout des entrées Avatar, Arsenal, Paramètres, Boutique Premium, Soutenir le jeu, Boutique WARWORLD, Amis & Messages et Commentaires, avec navigation de retour.
- Conservation de l'écran de connexion au compte et de la sélection de mode.
- Limite : les panneaux secondaires sont pour l'instant des écrans de navigation provisoires ; leurs systèmes complets (aperçu 3D, inventaire, achats, social et paramètres persistants) restent à porter. L'interface est une reproduction native inspirée du menu original, pas une copie pixel-perfect.
- Compilation et test visuel Godot non exécutés ici.


## Deuxième incrément — menu natif fonctionnel et validation automatisée
- Recomposition du menu principal autour d'une largeur maximale de 720 px, avec une grille de modes en une colonne sur petit écran et une présentation en colonnes sur grand écran.
- Panneau Avatar : aperçu 3D natif Godot, rotation tactile/souris, choix de camouflage, casque, gilet et sac ; préférences sauvegardées localement.
- Panneau Arsenal : sélection des armes déjà possédées, peintures et accessoires enregistrés dans le profil. L'application de ces choix au modèle d'arme en partie reste à connecter.
- Paramètres natifs : qualité (MSAA), sensibilité, inversion verticale et volume général ; sensibilité et inversion verticale sont lues par le contrôleur FPS.
- Boutique : affichage informatif seulement. Les achats restent bloqués tant que le serveur ne fournit pas la validation d'inventaire/monnaie adaptée.
- Social : vérification du serveur et demande de connexion au salon WebSocket ; liste d'amis et messagerie non encore portées.
- Commentaires : enregistrement d'un brouillon local ; aucun envoi réseau fictif.
- Paiements Premium / soutien volontairement non activés tant qu'un fournisseur de paiement natif n'est pas configuré.
- Ajout d'une action GitHub qui importe le projet et parse les scripts avec Godot 4.3 headless.
- L'aperçu du soldat est encore un modèle procédural provisoire, pas le modèle 3D original. La parité pixel-perfect et la parité complète des fonctions ne sont donc pas atteintes.
- APK/EXE, test visuel réel et validation sur Samsung A53 non effectués. La production web/Render/Hub reste inchangée.
