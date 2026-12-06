# TITAN ENGINE INFINITY — Expansion Architecture

## Current verified baseline
The native codebase contains a C++20 core, project inspection/validation, scene graph, prefabs, asset scanning, math, CPU reference rasterizer, collision queries, validated render data and optional Vulkan device bootstrap. The audited CI run passed. The Vulkan bootstrap is not a frame renderer; the asset scanner does not decode 3D files. These limitations remain explicit.

## Feature catalog
The machine-readable backlog contains exactly 1,000 unique work items: 50 categories × 20 entries. Every item has a stable ID, category, name, description, utility, module, priority, difficulty, dependencies, status, test acceptance and documentation path. All begin as À planifier. A roadmap entry is not an implemented feature.

## Asset library contract
- glTF 2.0 / GLB is the first native interchange target. OBJ is a static-mesh fallback. FBX, USD and STL require format-specific adapters, licensing/dependency review and fixtures before support is claimed.
- Keep source assets immutable. Store derived imports in a cache keyed by source content hash, importer version and import settings.
- Asset metadata: UUID, source path/URI, format, hash, license/provenance, geometry counts, bounds, UV sets, material slots, texture references, skeleton, animations, LODs, collider metadata and target compatibility.
- Validate actual geometry and texture payloads before showing an asset as imported. A 360-degree viewer requires a working renderer and a successfully parsed mesh; otherwise show a truthful unavailable state.
- Never distribute marketplace assets without a compatible license and provenance record.

## Character, vehicle and environment assets
Use modular GLB assets with documented skeletons, material slots, attachment sockets, LOD groups, collision proxies and animation metadata. Character creator presets are data configurations, not fabricated finished character models. Vehicle assemblies must preserve separate moving parts and collision shapes. Environment kits must expose snap dimensions, pivots, collision metadata and streaming bounds.

## Titan AI 3D Generator
Implement provider adapters with explicit provider/model/version, job lifecycle, cancellation, usage limits and artifact provenance. A result is accepted only if it is a real downloadable mesh file, passes import validation and opens in the renderer. Local generation is unavailable until an actual model runtime and hardware profile are packaged and tested.

## Titan Realism Lab and Quality Score
Report geometry, topology, UV, texture resolution/memory, PBR slot completeness, skeleton, animation, LOD, collider, file-size and platform-compatibility metrics separately. Missing evidence is Not assessed. Recommendations are non-destructive; preview and apply are separate, with rollback to the original asset.

## Import pipeline milestones
1. Stable asset registry and metadata schema with unit tests.
2. GLB/glTF parser and checked-in fixture; validate mesh, indices, materials, UVs and external references.
3. Native Vulkan surface, swapchain, frame loop, shader pipeline and real indexed-mesh viewport.
4. GPU texture upload and PBR preview; only then enable true 360° preview.
5. OBJ, FBX, USD and STL adapters after dependency/license review.
6. LOD/collider generation, quality reports and batch processing.
7. Character, vehicle and environment creators on top of validated primitives.
8. AI provider integration, Realism Lab and marketplace after artifact and license gates.
9. Warworld migration from a read-only inventory into a copied project; preserve original and run regression tests.
10. Verified Android and Windows packages with platform-specific quality profiles.

## Warworld migration safety
Inventory scenes, scripts, textures, models, animations, audio, input bindings, network endpoints and build settings. Import a copy, generate a compatibility report, and never rewrite the source project in place. Regression-test existing gameplay after each conversion batch.

## Definition of done
Source implementation + documented API/data ownership + unit and integration tests + passing CI + sample project/asset + compatibility check + accurate UI status. A schema, mockup, button, external link or placeholder model is not completion.


## First implemented workbench milestone (v0)
- Native GLB parser: GLB v2 container/chunk validation, embedded BIN parsing, mesh POSITION extraction, optional NORMAL and TEXCOORD_0 extraction, indexed and non-indexed triangle lists, material index validation, accessor bounds checks. Unsupported: sparse accessors, external buffers, non-triangle modes, compressed extensions, full node transforms, skinning/animation payload decoding and texture transcoding.
- Asset library: local asset records with SHA-256, format, license, provenance, source path, basic statistics and searchable tags. Browser persistence is local to the current device; no cloud sync yet.
- Character Creator: validated modular preset referencing a body asset and unique attachment slots; browser preview can assemble the selected GLB source files for the current session. It is not yet a rigging/skin-weight retargeting system.
- Titan AI 3D Generator: provider-neutral request schema and artifact acceptance gate. The browser currently exports a generation request JSON; no generation provider or API credential is configured, so it does not claim to generate a mesh yet.
- Marketplace: local draft listings with redistribution-license allowlist and matching license/provenance checks. Public publishing, seller accounts, payments, moderation and download hosting are not implemented.
- Realism Lab: actual geometry statistics from loaded Three.js meshes (vertices, triangles, degenerate triangles, UV presence, material count and bounds). It does not yet score textures, topology quality beyond degenerates, lighting, animation, GPU cost or subjective photorealism.
