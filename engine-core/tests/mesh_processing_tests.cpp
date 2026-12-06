#include "warworld/mesh_processing.hpp"
#include <cassert>
#include <cmath>
#include <stdexcept>
using namespace titan::assets;
static bool fails(auto&& fn){try{fn();}catch(const std::runtime_error&){return true;}return false;}
int main(){
 ImportedMesh m;
 m.name="quad";
 m.positions={0,0,0, 1,0,0, 1,1,0, 0,1,0};
 m.indices={0,1,2,0,2,3};
 m.primitives={{0,6,2,true}};
 auto report=validate_mesh(m);
 assert(report.vertices==4&&report.triangles==2&&report.bounds.valid);
 assert(report.bounds.min[0]==0&&report.bounds.max[0]==1);
 generate_vertex_normals(m);
 assert(m.normals.size()==12);
 for(std::size_t i=2;i<m.normals.size();i+=3) assert(std::abs(m.normals[i]-1.0f)<1e-5f);
 auto lod=make_triangle_sampled_lod(m,0.5f);
 assert(lod.indices.size()==3&&lod.primitives.size()==1);
 assert(lod.primitives[0].material_index==2&&lod.primitives[0].has_material);
 assert(fails([&]{make_triangle_sampled_lod(m,1.0f);}));
 auto bad=m;bad.indices[0]=99;assert(fails([&]{validate_mesh(bad);}));
 bad=m;bad.positions[0]=std::numeric_limits<float>::infinity();assert(fails([&]{validate_mesh(bad);}));
 bad=m;bad.indices={0,0,0,0,1,2};assert(validate_mesh(bad).degenerate_triangles==1);
}
