#pragma once
#include <algorithm>
#include <cmath>
#include <limits>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>
#include "warworld/scene.hpp"
#include "warworld/math.hpp"

namespace warworld {

struct Aabb {
    Vec3 minimum{};
    Vec3 maximum{};

    void validate() const {
        const auto finite = [](const Vec3& v) {
            return std::isfinite(v.x) && std::isfinite(v.y) && std::isfinite(v.z);
        };
        if (!finite(minimum) || !finite(maximum) ||
            minimum.x > maximum.x || minimum.y > maximum.y || minimum.z > maximum.z)
            throw std::runtime_error("Invalid axis-aligned bounding box");
    }

    bool overlaps(const Aabb& other) const {
        return minimum.x <= other.maximum.x && maximum.x >= other.minimum.x &&
               minimum.y <= other.maximum.y && maximum.y >= other.minimum.y &&
               minimum.z <= other.maximum.z && maximum.z >= other.minimum.z;
    }
};

struct Ray {
    Vec3 origin{};
    Vec3 direction{0, 0, -1};
};

struct RaycastHit {
    std::string collider_id;
    double distance{0};
    Vec3 point{};
    Vec3 normal{};
};

class CollisionWorld {
    std::unordered_map<std::string, Aabb> boxes_;

    static bool intersect(const Ray& ray, const Aabb& box, double max_distance,
                          double& distance, Vec3& normal) {
        double t_min = 0.0;
        double t_max = max_distance;
        Vec3 hit_normal{};
        const double origins[3] = {ray.origin.x, ray.origin.y, ray.origin.z};
        const double directions[3] = {ray.direction.x, ray.direction.y, ray.direction.z};
        const double mins[3] = {box.minimum.x, box.minimum.y, box.minimum.z};
        const double maxs[3] = {box.maximum.x, box.maximum.y, box.maximum.z};

        for (int axis = 0; axis < 3; ++axis) {
            if (std::abs(directions[axis]) < 1e-12) {
                if (origins[axis] < mins[axis] || origins[axis] > maxs[axis]) return false;
                continue;
            }
            double near_t = (mins[axis] - origins[axis]) / directions[axis];
            double far_t = (maxs[axis] - origins[axis]) / directions[axis];
            double sign = -1.0;
            if (near_t > far_t) {
                std::swap(near_t, far_t);
                sign = 1.0;
            }
            if (near_t > t_min) {
                t_min = near_t;
                hit_normal = {};
                if (axis == 0) hit_normal.x = sign;
                if (axis == 1) hit_normal.y = sign;
                if (axis == 2) hit_normal.z = sign;
            }
            t_max = std::min(t_max, far_t);
            if (t_min > t_max) return false;
        }
        if (t_max < 0.0 || t_min > max_distance) return false;
        distance = t_min;
        normal = hit_normal;
        return true;
    }

public:
    void add_box(const std::string& id, const Aabb& bounds) {
        if (id.empty()) throw std::runtime_error("Collider ID is required");
        bounds.validate();
        if (!boxes_.emplace(id, bounds).second)
            throw std::runtime_error("Collider already exists: " + id);
    }

    void update_box(const std::string& id, const Aabb& bounds) {
        bounds.validate();
        auto it = boxes_.find(id);
        if (it == boxes_.end()) throw std::runtime_error("Collider not found: " + id);
        it->second = bounds;
    }

    void remove(const std::string& id) {
        if (boxes_.erase(id) == 0) throw std::runtime_error("Collider not found: " + id);
    }

    std::vector<std::string> overlap_box(const Aabb& query) const {
        query.validate();
        std::vector<std::string> hits;
        for (const auto& [id, bounds] : boxes_)
            if (query.overlaps(bounds)) hits.push_back(id);
        std::sort(hits.begin(), hits.end());
        return hits;
    }

    bool raycast(const Ray& input_ray, double max_distance, RaycastHit& hit) const {
        if (!(max_distance >= 0.0) || !std::isfinite(max_distance))
            throw std::runtime_error("Raycast distance must be finite and non-negative");
        const Ray ray{input_ray.origin, normalize(input_ray.direction)};
        double closest = max_distance;
        bool found = false;
        for (const auto& [id, bounds] : boxes_) {
            double distance = 0.0;
            Vec3 normal{};
            if (intersect(ray, bounds, closest, distance, normal) && (!found || distance < closest)) {
                closest = distance;
                hit = {id, distance,
                       {ray.origin.x + ray.direction.x * distance,
                        ray.origin.y + ray.direction.y * distance,
                        ray.origin.z + ray.direction.z * distance},
                       normal};
                found = true;
            }
        }
        return found;
    }

    std::size_t size() const { return boxes_.size(); }
};

} // namespace warworld
