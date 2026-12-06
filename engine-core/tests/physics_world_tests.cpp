#include "warworld/physics_world.hpp"
#include <cassert>
#include <cmath>
#include <stdexcept>
using namespace titan::physics;
static bool fails(auto&& fn){try{fn();}catch(const std::runtime_error&){return true;}return false;}
int main(){
 RigidBodyWorld world;
 SphereBody ball;ball.id="ball";ball.position={0,5,0};ball.radius=.5f;ball.mass=1;ball.restitution=0;
 world.add_body(ball);world.step(.1f);assert(world.bodies()[0].position.y<5.0f);
 for(int i=0;i<240;++i)world.step(1.0f/120.0f);
 assert(std::abs(world.bodies()[0].position.y-.5f)<.01f);
 assert(world.bodies()[0].grounded);
 RigidBodyWorld collision;
 SphereBody a;a.id="a";a.position={0,1,0};a.velocity={1,0,0};a.radius=.5f;a.restitution=1;
 SphereBody b=a;b.id="b";b.position={.8f,1,0};b.velocity={-1,0,0};
 collision.add_body(a);collision.add_body(b);collision.step(.01f);
 assert(collision.bodies()[0].position.x<0.0f||collision.bodies()[1].position.x>.8f);
 SphereBody fixed;fixed.id="fixed";fixed.is_static=true;fixed.position={0,4,0};collision.add_body(fixed);
 const auto y=collision.bodies().back().position.y;collision.step(.02f);assert(collision.bodies().back().position.y==y);
 assert(fails([&]{collision.step(0);}));
 assert(fails([&]{SphereBody bad;bad.id="bad";bad.radius=-1;collision.add_body(bad);}));
 assert(fails([&]{collision.apply_force("missing",{1,0,0});}));
}
