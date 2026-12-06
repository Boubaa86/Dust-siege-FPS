#pragma once
#include <algorithm>
#include <cmath>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <utility>
#include <vector>
#include <nlohmann/json.hpp>

namespace warworld {
using Json = nlohmann::json;

struct Vec3 {
    double x{0}, y{0}, z{0};
    static Vec3 from_json(const Json& value, const Vec3& fallback = {}) {
        if (!value.is_array() || value.size() != 3) return fallback;
        for (const auto& n : value) if (!n.is_number()) return fallback;
        return {value[0].get<double>(), value[1].get<double>(), value[2].get<double>()};
    }
    Json to_json() const { return Json::array({x, y, z}); }
};

struct Transform {
    Vec3 position{};
    Vec3 rotation{};
    Vec3 scale{1, 1, 1};
    static Transform from_json(const Json& value) {
        Transform result;
        if (!value.is_object()) return result;
        result.position = Vec3::from_json(value.value("position", Json()), {});
        result.rotation = Vec3::from_json(value.value("rotation", Json()), {});
        result.scale = Vec3::from_json(value.value("scale", Json()), {1, 1, 1});
        return result;
    }
    Json to_json() const {
        return {{"position", position.to_json()}, {"rotation", rotation.to_json()}, {"scale", scale.to_json()}};
    }
};

struct Component {
    std::string type;
    Json properties = Json::object();
};

struct Entity {
    std::string id;
    std::string name{"Entity"};
    std::string parent;
    Transform transform{};
    std::vector<Component> components;
};

struct Scene {
    std::string name{"Main"};
    std::vector<Entity> entities;

    static Scene from_project_scene(const Json& source) {
        if (!source.is_object()) throw std::runtime_error("Scene must be a JSON object");
        Scene result;
        result.name = source.value("name", std::string{"Main"});
        if (source.contains("nodes") && source["nodes"].is_array()) {
            for (const auto& item : source["nodes"]) {
                if (!item.is_object()) throw std::runtime_error("Scene node must be an object");
                Entity entity;
                entity.id = item.value("id", std::string{});
                entity.name = item.value("name", std::string{"Entity"});
                entity.parent = item.contains("parent") && item["parent"].is_string() ? item["parent"].get<std::string>() : std::string{};
                entity.transform = Transform::from_json(item.value("transform", Json::object()));
                if (item.contains("components") && item["components"].is_array()) {
                    for (const auto& c : item["components"]) {
                        if (!c.is_object()) throw std::runtime_error("Component must be an object");
                        Component component;
                        component.type = c.value("type", std::string{});
                        component.properties = c.value("properties", Json::object());
                        entity.components.push_back(std::move(component));
                    }
                }
                result.entities.push_back(std::move(entity));
            }
        } else if (source.contains("objects") && source["objects"].is_array()) {
            std::size_t index = 0;
            for (const auto& item : source["objects"]) {
                if (!item.is_object()) throw std::runtime_error("Legacy scene object must be an object");
                Entity entity;
                entity.id = item.value("id", "legacy-" + std::to_string(++index));
                entity.name = item.value("name", std::string{"Entity"});
                entity.transform = Transform::from_json(item);
                Component visual;
                visual.type = item.value("type", std::string{"unknown"});
                visual.properties = Json::object();
                if (item.contains("sourceFile")) visual.properties["sourceFile"] = item["sourceFile"];
                entity.components.push_back(std::move(visual));
                result.entities.push_back(std::move(entity));
            }
        } else {
            throw std::runtime_error("Scene requires either a nodes array or a legacy objects array");
        }
        result.validate();
        return result;
    }

    void validate() const {
        std::unordered_map<std::string, const Entity*> by_id;
        for (const auto& entity : entities) {
            if (entity.id.empty()) throw std::runtime_error("Every entity needs a non-empty id");
            if (!by_id.emplace(entity.id, &entity).second)
                throw std::runtime_error("Duplicate entity id: " + entity.id);
            if (entity.name.empty()) throw std::runtime_error("Entity name cannot be empty: " + entity.id);
            const auto finite = [](const Vec3& v) {
                return std::isfinite(v.x) && std::isfinite(v.y) && std::isfinite(v.z);
            };
            if (!finite(entity.transform.position) || !finite(entity.transform.rotation) || !finite(entity.transform.scale))
                throw std::runtime_error("Non-finite transform on entity: " + entity.id);
        }
        for (const auto& entity : entities) {
            if (!entity.parent.empty() && by_id.find(entity.parent) == by_id.end())
                throw std::runtime_error("Missing parent '" + entity.parent + "' for entity: " + entity.id);
        }
        for (const auto& entity : entities) {
            std::set<std::string> visited;
            const Entity* current = &entity;
            while (current && !current->parent.empty()) {
                if (!visited.insert(current->id).second)
                    throw std::runtime_error("Parent cycle detected at entity: " + current->id);
                const auto it = by_id.find(current->parent);
                current = it == by_id.end() ? nullptr : it->second;
            }
        }
    }

    Json to_json() const {
        Json nodes = Json::array();
        for (const auto& entity : entities) {
            Json components = Json::array();
            for (const auto& component : entity.components)
                components.push_back({{"type", component.type}, {"properties", component.properties}});
            nodes.push_back({
                {"id", entity.id}, {"name", entity.name},
                {"parent", entity.parent.empty() ? Json(nullptr) : Json(entity.parent)},
                {"transform", entity.transform.to_json()}, {"components", std::move(components)}
            });
        }
        return {{"name", name}, {"nodes", std::move(nodes)}};
    }
};
} // namespace warworld
