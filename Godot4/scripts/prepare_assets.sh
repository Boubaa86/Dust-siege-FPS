#!/usr/bin/env bash
set -euo pipefail
python3 Godot4/scripts/import_legacy_assets.py
command -v gltf-transform >/dev/null 2>&1 || { echo "Install @gltf-transform/cli first"; exit 2; }
python3 Godot4/scripts/convert_meshopt_assets.py
