# Collision queries v0

The first physics milestone is a deterministic CPU collision-query layer built around axis-aligned bounding boxes (AABBs).

Included:
- Validated collider registration, update and removal.
- AABB-vs-AABB overlap queries.
- Normalized raycasts with nearest-hit selection, hit point, distance and face normal.
- Stable sorted IDs for overlap query results.

Not included:
- Rigid-body integration, gravity, friction, restitution, continuous collision detection, capsule/sphere/mesh colliders, broadphase acceleration structures or character controllers.
- This is a query foundation, not a complete physics simulation.
