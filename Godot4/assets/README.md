# WARWORLD Godot 4 — assets 3D

The original asset archive is extracted by `Godot4/scripts/import_legacy_assets.py` into `Godot4/assets/imported/assets/`.

- `dust_siege_soldat.glb` — detailed static soldier for the wardrobe preview.
- `Military_Male_03.glb` — rigged soldier model for AI enemies and remote players.
- `m_walk_neutral_01.glb` — Bip01 walk animation.
- `m_run_neutral_01.glb` — Bip01 run animation.

These legacy GLB files use Meshopt compression and quantized attributes. Run `python3 Godot4/scripts/import_legacy_assets.py`, install `@gltf-transform/cli`, then run `python3 Godot4/scripts/convert_meshopt_assets.py` before opening the project. The CI performs these steps automatically.

The game retains procedural fallback visuals if the original assets are unavailable.
