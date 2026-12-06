# Transform and camera math

The native math layer uses row-major matrix storage with column-vector multiplication and right-handed camera space.

Included:
- Vector dot, cross, length and normalization.
- 4×4 identity, translation, scale and axis rotations.
- Transform composition in T · Rz · Ry · Rx · S order (rotation values are degrees).
- Right-handed look-at view matrix.
- Perspective projection with OpenGL-style normalized depth range.
- Homogeneous point transformation and matrix multiplication.

This is the math foundation for the next renderer stages. The current CPU rasterizer still accepts vertices already in normalized device coordinates; matrix-to-raster integration and clipping are not yet implemented.
