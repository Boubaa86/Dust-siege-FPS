# TITAN ENGINE — Native Core

Independent C++20 engine foundation. The historical `warworld` C++ namespace and executable names are retained temporarily for backward compatibility while the Titan migration proceeds. It does not embed or require Godot, Unity or Unreal.

## Implemented milestones
- Project core: .wproj parsing and validation.
- Scene graph and editing API: entities, stable IDs, transforms, hierarchy, components, safe reparent/removal.
- Prefabs: versioned .wprefab format, graph validation, serialization and transactional instantiation.
- Asset database/scanner: stable IDs, metadata, fingerprints, dependency validation and recursive project scanning.
- Transform/camera math: vectors, matrices, transforms, look-at and perspective projection.
- CPU rasterizer: deterministic reference triangle rasterization, color/depth interpolation and PPM output.
- Collision queries: AABB overlap and nearest-hit raycasts.
- Render data v0: validated indexed mesh data, PBR material parameters, directional/point light data and draw packets.
- Vulkan device v0: optional Vulkan 1.1 instance, physical/logical device selection, graphics queue and command pool.
- Titan Infinity catalog: exactly 1,000 feature records across 50 categories, with IDs, priorities, difficulty, dependencies, tests, documentation paths and honest backlog statuses.
- Titan asset metadata contract v0: validated source identity, SHA-256, license/provenance, mesh statistics, UV/material/texture references, skeleton/animation metadata, LODs and collider artifact references.
- Native rigid body world v0: deterministic fixed-substep sphere dynamics, gravity, force accumulation, static bodies, sphere-sphere impulse resolution, ground contact, restitution and basic horizontal damping. This is a small sphere/ground solver, not a general-purpose production physics engine.\n- Native mesh processing v0: finite/bounds/index validation, area-weighted vertex-normal generation and deterministic triangle-sampled preview LODs that preserve primitive/material ranges. The LOD sampler is a preview fallback, not a topology-aware production simplifier.\n- Titan GLB importer v0: parses GLB 2.0 chunks and JSON, extracts indexed/non-indexed triangle positions, normals and TEXCOORD_0 where present, and validates accessor bounds and material references.
- Titan Asset Workbench v0: searchable in-memory asset library, character preset validation, geometry-only Realism Lab metrics, redistribution-license gate for Marketplace drafts, and provider-neutral AI generation artifact contract.

## Editor prototype additions\n- Scene undo/redo history with a 30-state cap, keyboard shortcuts (Ctrl/Cmd+Z and Ctrl/Cmd+Y) and local autosave snapshots. Imported object snapshots are session-memory only; the autosaved JSON scene does not embed GLB binaries.\n- The browser viewport remains Three.js/WebGL. The optional native Vulkan code is device bootstrap only, not a complete Vulkan renderer.\n\n## Build
Requires CMake 3.20+, a C++20 compiler and nlohmann-json 3.11+. Vulkan support is optional and is enabled automatically when the Vulkan SDK/development package is found.

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release -DBUILD_TESTING=ON
cmake --build build --config Release
ctest --test-dir build --output-on-failure
./build/warworld-engine --inspect path/to/MyGame.wproj
./build/warworld-engine --validate path/to/MyGame.wproj
./build/warworld-engine --scan-assets path/to/MyGame .engine-cache/assets.json
```

On Windows, the executable is normally in build/Release/warworld-engine.exe.

## TITAN ENGINE — current technical status
The Vulkan layer currently initializes a GPU device and graphics command pool. It is **not yet a frame renderer**. There is no swapchain, shader pipeline, GPU mesh upload, material rendering, lighting/shadows, editor viewport, full rigid-body simulation, animation runtime, audio engine, scripting VM or native game packaging yet. These remain explicit roadmap milestones.

The browser editor uses Three.js GLTFLoader from a CDN for its live preview; the native C++ importer is an independent early parser. The browser workbench stores its library, character presets and marketplace drafts locally. AI generation has no provider configured, and Marketplace has no public backend or payments. The Realism Lab currently assesses geometry only, not visual photorealism.

The CPU rasterizer is a reference implementation, not a real-time GPU renderer. Collision queries are not a full rigid-body simulator. The asset scanner indexes files but does not yet decode/convert their contents; the new GLB importer is a separate first parser milestone and does not yet cover every glTF extension or full scene/skin/animation/texture decoding.

See `catalog/INFINITY_FEATURES_1000.json`, `docs/INFINITY_EXPANSION_ARCHITECTURE.md`, `docs/VULKAN_BACKEND.md` and `ROADMAP.md` for the expansion plan and next implementation steps. A milestone is marked complete only after CI builds and tests it.
