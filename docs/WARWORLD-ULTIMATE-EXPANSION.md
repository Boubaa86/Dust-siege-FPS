# WARWORLD ULTIMATE — dossier d’extension

> Branche de préparation : `feature/warworld-ultimate-expansion`  
> Cible : jeu navigateur actuel + port natif Unity 6.  
> Statut : spécification technique et critères de validation. Les fonctionnalités ci-dessous ne sont pas déclarées comme déjà implémentées.

## Avancement réel — 5 décembre 2026

### Intégré dans la branche de développement (à valider en jeu)
- Cycle météo partagé dans le moteur principal : temps clair, pluie, brouillard, orage et neige.
- Bascule jour/nuit partagée dans les modes du moteur principal.
- Particules météo légères, avec quantité réduite sur mobile.
- Commandes météo dédiées conservées dans la scène Real World, avec ajout de la neige.

### Nouveaux modes intégrés dans le moteur principal
- Survie extrême : vagues renforcées et ennemis plus résistants/rapides.
- Extraction : après trois vagues, rejoindre la zone verte et tenir la position cinq secondes une fois la zone sécurisée.
- Guerre totale : capturer trois secteurs en tenant chaque zone.
- Opérations spéciales : objectif d'élimination de quinze ennemis.
- Entraînement : cinq cibles immobiles et tir réel avec les armes du jeu.

- Drone de reconnaissance : déploiement temporaire de dix secondes, suivi du joueur, détection des ennemis proches et recharge de vingt-cinq secondes.
- Historique des parties : les cinq nouveaux modes disposent maintenant de leurs libellés dédiés.

### Limites actuelles
- Ces changements sont sur la branche de développement et ne sont pas encore fusionnés ni publiés sur le Hub.
- Les effets météo doivent encore être vérifiés sur Android et PC, dans chaque mode, avant publication.
- Le mode Real World conserve sa scène et ses commandes séparées ; les autres modes partagent le système météo du moteur principal.

## Règles non négociables

- Ne jamais remplacer la version de production par une préversion non testée.
- Conserver tous les modes existants : Survie, Blitz, Contrôle de zone, Infection, Campagne, Boss Rush, Duel, Arène, Coop, Coop serveur, Parcours, Créatif et Real World.
- Préserver cartes, terrain, herbe, arbres, argent, boutique, viseur, commandes tactiles, profils, sauvegardes, historique, classement, notifications et multijoueur.
- Ne pas présenter une interface ou une animation comme une fonctionnalité jouable si elle n’a pas de logique réelle.
- Garder les ressources natives dans le paquet APK/EXE ; aucune dépendance à une page WebView pour les applications natives.
- Toute nouvelle fonction doit être désactivable et testée sur mobile Android et PC.

## Pack de fonctionnalités demandé

### Combat et équipement
1. Atelier d’armes : optiques, canons, poignées, chargeurs, accessoires et apparences, avec statistiques réelles.
2. Drones de reconnaissance pilotables : caméra dédiée, batterie, retour au joueur et repérage limité dans le temps.
3. Véhicules pilotables : jeep, transport, blindé et hélicoptère selon les capacités de chaque carte.
4. Camouflage et équipement de soldat : casque, gilet, sac, gants, uniformes et aperçu 3D dans les vestiaires.
5. Classes tactiques : assaut, médecin, ingénieur et éclaireur, avec compétences équilibrées.
6. Commandant vocal WARWORLD : annonces contextuelles, alertes et ordres, avec sous-titres et réglage du volume.
7. Marqueurs tactiques : ping, danger, objectif, ennemi repéré et demande de soutien.
8. Système de dégâts cohérent : impacts, armure, soins, réanimation en Coop et équilibrage.

### Modes et missions
9. Extraction : récupérer des objectifs puis atteindre une zone d’extraction.
10. Survie avancée : vagues, événements aléatoires, élites et boss.
11. Guerre totale : objectifs multiples, secteurs capturables et renforts.
12. Entraînement : stand de tir, parcours chronométré, défis de précision et tutoriel.
13. Opérations spéciales : missions nocturnes, infiltration, escorte et sabotage fictif.
14. Événements mondiaux : opérations temporaires, saisons, défis communautaires et classement.

### Monde et réalisme
15. Météo dynamique : ciel, pluie, brouillard, orage et neige ; effets sur visibilité et ambiance sans pénaliser les appareils modestes.
16. Cycle jour/nuit : soleil, éclairage, ciel, ombres et visibilité cohérents.
17. Destruction contrôlée : portes, vitres et éléments de décor ciblés ; ne pas détruire les structures essentielles ni casser les collisions.
18. Champ de bataille vivant : fumée, effets d’impact, véhicules alliés, sons lointains et événements de décor.
19. Environnements enrichis : herbe réaliste, végétation variée, matériaux PBR, bâtiments détaillés, traces et débris.
20. Sons spatialisés : pas, tirs, véhicules, météo, radio et annonces de mission.
21. Cycle de mission : briefing, objectifs secondaires, extraction et écran de résultats.

### Progression et communauté
22. Quartier général personnel : vestiaires 3D, atelier, tableau de missions, statistiques et accès aux modes.
23. Progression équilibrée : XP, niveaux, défis et récompenses cosmétiques ; pas de paiement donnant un avantage injuste.
24. Sauvegardes et synchronisation : profils, inventaire et progression, avec gestion des conflits et mode hors ligne.
25. Social : escouades, invitations, liste d’amis, présence en ligne et chat d’équipe avec protections anti-abus.
26. Replay et photo mode : caméra libre après la partie, captures et partage.
27. Accessibilité : taille HUD, sensibilité, inversion des axes, sous-titres, contraste et commandes remappables.

## Idées supplémentaires à évaluer

- Killcam courte et désactivable.
- Caméra spectateur pour les parties privées.
- Défis quotidiens et hebdomadaires.
- Galerie des médailles et statistiques par mode.
- Terrain d’essai pour tester armes et véhicules.
- Système de signalement et modération en multijoueur.
- Tutoriel interactif et entraînement des commandes tactiles.
- Mode faible consommation pour Android : densité d’herbe, ombres, particules et distance d’affichage réglables.
- Sauvegarde locale de secours en cas de perte réseau.
- Replay des événements de match côté serveur lorsque les données le permettent.

## Architecture d’implémentation

- **Navigateur** : ajouter les systèmes sous forme de modules isolés, sans réécrire le moteur de rendu ni le système de menus existant. Les modules doivent vérifier la présence de leurs dépendances avant activation.
- **Unity 6 natif** : porter les systèmes dans des composants C# séparés (WeatherController, DayNightController, WeaponWorkbench, DroneController, VehicleController, MissionDirector, HeadquartersController, AudioCommander, ProgressionService).
- **Données** : définir des schémas versionnés pour armes, véhicules, météo, missions et profils. Les données client ne doivent jamais être considérées comme une preuve de résultat multijoueur.
- **Performance** : budgets spécifiques A53/Android, instancing, pooling, LOD, chargement asynchrone, limites de particules et réglage graphique bas/moyen/élevé.
- **Réseau** : le serveur reste autoritaire pour inventaire, progression, résultats, dégâts et actions compétitives. Les événements visuels non compétitifs peuvent rester locaux.
- **Hub** : publier des versions navigateur et natives séparément ; les boutons APK/EXE ne doivent pointer vers des artefacts qu’après génération et tests réels.

## Plan de réalisation en parallèle

1. **Socle et non-régression** : inventaire des systèmes existants, tests de démarrage, menu, modes, commandes, carte, argent, boutique, compte et réseau.
2. **Monde vivant** : météo, cycle jour/nuit, végétation, effets, audio et optimisation mobile.
3. **Combat** : atelier d’armes, classes, marqueurs tactiques, commandant et équilibre.
4. **Mobilité** : drones et véhicules, avec collisions, commandes tactiles et PC.
5. **Missions** : extraction, guerre totale, survie avancée et opérations spéciales.
6. **QG et progression** : vestiaires, missions, statistiques, progression et social.
7. **Port natif** : parité fonctionnelle Unity 6, ressources locales, APK et EXE.
8. **Publication** : tests de régression, tests Android/PC, puis publication sur le Hub.

## Portes de validation avant publication

- Aucun mode existant ne disparaît et chaque bouton mène à une action fonctionnelle.
- Aucun écran noir, exception JavaScript ou erreur de compilation Unity.
- La carte, l’herbe, les arbres, le viseur, le solde, la boutique et les commandes restent présents.
- Les contrôles tactiles fonctionnent sur Android ; clavier/souris sur PC.
- Les fonctionnalités réseau sont testées avec au moins deux clients réels.
- Le jeu reste jouable hors ligne lorsque le mode le permet.
- Mesures de performance et test de chargement sur un appareil Android de milieu de gamme.
- APK/EXE installés et lancés sur appareils cibles ; fichiers de ressources présents localement.
- Déploiement Hub et lien de téléchargement vérifiés après publication.

## État connu au démarrage de cette branche

Le jeu navigateur se trouve dans `public/index.html`. Le projet Unity 6 est une fondation native séparée. Son README indique explicitement que les modes, cartes, boutique, progression, multijoueur et profils ne sont pas encore entièrement portés. Il ne faut donc pas annoncer le jeu natif complet ni publier ses binaires avant d’avoir franchi les portes de validation ci-dessus.
