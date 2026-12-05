# WARWORLD — Godot 4 migration foundation

This folder is an isolated migration branch. It does not replace the live browser game, the existing Hub, the backend, or the previous Unity 6 experiment.

## Current state

- Godot 4 project configuration using the Compatibility renderer as the common baseline for WebGL 2, Android and Windows.
- Minimal 3D test scene with a ground plane, directional light, environment, temporary first-person camera and crosshair.
- Temporary keyboard/mouse controller for smoke testing.
- No production game systems have been ported yet.

## Non-regression rules

Keep the existing browser game and its release process intact until feature parity is demonstrated. Do not remove or overwrite the existing modes, maps, player profiles, currency, shop, weapons, HUD, touch controls, multiplayer, backend or Hub download workflow.

## Required migration sequence

1. Inventory the current browser game, existing Unity 6 project, asset archive and server contracts.
2. Extract and catalogue local 3D/audio/image assets; verify licences and formats.
3. Port the shared data model and API client without changing server authority.
4. Port player movement, camera, touch controls, weapons and HUD.
5. Port every existing mode and map, then the shop, inventory, currency, profiles and progression.
6. Port multiplayer using the existing backend protocol; server remains authoritative for competitive state.
7. Build Android APK and Windows EXE; build the Web version with the Compatibility renderer.
8. Run feature-parity, browser, Android and Windows tests. Publish only verified artifacts to the Hub.

## Controls in the temporary test scene

- WASD: move
- Mouse: look
- Shift: sprint
- Space: jump
- Escape: release mouse

This scene is a technical smoke test only, not a playable replacement for WARWORLD.
