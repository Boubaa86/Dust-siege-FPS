# WARWORLD — Unity Native Android

This is a **separate native Unity project**. It does not replace or edit the existing HTML game or Capacitor/WebView APK.

## Unity project
- Unity Editor: **6000.0.36f1**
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

A valid Unity license is required. Add these repository Actions secrets in GitHub Settings → Secrets and variables → Actions:
- `UNITY_LICENSE`
- `UNITY_EMAIL`
- `UNITY_PASSWORD`

Never send or commit license files, account passwords, API secrets, or payment credentials in chat or source control. The Unity build workflow can then compile and upload `WARWORLD-Unity-Native-APK` as a GitHub Actions artifact.

## Not yet ported / not claimed complete
This is a native playable foundation, not a feature-for-feature conversion of the whole browser game. The following still need separate implementation and device tests: all browser modes and their maps, complete 15-operation campaign, clans/friends/chat, voice chat, notifications, all cosmetics and inventory, marketplace/mod management, admin tools, anti-cheat, PayPal and other real-money purchase flows, Google/Cesium imagery and full cross-platform progression. Real-money purchases are deliberately not included in this native prototype. The 4x4, touch controls, OSM city, multiplayer and cloud login still need on-device verification on a physical Android phone.

## Preserve the existing game
The original HTML game, Render front end, backend service, and WebView APK workflow remain separate from this project.
