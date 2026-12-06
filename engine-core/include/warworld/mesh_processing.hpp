#pragma once
#include "warworld/glb_importer.hpp"
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <vector>
#include <utility>

namespace titan::assets {

struct MeshBounds {
    float min[3]{0,0,0};
    float max[3]{0,0,0};
    bool valid{false};
};

struct MeshValidation {
    std::size_t vertices{0};
    std::size_t triangles{0};
    std::size_t degenerate_triangles{0};
    MeshBounds bounds{};
};

inline MeshValidation validate_mesh(const ImportedMesh& mesh) {
    if (mesh.positions.empty() || mesh.positions.size()%3!=0)
        throw std::runtime_error("Mesh positions must contain complete XYZ vertices");
    if (mesh.indices.empty() || mesh.indices.size()%3!=0)
        throw std::runtime_error("Mesh indices must contain complete triangles");
    MeshValidation out;
    out.vertices=mesh.positions.size()/3;
    out.triangles=mesh.indices.size()/3;
    for(std::size_t i=0;i<mesh.positions.size();++i) {
        const float v=mesh.positions[i];
        if(!std::isfinite(v)) throw std::runtime_error("Mesh contains non-finite vertex positions");
        const auto axis=i%3;
        if(!out.bounds.valid) out.bounds.min[axis]=out.bounds.max[axis]=v;
        else {out.bounds.min[axis]=std::min(out.bounds.min[axis],v);out.bounds.max[axis]=std::max(out.bounds.max[axis],v);}
        if(axis==2) out.bounds.valid=true;
    }
    for(std::size_t i=0;i<mesh.indices.size();i+=3) {
        const auto a=mesh.indices[i],b=mesh.indices[i+1],c=mesh.indices[i+2];
        if(a>=out.vertices||b>=out.vertices||c>=out.vertices)
            throw std::runtime_error("Mesh index references a missing vertex");
        if(a==b||b==c||a==c) {++out.degenerate_triangles;continue;}
        const float abx=mesh.positions[b*3]-mesh.positions[a*3];
        const float aby=mesh.positions[b*3+1]-mesh.positions[a*3+1];
        const float abz=mesh.positions[b*3+2]-mesh.positions[a*3+2];
        const float acx=mesh.positions[c*3]-mesh.positions[a*3];
        const float acy=mesh.positions[c*3+1]-mesh.positions[a*3+1];
        const float acz=mesh.positions[c*3+2]-mesh.positions[a*3+2];
        const float cx=aby*acz-abz*acy,cy=abz*acx-abx*acz,cz=abx*acy-aby*acx;
        if(cx*cx+cy*cy+cz*cz<=1.0e-20f) ++out.degenerate_triangles;
    }
    return out;
}

// Generates area-weighted vertex normals. Existing normals are replaced deliberately.
inline void generate_vertex_normals(ImportedMesh& mesh) {
    const auto report=validate_mesh(mesh);
    std::vector<float> normals(report.vertices*3,0.0f);
    for(std::size_t i=0;i<mesh.indices.size();i+=3) {
        const auto a=mesh.indices[i],b=mesh.indices[i+1],c=mesh.indices[i+2];
        const float abx=mesh.positions[b*3]-mesh.positions[a*3];
        const float aby=mesh.positions[b*3+1]-mesh.positions[a*3+1];
        const float abz=mesh.positions[b*3+2]-mesh.positions[a*3+2];
        const float acx=mesh.positions[c*3]-mesh.positions[a*3];
        const float acy=mesh.positions[c*3+1]-mesh.positions[a*3+1];
        const float acz=mesh.positions[c*3+2]-mesh.positions[a*3+2];
        const float nx=aby*acz-abz*acy,ny=abz*acx-abx*acz,nz=abx*acy-aby*acx;
        if(nx*nx+ny*ny+nz*nz<=1.0e-20f) continue;
        for(auto index:{a,b,c}) {normals[index*3]+=nx;normals[index*3+1]+=ny;normals[index*3+2]+=nz;}
    }
    for(std::size_t i=0;i<report.vertices;++i) {
        const float x=normals[i*3],y=normals[i*3+1],z=normals[i*3+2];
        const float len=std::sqrt(x*x+y*y+z*z);
        if(len>1.0e-10f) {normals[i*3]=x/len;normals[i*3+1]=y/len;normals[i*3+2]=z/len;}
        else {normals[i*3]=0;normals[i*3+1]=1;normals[i*3+2]=0;}
    }
    mesh.normals=std::move(normals);
}

// Deterministic triangle thinning for preview LODs. This is not a topology-aware
// simplifier: it preserves source vertices and selects evenly distributed triangles.
inline ImportedMesh make_triangle_sampled_lod(const ImportedMesh& source,float triangle_ratio) {
    if(!(triangle_ratio>0.0f&&triangle_ratio<1.0f)||!std::isfinite(triangle_ratio))
        throw std::runtime_error("LOD triangle ratio must be between zero and one");
    validate_mesh(source);
    ImportedMesh out=source;
    out.indices.clear();
    out.primitives.clear();
    std::vector<ImportedPrimitive> input=source.primitives;
    if(input.empty()) input.push_back({0,static_cast<std::uint32_t>(source.indices.size()),0,false});
    for(const auto& primitive:input) {
        if(primitive.first_index>source.indices.size() ||
           primitive.index_count>source.indices.size()-primitive.first_index ||
           primitive.index_count%3!=0)
            throw std::runtime_error("Mesh primitive index range is invalid");
        const std::size_t triangles=primitive.index_count/3;
        if(triangles==0) continue;
        const std::size_t keep=std::max<std::size_t>(1,static_cast<std::size_t>(std::floor(triangles*triangle_ratio)));
        const auto first=static_cast<std::uint32_t>(out.indices.size());
        for(std::size_t i=0;i<keep;++i) {
            const std::size_t source_triangle=std::min(triangles-1,((2*i+1)*triangles)/(2*keep));
            const auto offset=primitive.first_index+source_triangle*3;
            out.indices.insert(out.indices.end(),source.indices.begin()+static_cast<std::ptrdiff_t>(offset),
                               source.indices.begin()+static_cast<std::ptrdiff_t>(offset+3));
        }
        out.primitives.push_back({first,static_cast<std::uint32_t>(keep*3),primitive.material_index,primitive.has_material});
    }
    if(out.indices.empty()) throw std::runtime_error("LOD generation produced no triangles");
    return out;
}

} // namespace titan::assets
