# WARWORLD — Unity native Android prototype

This is a separate Unity 6 project in `UnityNative/`. The existing browser game and Capacitor WebView APK are intentionally unchanged.

## Current prototype
- Runtime-generated training city and target dummies.
- First-person camera and CharacterController movement.
- On-screen movement joystick, look-drag area, fire and jump buttons.
- Mode selector placeholders: REAL WORLD, CRÉATIF and PARCOURS.
- Android ARM64 APK build configuration.

The mode buttons currently select prototype labels; the full browser-game modes, multiplayer, accounts, shop, PayPal, saved inventory, maps and live services have **not** yet been ported to native Unity. This scaffold is a starting point, not a feature-complete replacement.

## Open in Unity
Open the `UnityNative` folder with Unity 6.0. The build script creates a bootstrap scene automatically when needed.

## Android build
In Unity, use **WARWORLD → Build Android APK**. Output: `UnityNative/Build/WARWORLD.apk`.

GitHub Actions workflow: `.github/workflows/warworld-unity-android.yml` (manual dispatch). It requires a valid Unity license configured as repository Actions secrets:
- `UNITY_LICENSE`
- `UNITY_EMAIL`
- `UNITY_PASSWORD`

Do not commit license files, passwords, API keys or other secrets.
