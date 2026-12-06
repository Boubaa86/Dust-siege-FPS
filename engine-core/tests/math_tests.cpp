#include <cassert>
#include <cmath>
#include "warworld/math.hpp"

static bool near(double a, double b, double epsilon = 1e-8) {
    return std::abs(a - b) <= epsilon;
}

int main() {
    const auto identity = warworld::Mat4::identity();
    const auto point = identity.transform_point({2, -3, 4});
    assert(near(point.x, 2) && near(point.y, -3) && near(point.z, 4));

    const auto moved = warworld::Mat4::translation({5, 0, -2}).transform_point({1, 2, 3});
    assert(near(moved.x, 6) && near(moved.y, 2) && near(moved.z, 1));

    const auto scaled = warworld::Mat4::scaling({2, 3, 4}).transform_point({1, 1, 1});
    assert(near(scaled.x, 2) && near(scaled.y, 3) && near(scaled.z, 4));

    const auto camera = warworld::Mat4::look_at({0,0,5}, {0,0,0}, {0,1,0});
    const auto origin_in_view = camera.transform_point({0,0,0});
    assert(near(origin_in_view.x, 0) && near(origin_in_view.y, 0) && near(origin_in_view.z, -5));

    const auto projection = warworld::Mat4::perspective(60, 16.0/9.0, 0.1, 100.0);
    const auto clip = projection.transform({0,0,-1,1});
    assert(clip.w > 0 && std::isfinite(clip.z / clip.w));

    warworld::Transform transform;
    transform.position = {3, 0, 0};
    transform.scale = {2, 2, 2};
    const auto world = warworld::compose_transform(transform).transform_point({1,0,0});
    assert(near(world.x, 5));

    bool invalid_projection_rejected = false;
    try { (void)warworld::Mat4::perspective(60, 1, 10, 1); }
    catch (const std::runtime_error&) { invalid_projection_rejected = true; }
    assert(invalid_projection_rejected);
    return 0;
}
