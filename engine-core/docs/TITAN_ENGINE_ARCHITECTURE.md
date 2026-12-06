# TITAN ENGINE — Architecture & Delivery Plan

## Mission and compatibility rules

TITAN ENGINE is an independent C++20 engine and editor. It must not embed, launch, or require Godot, Unity, or Unreal. The existing Warworld game remains a normal importable project and is not merged into engine runtime code.

The current repository is a shared Warworld game repository. Work is isolated on branch `warworld-engine-studio` under `engine-core/`, `engine-site/`, and `engine-android/`. The Titan rebrand is being applied without moving or deleting existing game files. Historical C++ namespace, executable, and `.wproj` format identifiers remain compatible until versioned migration tools and tests exist.

## Audit snapshot

### Existing foundation in source

- C++20 native core, CMake build, CLI validation and project inspection.
- Versioned project and scene data, entity hierarchy, component metadata and editing operations.
- Prefab serialization, graph validation and transactional instantiation.
- Asset database and recursive file scanner with stable identifiers and fingerprints.
- Transform/camera math and a CPU reference triangle rasterizer.
- Collision queries (AABB and raycast), not a full simulation.
- Validated mesh/material/light/draw-packet data structures.
- Optional Vulkan 1.1 instance/device/graphics queue/command-pool bootstrap.
- Web editor prototype and Android WebView companion.

### Confirmed limitations

- The web editor currently imports Three.js from a CDN. It is a useful editor prototype, not yet the native Titan viewport or an offline native renderer.
- Vulkan bootstrap does not create a surface, swapchain, frame loop, shader pipeline or GPU scene renderer.
- Asset scanning does not decode or convert model, image or audio files.
- There is no complete rigid-body simulation, animation runtime, audio engine, scripting VM, AI framework, multiplayer runtime, terrain streaming system or native game packager.
- Android app is a WebView companion and is not a native offline 3D editor.
- Current native CMake targets and C++ namespace retain legacy `warworld` names to avoid breaking scripts and consumers during the transition.

## Target architecture

Use small libraries with explicit ownership and dependency direction:

```
TitanEditor (desktop UI + mobile companion)
        |
TitanRuntime / TitanBuild
        |
TitanCore ---- TitanAssets ---- TitanScene
        |             |              |
TitanPlatform     TitanRenderer   TitanAnimation
        |             |              |
   SDL platform   Vulkan backend  TitanPhysics
        |             |              |
        +--------- TitanAudio -------+
                      |
                TitanScripting
                      |
                TitanNetworking
```

- **TitanCore:** logging, result/error types, IDs, allocator boundaries, job system, module lifecycle and application loop.
- **TitanPlatform:** windows, input, filesystem, timers, controller support and Android surface bridge.
- **TitanScene:** project/scene formats, entities, components, prefabs, serialization and editor transactions.
- **TitanAssets:** asset registry, import jobs, metadata, content-addressed cache, dependency graph and hot reload.
- **TitanRenderer:** render graph, device abstraction, swapchain, frame scheduling, GPU resources, shader/pipeline cache and renderer capabilities.
- **TitanMaterials:** PBR material model, shader graph, texture sets and material compilation.
- **TitanPhysics:** fixed-step simulation, rigid bodies, colliders, joints, character controller and vehicle layer.
- **TitanAnimation:** skeletons, skinning, clips, blend graphs, state machines, IK and retargeting.
- **TitanAudio:** spatial mixer, streaming, attenuation, occlusion and effects.
- **TitanAI:** navigation, perception, behavior trees and utility/state-based decision systems.
- **TitanScripting:** versioned API, sandbox, debugger and optional visual graph.
- **TitanNetworking:** transport abstraction, replication, prediction, interpolation, sessions and authority model.
- **TitanTerrain:** tiled terrain, procedural generation, vegetation, streaming and world partition.
- **TitanEditor:** dockable panels, scene viewport, hierarchy, inspector, gizmos, undo/redo, asset browser and profiling.
- **TitanBuild:** deterministic packaging, platform SDK checks, signing integration and artifact verification.
- **TitanMobile:** touch-first editor companion and runtime profiles for constrained devices.
- **TitanCloud / Marketplace:** optional hosted collaboration, catalog and asset distribution; never required for local editing or builds.

## Technology decisions

- **Language/build:** C++20, CMake, Ninja, CTest; keep external dependencies behind narrow adapter interfaces.
- **Graphics:** Vulkan as the primary explicit backend; add a capability-driven OpenGL ES fallback for Android devices without suitable Vulkan support. Do not promise ray tracing on hardware that does not expose it.
- **Window/input:** SDL3 is the leading platform layer candidate because it supports desktop and Android surfaces. Confirm packaging and API availability before adoption.
- **Asset pipeline:** glTF 2.0/GLB first as the native interchange path; OBJ as a simple static-mesh fallback. FBX import only through a separately licensed/maintained importer decision. Preserve source files and import settings.
- **Physics/audio/scripting:** evaluate Jolt, miniaudio and Lua as embeddable libraries, not game engines. Pin versions, audit licenses, and wrap them behind Titan interfaces before integration.
- **Editor UI:** native dockable desktop editor; keep the existing web editor as a companion/prototype until feature parity is real.
- **Project format:** introduce versioned `.titanproject` and `.tscene` formats with explicit migration from `.wproj`; do not silently rewrite old projects.

## Delivery sequence and acceptance gates

### Phase A — stabilize the foundation
1. Establish Titan branding and module boundaries while preserving legacy entry points.
2. Add a deterministic module dependency graph and lifecycle tests.
3. Make CI build every native target and run all CTest tests.
4. Add project backup, schema versioning and migration fixtures.

**Gate:** clean CMake configure/build and all tests passing on Linux; MSVC build in CI before Windows claims.

### Phase B — real native viewport
1. Platform window/surface abstraction.
2. Vulkan swapchain and frame synchronization.
3. Triangle/mesh GPU upload and shader pipeline.
4. Depth testing, camera, indexed draw and resize handling.
5. Native viewport embedded in TitanEditor.

**Gate:** render a checked-in GLB sample to a real window; automated headless GPU smoke test where available; no CDN dependency.

### Phase C — asset and PBR pipeline
1. GLB/glTF parser and validation.
2. Mesh/texture/material upload and cache.
3. PBR metallic-roughness shader, IBL/HDR environment and tone mapping.
4. Directional/point/spot lights, shadow maps and post-process chain.
5. LOD generation and import reports.

**Gate:** import a real GLB, preserve material maps, render it, save/reopen the project and compare deterministic import metadata.

### Phase D — authoring tools
Model editing, UV/material graph, terrain, prefab browser, scene hierarchy, inspector, gizmos, undo/redo, autosave and asset browser. Tools must operate on actual scene/asset data.

### Phase E — runtime systems
Physics, animation, audio, particles, AI, scripting and networking. Each system ships behind a documented interface and its own tests/sample project.

### Phase F — production pipeline
Windows runtime packaging, Android NDK packaging, mobile quality tiers, profiling, crash recovery, security review, docs, sample projects and signed artifact verification.

## Mobile performance profiles

- **A53 / entry mobile:** forward renderer, conservative shadow count/resolution, baked or simplified indirect lighting, ASTC/ETC texture variants where supported, instancing, aggressive LOD, memory budgets and thermal-aware quality scaling.
- **Mid/high mobile:** higher material/lighting quality where capabilities permit.
- **Desktop:** deferred/forward+ options, larger texture budgets and optional ray-tracing path only after capability detection.

The editor must expose quality controls and never silently allocate desktop-sized assets on a mobile device.

## Definition of done

A module is complete only when:
1. source implementation exists;
2. API and data ownership are documented;
3. automated tests cover success and failure cases;
4. CI builds and executes the tests;
5. a sample project demonstrates real behavior;
6. UI status matches the implementation state;
7. project compatibility and migration are verified.

A button, mock preview, metadata type, or external service link alone is not a completed engine feature.
