#include <cassert>
#include "warworld/physics.hpp"

int main() {
    warworld::CollisionWorld world;
    world.add_box("wall", {{4,-1,-1}, {5,2,2}});
    world.add_box("crate", {{2,0,-1}, {3,1,1}});
    world.add_box("floor", {{-10,-2,-10}, {10,-1,10}});

    const auto overlaps = world.overlap_box({{2.5,0.2,-0.5}, {4.5,1.5,1.5}});
    assert(overlaps.size() == 2);
    assert(overlaps[0] == "crate" && overlaps[1] == "wall");

    warworld::RaycastHit hit;
    const bool found = world.raycast({{0,0,0}, {1,0,0}}, 20, hit);
    assert(found);
    assert(hit.collider_id == "crate");
    assert(std::abs(hit.distance - 2.0) < 1e-8);
    assert(std::abs(hit.point.x - 2.0) < 1e-8);
    assert(hit.normal.x == -1);

    world.update_box("crate", {{6,0,-1}, {7,1,1}});
    assert(world.raycast({{0,0,0}, {1,0,0}}, 20, hit));
    assert(hit.collider_id == "wall");

    world.remove("wall");
    assert(world.size() == 2);
    bool invalid_box_rejected = false;
    try { world.add_box("bad", {{2,0,0}, {1,1,1}}); }
    catch (const std::runtime_error&) { invalid_box_rejected = true; }
    assert(invalid_box_rejected);
    return 0;
}
