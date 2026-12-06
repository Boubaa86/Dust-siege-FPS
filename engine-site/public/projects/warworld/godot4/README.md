# WARWORLD — Godot 4

This is the isolated Godot 4 migration project. It does not replace the live browser game, the Hub, the Render backend, Supabase data or the earlier Unity 6 experiment.

## Open locally
1. Install Godot 4.3.
2. Open this `Godot4` folder in Godot Project Manager.
3. Press F6/F5 to run the project.
4. In the temporary test range: WASD to move, mouse to look, Shift to sprint, Space to jump, R to reload and left mouse to fire. On Android, the left half of the screen moves, the right half looks, and the on-screen buttons fire/reload/sprint.

## Import original art assets
Run from the repository root:
`python3 Godot4/scripts/import_legacy_assets.py`

This extracts the original model, animation, texture and audio files into the ignored `Godot4/assets/imported` folder and writes a SHA-256 manifest. The extraction validates the ZIP CRC and rejects unsafe paths or oversized content.

## Export
Export presets are provided for Web, Windows Desktop and Android. The manual GitHub Actions workflow can build all three and publish the resulting files as a temporary Actions artifact. These artifacts are not automatically sent to the public Hub.

## Current migration boundary
The Godot project currently contains a migration foundation and a local FPS test range. The mode catalogue and service adapters are present, but listing a mode does not mean its complete game rules have been ported. Production parity is still required for every mode, map, weapon, AI, vehicle, shop, skin, profile, progression, social feature, Real World map workflow and multiplayer event before release.

## Non-regression
- Keep the production browser game and current Hub downloads unchanged.
- Keep the previous Unity 6 experiment intact.
- Keep Render and Supabase as shared services.
- The server remains authoritative for online money, inventory, match outcomes and progression.
- Do not publish APK/EXE/Web builds as player downloads until real device/browser tests and feature-parity checks pass.
