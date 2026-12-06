# WARWORLD ENGINE STUDIO — Native Engine Core

Independent C++20 engine foundation. It does not embed or require another game engine.

## Implemented milestones
- **Project Core v1:** `.wproj` version 1 project reader and format checks.
- **Scene Graph v1:** native entities, stable IDs, transforms, hierarchy, typed JSON components and validation.
- **Scene Editing API v1:** create, reparent, add component and safe/cascade removal.
- **Component Metadata v1:** built-in component descriptors and defaults.
- **Prefab System v1:** versioned `.wprefab` format, validated local hierarchy, round-trip serialization and transactional instantiation with unique instance IDs.
- **Asset Database v1:** stable asset IDs, paths, types, content fingerprints, import settings and dependency graph validation; atomic upserts and safe removal.
- **Asset Scanner v1:** recursive project file scan, extension-based asset classification, stable path IDs, content fingerprints, generated-folder exclusions and preservation of import settings.
- **Transform/Camera Math v0:** vector operations, transform matrices, Euler composition, right-handed look-at and perspective projection.
- **CPU Rasterizer v0:** deterministic triangle rasterization, barycentric color/depth interpolation, depth testing and PPM image output for headless reference tests.
- **Collision Queries v0:** validated AABB colliders, overlap queries and nearest raycasts with hit normals.
- **Native CLI:** inspect and validate projects, or scan a project folder into a reusable asset database.

## Build
Requires CMake 3.20+, a C++20 compiler and nlohmann-json 3.11+ (for example via vcpkg on Windows).

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
ctest --test-dir build --output-on-failure
./build/warworld-engine --inspect path/to/MyGame.wproj
./build/warworld-engine --validate path/to/MyGame.wproj
./build/warworld-engine --scan-assets path/to/MyGame .engine-cache/assets.json
```

On Windows, run the executable from `build/Release/warworld-engine.exe`.

## Data formats and native subsystems
- Prefabs: `docs/PREFABS.md`, `formats/prefab-v1.schema.json`.
- Asset database: `docs/ASSET_DATABASE.md`, `formats/assets-v1.schema.json`.
- Filesystem scanner: `docs/ASSET_SCANNER.md`.
- CPU renderer reference: `docs/RENDERER.md`.
- Transform/camera math: `docs/MATH.md`.
- Collision queries: `docs/PHYSICS.md`.

Asset fingerprints use FNV-1a 64-bit for local change detection only; they are not cryptographic. The scanner indexes and classifies files but does not yet decode or convert their contents. The CPU rasterizer is a reference implementation, not a real-time GPU renderer. Collision queries are not a full rigid-body simulator.

## Not implemented yet
GPU rendering, homogeneous clipping, indexed meshes, materials, shaders, lighting, shadows, rigid-body simulation, friction, character controllers, audio playback, animation evaluation, scripting execution, live prefab overrides, actual model/texture/audio importers, content cache/hot reload, visual editor hierarchy/gizmos/undo-redo and native Android/Windows game packaging are still future milestones. APK/EXE compilation is not yet available.
