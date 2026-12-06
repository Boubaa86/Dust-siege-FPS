# TITAN ENGINE — Android App

- Application Android : `com.warworld.engine.studio` (application ID conservé pour mise à jour compatible)
- Nom affiché : TITAN ENGINE
- Android minimum : 6.0 (API 23)
- Interface tactile et viewport 3D WebGL
- Import GLB via le sélecteur de fichiers Android
- IndexedDB pour conserver les fichiers GLB et ressources locales entre les sessions
- Service worker pour mettre en cache l'application et les modules Three.js téléchargés depuis jsDelivr après la première connexion
- Installation PWA également disponible depuis un navigateur compatible

## Stockage
Les ressources utilisateur sont stockées dans l'espace privé de l'application via IndexedDB/WebView. L'application peut gérer des bibliothèques de 500 Mo ou plus si le stockage libre et les quotas Android/WebView le permettent. L'APK ne fait pas artificiellement 500 Mo : la taille augmente avec les vrais projets et modèles importés. Les utilisateurs doivent exporter une copie de sauvegarde avant de désinstaller l'application ou d'effacer ses données.

## Limites actuelles
L'application Android est encore une coque WebView connectée au site hébergé. La première ouverture nécessite Internet pour charger l'éditeur et les modules Three.js. Après cette première ouverture, le cache du service worker peut permettre une utilisation hors ligne des ressources déjà téléchargées. Le moteur C++ natif indépendant et son rendu GPU complet restent en développement. L'APK de CI est une version debug de test, non signée pour Play Store.

## Build
Avec JDK 17, Android SDK 35 et Gradle 8.9 :

```sh
gradle --no-daemon assembleDebug
```

Le workflow GitHub Actions publie l'APK debug en artifact à chaque modification du dossier `engine-android`.
