# Native engine roadmap

- [x] **Project Core v1** — .wproj parsing and version checks.
- [x] **Scene Graph v1** — entities, IDs, transforms, hierarchy, typed components and validation.
- [x] **Scene Editing API v1** — create, reparent, add component and safe/cascade removal.
- [x] **Component Metadata v1** — built-in component descriptors and defaults.
- [x] **Prefab System v1** — versioned .wprefab format, graph validation, serialization, deterministic instance IDs and transactional instantiation.
- [ ] **Asset Pipeline** — asset IDs, import metadata, dependency graph, content hashing and cache invalidation.
- [ ] **Renderer** — proprietary render pipeline and material system over low-level graphics APIs; no third-party game engine.
- [ ] **Physics** — collision queries, rigid bodies, constraints and character controller.
- [ ] **Animation** — skeletons, clips, blend trees and animation state machine.
- [ ] **Scripting** — documented engine API, sandboxed runtime and visual graph editor.
- [ ] **Editor UX** — real hierarchy tree, inspector, transform gizmos, undo/redo and autosave.
- [ ] **Build pipeline** — Windows packaging, then Android APK via Android NDK/Gradle; reproducible builds and device testing.

A milestone is complete only after a reproducible build and a test. Until then, UI labels must say “planned” or “in development”.
