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


# WILD FRONTIER — Version 0.8.0

## Quête d’expédition persistante

- La première expédition devient une vraie progression en quatre étapes : construire l’abri, installer le feu, cuisiner un repas, puis le consommer.
- Les objectifs et la barre de progression se mettent à jour après chaque action.
- Le feu de camp est désormais débloqué après la construction de l’abri.
- L’étape de quête est enregistrée et restaurée avec la sauvegarde, y compris pour les anciennes parties.
- Une fois l’expédition terminée, le jeu encourage l’exploration libre.


# WILD FRONTIER — Version 0.9.0

## Premiers modèles 3D externes intégrés

- Chargement GLB via Three.js GLTFLoader depuis la bibliothèque Mint.
- Remplacement d’une partie des arbres procéduraux par des modèles 3D CC0.
- Ajout de touffes d’herbe 3D dispersées dans la vallée.
- Ajout d’un PNJ soldat statique au camp.
- Les éléments procéduraux restent présents si les modèles distants ne chargent pas.
- Nombre de modèles externes limité pour mieux préserver les performances mobiles.
- Modèles Mint sous licence CC0 1.0 : https://mint.gg/free-3d-models


# WILD FRONTIER — Version 0.10.0

## Compte joueur et sauvegarde cloud

- Écran de connexion e-mail/mot de passe et création de compte Supabase Auth.
- Réinitialisation de mot de passe et déconnexion.
- Sauvegardes locales conservées comme secours.
- Synchronisation de progression par compte via une Edge Function authentifiée.
- Restauration de la sauvegarde cloud à la connexion, avec priorité à la sauvegarde locale plus récente.
- Autosauvegarde toutes les 30 secondes pendant la partie et à la mise en pause.
- Table de sauvegarde isolée, protégée par Row Level Security.
