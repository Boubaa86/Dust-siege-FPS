#include <cassert>
#include <iostream>
#include <nlohmann/json.hpp>
#include "warworld/scene.hpp"

using nlohmann::json;

int main() {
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

    std::cout << "Scene system tests passed: legacy import, hierarchy, components, duplicate IDs, missing parents, cycles.\\n";
    return 0;
}
