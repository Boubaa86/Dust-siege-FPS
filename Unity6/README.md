# WARWORLD — Unity 6 native project

This folder begins the native Unity 6 port. It is separate from the production browser game so the existing online game and player data remain untouched.

## Current status
- Unity project skeleton and package manifest.
- Native runtime bootstrap for a local 3D test scene.
- Editor build entry points for Android (APK) and Windows (EXE).
- The historical ZIP remains the source reference; its gameplay/assets still need to be migrated and mapped to Unity systems.

**Not yet a playable port:** browser modes, online services, progression, shop, maps and saved profiles have not been fully ported. Do not publish a native APK/EXE until parity checks pass.

Open this `Unity6` folder with Unity Hub using Unity 6. The editor build menu is under **WARWORLD > Native Build**.

Build prerequisites: Unity Android Build Support (SDK/NDK + OpenJDK) for APK, Windows Build Support for EXE. Never commit Unity licence files or service-role keys.

Release gate: Unity compilation, Android and Windows builds, launch smoke tests, offline local rendering, and feature-parity checks for all existing modes before Hub download links are changed.
