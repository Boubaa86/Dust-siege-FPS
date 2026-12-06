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
    static Vec3 from_json(const Json& value, const Vec3& fallback) {
        if (!value.is_array() || value.size() != 3) return fallback;
        for (const auto& n : value) if (!n.is_number()) return fallback;
        return {value[0].get<double>(), value[1].get<double>(), value[2].get<double>()};
    }
    static Vec3 from_json(const Json& value) {
        return from_json(value, Vec3{0, 0, 0});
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
        result.position = Vec3::from_json(value.value("position", Json()), Vec3{});
        result.rotation = Vec3::from_json(value.value("rotation", Json()), Vec3{});
        result.scale = Vec3::from_json(value.value("scale", Json()), Vec3{1, 1, 1});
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

    Entity& create_entity(const std::string& id, const std::string& entity_name, const std::string& parent_id = {}) {
        if (id.empty() || entity_name.empty()) throw std::runtime_error("Entity id and name are required");
        if (std::any_of(entities.begin(), entities.end(), [&](const Entity& e) { return e.id == id; }))
            throw std::runtime_error("Duplicate entity id: " + id);
        if (!parent_id.empty() && std::none_of(entities.begin(), entities.end(), [&](const Entity& e) { return e.id == parent_id; }))
            throw std::runtime_error("Cannot create entity: parent does not exist: " + parent_id);
        Entity entity;
        entity.id = id;
        entity.name = entity_name;
        entity.parent = parent_id;
        entities.push_back(std::move(entity));
        return entities.back();
    }

    void reparent(const std::string& entity_id, const std::string& new_parent_id = {}) {
        auto child = std::find_if(entities.begin(), entities.end(), [&](const Entity& e) { return e.id == entity_id; });
        if (child == entities.end()) throw std::runtime_error("Entity not found: " + entity_id);
        if (entity_id == new_parent_id) throw std::runtime_error("An entity cannot parent itself");
        if (!new_parent_id.empty()) {
            auto parent = std::find_if(entities.begin(), entities.end(), [&](const Entity& e) { return e.id == new_parent_id; });
            if (parent == entities.end()) throw std::runtime_error("Parent not found: " + new_parent_id);
            const Entity* current = &(*parent);
            while (current) {
                if (current->id == entity_id) throw std::runtime_error("Reparenting would create a hierarchy cycle");
                if (current->parent.empty()) break;
                auto next = std::find_if(entities.begin(), entities.end(), [&](const Entity& e) { return e.id == current->parent; });
                current = next == entities.end() ? nullptr : &(*next);
            }
        }
        child->parent = new_parent_id;
    }

    void remove_entity(const std::string& entity_id, bool remove_children = false) {
        if (std::none_of(entities.begin(), entities.end(), [&](const Entity& e) { return e.id == entity_id; }))
            throw std::runtime_error("Entity not found: " + entity_id);
        if (!remove_children && std::any_of(entities.begin(), entities.end(), [&](const Entity& e) { return e.parent == entity_id; }))
            throw std::runtime_error("Cannot remove entity while it has children");
        if (!remove_children) {
            entities.erase(std::remove_if(entities.begin(), entities.end(), [&](const Entity& e) { return e.id == entity_id; }), entities.end());
            return;
        }
        std::set<std::string> doomed{entity_id};
        bool changed = true;
        while (changed) {
            changed = false;
            for (const auto& entity : entities) {
                if (!entity.parent.empty() && doomed.count(entity.parent) && !doomed.count(entity.id)) {
                    doomed.insert(entity.id);
                    changed = true;
                }
            }
        }
        entities.erase(std::remove_if(entities.begin(), entities.end(), [&](const Entity& e) { return doomed.count(e.id) != 0; }), entities.end());
    }

    void add_component(const std::string& entity_id, const std::string& component_type, const Json& properties = Json::object()) {
        auto entity = std::find_if(entities.begin(), entities.end(), [&](const Entity& e) { return e.id == entity_id; });
        if (entity == entities.end()) throw std::runtime_error("Entity not found: " + entity_id);
        if (component_type.empty()) throw std::runtime_error("Component type cannot be empty");
        if (!properties.is_object()) throw std::runtime_error("Component properties must be a JSON object");
        if (std::any_of(entity->components.begin(), entity->components.end(), [&](const Component& c) { return c.type == component_type; }))
            throw std::runtime_error("Component already exists: " + component_type);
        entity->components.push_back({component_type, properties});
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
