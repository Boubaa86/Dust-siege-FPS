# WARWORLD ENGINE STUDIO — Native Engine Core

Independent C++20 engine foundation. It does not embed or require another game engine.

## Implemented milestones
- **Project Core v1:** `.wproj` version 1 project reader and format checks.
- **Scene Graph v1:** native entities, stable IDs, transforms, hierarchy, typed JSON components and validation.
- **Scene Editing API v1:** create, reparent, add component and safe/cascade removal.
- **Component Metadata v1:** built-in component descriptors and defaults.
- **Prefab System v1:** versioned `.wprefab` format, validated local hierarchy, round-trip serialization and transactional instantiation with unique instance IDs.
- **Asset Database v1:** stable asset IDs, paths, types, content hashes, import settings and dependency graph validation; atomic upserts and safe removal.

## Build
Requires CMake 3.20+, a C++20 compiler and nlohmann-json 3.11+ (for example via vcpkg on Windows).

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
ctest --test-dir build --output-on-failure
./build/warworld-engine --inspect path/to/MyGame.wproj
./build/warworld-engine --validate path/to/MyGame.wproj
```

On Windows, run the executable from `build/Release/warworld-engine.exe`.

## Data formats
- Prefabs: `docs/PREFABS.md`, `formats/prefab-v1.schema.json`.
- Asset database: `docs/ASSET_DATABASE.md`, `formats/assets-v1.schema.json`.

Asset records are metadata only; this milestone does not scan files or decode/import models, textures or audio.

## Not implemented yet
Rendering, GPU resource management, material/shader compilation, physics simulation, audio playback, animation evaluation, scripting execution, live prefab overrides, filesystem asset scanning/importers, content cache/hot reload, visual editor hierarchy/gizmos/undo-redo and native Android/Windows game packaging are still future milestones. APK/EXE compilation is not yet available.
