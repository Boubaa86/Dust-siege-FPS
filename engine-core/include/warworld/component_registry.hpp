#pragma once
#include <string>
#include <vector>
#include <nlohmann/json.hpp>

namespace warworld {
struct ComponentDescriptor {
    std::string type;
    std::string category;
    std::string description;
    nlohmann::json default_properties;
};

class ComponentRegistry {
public:
    static const std::vector<ComponentDescriptor>& builtins() {
        static const std::vector<ComponentDescriptor> registry = {
            {"Transform", "Core", "Local position, rotation and scale.", {{"enabled", true}}},
            {"MeshRenderer", "Rendering", "Draws a mesh with a material.", {{"mesh", ""}, {"material", ""}, {"castShadows", true}}},
            {"Camera", "Rendering", "Scene view camera.", {{"fieldOfView", 60.0}, {"nearClip", 0.1}, {"farClip", 1000.0}}},
            {"DirectionalLight", "Lighting", "Directional scene illumination.", {{"intensity", 1.0}, {"shadows", true}}},
            {"PointLight", "Lighting", "Omnidirectional local light.", {{"intensity", 1.0}, {"range", 10.0}}},
            {"AudioSource", "Audio", "Spatial or ambient audio emitter.", {{"clip", ""}, {"loop", false}, {"volume", 1.0}}},
            {"RigidBody", "Physics", "Dynamic or static physics body.", {{"mass", 1.0}, {"kinematic", false}}},
            {"Collider", "Physics", "Collision shape attached to an entity.", {{"shape", "box"}, {"isTrigger", false}}},
            {"CharacterController", "Physics", "Grounded character movement controller.", {{"height", 1.8}, {"radius", 0.35}}},
            {"AnimationPlayer", "Animation", "Plays skeletal or property animation clips.", {{"clip", ""}, {"speed", 1.0}}}
        };
        return registry;
    }

    static const ComponentDescriptor* find(const std::string& type) {
        for (const auto& descriptor : builtins())
            if (descriptor.type == type) return &descriptor;
        return nullptr;
    }
};
} // namespace warworld
