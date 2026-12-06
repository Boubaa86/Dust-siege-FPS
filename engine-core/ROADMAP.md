# Native engine roadmap

- [x] **Project Core v1** — .wproj parsing and version checks.
- [x] **Scene Graph v1** — entities, IDs, transforms, hierarchy, typed components and validation.
- [x] **Scene Editing API v1** — create, reparent, add component and safe/cascade removal.
- [x] **Component Metadata v1** — built-in component descriptors and defaults.
- [x] **Prefab System v1** — versioned .wprefab format, graph validation, serialization, deterministic instance IDs and transactional instantiation.
- [x] **Asset Database v1** — stable asset IDs, metadata, dependency graph validation, atomic upserts and safe removal.
- [x] **Asset Scanner v1** — recursive scan, type classification, stable path IDs, content fingerprints, generated-folder exclusions and CLI entry point.
- [ ] **Asset Importers** — model/texture/audio decoders, import presets, content cache and hot reload.
- [x] **Transform/Camera Math v0** — vector math, matrix transforms, camera view and perspective projection.
- [x] **CPU Rasterizer v0** — reference triangle rasterization, color/depth interpolation, depth testing and PPM output.
- [ ] **GPU Renderer** — homogeneous clipping, indexed meshes, materials, shaders, lighting and native GPU backend.
- [x] **Collision Queries v0** — AABB overlap, validated collider lifecycle and nearest-hit raycasts.
- [ ] **Physics Simulation** — rigid bodies, gravity, friction, continuous collision and character controller.
- [ ] **Animation** — skeletons, clips, blend trees and animation state machine.
- [ ] **Scripting** — documented engine API, sandboxed runtime and visual graph editor.
- [ ] **Editor UX** — real hierarchy tree, inspector, transform gizmos, undo/redo and autosave.
- [ ] **Build pipeline** — Windows packaging, then Android APK via Android NDK/Gradle; reproducible builds and device testing.

A milestone is complete only after a reproducible build and a test. Until then, UI labels must say “planned” or “in development”.
