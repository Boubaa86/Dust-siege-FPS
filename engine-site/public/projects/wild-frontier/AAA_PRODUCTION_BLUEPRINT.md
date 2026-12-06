# TITAN: WILD FRONTIER — AAA production blueprint

**Target:** premium third-person open-world adventure for Android and PC.
**Current build:** 0.1.0 playable WebGL prototype. This is not yet an AAA game.
**Production rule:** never call a feature complete until implemented, tested on both target classes and documented.

## Creative direction
A grounded wilderness adventure about discovering and restoring a forgotten frontier. Explore a continuous-feeling region, study wildlife, gather materials, build a homestead, meet isolated communities and uncover the valley's history. No first-person shooter mechanics.

## Quality pillars
1. Believable world: authored landmarks, readable terrain, biome transitions, dense but performant vegetation, weather and day/night affecting wildlife and gameplay.
2. Responsive hero: fully rigged third-person character, locomotion state machine, slopes, steps, jumping, climbing, swimming, interaction and context-aware animation.
3. Living ecology: wildlife perception, needs, herds, flight/curiosity, tracks, schedules and non-lethal interactions.
4. Deep progression: inventory, equipment, crafting, building placement, storage, tools, quests, discoveries and persistent world state.
5. Premium presentation: PBR materials, physically plausible lighting, high-quality shadows, ambient occlusion, reflections where supported, spatial audio, animation polish, particles and cinematic camera.
6. Reliable cross-platform play: scalable quality tiers, touch-first Android UX, keyboard/controller PC UX, accessibility and robust save migration.

## Architecture — independent modules
- core/: boot, lifecycle, event bus, deterministic clock, save versioning and diagnostics.
- render/: renderer adapter, materials, lighting, post-processing and quality profiles.
- world/: world coordinates, terrain chunks, biome data, streaming, landmarks and navigation.
- character/: input abstraction, camera rig, locomotion, animation graph and interaction.
- ecology/: animal brains, perception, needs, schedules, herds and spawning.
- gameplay/: inventory, resources, crafting, building, quests and progression.
- audio/: ambience zones, footsteps, wildlife, weather and spatial mixing.
- platform/: Android touch/controller layouts, PC keyboard/controller, safe areas and device profiles.
- tools/: asset validation, scene validation, performance capture and content manifests.
Modules communicate through typed events/interfaces. Gameplay must not depend on renderer internals. Keep WARWORLD files and Titan editor modules untouched.

## Production gates
### Gate 0 — Prototype hardening
- Fix terrain/player grounding and add collision for rocks, trees, water boundaries and shelter.
- Add camera obstruction handling, stable touch controls, pause/settings and save versioning.
- Add deterministic resource identifiers so saves survive content changes.
- Add automated smoke checks for boot, movement, harvesting, crafting and save/load.

### Gate 1 — Vertical slice
One polished valley region with final-quality hero character, one complete wildlife species, one authored landmark, one quest chain, inventory, crafting and build placement. Final audio, lighting, UI and performance budgets must be represented before expanding the map.

### Gate 2 — World production
Chunked terrain streaming, biome authoring, procedural placement constrained by authored art direction, navigation, wildlife schedules, weather, seasonal dressing and landmark pipeline. No infinite empty terrain: every zone needs authored points of interest.

### Gate 3 — Content and progression
Story chapters, NPCs, dialogue, quests, crafting trees, tools, building sets, discoveries, accessibility, localization and persistent world simulation.

### Gate 4 — Platform production
Android native packaging and device testing; PC packaging and controller support; graphics presets; input remapping; cloud-save option; crash reporting and patch pipeline.

### Gate 5 — Release candidate
Performance profiling, memory budgets, thermal tests, save migration tests, security review, accessibility review, QA matrix, content completeness and store compliance.

## Performance targets (budgets, not current measurements)
| Profile | Target |
|---|---|
| Android low | 30 FPS target, dynamic resolution, reduced shadows/foliage, capped effects |
| Android high | 45–60 FPS target on qualified devices, scalable foliage and shadows |
| PC recommended | 60 FPS target at 1080p high preset |
| PC cinematic | Optional higher-quality lighting, shadows, reflections and foliage |
| Loading | Stream world chunks asynchronously; avoid long main-thread stalls |
Measure on real hardware. Never claim these targets are achieved without captured profiling results.

## Asset pipeline requirements
- Hero character: clean topology, UVs, PBR maps, LODs, skeleton, retargetable locomotion and facial/hand interaction support.
- Wildlife: species-specific rigs, locomotion/idle/eating/fleeing clips, LODs and collision proxies.
- Environment: modular kits, trim sheets, tiling materials, decals, foliage variants, collision proxies and impostors/billboards where appropriate.
- Every asset records source, license, scale, pivot, texture dimensions, polygon budgets, LODs and mobile suitability.
- Prefer GLB/glTF for the current web prototype; keep import adapters ready for native engine formats later.

## Definition of AAA
AAA is a production standard, not a visual filter or a prompt. It requires a coherent vertical slice, authored content, original/cleared assets, robust systems, extensive QA and platform performance. The current 0.1.0 build is the foundation only; do not describe it as AAA-complete.