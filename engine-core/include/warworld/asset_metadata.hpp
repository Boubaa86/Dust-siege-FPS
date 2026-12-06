#pragma once
#include <algorithm>
#include <cstdint>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

namespace titan::assets {

enum class AssetFormat { GLB, GLTF, OBJ, FBX, USD, STL };

struct LodLevel {
    std::uint32_t level{0};
    std::uint32_t triangle_count{0};
    std::string artifact_uri;
};

struct AssetRecord {
    std::string asset_id;
    std::string source_uri;
    std::string content_sha256;
    AssetFormat format{AssetFormat::GLB};
    std::string license_id;
    std::string provenance;
    std::uint64_t vertex_count{0};
    std::uint64_t triangle_count{0};
    std::uint32_t uv_set_count{0};
    std::uint32_t material_slot_count{0};
    std::uint32_t texture_reference_count{0};
    std::uint32_t skeleton_joint_count{0};
    std::uint32_t animation_clip_count{0};
    std::vector<LodLevel> lods;
    std::string collider_artifact_uri;

    void validate() const {
        if (asset_id.empty()) throw std::runtime_error("Asset ID is required");
        if (source_uri.empty()) throw std::runtime_error("Asset source URI is required");
        if (license_id.empty()) throw std::runtime_error("Asset license metadata is required");
        if (provenance.empty()) throw std::runtime_error("Asset provenance is required");
        if (content_sha256.size() != 64 ||
            !std::all_of(content_sha256.begin(), content_sha256.end(), [](unsigned char c) {
                return (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
            })) {
            throw std::runtime_error("Asset content hash must be a 64-character SHA-256 hex string");
        }
        if (triangle_count > 0 && vertex_count == 0)
            throw std::runtime_error("A mesh with triangles must contain vertices");
        if (triangle_count > (vertex_count * 8))
            throw std::runtime_error("Triangle count is implausible for the declared vertex count");
        if (animation_clip_count > 0 && skeleton_joint_count == 0)
            throw std::runtime_error("Animated assets must declare a skeleton");
        std::set<std::uint32_t> seen;
        std::uint32_t previous_level = 0;
        std::uint32_t previous_triangles = UINT32_MAX;
        for (const auto& lod : lods) {
            if (lod.artifact_uri.empty()) throw std::runtime_error("LOD artifact URI is required");
            if (!seen.insert(lod.level).second) throw std::runtime_error("LOD levels must be unique");
            if (!seen.empty() && lod.level <= previous_level && &lod != &lods.front())
                throw std::runtime_error("LOD levels must be strictly increasing");
            if (lod.triangle_count > previous_triangles)
                throw std::runtime_error("LOD triangle counts must not increase with level");
            previous_level = lod.level;
            previous_triangles = lod.triangle_count;
        }
    }
};

inline const char* format_name(AssetFormat format) noexcept {
    switch (format) {
        case AssetFormat::GLB: return "glb";
        case AssetFormat::GLTF: return "gltf";
        case AssetFormat::OBJ: return "obj";
        case AssetFormat::FBX: return "fbx";
        case AssetFormat::USD: return "usd";
        case AssetFormat::STL: return "stl";
    }
    return "unknown";
}

} // namespace titan::assets
