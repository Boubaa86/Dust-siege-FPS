#pragma once
#include <algorithm>
#include <cctype>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <iomanip>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>
#include "warworld/asset_database.hpp"

namespace warworld {

class AssetScanner {
    static std::uint64_t hash_bytes(std::uint64_t hash, const char* data, std::size_t size) {
        constexpr std::uint64_t prime = 1099511628211ULL;
        for (std::size_t i = 0; i < size; ++i) {
            hash ^= static_cast<unsigned char>(data[i]);
            hash *= prime;
        }
        return hash;
    }

    static std::string hex64(std::uint64_t value) {
        std::ostringstream stream;
        stream << std::hex << std::setfill('0') << std::setw(16) << value;
        return stream.str();
    }

    static std::string lower_extension(const std::filesystem::path& path) {
        std::string ext = path.extension().string();
        std::transform(ext.begin(), ext.end(), ext.begin(),
            [](unsigned char c) { return static_cast<char>(std::tolower(c)); });
        return ext;
    }

    static std::string asset_type(const std::filesystem::path& path) {
        const auto ext = lower_extension(path);
        if (ext == ".obj" || ext == ".fbx" || ext == ".gltf" || ext == ".glb" || ext == ".stl") return "Mesh";
        if (ext == ".png" || ext == ".jpg" || ext == ".jpeg" || ext == ".tga" || ext == ".bmp" || ext == ".hdr") return "Texture";
        if (ext == ".wav" || ext == ".ogg" || ext == ".mp3" || ext == ".flac") return "Audio";
        if (ext == ".mat") return "Material";
        if (ext == ".wprefab") return "Prefab";
        if (ext == ".wproj") return "Project";
        if (ext == ".vert" || ext == ".frag" || ext == ".glsl" || ext == ".hlsl") return "Shader";
        return "File";
    }

    static std::string content_hash(const std::filesystem::path& path) {
        std::ifstream input(path, std::ios::binary);
        if (!input) throw std::runtime_error("Cannot read asset file: " + path.string());
        std::uint64_t hash = 14695981039346656037ULL;
        char buffer[65536];
        while (input) {
            input.read(buffer, sizeof(buffer));
            hash = hash_bytes(hash, buffer, static_cast<std::size_t>(input.gcount()));
        }
        if (!input.eof()) throw std::runtime_error("Error while reading asset file: " + path.string());
        return "fnv1a64:" + hex64(hash);
    }

public:
    // The fingerprint is for change detection, not cryptographic integrity.
    AssetDatabase scan(const std::filesystem::path& project_root,
                       const AssetDatabase& previous = AssetDatabase{}) const {
        std::error_code ec;
        if (!std::filesystem::is_directory(project_root, ec) || ec)
            throw std::runtime_error("Asset scan root is not a readable directory");

        static const std::unordered_set<std::string> ignored = {
            ".git", ".engine-cache", "build", "Build", "Library", "Temp", ".vs"
        };
        std::unordered_map<std::string, const AssetRecord*> old_by_id;
        for (const auto& asset : previous.assets) old_by_id.emplace(asset.id, &asset);

        AssetDatabase result;
        std::filesystem::recursive_directory_iterator it(
            project_root, std::filesystem::directory_options::skip_permission_denied, ec), end;
        for (; it != end; it.increment(ec)) {
            if (ec) { ec.clear(); continue; }
            const auto entry = *it;
            if (entry.is_directory(ec)) {
                if (ignored.count(entry.path().filename().string())) it.disable_recursion_pending();
                continue;
            }
            if (ec || !entry.is_regular_file(ec) || ec) { ec.clear(); continue; }

            const auto relative = entry.path().lexically_relative(project_root).generic_string();
            if (relative.empty()) continue;
            std::uint64_t path_hash = hash_bytes(14695981039346656037ULL, relative.data(), relative.size());
            const std::string id = "asset-" + hex64(path_hash);
            AssetRecord record;
            record.id = id;
            record.path = relative;
            record.type = asset_type(entry.path());
            record.content_hash = content_hash(entry.path());
            if (const auto old = old_by_id.find(id); old != old_by_id.end()) {
                record.import_settings = old->second->import_settings;
                record.dependencies = old->second->dependencies;
            }
            result.assets.push_back(std::move(record));
        }
        std::sort(result.assets.begin(), result.assets.end(),
            [](const AssetRecord& a, const AssetRecord& b) { return a.path < b.path; });

        std::unordered_set<std::string> present;
        for (const auto& asset : result.assets) present.insert(asset.id);
        for (auto& asset : result.assets) {
            asset.dependencies.erase(std::remove_if(asset.dependencies.begin(), asset.dependencies.end(),
                [&](const std::string& id) { return !present.count(id); }), asset.dependencies.end());
        }
        result.validate();
        return result;
    }
};

} // namespace warworld
