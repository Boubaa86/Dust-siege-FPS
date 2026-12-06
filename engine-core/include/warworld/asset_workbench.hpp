#pragma once
#include "warworld/glb_importer.hpp"
#include <algorithm>
#include <cctype>
#include <cmath>
#include <filesystem>
#include <map>
#include <set>
#include <stdexcept>
#include <string>
#include <vector>

namespace titan::workbench {

struct LibraryAsset {
    std::string id, name, source_uri, sha256, format, license_id, provenance, category;
    std::vector<std::string> tags;
    std::uint64_t vertices{0}, triangles{0}, file_bytes{0};
    void validate() const {
        if(id.empty()||name.empty()||source_uri.empty()) throw std::runtime_error("Library asset requires id, name and source URI");
        if(format!="glb" && format!="gltf") throw std::runtime_error("Library currently indexes GLB/glTF assets only");
        if(sha256.size()!=64 || !std::all_of(sha256.begin(),sha256.end(),[](unsigned char c){return std::isxdigit(c)!=0;}))
            throw std::runtime_error("Library asset requires a SHA-256 hash");
        if(license_id.empty()||provenance.empty()) throw std::runtime_error("Library asset requires license and provenance");
    }
};

class AssetLibrary {
    std::vector<LibraryAsset> entries_;
public:
    const std::vector<LibraryAsset>& entries() const noexcept { return entries_; }
    void add(LibraryAsset asset) {
        asset.validate();
        auto it=std::find_if(entries_.begin(),entries_.end(),[&](const auto& x){return x.id==asset.id;});
        if(it!=entries_.end()) throw std::runtime_error("Asset ID already exists in library");
        if(std::any_of(entries_.begin(),entries_.end(),[&](const auto& x){return x.source_uri==asset.source_uri;}))
            throw std::runtime_error("Asset source is already indexed");
        entries_.push_back(std::move(asset));
    }
    const LibraryAsset* find(const std::string& id) const {
        auto it=std::find_if(entries_.begin(),entries_.end(),[&](const auto& x){return x.id==id;});
        return it==entries_.end()?nullptr:&*it;
    }
    std::vector<const LibraryAsset*> search(const std::string& query) const {
        std::vector<const LibraryAsset*> out;
        auto fold=[](std::string value) {
            std::transform(value.begin(),value.end(),value.begin(),[](unsigned char ch){return static_cast<char>(std::tolower(ch));});
            return value;
        };
        const auto needle=fold(query);
        for(const auto& a:entries_) {
            auto contains=[&](const std::string& value){return fold(value).find(needle)!=std::string::npos;};
            if(needle.empty()||contains(a.name)||contains(a.category)||std::any_of(a.tags.begin(),a.tags.end(),contains)) out.push_back(&a);
        }
        return out;
    }
    void remove(const std::string& id) {
        auto it=std::find_if(entries_.begin(),entries_.end(),[&](const auto& x){return x.id==id;});
        if(it==entries_.end()) throw std::runtime_error("Asset not found");
        entries_.erase(it);
    }
};

struct CharacterPart { std::string slot, asset_id; };
struct CharacterPreset {
    std::string id, name, body_asset_id;
    std::vector<CharacterPart> parts;
    std::map<std::string,std::string> material_overrides;
    void validate(const AssetLibrary& library) const {
        if(id.empty()||name.empty()||body_asset_id.empty()) throw std::runtime_error("Character preset requires ID, name and body asset");
        if(!library.find(body_asset_id)) throw std::runtime_error("Character body asset is missing from library");
        std::set<std::string> slots;
        for(const auto& part:parts) {
            if(part.slot.empty()||part.asset_id.empty()) throw std::runtime_error("Character part requires slot and asset");
            if(!slots.insert(part.slot).second) throw std::runtime_error("Character has duplicate attachment slot");
            if(!library.find(part.asset_id)) throw std::runtime_error("Character attachment asset is missing from library");
        }
    }
};

struct RealismReport {
    std::uint64_t vertices{0}, indices{0}, triangles{0}, degenerate_triangles{0};
    double degenerate_ratio{0};
    double bounds_min[3]{0,0,0}, bounds_max[3]{0,0,0};
    bool has_bounds{false};
    std::vector<std::string> recommendations;
};
inline RealismReport analyze_mesh(const assets::ImportedMesh& mesh) {
    if(mesh.positions.size()%3!=0) throw std::runtime_error("Mesh positions are not XYZ packed");
    if(mesh.indices.size()%3!=0) throw std::runtime_error("Mesh indices are not triangles");
    RealismReport r;
    r.vertices=mesh.positions.size()/3; r.indices=mesh.indices.size(); r.triangles=r.indices/3;
    if(r.vertices) {
        for(int c=0;c<3;++c) r.bounds_min[c]=r.bounds_max[c]=mesh.positions[c];
        for(std::size_t i=0;i<mesh.positions.size();i+=3) for(int c=0;c<3;++c) {
            const double v=mesh.positions[i+static_cast<std::size_t>(c)];
            if(!std::isfinite(v)) throw std::runtime_error("Mesh contains non-finite vertex coordinates");
            r.bounds_min[c]=std::min(r.bounds_min[c],v); r.bounds_max[c]=std::max(r.bounds_max[c],v);
        }
        r.has_bounds=true;
    }
    for(std::size_t i=0;i<mesh.indices.size();i+=3) {
        const auto ia=mesh.indices[i]*3u, ib=mesh.indices[i+1]*3u, ic=mesh.indices[i+2]*3u;
        if(ia+2>=mesh.positions.size()||ib+2>=mesh.positions.size()||ic+2>=mesh.positions.size())
            throw std::runtime_error("Mesh index is out of range");
        const double ax=mesh.positions[ib]-mesh.positions[ia], ay=mesh.positions[ib+1]-mesh.positions[ia+1], az=mesh.positions[ib+2]-mesh.positions[ia+2];
        const double bx=mesh.positions[ic]-mesh.positions[ia], by=mesh.positions[ic+1]-mesh.positions[ia+1], bz=mesh.positions[ic+2]-mesh.positions[ia+2];
        const double cx=ay*bz-az*by, cy=az*bx-ax*bz, cz=ax*by-ay*bx;
        if((cx*cx+cy*cy+cz*cz)<1e-20) ++r.degenerate_triangles;
    }
    r.degenerate_ratio=r.triangles?static_cast<double>(r.degenerate_triangles)/static_cast<double>(r.triangles):0.0;
    if(r.vertices==0) r.recommendations.push_back("No vertex data: import a mesh before assessing realism.");
    if(r.degenerate_ratio>0.01) r.recommendations.push_back("Inspect degenerate triangles and clean the topology.");
    if(r.triangles>100000) r.recommendations.push_back("Create tested LOD levels for mobile targets.");
    if(r.triangles>0 && r.triangles<100) r.recommendations.push_back("Low polygon count: verify silhouette quality at target camera distance.");
    if(r.recommendations.empty()) r.recommendations.push_back("No geometry warning detected; UVs, PBR textures and lighting have not been assessed by this report.");
    return r;
}

struct MarketplaceListing {
    std::string listing_id, asset_id, seller_id, license_id;
    std::uint64_t price_minor_units{0};
    bool active{false};
    void validate_for_publication(const LibraryAsset& asset) const {
        if(listing_id.empty()||seller_id.empty()||asset_id!=asset.id) throw std::runtime_error("Marketplace listing identity is incomplete");
        if(license_id.empty()||license_id!=asset.license_id||asset.provenance.empty())
            throw std::runtime_error("Marketplace publication requires matching license and provenance");
        static const std::set<std::string> redistributable={"CC0-1.0","CC-BY-4.0","CC-BY-SA-4.0","MIT","Apache-2.0"};
        if(!redistributable.count(license_id)) throw std::runtime_error("License is not in the marketplace redistribution allowlist");
    }
};

enum class GenerationState { Queued, Running, Completed, Failed, Canceled };
struct GenerationRequest { std::string prompt, style, target_format{"glb"}; std::uint32_t triangle_budget{50000}; };
struct GeneratedArtifact { std::filesystem::path file; std::string provider_id, model_id, model_version, license_id, provenance; };
class I3DGenerationProvider {
public:
    virtual ~I3DGenerationProvider()=default;
    virtual std::string provider_id() const=0;
    virtual std::string submit(const GenerationRequest& request)=0;
    virtual GenerationState state(const std::string& job_id)=0;
    virtual GeneratedArtifact result(const std::string& job_id)=0;
};
inline assets::GlbImportResult validate_generated_artifact(const GeneratedArtifact& artifact) {
    if(artifact.provider_id.empty()||artifact.model_id.empty()||artifact.model_version.empty())
        throw std::runtime_error("Generated artifact must identify provider, model and version");
    if(artifact.license_id.empty()||artifact.provenance.empty())
        throw std::runtime_error("Generated artifact must include license and provenance");
    if(!std::filesystem::exists(artifact.file)||!std::filesystem::is_regular_file(artifact.file))
        throw std::runtime_error("Generated artifact file does not exist");
    if(artifact.file.extension()!=".glb") throw std::runtime_error("Generated artifact must be a GLB file");
    return assets::GlbImporter{}.import_file(artifact.file);
}

} // namespace titan::workbench
