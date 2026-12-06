#include <cassert>
#include <filesystem>
#include <fstream>
#include <iostream>
#include "warworld/asset_scanner.hpp"

int main() {
    namespace fs = std::filesystem;
    const auto root = fs::temp_directory_path() / "warworld-engine-asset-scan-test";
    fs::remove_all(root);
    fs::create_directories(root / "Assets" / "Models");
    fs::create_directories(root / "build" / "ignored");
    {
        std::ofstream(root / "Assets" / "Models" / "crate.obj", std::ios::binary) << "mesh-v1";
        std::ofstream(root / "Assets" / "crate.png", std::ios::binary) << "texture-v1";
        std::ofstream(root / "build" / "ignored" / "nope.obj", std::ios::binary) << "ignored";
    }

    warworld::AssetScanner scanner;
    auto first = scanner.scan(root);
    assert(first.assets.size() == 2);
    const auto mesh = std::find_if(first.assets.begin(), first.assets.end(),
        [](const warworld::AssetRecord& a) { return a.path == "Assets/Models/crate.obj"; });
    assert(mesh != first.assets.end() && mesh->type == "Mesh");
    const auto stable_id = mesh->id;
    const auto first_hash = mesh->content_hash;

    first.upsert({stable_id, "Assets/Models/crate.obj", "Mesh", first_hash, {}, {{"scale", 2.0}}});
    {
        std::ofstream(root / "Assets" / "Models" / "crate.obj", std::ios::binary | std::ios::trunc) << "mesh-v2";
    }
    auto second = scanner.scan(root, first);
    const auto rescanned = second.find(stable_id);
    assert(rescanned != nullptr);
    assert(rescanned->content_hash != first_hash);
    assert(rescanned->import_settings["scale"] == 2.0);
    assert(second.assets.size() == 2);

    fs::remove_all(root);
    std::cout << "Asset scanner tests passed: recursive scan, type detection, ignored build folders, stable IDs, content fingerprints and preserved import settings.\n";
    return 0;
}
