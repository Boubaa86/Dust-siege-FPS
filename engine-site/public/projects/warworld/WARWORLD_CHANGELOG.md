# WARWORLD_CHANGELOG

## TITAN ENGINE integration baseline — 2026-12-06

- Imported an exact, unmodified snapshot of the WARWORLD browser client from `dust-siege-hub/warworld-download.html` on the `main` branch.
- Added a versioned Titan project manifest identifying the original repository, branch, path, Git blob SHA and byte size.
- Preserved the original browser architecture (HTML + Three.js + Supabase + WARWORLD API); no replacement demo was created.
- Copied the existing root `v20_login_fix.js` patch next to the imported client.
- Added a Titan source workspace for inspection, local editing/export and isolated preview.
- No production game file, server, database, economy, account or public deployment was modified by this integration.

## Not yet implemented

- Native execution of WARWORLD inside Titan C++ runtime.
- Full Unity 6 or Godot source project migration; the repository contains a Godot Web export, but this is a compiled export, not the original editable project source.
- Recovery of missing local patch scripts referenced by the source HTML.
- End-to-end gameplay and multiplayer regression tests.

- Imported the isolated Godot 4.3 migration source into Titan: project settings, three scenes, GDScript gameplay/network/profile modules, asset import utility and export presets.
- Added a Titan Godot source browser/editor with dependency-reference inspection and single-file export.
- Added a separate downloadable Godot source archive to the Titan build pipeline.
- Added the missing `target_dummy.gd` dependency to the Godot migration source on the original project branch; it implements local target health and destruction only.

- Added the advanced Godot 4 Combat Core snapshot from open PR #76 / branch `migration/godot4-combat-core-v1` (33 project/source files) as the primary native source workspace; the earlier Godot foundation snapshot remains preserved separately.
- Imported the APC, recon drone, destructible cover, enemy AI, squad allies, tactical HUD/radar, killcam, secret caches, progression/daily challenges, Real World builder and original asset pipeline sources.
- Updated Titan's Godot source browser to inspect the advanced project and its `res://` references, while treating generated `assets/imported/` files as import outputs.
- Updated the build pipeline to create `WARWORLD-Godot4-source.zip` with the original historical asset archive included.
- Corrected the stale Titan-branch Godot warning-as-error in `weapon_fx.gd` by explicitly typing the casing queue value.

- Changed the native build workflow so the public Hub publication job runs only after a manual workflow dispatch with publish_to_hub=true; ordinary pushes no longer publish production builds automatically.
- The first post-fix native build completed Windows and Android export successfully; GitHub release creation was blocked by connector permission (403), and the Hub checkout/publish steps were skipped.

- Added a server-backed player feedback panel to the Titan-branch Admin Studio page using the existing developer-protected `/api/admin/player-feedback` endpoint; preserved the existing Control Center and owner-console navigation.
- Added an automated CI syntax check for the admin page's inline JavaScript.
