#include <cassert>
#include <iostream>
#include "warworld/prefab.hpp"

using warworld::Json;

int main() {
    const Json source = {
        {"format", "warworld-engine-prefab"}, {"version", 1}, {"name", "Soldier"},
        {"nodes", Json::array({
            {{"id", "root"}, {"name", "Soldier"}, {"parent", nullptr},
             {"transform", {{"position", {1,2,3}}, {"rotation", {0,90,0}}, {"scale", {1,1,1}}}},
             {"components", Json::array({{{"type", "CharacterController"}, {"properties", {{"height", 1.9}}}}})}},
            {{"id", "weapon"}, {"name", "Rifle"}, {"parent", "root"},
             {"transform", {{"position", {0,1,0}}, {"rotation", {0,0,0}}, {"scale", {1,1,1}}}},
             {"components", Json::array({{{"type", "MeshRenderer"}, {"properties", {{"mesh", "rifle.mesh"}}}}})}}
        })}
    };

    auto prefab = warworld::Prefab::from_json(source);
    assert(prefab.graph.entities.size() == 2);
    const auto roundtrip = warworld::Prefab::from_json(prefab.to_json());
    assert(roundtrip.name == "Soldier");

    warworld::Scene scene;
    scene.create_entity("level", "Level");
    const auto first = prefab.instantiate(scene, "soldier-A", "Soldier A");
    assert(scene.entities.size() == 3);
    assert(first.at("root") == "soldier-A::root");
    assert(first.at("weapon") == "soldier-A::weapon");
    auto weapon = std::find_if(scene.entities.begin(), scene.entities.end(),
        [&](const warworld::Entity& e) { return e.id == "soldier-A::weapon"; });
    assert(weapon != scene.entities.end() && weapon->parent == "soldier-A::root");
    auto root = std::find_if(scene.entities.begin(), scene.entities.end(),
        [&](const warworld::Entity& e) { return e.id == "soldier-A::root"; });
    assert(root != scene.entities.end() && root->name == "Soldier A");
    assert(root->components.size() == 1);

    prefab.instantiate(scene, "soldier-B", "Soldier B");
    assert(scene.entities.size() == 5);
    bool collision_rejected = false;
    try { prefab.instantiate(scene, "soldier-A"); }
    catch (const std::runtime_error&) { collision_rejected = true; }
    assert(collision_rejected);

    auto invalid_prefab = prefab;
    invalid_prefab.graph.entities[0].components.push_back({"BrokenComponent", Json::array()});
    const std::size_t before_failed_instance = scene.entities.size();
    bool invalid_component_rejected = false;
    try { invalid_prefab.instantiate(scene, "broken-instance"); }
    catch (const std::runtime_error&) { invalid_component_rejected = true; }
    assert(invalid_component_rejected);
    assert(scene.entities.size() == before_failed_instance);
    assert(std::none_of(scene.entities.begin(), scene.entities.end(),
        [](const warworld::Entity& e) { return e.id == "broken-instance::root"; }));

    bool format_rejected = false;
    try {
        auto invalid = source;
        invalid["format"] = "other";
        (void)warworld::Prefab::from_json(invalid);
    } catch (const std::runtime_error&) { format_rejected = true; }
    assert(format_rejected);

    bool cycle_rejected = false;
    try {
        auto invalid = source;
        invalid["nodes"][0]["parent"] = "weapon";
        (void)warworld::Prefab::from_json(invalid);
    } catch (const std::runtime_error&) { cycle_rejected = true; }
    assert(cycle_rejected);

    std::cout << "Prefab tests passed: parse, roundtrip, hierarchy instantiation, unique IDs, collision and validation.\n";
    return 0;
}
