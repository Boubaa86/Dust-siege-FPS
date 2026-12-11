# WARWORLD — Unity Native Android

This is a **separate native Unity project**. It does not replace or edit the existing HTML game or Capacitor/WebView APK.

## Unity project
- Unity Editor: **6000.7.0f1**
- Package: UGUI + NativeWebSocket (UPM 2.x)
- Android: APK, ARM64, minimum API 26, landscape, Internet permission enabled
- Application ID: `com.warworld.game`

## Implemented native gameplay
- FPS controller with touch joystick, drag camera, jump, crouch, sprint, firing, reload and weapon switch.
- Three offline modes: Real World training/combat, Creative construction and Parkour checkpoint course.
- Fourth mode: server-authoritative online Arena using the existing WARWORLD WebSocket protocol (server movement, waves/enemies, server-validated shots, damage, death and respawn).
- Basic Coop room presence with remote player avatars. This is position/avatar sync; it is not yet a full shared-world simulation.
- Local wave enemies and boss waves; simple enemy pursuit AI.
- Drivable 4x4: enter/exit, touch steering, forward/reverse and third-person camera.
- Vendeuvre-du-Poitou city loader using OpenStreetMap roads and building footprints; downloads once and caches the map locally. A procedural training city is the offline fallback. OSM attribution is displayed in-game.
- Creative building placement/removal (100-object cap) and local persistence.
- Parkour checkpoints, timer and earned rewards.
- Local profile, XP, kills, wave record, credits, six earned/equipable weapon colour styles and settings.
- Account sign-up/sign-in through Supabase; email confirmation is required when the Supabase project requires it.
- Native cloud progress endpoints store Unity values under `game_saves.data.unityNative`, separate from browser game-save fields.

## Server save change
The backend has the additive endpoints:
- `GET /api/unity/progress`
- `PUT /api/unity/progress`

They require a signed-in Supabase access token. The native client stores only its own bank/XP/kills/wave fields. The existing browser save fields are preserved. These endpoints are on the server's main branch and the Render backend deploy was observed live for that commit.

## Open in Unity
Open the `UnityNative` folder with Unity 6. The build script creates a bootstrap scene automatically when needed. To build locally, use **WARWORLD → Build Android APK**.

Output path: `UnityNative/Build/WARWORLD.apk`.

## GitHub Actions APK build
Workflow: `.github/workflows/warworld-unity-android.yml`.

A valid Unity Personal (free) or Professional license is required. The workflow checks for `UNITY_LICENSE` and displays setup instructions in the run summary when the secret is missing.

To configure the free Personal license:
1. On a PC, open Unity Hub and sign in to a Unity account managed by a parent/guardian.
2. Open **Preferences → Licenses → Add → Get a free Personal license**.
3. Locate the generated license file:
   - Windows: `C:\\ProgramData\\Unity\\Unity_lic.ulf`
   - macOS: `/Library/Application Support/Unity/Unity_lic.ulf`
   - Linux: `~/.local/share/unity3d/Unity/Unity_lic.ulf`
4. In GitHub repository **Settings → Secrets and variables → Actions**, add:
   - `UNITY_LICENSE`: the complete contents of the `.ulf` file
   - `UNITY_EMAIL`: the Unity account email
   - `UNITY_PASSWORD`: the Unity account password
5. Re-run **WARWORLD — Unity Native Android APK** on `unity-native-prototype`.

Follow the current [GameCI activation guide](https://game.ci/docs/github/activation/). A parent or guardian should handle the Unity account and GitHub secrets. Never send or commit license files, passwords, API keys or other secrets in chat or source control.
## Not yet ported / not claimed complete
This is a native playable foundation, not a feature-for-feature conversion of the whole browser game. The following still need separate implementation and device tests: all browser modes and their maps, complete 15-operation campaign, clans/friends/chat, voice chat, notifications, all cosmetics and inventory, marketplace/mod management, admin tools, anti-cheat, PayPal and other real-money purchase flows, Google/Cesium imagery and full cross-platform progression. Real-money purchases are deliberately not included in this native prototype. The 4x4, touch controls, OSM city, multiplayer and cloud login still need on-device verification on a physical Android phone.

## Preserve the existing game
The original HTML game, Render front end, backend service, and WebView APK workflow remain separate from this project.
