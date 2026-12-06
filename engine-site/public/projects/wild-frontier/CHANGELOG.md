# WILD FRONTIER — Version 0.4.0

## Fondations de gameplay renforcées

- Migration automatique des sauvegardes v1 vers v2, avec validation des données.
- Position de l'abri conservée après fermeture et rechargement du jeu.
- Collision du joueur avec les éléments solides et l'emplacement de l'abri.
- Caméra troisième personne qui évite les obstacles solides.
- Mise en pause avec Échap, boutons PC/mobile, reprise et sauvegarde depuis le menu.
- Mise en pause automatique lorsque l'onglet perd le focus ou devient invisible.
- Déplacements des animaux limités à la zone jouable.

## État honnête du projet

Cette version améliore les fondations du prototype WebGL. Elle ne constitue pas encore un jeu AAA terminé : les animations avancées, les assets 3D de production, l'IA écologique, les quêtes, l'audio, les builds Android/PC natifs et les tests sur appareils réels restent à produire.


# WILD FRONTIER — Version 0.5.0

## Personnage et endurance

- Animation procédurale de marche et de course : jambes et bras se balancent ensemble.
- Le sprint est plus rapide mais consomme une jauge d'endurance.
- L'endurance remonte progressivement à l'arrêt et pendant la marche.
- La récolte de baies redonne un petit regain d'énergie.
- Nouvelle jauge d'endurance dans l'interface, compatible avec les écrans mobiles.
- Correction d'une expression de déplacement qui pouvait empêcher le module de démarrer.

## État de production

Ces ajouts sont des systèmes de gameplay procéduraux sur le prototype WebGL. Ils ne remplacent pas encore un rig de personnage professionnel, des animations mocap, des assets AAA ou des exécutables natifs Android/PC.


# WILD FRONTIER — Version 0.6.0

## Faune plus vivante

- Les cerfs détectent désormais l'approche du joueur.
- À proximité, ils s'éloignent en accélérant au lieu de continuer leur promenade tranquillement.
- Leur déplacement reste borné à la zone de jeu.
- Expressions d'animation clarifiées pour éviter toute ambiguïté de parsing JavaScript.


# WILD FRONTIER — Version 0.7.0

## Camp, artisanat et cuisine

- Nouvel atelier accessible sur PC et Android.
- Fabrication d’un feu de camp avec 6 bois et 3 pierres.
- Feu de camp visuel avec flammes animées et éclairage dynamique.
- Cuisine de repas à partir de 2 baies, uniquement près du feu.
- Inventaire de repas cuisinés conservé dans la sauvegarde.
- Consommer un repas restaure 45 points d’endurance.
- Position du feu et nombre de repas conservés après rechargement.

## État de production

Ces systèmes rendent les ressources utiles au-delà du premier abri. Le projet reste un prototype WebGL évolutif : assets de production, animation squelettique, audio, monde détaillé, IA avancée et builds natifs Android/PC restent à réaliser.
