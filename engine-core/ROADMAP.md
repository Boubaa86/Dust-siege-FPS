# Native engine roadmap

1. **Project Core** — .wproj parsing, schema validation, asset registry, stable UUIDs, migrations.
2. **Scene System** — entity/component graph, transforms, hierarchy, prefab serialization.
3. **Renderer** — own render pipeline and material system over low-level graphics APIs; no third-party game engine.
4. **Physics** — collision queries, rigid bodies, constraints, character controller.
5. **Animation** — skeletons, clips, blend trees, animation state machine.
6. **Scripting** — documented engine API, sandboxed runtime and visual graph editor.
7. **Editor UX** — asset browser, scene hierarchy, inspector, gizmos, undo/redo, autosave.
8. **Build pipeline** — Windows packaging, then Android APK via Android NDK/Gradle; reproducible builds and device testing.

A milestone is complete only after a reproducible build and a test. Until then, UI labels must say “planned” or “in development”.
