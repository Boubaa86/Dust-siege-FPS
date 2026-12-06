#include "warworld/asset_metadata.hpp"
#include <cassert>
#include <stdexcept>

using titan::assets::AssetFormat;
using titan::assets::AssetRecord;
using titan::assets::LodLevel;

static AssetRecord valid_asset() {
    AssetRecord a;
    a.asset_id = "asset-character-001";
    a.source_uri = "Assets/Characters/Scout.glb";
    a.content_sha256 = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    a.format = AssetFormat::GLB;
    a.license_id = "CC-BY-4.0";
    a.provenance = "Original project asset";
    a.vertex_count = 12000;
    a.triangle_count = 8000;
    a.uv_set_count = 2;
    a.material_slot_count = 4;
    a.texture_reference_count = 8;
    a.skeleton_joint_count = 65;
    a.animation_clip_count = 6;
    a.lods = {{0,8000,"cache://asset/lod0"},{1,2000,"cache://asset/lod1"},{2,500,"cache://asset/lod2"}};
    return a;
}

template<class F> static bool throws(F&& f) {
    try { f(); } catch (const std::runtime_error&) { return true; }
    return false;
}

int main() {
    auto a = valid_asset();
    a.validate();
    assert(std::string(titan::assets::format_name(a.format)) == "glb");

    auto missing_license = a;
    missing_license.license_id.clear();
    assert(throws([&]{ missing_license.validate(); }));

    auto bad_hash = a;
    bad_hash.content_sha256 = "not-a-hash";
    assert(throws([&]{ bad_hash.validate(); }));

    auto bad_animation = a;
    bad_animation.skeleton_joint_count = 0;
    assert(throws([&]{ bad_animation.validate(); }));

    auto duplicate_lod = a;
    duplicate_lod.lods.push_back({2,100,"cache://asset/lod3"});
    assert(throws([&]{ duplicate_lod.validate(); }));

    auto increasing_lod = a;
    increasing_lod.lods[2].triangle_count = 3000;
    assert(throws([&]{ increasing_lod.validate(); }));

    auto missing_uri = a;
    missing_uri.lods[0].artifact_uri.clear();
    assert(throws([&]{ missing_uri.validate(); }));
    return 0;
}
