#include <cassert>
#include <iostream>
#include <nlohmann/json.hpp>
#include "warworld/scene.hpp"
#include "warworld/component_registry.hpp"

using nlohmann::json;

int main() {
    assert(warworld::ComponentRegistry::find("Camera") != nullptr);
    assert(warworld::ComponentRegistry::find("RigidBody") != nullptr);
    assert(warworld::ComponentRegistry::find("UnknownRuntimeSystem") == nullptr);
    const json legacy = {
        {"format", "indie-engine-scene"}, {"version", 2},
        {"objects", json::array({
            {{"name", "Ground"}, {"type", "cube"}, {"position", {0, 0, 0}}, {"rotation", {0, 0, 0}}, {"scale", {4, 1, 4}}},
            {{"name", "Player"}, {"type", "model"}, {"position", {0, 1, 0}}, {"rotation", {0, 0, 0}}, {"scale", {1, 1, 1}}}
        })}
    };
    auto scene = warworld::Scene::from_project_scene(legacy);
    assert(scene.entities.size() == 2);
    assert(scene.entities[0].name == "Ground");
    assert(scene.entities[1].components[0].type == "model");

    const json graph = {
        {"name", "Hierarchy"},
        {"nodes", json::array({
            {{"id", "root"}, {"name", "Root"}, {"parent", nullptr}, {"transform", {{"position", {0,0,0}}, {"rotation", {0,0,0}}, {"scale", {1,1,1}}}}, {"components", json::array()}},
            {{"id", "child"}, {"name", "Child"}, {"parent", "root"}, {"transform", {{"position", {1,0,0}}, {"rotation", {0,0,0}}, {"scale", {1,1,1}}}}, {"components", json::array({{{"type", "Camera"}, {"properties", json::object()}}})}}
        })}
    };
    auto hierarchy = warworld::Scene::from_project_scene(graph);
    assert(hierarchy.entities.size() == 2);
    assert(hierarchy.entities[1].parent == "root");
    assert(hierarchy.to_json()["nodes"].size() == 2);

    bool duplicate_rejected = false;
    try {
        auto invalid = graph;
        invalid["nodes"][1]["id"] = "root";
        (void)warworld::Scene::from_project_scene(invalid);
    } catch (const std::runtime_error&) { duplicate_rejected = true; }
    assert(duplicate_rejected);

    bool missing_parent_rejected = false;
    try {
        auto invalid = graph;
        invalid["nodes"][1]["parent"] = "missing";
        (void)warworld::Scene::from_project_scene(invalid);
    } catch (const std::runtime_error&) { missing_parent_rejected = true; }
    assert(missing_parent_rejected);

    bool cycle_rejected = false;
    try {
        auto invalid = graph;
        invalid["nodes"][0]["parent"] = "child";
        (void)warworld::Scene::from_project_scene(invalid);
    } catch (const std::runtime_error&) { cycle_rejected = true; }
    assert(cycle_rejected);

    warworld::Scene editable;
    auto& root = editable.create_entity("world", "World");
    assert(root.id == "world");
    editable.create_entity("player", "Player", "world");
    editable.create_entity("weapon", "Weapon", "player");
    editable.add_component("player", "Camera", {{"fieldOfView", 75}});
    assert(editable.entities[1].components.size() == 1);

    bool protected_parent_rejected = false;
    try { editable.remove_entity("player"); }
    catch (const std::runtime_error&) { protected_parent_rejected = true; }
    assert(protected_parent_rejected);

    bool cycle_reparent_rejected = false;
    try { editable.reparent("world", "weapon"); }
    catch (const std::runtime_error&) { cycle_reparent_rejected = true; }
    assert(cycle_reparent_rejected);

    editable.reparent("weapon", "world");
    assert(editable.entities[2].parent == "world");
    editable.reparent("weapon", "player");
    editable.remove_entity("player", true);
    assert(editable.entities.size() == 1);
    assert(editable.entities[0].id == "world");

    std::cout << "Scene system tests passed: legacy import, hierarchy, components, create, reparent, remove, duplicate IDs, missing parents, cycles.\n";
    return 0;
}
