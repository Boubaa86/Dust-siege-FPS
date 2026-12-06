# CPU reference rasterizer

The first renderer milestone is a small, deterministic CPU reference rasterizer for tests and headless previews.

Current capabilities:
- Fixed-size color and depth buffers.
- NDC triangle rasterization with viewport mapping and bounding-box clipping.
- Barycentric interpolation of vertex color and depth.
- Depth test (smaller NDC z is nearer).
- Binary PPM output for test captures.

Limitations:
- Vertices must already be in normalized device coordinates.
- No model/view/projection matrices, clipping planes, perspective-correct interpolation, materials, textures, lighting, shadows, mesh loading or GPU acceleration.
- This is not the final real-time renderer and is not suitable for full 3D game performance.

The next renderer stages are transform/camera math, homogeneous clipping, indexed meshes, materials, then a native GPU backend (Vulkan on supported platforms, with a deliberate Android/Windows device matrix).
