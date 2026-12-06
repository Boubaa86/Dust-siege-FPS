# Native Rigid Body World v0

## Implemented
- Deterministic sub-stepping with configurable gravity and a ground plane.
- Dynamic and static spherical rigid bodies.
- Accumulated force application to dynamic bodies.
- Sphere-sphere positional correction and normal impulse response.
- Ground contact, restitution, and basic horizontal friction damping.
- Input validation for body properties, forces, settings and step durations.

## Deliberate limitations
- Sphere colliders and one horizontal ground plane only.
- No oriented boxes, convex hulls, broadphase acceleration structure, joints, constraints, CCD, soft bodies, vehicles, ragdolls, fluids or destruction.
- Collision solving is a compact educational foundation, not a replacement for a mature physics SDK.
- The browser Physics Lab remains a separate visual prototype and is not yet bound to this native C++ world.

## Tests
The `titan-physics-world-tests` target checks gravity, ground settling, sphere collisions, static bodies and invalid inputs.
