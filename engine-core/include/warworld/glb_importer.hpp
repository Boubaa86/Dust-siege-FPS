#pragma once
#include <nlohmann/json.hpp>
#include <algorithm>
#include <cctype>
#include <cstdint>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <limits>
#include <cmath>
#include <stdexcept>
#include <string>
#include <vector>

namespace titan::assets {
struct ImportedPrimitive {
    std::uint32_t first_index{0};
    std::uint32_t index_count{0};
    std::uint32_t material_index{0};
    bool has_material{false};
};
struct ImportedMesh {
    std::string name;
    std::vector<float> positions; // tightly packed XYZ
    std::vector<float> normals;   // tightly packed XYZ when present
    std::vector<float> uv0;       // tightly packed UV when present
    std::vector<std::uint32_t> indices;
    std::vector<ImportedPrimitive> primitives;
};
struct GlbImportResult {
    std::string asset_version;
    std::vector<ImportedMesh> meshes;
    std::uint32_t material_count{0};
    std::uint32_t texture_count{0};
    std::uint32_t image_count{0};
    std::uint32_t node_count{0};
    std::uint32_t skin_count{0};
    std::uint32_t animation_count{0};
    std::uint32_t vertex_count{0};
    std::uint32_t triangle_count{0};
};

class GlbImporter {
    using Json = nlohmann::json;
    static std::uint32_t u32(const std::vector<std::uint8_t>& b, std::size_t p) {
        if (p + 4 > b.size()) throw std::runtime_error("Truncated GLB integer");
        return std::uint32_t(b[p]) | (std::uint32_t(b[p+1]) << 8) |
               (std::uint32_t(b[p+2]) << 16) | (std::uint32_t(b[p+3]) << 24);
    }
    static std::size_t number(const Json& j, const char* key, std::size_t fallback = 0) {
        if (!j.contains(key) || (!j[key].is_number_unsigned() && !j[key].is_number_integer()))
            return fallback;
        if (j[key].is_number_unsigned()) {
            const auto v=j[key].get<std::uint64_t>();
            if(v>std::numeric_limits<std::size_t>::max()) throw std::runtime_error(std::string("Oversized glTF field: ")+key);
            return static_cast<std::size_t>(v);
        }
        const auto v = j[key].get<std::int64_t>();
        if (v < 0) throw std::runtime_error(std::string("Negative glTF field: ") + key);
        if(static_cast<std::uint64_t>(v)>std::numeric_limits<std::size_t>::max())
            throw std::runtime_error(std::string("Oversized glTF field: ")+key);
        return static_cast<std::size_t>(v);
    }
    static const Json& array_item(const Json& root, const char* name, std::size_t i) {
        if (!root.contains(name) || !root[name].is_array() || i >= root[name].size())
            throw std::runtime_error(std::string("Invalid glTF reference: ") + name);
        return root[name][i];
    }
    static std::size_t component_size(std::size_t type) {
        switch (type) { case 5120: case 5121: return 1; case 5122: case 5123: return 2;
                        case 5125: case 5126: return 4; default: throw std::runtime_error("Unsupported glTF accessor componentType"); }
    }
    static std::size_t type_components(const std::string& type) {
        if (type == "SCALAR") return 1;
        if (type == "VEC2") return 2;
        if (type == "VEC3") return 3;
        if (type == "VEC4") return 4;
        throw std::runtime_error("Unsupported glTF accessor type for mesh data");
    }
    static std::size_t accessor_offset(const Json& root, const Json& accessor,
                                       const std::vector<std::uint8_t>& bin,
                                       std::size_t wanted_components, std::size_t wanted_component_size) {
        if (!accessor.contains("bufferView")) throw std::runtime_error("Sparse or implicit accessors are not supported yet");
        const auto& view = array_item(root, "bufferViews", number(accessor, "bufferView"));
        if (number(view, "buffer", 0) != 0) throw std::runtime_error("GLB importer supports the embedded BIN buffer only");
        const auto view_offset = number(view, "byteOffset");
        const auto view_length = number(view, "byteLength");
        const auto accessor_byte_offset = number(accessor, "byteOffset");
        const auto count = number(accessor, "count");
        const auto component = number(accessor, "componentType");
        const auto size = component_size(component);
        const auto components = type_components(accessor.at("type").get<std::string>());
        if (components != wanted_components || size != wanted_component_size)
            throw std::runtime_error("Mesh accessor has an unsupported component layout");
        const auto element_bytes=components*size;
        const auto stride = number(view, "byteStride", element_bytes);
        if (stride < element_bytes) throw std::runtime_error("Invalid glTF byteStride");
        if(view_offset>bin.size() || view_length>bin.size()-view_offset)
            throw std::runtime_error("glTF bufferView exceeds embedded binary data");
        if(accessor_byte_offset>view_length || view_offset>std::numeric_limits<std::size_t>::max()-accessor_byte_offset)
            throw std::runtime_error("glTF accessor offset exceeds its bufferView");
        const auto start = view_offset + accessor_byte_offset;
        if(count>0) {
            if(count-1>(std::numeric_limits<std::size_t>::max()-element_bytes)/stride)
                throw std::runtime_error("glTF accessor size overflows");
            const auto span=(count-1)*stride+element_bytes;
            if(span>view_length-accessor_byte_offset || span>bin.size()-start)
                throw std::runtime_error("glTF accessor exceeds its bufferView");
        }
        return start;
    }
public:
    GlbImportResult import_file(const std::filesystem::path& path) const {
        std::ifstream in(path, std::ios::binary);
        if (!in) throw std::runtime_error("Cannot open GLB file");
        std::vector<std::uint8_t> bytes((std::istreambuf_iterator<char>(in)), {});
        if (bytes.size() < 20) throw std::runtime_error("GLB file is too small");
        if (u32(bytes,0) != 0x46546C67u) throw std::runtime_error("Invalid GLB magic");
        if (u32(bytes,4) != 2u) throw std::runtime_error("Only GLB version 2 is supported");
        if (u32(bytes,8) != bytes.size()) throw std::runtime_error("GLB declared length does not match file size");
        std::string json_text;
        std::vector<std::uint8_t> bin;
        std::size_t cursor = 12;
        bool saw_json = false;
        while (cursor + 8 <= bytes.size()) {
            const auto length = u32(bytes,cursor), type = u32(bytes,cursor+4);
            cursor += 8;
            if (length > bytes.size() - cursor) throw std::runtime_error("GLB chunk exceeds file bounds");
            if (type == 0x4E4F534Au) {
                if (saw_json) throw std::runtime_error("GLB contains multiple JSON chunks");
                json_text.assign(reinterpret_cast<const char*>(bytes.data()+cursor), length);
                saw_json = true;
            } else if (type == 0x004E4942u) {
                if (!bin.empty()) throw std::runtime_error("GLB contains multiple BIN chunks");
                bin.assign(bytes.begin()+static_cast<std::ptrdiff_t>(cursor),
                           bytes.begin()+static_cast<std::ptrdiff_t>(cursor+length));
            }
            cursor += length;
        }
        if (cursor != bytes.size() || !saw_json) throw std::runtime_error("GLB chunk layout is invalid or JSON is missing");
        Json root;
        try { root = Json::parse(json_text); } catch (const std::exception&) { throw std::runtime_error("GLB JSON chunk is invalid"); }
        if (!root.contains("asset") || root["asset"].value("version", std::string{}) != "2.0")
            throw std::runtime_error("glTF asset.version must be 2.0");
        if (root.contains("buffers") && !root["buffers"].empty() &&
            number(root["buffers"][0], "byteLength") > bin.size())
            throw std::runtime_error("GLB BIN chunk is shorter than buffers.byteLength");

        GlbImportResult result;
        result.asset_version = "2.0";
        auto count_array = [&](const char* key) -> std::uint32_t {
            return root.contains(key) && root[key].is_array() ? static_cast<std::uint32_t>(root[key].size()) : 0u;
        };
        result.material_count=count_array("materials"); result.texture_count=count_array("textures");
        result.image_count=count_array("images"); result.node_count=count_array("nodes");
        result.skin_count=count_array("skins"); result.animation_count=count_array("animations");
        if (!root.contains("meshes")) return result;
        if (!root["meshes"].is_array()) throw std::runtime_error("glTF meshes must be an array");
        for (const auto& mesh_json : root["meshes"]) {
            ImportedMesh mesh;
            mesh.name = mesh_json.value("name", std::string{});
            if (!mesh_json.contains("primitives") || !mesh_json["primitives"].is_array())
                throw std::runtime_error("glTF mesh has no primitive array");
            bool any_normals=false,any_uv0=false;
            for (const auto& primitive : mesh_json["primitives"]) {
                if (number(primitive, "mode", 4) != 4) throw std::runtime_error("Only triangle-list primitives are supported");
                if (!primitive.contains("attributes") || !primitive["attributes"].contains("POSITION"))
                    throw std::runtime_error("Mesh primitive has no POSITION attribute");
                const auto& position_accessor = array_item(root,"accessors",
                    number(primitive["attributes"],"POSITION"));
                if (position_accessor.value("type",std::string{}) != "VEC3" ||
                    number(position_accessor,"componentType") != 5126)
                    throw std::runtime_error("POSITION must use FLOAT VEC3");
                const auto vertex_n = number(position_accessor,"count");
                const auto pos_start = accessor_offset(root,position_accessor,bin,3,4);
                const auto& pos_view = array_item(root,"bufferViews",number(position_accessor,"bufferView"));
                const auto pos_stride = number(pos_view,"byteStride",12);
                const auto pos_base = number(pos_view,"byteOffset") + number(position_accessor,"byteOffset");
                const auto pos_old = mesh.positions.size();
                for (std::size_t v=0; v<vertex_n; ++v) {
                    for (std::size_t c=0;c<3;++c) {
                        float f; std::memcpy(&f,bin.data()+pos_start+v*pos_stride+c*4,4);
                        if(!std::isfinite(f)) throw std::runtime_error("POSITION contains non-finite values");
                        mesh.positions.push_back(f);
                    }
                }
                (void)pos_base;
                auto read_float_attribute = [&](const char* attribute, std::size_t components, std::vector<float>& destination) {
                    const auto& attrs=primitive["attributes"];
                    if(!attrs.contains(attribute)) return;
                    const auto& accessor=array_item(root,"accessors",number(attrs,attribute));
                    if(accessor.value("type",std::string{}) != (components==3?"VEC3":"VEC2") ||
                       number(accessor,"componentType")!=5126)
                        throw std::runtime_error(std::string(attribute)+" must use FLOAT vector data");
                    const auto n=number(accessor,"count");
                    if(n!=vertex_n) throw std::runtime_error(std::string(attribute)+" count must match POSITION");
                    const auto start=accessor_offset(root,accessor,bin,components,4);
                    const auto& view=array_item(root,"bufferViews",number(accessor,"bufferView"));
                    const auto stride=number(view,"byteStride",components*4);
                    for(std::size_t v=0;v<n;++v) for(std::size_t c=0;c<components;++c) {
                        float f; std::memcpy(&f,bin.data()+start+v*stride+c*4,4);
                        if(!std::isfinite(f)) throw std::runtime_error(std::string(attribute)+" contains non-finite values");
                        destination.push_back(f);
                    }
                };
                std::vector<float> primitive_normals,primitive_uv0;
                read_float_attribute("NORMAL",3,primitive_normals);
                read_float_attribute("TEXCOORD_0",2,primitive_uv0);
                if(!primitive_normals.empty()) {
                    if(!any_normals && pos_old>0) mesh.normals.resize(pos_old,0.0f);
                    any_normals=true;
                    mesh.normals.insert(mesh.normals.end(),primitive_normals.begin(),primitive_normals.end());
                } else if(any_normals) mesh.normals.resize(mesh.positions.size(),0.0f);
                if(!primitive_uv0.empty()) {
                    if(!any_uv0 && pos_old>0) mesh.uv0.resize((pos_old/3)*2,0.0f);
                    any_uv0=true;
                    mesh.uv0.insert(mesh.uv0.end(),primitive_uv0.begin(),primitive_uv0.end());
                } else if(any_uv0) mesh.uv0.resize((mesh.positions.size()/3)*2,0.0f);
                const auto first = static_cast<std::uint32_t>(mesh.indices.size());
                if (primitive.contains("indices")) {
                    const auto& ia = array_item(root,"accessors",number(primitive,"indices"));
                    if (ia.value("type",std::string{}) != "SCALAR") throw std::runtime_error("Indices accessor must be SCALAR");
                    const auto component = number(ia,"componentType");
                    if (component != 5121 && component != 5123 && component != 5125)
                        throw std::runtime_error("Indices must be unsigned byte, short or int");
                    const auto width=component_size(component), n=number(ia,"count");
                    const auto start=accessor_offset(root,ia,bin,1,width);
                    const auto& view=array_item(root,"bufferViews",number(ia,"bufferView"));
                    const auto stride=number(view,"byteStride",width);
                    for(std::size_t k=0;k<n;++k) {
                        std::uint32_t idx=0;
                        for(std::size_t b=0;b<width;++b) idx |= std::uint32_t(bin[start+k*stride+b]) << (8*b);
                        if(idx>=vertex_n) throw std::runtime_error("Mesh index references a missing vertex");
                        mesh.indices.push_back(static_cast<std::uint32_t>(pos_old/3)+idx);
                    }
                } else {
                    if (vertex_n % 3 != 0) throw std::runtime_error("Non-indexed triangle primitive vertex count must be divisible by 3");
                    for(std::size_t k=0;k<vertex_n;++k) mesh.indices.push_back(static_cast<std::uint32_t>(pos_old/3+k));
                }
                const auto nidx=static_cast<std::uint32_t>(mesh.indices.size())-first;
                if(nidx%3) throw std::runtime_error("Triangle primitive index count must be divisible by 3");
                ImportedPrimitive out{first,nidx,0,false};
                if(primitive.contains("material")) {
                    out.material_index=static_cast<std::uint32_t>(number(primitive,"material"));
                    if(out.material_index>=result.material_count) throw std::runtime_error("Primitive material index is out of range");
                    out.has_material=true;
                }
                mesh.primitives.push_back(out);
                result.vertex_count += static_cast<std::uint32_t>(vertex_n);
                result.triangle_count += nidx/3;
            }
            result.meshes.push_back(std::move(mesh));
        }
        return result;
    }
};
} // namespace titan::assets
