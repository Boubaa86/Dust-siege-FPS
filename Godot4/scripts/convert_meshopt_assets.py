#!/usr/bin/env python3
"""Convert legacy Meshopt/KHR_mesh_quantization GLB files to Godot 4.3-compatible GLB."""
from __future__ import annotations

import json
import shutil
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSET_DIR = ROOT / "Godot4" / "assets" / "imported" / "assets"
MANIFEST = ROOT / "Godot4" / "assets" / "imported" / "manifest.json"


def glb_extensions(path: Path) -> set[str]:
    data = path.read_bytes()
    if len(data) < 12 or data[:4] != b"glTF":
        raise RuntimeError(f"Not a GLB file: {path}")
    offset = 12
    while offset + 8 <= len(data):
        length, chunk_type = struct.unpack_from("<I4s", data, offset)
        offset += 8
        chunk = data[offset:offset + length]
        offset += length
        if chunk_type == b"JSON":
            document = json.loads(chunk.rstrip(b"\x00 \t\r\n").decode("utf-8"))
            return set(document.get("extensionsUsed", []))
    raise RuntimeError(f"GLB JSON chunk not found: {path}")


def run_transform(command: list[str]) -> None:
    print("+", " ".join(command), flush=True)
    subprocess.run(command, check=True)


def main() -> int:
    if not ASSET_DIR.exists():
        print(f"Asset directory not found: {ASSET_DIR}", file=sys.stderr)
        return 2
    pending = sorted(ASSET_DIR.rglob("*.glb.pending"))
    if not pending:
        existing = sorted(ASSET_DIR.rglob("*.glb"))
        print(f"No pending Meshopt files. Found {len(existing)} ready GLB file(s).")
        return 0
    cli = shutil.which("gltf-transform")
    if not cli:
        print("Install @gltf-transform/cli before conversion.", file=sys.stderr)
        return 2

    converted: list[str] = []
    for source in pending:
        output = source.with_suffix("")
        intermediate = output.with_name(output.stem + ".decoded.glb")
        run_transform([cli, "copy", str(source), str(intermediate)])
        run_transform([cli, "dequantize", str(intermediate), str(output)])
        intermediate.unlink(missing_ok=True)
        extensions = glb_extensions(output)
        unsupported = {"EXT_meshopt_compression", "KHR_mesh_quantization"} & extensions
        if unsupported:
            raise RuntimeError(f"{output.name} still uses unsupported extensions: {sorted(unsupported)}")
        source.unlink()
        converted.append(str(output.relative_to(ROOT / "Godot4")))

    if MANIFEST.exists():
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        manifest["deferred_meshopt"] = []
        manifest["converted_meshopt"] = converted
        MANIFEST.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Converted {len(converted)} GLB asset(s) for Godot 4.3.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
