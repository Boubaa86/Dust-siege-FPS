#pragma once
#include <algorithm>
#include <set>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <utility>
#include <vector>
#include "warworld/scene.hpp"

namespace warworld {

struct AssetRecord {
    std::string id;
    std::string path;
    std::string type;
    std::string content_hash;
    std::vector<std::string> dependencies;
    Json import_settings = Json::object();
};

class AssetDatabase {
public:
    std::vector<AssetRecord> assets;

    static AssetDatabase from_json(const Json& source) {
        if (!source.is_object() || source.value("format", std::string{}) != "warworld-engine-assets")
            throw std::runtime_error("Unsupported asset database format");
        if (source.value("version", 0) != 1)
            throw std::runtime_error("Unsupported asset database version");
        if (!source.contains("assets") || !source["assets"].is_array())
            throw std::runtime_error("Asset database requires an assets array");
        AssetDatabase result;
        for (const auto& item : source["assets"]) {
            if (!item.is_object()) throw std::runtime_error("Asset record must be an object");
            AssetRecord record;
            record.id = item.value("id", std::string{});
            record.path = item.value("path", std::string{});
            record.type = item.value("type", std::string{});
            record.content_hash = item.value("contentHash", std::string{});
            record.import_settings = item.value("importSettings", Json::object());
            if (item.contains("dependencies")) {
                if (!item["dependencies"].is_array()) throw std::runtime_error("Asset dependencies must be an array");
                for (const auto& dependency : item["dependencies"]) {
                    if (!dependency.is_string()) throw std::runtime_error("Asset dependency IDs must be strings");
                    record.dependencies.push_back(dependency.get<std::string>());
                }
            }
            result.assets.push_back(std::move(record));
        }
        result.validate();
        return result;
    }

    void validate() const {
        std::unordered_map<std::string, const AssetRecord*> by_id;
        std::unordered_set<std::string> paths;
        for (const auto& asset : assets) {
            if (asset.id.empty() || asset.path.empty() || asset.type.empty())
                throw std::runtime_error("Asset id, path and type are required");
            if (!asset.import_settings.is_object())
                throw std::runtime_error("Asset import settings must be an object: " + asset.id);
            if (!by_id.emplace(asset.id, &asset).second)
                throw std::runtime_error("Duplicate asset id: " + asset.id);
            if (!paths.insert(asset.path).second)
                throw std::runtime_error("Duplicate asset path: " + asset.path);
            std::set<std::string> unique_dependencies;
            for (const auto& dependency : asset.dependencies) {
                if (!unique_dependencies.insert(dependency).second)
                    throw std::runtime_error("Duplicate dependency on asset: " + asset.id);
            }
        }
        for (const auto& asset : assets) {
            for (const auto& dependency : asset.dependencies) {
                if (!by_id.count(dependency))
                    throw std::runtime_error("Missing asset dependency '" + dependency + "' for " + asset.id);
            }
        }
        std::unordered_map<std::string, int> marks;
        const auto visit = [&](const auto& self, const std::string& id) -> void {
            if (marks[id] == 1) throw std::runtime_error("Asset dependency cycle detected at: " + id);
            if (marks[id] == 2) return;
            marks[id] = 1;
            const auto* asset = by_id.at(id);
            for (const auto& dependency : asset->dependencies) self(self, dependency);
            marks[id] = 2;
        };
        for (const auto& asset : assets) visit(visit, asset.id);
    }

    const AssetRecord* find(const std::string& id) const {
        const auto it = std::find_if(assets.begin(), assets.end(),
            [&](const AssetRecord& asset) { return asset.id == id; });
        return it == assets.end() ? nullptr : &(*it);
    }

    void upsert(AssetRecord record) {
        AssetDatabase staged = *this;
        auto it = std::find_if(staged.assets.begin(), staged.assets.end(),
            [&](const AssetRecord& asset) { return asset.id == record.id; });
        if (it == staged.assets.end()) staged.assets.push_back(std::move(record));
        else *it = std::move(record);
        staged.validate();
        assets = std::move(staged.assets);
    }

    void remove(const std::string& id) {
        if (!find(id)) throw std::runtime_error("Asset not found: " + id);
        for (const auto& asset : assets) {
            if (std::find(asset.dependencies.begin(), asset.dependencies.end(), id) != asset.dependencies.end())
                throw std::runtime_error("Cannot remove asset '" + id + "': referenced by " + asset.id);
        }
        assets.erase(std::remove_if(assets.begin(), assets.end(),
            [&](const AssetRecord& asset) { return asset.id == id; }), assets.end());
    }

    Json to_json() const {
        validate();
        Json records = Json::array();
        for (const auto& asset : assets) {
            records.push_back({
                {"id", asset.id}, {"path", asset.path}, {"type", asset.type},
                {"contentHash", asset.content_hash}, {"dependencies", asset.dependencies},
                {"importSettings", asset.import_settings}
            });
        }
        return {{"format", "warworld-engine-assets"}, {"version", 1}, {"assets", std::move(records)}};
    }
};

} // namespace warworld
