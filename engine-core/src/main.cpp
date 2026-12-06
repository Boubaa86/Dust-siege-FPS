#include <fstream>
#include <iostream>
#include <string>
#include <nlohmann/json.hpp>
#include "warworld/scene.hpp"

using json = nlohmann::json;

static int load_project(const std::string& path, json& root) {
    std::ifstream input(path);
    if (!input) {
        std::cerr << "Cannot open project: " << path << '\\n';
        return 2;
    }
    try {
        input >> root;
    } catch (const std::exception& error) {
        std::cerr << "Invalid project JSON: " << error.what() << '\\n';
        return 5;
    }
    if (root.value("format", std::string{}) != "warworld-engine-project") {
        std::cerr << "Unsupported project format. Expected warworld-engine-project.\\n";
        return 3;
    }
    const int version = root.value("formatVersion", 0);
    if (version != 1) {
        std::cerr << "Unsupported .wproj version: " << version << '\\n';
        return 4;
    }
    return 0;
}

static int inspect_project(const std::string& path, bool validate) {
    json root;
    const int status = load_project(path, root);
    if (status != 0) return status;
    try {
        const auto project = root.value("project", json::object());
        const auto scene_data = root.value("scene", json::object());
        const auto scene = warworld::Scene::from_project_scene(scene_data);
        std::cout << "WARWORLD ENGINE STUDIO / native core\\n"
                  << "Project: " << project.value("name", "Untitled") << '\\n'
                  << "Format: .wproj v1\\n"
                  << "Scene entities: " << scene.entities.size() << '\\n'
                  << "Scene graph: valid\\n";
        if (validate) std::cout << "Validation: passed\\n";
        std::cout << "Runtime: proprietary core (renderer and physics are separate milestones)\\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "Scene validation failed: " << error.what() << '\\n';
        return 6;
    }
}

int main(int argc, char** argv) {
    if (argc == 3 && std::string(argv[1]) == "--inspect")
        return inspect_project(argv[2], false);
    if (argc == 3 && std::string(argv[1]) == "--validate")
        return inspect_project(argv[2], true);
    std::cout << "WARWORLD ENGINE STUDIO native core 0.3.0\\n"
              << "Usage:\\n"
              << "  warworld-engine --inspect <project.wproj>\\n"
              << "  warworld-engine --validate <project.wproj>\\n";
    return argc == 1 ? 0 : 1;
}
