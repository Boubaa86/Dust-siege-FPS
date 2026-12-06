#pragma once
#include <algorithm>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>
#include "warworld/scene.hpp"

namespace warworld {

struct Prefab {
    std::string name;
    Scene graph;

    static Prefab from_json(const Json& source) {
        if (!source.is_object() || source.value("format", std::string{}) != "warworld-engine-prefab")
            throw std::runtime_error("Unsupported prefab format");
        if (source.value("version", 0) != 1)
            throw std::runtime_error("Unsupported prefab version");
        if (!source.contains("nodes") || !source["nodes"].is_array())
            throw std::runtime_error("Prefab requires a nodes array");
        const std::string prefab_name = source.value("name", std::string{"Prefab"});
        if (prefab_name.empty()) throw std::runtime_error("Prefab name cannot be empty");
        Json scene_json = {{"name", prefab_name}, {"nodes", source["nodes"]}};
        Prefab result;
        result.name = prefab_name;
        result.graph = Scene::from_project_scene(scene_json);
        if (result.graph.entities.empty())
            throw std::runtime_error("Prefab must contain at least one node");
        for (const auto& entity : result.graph.entities) {
            for (const auto& component : entity.components) {
                if (component.type.empty() || !component.properties.is_object())
                    throw std::runtime_error("Prefab components require a type and object properties");
            }
        }
        return result;
    }

    Json to_json() const {
        Json scene = graph.to_json();
        return {
            {"format", "warworld-engine-prefab"},
            {"version", 1},
            {"name", name},
            {"nodes", scene["nodes"]}
        };
    }

    // IDs are deterministic per instance: <instance-id>::<prefab-local-id>.
    // Instantiation is transactional: destination is unchanged if any step fails.
    std::unordered_map<std::string, std::string> instantiate(Scene& destination,
                                                              const std::string& instance_id,
                                                              const std::string& instance_name = {}) const {
        if (instance_id.empty()) throw std::runtime_error("Prefab instance id is required");
        graph.validate();
        destination.validate();

        std::unordered_map<std::string, std::string> remap;
        for (const auto& node : graph.entities) {
            const std::string new_id = instance_id + "::" + node.id;
            if (std::any_of(destination.entities.begin(), destination.entities.end(),
                            [&](const Entity& e) { return e.id == new_id; }))
                throw std::runtime_error("Prefab instance id collision: " + new_id);
            remap.emplace(node.id, new_id);
        }

        Scene staged = destination;
        std::unordered_set<std::string> created;
        std::size_t remaining = graph.entities.size();
        while (remaining > 0) {
            bool progressed = false;
            for (const auto& node : graph.entities) {
                if (created.count(node.id)) continue;
                if (!node.parent.empty() && !created.count(node.parent)) continue;
                const std::string parent_id = node.parent.empty() ? std::string{} : remap.at(node.parent);
                const std::string display_name = node.parent.empty() && !instance_name.empty()
                    ? instance_name : node.name;
                Entity& copy = staged.create_entity(remap.at(node.id), display_name, parent_id);
                copy.transform = node.transform;
                for (const auto& component : node.components)
                    staged.add_component(copy.id, component.type, component.properties);
                created.insert(node.id);
                --remaining;
                progressed = true;
            }
            if (!progressed) throw std::runtime_error("Prefab hierarchy cannot be instantiated");
        }
        staged.validate();
        destination = std::move(staged);
        return remap;
    }
};

} // namespace warworld
