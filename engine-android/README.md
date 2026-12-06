# WARWORLD ENGINE STUDIO for Android

This Android application is a lightweight native WebView shell for the existing mobile-friendly editor hosted at https://warworld-engine-studio.onrender.com/.

- Android package: `com.warworld.engine.studio`
- Minimum Android: 6.0 (API 23)
- JavaScript and local storage enabled for the editor
- Android document picker support for importing GLB and project files
- Download support for the standalone editor kit

The editor UI and current 3D viewport are served from the hosted studio, so an internet connection is required. This APK is an Android app wrapper, not yet a fully offline native renderer or APK/EXE compiler for games. The proprietary C++ engine core is developed separately under `engine-core/`.

Build locally with Android Studio / JDK 17 / Android SDK 35, or use the GitHub Actions workflow at `.github/workflows/build-engine-android.yml`. The generated debug APK is an installable test build and is not Play Store-signed.
