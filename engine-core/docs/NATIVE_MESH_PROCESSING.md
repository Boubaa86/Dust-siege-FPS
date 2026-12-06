# Native Mesh Processing v0

## Implemented
- Validate complete XYZ vertex buffers, triangle index buffers, finite positions and index bounds.
- Compute axis-aligned bounds and count degenerate triangles.
- Generate area-weighted vertex normals, skipping degenerate faces and providing a stable fallback normal for isolated vertices.
- Produce deterministic preview LODs by sampling triangles evenly within each source primitive. Primitive material indices and ranges are preserved.

## Deliberate limitations
- The preview LOD sampler is triangle thinning, not quadric-error simplification, meshlet generation, cache optimization or topology-preserving decimation.
- Source vertex buffers and UVs are retained. The algorithm does not weld vertices or rebuild topology.
- No GPU mesh streaming, Nanite-like virtualized geometry or occlusion culling is implemented by this module.

## Tests
The `titan-mesh-processing-tests` target covers bounds, normals, LOD output, material preservation, invalid ratios, non-finite positions, out-of-range indices and degenerate triangles.
