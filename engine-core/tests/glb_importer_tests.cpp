#include "warworld/glb_importer.hpp"
#include <cassert>
#include <filesystem>
#include <fstream>
#include <string>
#include <vector>

static void put32(std::vector<unsigned char>& b, std::uint32_t v) {
    for(int i=0;i<4;++i) b.push_back(static_cast<unsigned char>((v>>(8*i))&255));
}
static std::filesystem::path make_glb() {
    using nlohmann::json;
    std::vector<unsigned char> bin;
    const float xyz[]={0,0,0, 1,0,0, 0,1,0};
    for(float f:xyz) { unsigned char raw[4]; std::memcpy(raw,&f,4); bin.insert(bin.end(),raw,raw+4); }
    const unsigned char idx[]={0,1,2}; bin.insert(bin.end(),idx,idx+3);
    while(bin.size()%4) bin.push_back(0);
    json root={
      {"asset",{{"version","2.0"},{"generator","Titan GLB importer test"}}},
      {"buffers",json::array({{{"byteLength",39}}})},
      {"bufferViews",json::array({{{"buffer",0},{"byteOffset",0},{"byteLength",36}},{{"buffer",0},{"byteOffset",36},{"byteLength",3}}})},
      {"accessors",json::array({{{"bufferView",0},{"componentType",5126},{"count",3},{"type","VEC3"}},{{"bufferView",1},{"componentType",5121},{"count",3},{"type","SCALAR"}}})},
      {"materials",json::array({{{"name","Test material"}}})},
      {"meshes",json::array({{{"name","Triangle"},{"primitives",json::array({{{"attributes",{{"POSITION",0}}},{"indices",1},{"material",0}}})}}})}
    };
    std::string js=root.dump();
    while(js.size()%4) js.push_back(' ');
    std::vector<unsigned char> file;
    put32(file,0x46546C67); put32(file,2); put32(file,12+8+static_cast<std::uint32_t>(js.size())+8+static_cast<std::uint32_t>(bin.size()));
    put32(file,static_cast<std::uint32_t>(js.size())); put32(file,0x4E4F534A);
    file.insert(file.end(),js.begin(),js.end());
    put32(file,static_cast<std::uint32_t>(bin.size())); put32(file,0x004E4942);
    file.insert(file.end(),bin.begin(),bin.end());
    auto path=std::filesystem::temp_directory_path()/"titan_importer_test.glb";
    std::ofstream out(path,std::ios::binary); out.write(reinterpret_cast<const char*>(file.data()),static_cast<std::streamsize>(file.size()));
    return path;
}
int main() {
    const auto path=make_glb();
    titan::assets::GlbImporter importer;
    const auto result=importer.import_file(path);
    assert(result.asset_version=="2.0");
    assert(result.meshes.size()==1);
    assert(result.meshes[0].positions.size()==9);
    assert(result.meshes[0].indices.size()==3);
    assert(result.meshes[0].indices[2]==2);
    assert(result.meshes[0].primitives[0].has_material);
    assert(result.material_count==1 && result.vertex_count==3 && result.triangle_count==1);
    std::filesystem::remove(path);
    return 0;
}
