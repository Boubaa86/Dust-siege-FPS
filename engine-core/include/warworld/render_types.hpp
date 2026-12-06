#pragma once
#include <cmath>
#include <cstdint>
#include <stdexcept>
#include <string>
#include <vector>
#include "warworld/scene.hpp"
namespace warworld {
struct Vertex3D { Vec3 position{}; Vec3 normal{0,1,0}; double u{0}, v{0}; };
struct MeshData {
 std::string name; std::vector<Vertex3D> vertices; std::vector<std::uint32_t> indices;
 void validate() const {
  if(name.empty()) throw std::runtime_error("Mesh name is required");
  if(vertices.empty()) throw std::runtime_error("Mesh must contain vertices");
  if(!indices.empty() && indices.size()%3!=0) throw std::runtime_error("Triangle index count must be divisible by three");
  for(const auto& p:vertices) {
   const double values[]={p.position.x,p.position.y,p.position.z,p.normal.x,p.normal.y,p.normal.z,p.u,p.v};
   for(double n:values) if(!std::isfinite(n)) throw std::runtime_error("Mesh contains non-finite vertex data");
  }
  for(auto i:indices) if(i>=vertices.size()) throw std::runtime_error("Mesh index is out of range");
 }
};
struct PbrMaterial {
 std::string name{"Default"}; Vec3 base_color{0.8,0.8,0.8};
 double metallic{0}, roughness{0.7}, ambient_occlusion{1};
 void validate() const {
  const double values[]={base_color.x,base_color.y,base_color.z,metallic,roughness,ambient_occlusion};
  for(double n:values) if(!std::isfinite(n)) throw std::runtime_error("Material contains non-finite values");
  if(name.empty()||base_color.x<0||base_color.y<0||base_color.z<0||metallic<0||metallic>1||roughness<0||roughness>1||ambient_occlusion<0||ambient_occlusion>1)
   throw std::runtime_error("Material values are outside their supported range");
 }
};
struct DirectionalLight {
 Vec3 direction{0,-1,0}; Vec3 color{1,1,1}; double intensity{1};
 void validate() const {
  if(!std::isfinite(intensity)||intensity<0||direction.x*direction.x+direction.y*direction.y+direction.z*direction.z<1e-18||color.x<0||color.y<0||color.z<0)
   throw std::runtime_error("Invalid directional light parameters");
 }
};
struct PointLight {
 Vec3 position{}; Vec3 color{1,1,1}; double intensity{1}, range{10};
 void validate() const {
  if(!std::isfinite(intensity)||!std::isfinite(range)||intensity<0||range<=0||color.x<0||color.y<0||color.z<0)
   throw std::runtime_error("Invalid point light parameters");
 }
};
struct DrawPacket {
 std::string entity_id; MeshData mesh; PbrMaterial material; Mat4 model;
 void validate() const { if(entity_id.empty()) throw std::runtime_error("Draw packet entity ID is required"); mesh.validate(); material.validate(); }
};
}
