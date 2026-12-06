#include <fstream>
#include <iostream>
#include <string>
#include <nlohmann/json.hpp>

using json = nlohmann::json;

static int inspect_project(const std::string& path) {
    std::ifstream input(path);
    if (!input) {
        std::cerr << "Cannot open project: " << path << '\n';
        return 2;
    }
    try {
        const auto root = json::parse(input);
        if (root.value("format", std::string{}) != "warworld-engine-project") {
            std::cerr << "Unsupported project format. Expected warworld-engine-project.\n";
            return 3;
        }
        const int version = root.value("formatVersion", 0);
        if (version != 1) {
            std::cerr << "Unsupported .wproj version: " << version << '\n';
            return 4;
        }
        const auto project = root.value("project", json::object());
        const auto scene = root.value("scene", json::object());
        const auto objects = scene.value("objects", json::array());
        std::cout << "WARWORLD ENGINE STUDIO / native core\n"
                  << "Project: " << project.value("name", "Untitled") << '\n'
                  << "Format: .wproj v" << version << '\n'
                  << "Scene objects: " << objects.size() << '\n'
                  << "Runtime: proprietary (renderer/physics modules are not yet enabled)\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "Invalid project JSON: " << error.what() << '\n';
        return 5;
    }
}

int main(int argc, char** argv) {
    if (argc != 3 || std::string(argv[1]) != "--inspect") {
        std::cout << "WARWORLD ENGINE STUDIO native core 0.2.0\n"
                  << "Usage: warworld-engine --inspect <project.wproj>\n";
        return argc == 1 ? 0 : 1;
    }
    return inspect_project(argv[2]);
}
