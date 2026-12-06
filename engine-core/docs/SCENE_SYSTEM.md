# Scene system — milestone 0.3

## Data model
- Every entity has a stable string identifier, a name, an optional parent, a transform and zero or more typed components.
- Components store a type name and a JSON properties object. This lets editor tooling add new component types without changing the scene container.
- Parent references form a directed acyclic graph. Missing parents, duplicate identifiers and cycles are rejected during validation.
- Transform vectors are finite numeric triples. Rotation values are radians in the native core.

## Compatibility
The native scene loader accepts the current editor scene shape (`objects[]`) and the new hierarchical shape (`nodes[]`). Legacy objects are converted to entities with one visual component; no old project file needs to be discarded.

## Next implementation slices
1. Add entity creation/removal and reparent operations with transactional validation.
2. Add component registry and typed built-in components (camera, mesh renderer, light).
3. Add prefab instances and deterministic scene diffs.
4. Connect editor hierarchy and inspector to the same scene contract.
