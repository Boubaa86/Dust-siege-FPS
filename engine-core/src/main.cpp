#include <filesystem>
#include <fstream>
#include <iostream>
#include <string>
#include <nlohmann/json.hpp>
#include "warworld/scene.hpp"
#include "warworld/asset_scanner.hpp"

using json = nlohmann::json;

static int load_project(const std::string& path, json& root) {
    std::ifstream input(path);
    if (!input) {
        std::cerr << "Cannot open project: " << path << '\n';
        return 2;
    }
    try {
        input >> root;
    } catch (const std::exception& error) {
        std::cerr << "Invalid project JSON: " << error.what() << '\n';
        return 5;
    }
    if (root.value("format", std::string{}) != "warworld-engine-project") {
        std::cerr << "Unsupported project format. Expected warworld-engine-project.\n";
        return 3;
    }
    const int version = root.value("formatVersion", 0);
    if (version != 1) {
        std::cerr << "Unsupported .wproj version: " << version << '\n';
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
        std::cout << "WARWORLD ENGINE STUDIO / native core\n"
                  << "Project: " << project.value("name", "Untitled") << '\n'
                  << "Format: .wproj v1\n"
                  << "Scene entities: " << scene.entities.size() << '\n'
                  << "Scene graph: valid\n";
        if (validate) std::cout << "Validation: passed\n";
        std::cout << "Runtime: proprietary core (GPU renderer and physics are separate milestones)\n";
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "Scene validation failed: " << error.what() << '\n';
        return 6;
    }
}

static int scan_assets(const std::string& root_path, const std::string& database_path) {
    try {
        warworld::AssetDatabase previous;
        if (std::filesystem::exists(database_path)) {
            std::ifstream existing(database_path);
            if (!existing) throw std::runtime_error("Cannot read existing asset database");
            json data;
            existing >> data;
            previous = warworld::AssetDatabase::from_json(data);
        }
        warworld::AssetScanner scanner;
        const auto database = scanner.scan(root_path, previous);
        const std::filesystem::path output_path(database_path);
        if (!output_path.parent_path().empty())
            std::filesystem::create_directories(output_path.parent_path());
        std::ofstream output(database_path);
        if (!output) throw std::runtime_error("Cannot write asset database: " + database_path);
        output << database.to_json().dump(2) << '\n';
        if (!output) throw std::runtime_error("Failed while writing asset database");
        std::cout << "Asset scan complete\n"
                  << "Project root: " << root_path << '\n'
                  << "Assets indexed: " << database.assets.size() << '\n'
                  << "Database: " << database_path << '\n';
        return 0;
    } catch (const std::exception& error) {
        std::cerr << "Asset scan failed: " << error.what() << '\n';
        return 7;
    }
}

int main(int argc, char** argv) {
    if (argc == 3 && std::string(argv[1]) == "--inspect")
        return inspect_project(argv[2], false);
    if (argc == 3 && std::string(argv[1]) == "--validate")
        return inspect_project(argv[2], true);
    if (argc == 4 && std::string(argv[1]) == "--scan-assets")
        return scan_assets(argv[2], argv[3]);
    std::cout << "WARWORLD ENGINE STUDIO native core 0.7.0\n"
              << "Usage:\n"
              << "  warworld-engine --inspect <project.wproj>\n"
              << "  warworld-engine --validate <project.wproj>\n"
              << "  warworld-engine --scan-assets <project-folder> <asset-database.json>\n";
    return argc == 1 ? 0 : 1;
}
