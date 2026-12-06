#include <cassert>
#include <iostream>
#include "warworld/asset_database.hpp"

using warworld::Json;

int main() {
    const Json source = {
        {"format", "warworld-engine-assets"}, {"version", 1},
        {"assets", Json::array({
            {{"id", "mesh-crate"}, {"path", "Assets/Models/crate.mesh"}, {"type", "Mesh"},
             {"contentHash", "sha256:abc"}, {"dependencies", Json::array({"mat-crate"})},
             {"importSettings", {{"scale", 1.0}}}},
            {{"id", "mat-crate"}, {"path", "Assets/Materials/crate.mat"}, {"type", "Material"},
             {"contentHash", "sha256:def"}, {"dependencies", Json::array()},
             {"importSettings", Json::object()}}
        })}
    };
    auto db = warworld::AssetDatabase::from_json(source);
    assert(db.assets.size() == 2);
    assert(db.find("mesh-crate") != nullptr);
    assert(db.to_json()["assets"].size() == 2);

    db.upsert({"tex-crate", "Assets/Textures/crate.png", "Texture", "sha256:ghi", {}, {{"colorSpace", "sRGB"}}});
    assert(db.find("tex-crate") != nullptr);

    bool referenced_remove_rejected = false;
    try { db.remove("mat-crate"); }
    catch (const std::runtime_error&) { referenced_remove_rejected = true; }
    assert(referenced_remove_rejected);

    bool duplicate_path_rejected = false;
    try { db.upsert({"other", "Assets/Models/crate.mesh", "Mesh", "", {}, Json::object()}); }
    catch (const std::runtime_error&) { duplicate_path_rejected = true; }
    assert(duplicate_path_rejected);
    assert(db.find("other") == nullptr); // failed upsert is atomic

    bool missing_dependency_rejected = false;
    try {
        auto invalid = source;
        invalid["assets"][0]["dependencies"] = Json::array({"missing"});
        (void)warworld::AssetDatabase::from_json(invalid);
    } catch (const std::runtime_error&) { missing_dependency_rejected = true; }
    assert(missing_dependency_rejected);

    bool cycle_rejected = false;
    try {
        auto invalid = source;
        invalid["assets"][1]["dependencies"] = Json::array({"mesh-crate"});
        (void)warworld::AssetDatabase::from_json(invalid);
    } catch (const std::runtime_error&) { cycle_rejected = true; }
    assert(cycle_rejected);

    std::cout << "Asset database tests passed: import, lookup, serialization, safe removal, atomic upsert and dependency validation.\n";
    return 0;
}
