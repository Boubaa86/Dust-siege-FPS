#include <cassert>
#include <stdexcept>
#include "warworld/render_types.hpp"
using namespace warworld;
int main() {
 MeshData mesh; mesh.name="Triangle";
 mesh.vertices={{{0,0,0},{0,0,1},0,0},{{1,0,0},{0,0,1},1,0},{{0,1,0},{0,0,1},0,1}};
 mesh.indices={0,1,2}; mesh.validate();
 PbrMaterial material; material.validate();
 DrawPacket packet{"entity-1",mesh,material,Mat4::identity()}; packet.validate();
 mesh.indices={0,1,3}; bool bad_index=false;
 try { mesh.validate(); } catch(const std::runtime_error&) { bad_index=true; }
 assert(bad_index);
 material.roughness=1.5; bool bad_material=false;
 try { material.validate(); } catch(const std::runtime_error&) { bad_material=true; }
 assert(bad_material);
 DirectionalLight sun; sun.validate(); sun.direction={0,0,0}; bool bad_light=false;
 try { sun.validate(); } catch(const std::runtime_error&) { bad_light=true; }
 assert(bad_light);
}
