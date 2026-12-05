# WARWORLD — Unity 6 native project

This folder begins the native Unity 6 port. It is separate from the production browser game so the existing online game and player data remain untouched.

## Current native foundation
- Unity 6 project and pinned package manifest.
- Native local 3D scene, CharacterController movement and split-zone two-thumb mobile controls.
- Camera tuned for a first-person shooter, with near/far clipping configured for the training scene.
- Procedural terrain surface texture, batched 3D grass, scattered rocks, concrete field barriers, soft directional shadows, ambient lighting and distance fog.
- Runtime quality profile: mobile 60 FPS target, reduced mobile shadow distance/resolution, desktop 120 FPS target, and platform-specific anti-aliasing.
- Local hitscan training weapon with magazine, keyboard reload, touch-friendly on-screen fire/reload buttons, hit detection, five target dummies and neutralised-target counter.
- Desktop sprint and a mobile sprint toggle, plus smoothed movement acceleration.
- glTFast package for the original GLB soldier asset, loaded from packaged StreamingAssets with Android JAR and desktop file URI handling.
- A safe importer extracts local 3D/audio/image resources from the historical ZIP into Unity StreamingAssets, so runtime resources are packaged with the app and do not depend on a web page.
- Editor build entry points for Android APK and Windows EXE.

## Porting status
The first soldier model is loaded locally in the native test scene. The original walk/run animation GLBs are packaged too, but are not yet wired into an Animator. The native training range is a systems test, not one of the final game modes. The existing game modes, maps, shop, progression, multiplayer and saved profiles are not yet fully ported. Do not publish a native APK/EXE until parity and device tests pass.

Before opening Unity, run `python scripts/import-warworld-assets.py --clean` from the repository root; this copies the original GLB files into the local StreamingAssets folder. Then open the `Unity6` folder with Unity Hub using Unity 6. The editor build menu is under **WARWORLD > Native Build**.

Build prerequisites: Unity Android Build Support (SDK/NDK + OpenJDK) for APK, Windows Build Support for EXE. Never commit Unity licence files or service-role keys.

Release gate: Unity compilation, Android and Windows builds, launch smoke tests, offline local rendering, and feature-parity checks for all existing modes before Hub download links are changed.
