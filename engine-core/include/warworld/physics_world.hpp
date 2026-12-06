#pragma once
#include <algorithm>
#include <cmath>
#include <stdexcept>
#include <string>
#include <vector>
#include <utility>

namespace titan::physics {

struct Vec3 {
    float x{0},y{0},z{0};
    Vec3& operator+=(const Vec3& b){x+=b.x;y+=b.y;z+=b.z;return *this;}
    Vec3& operator-=(const Vec3& b){x-=b.x;y-=b.y;z-=b.z;return *this;}
    Vec3& operator*=(float s){x*=s;y*=s;z*=s;return *this;}
};
inline Vec3 operator+(Vec3 a,const Vec3& b){return a+=b;}
inline Vec3 operator-(Vec3 a,const Vec3& b){return a-=b;}
inline Vec3 operator*(Vec3 a,float s){return a*=s;}
inline float dot(const Vec3& a,const Vec3& b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline float length(const Vec3& v){return std::sqrt(dot(v,v));}
inline bool finite(const Vec3& v){return std::isfinite(v.x)&&std::isfinite(v.y)&&std::isfinite(v.z);}

struct SphereBody {
    std::string id;
    Vec3 position{},velocity{},force{};
    float radius{0.5f};
    float mass{1.0f};
    float restitution{0.1f};
    float friction{0.5f};
    bool is_static{false};
    bool grounded{false};
};

struct PhysicsSettings {
    Vec3 gravity{0.0f,-9.81f,0.0f};
    float max_substep{1.0f/120.0f};
    float ground_height{0.0f};
};

class RigidBodyWorld {
    PhysicsSettings settings_;
    std::vector<SphereBody> bodies_;
    static float inverse_mass(const SphereBody& b){return b.is_static?0.0f:1.0f/b.mass;}
    void solve_ground(SphereBody& b) const {
        if(b.is_static)return;
        const float floor=settings_.ground_height+b.radius;
        if(b.position.y<=floor+1.0e-5f && b.velocity.y<=0.08f) {
            b.position.y=floor;
            if(b.velocity.y<0.0f)b.velocity.y=-b.velocity.y*b.restitution;
            const float damping=std::max(0.0f,1.0f-b.friction*0.02f);
            b.velocity.x*=damping;b.velocity.z*=damping;
            if(std::abs(b.velocity.y)<0.08f)b.velocity.y=0.0f;
            b.grounded=b.velocity.y==0.0f;
        } else b.grounded=false;
    }
    void solve_sphere_pairs() {
        for(std::size_t i=0;i<bodies_.size();++i)for(std::size_t j=i+1;j<bodies_.size();++j) {
            auto& a=bodies_[i];auto& b=bodies_[j];
            const float ia=inverse_mass(a),ib=inverse_mass(b),sum=ia+ib;
            if(sum<=0.0f)continue;
            Vec3 delta=b.position-a.position;float distance=length(delta);
            const float minimum=a.radius+b.radius;
            if(distance>=minimum)continue;
            Vec3 normal=distance>1.0e-7f?delta*(1.0f/distance):Vec3{1,0,0};
            const float penetration=minimum-distance;
            const Vec3 correction=normal*(penetration/sum*0.8f);
            a.position-=correction*ia;b.position+=correction*ib;
            const Vec3 relative=b.velocity-a.velocity;
            const float along=dot(relative,normal);
            if(along<0.0f) {
                const float e=std::min(a.restitution,b.restitution);
                const float impulse=-(1.0f+e)*along/sum;
                a.velocity-=normal*(impulse*ia);b.velocity+=normal*(impulse*ib);
            }
        }
    }
public:
    explicit RigidBodyWorld(PhysicsSettings settings={}):settings_(settings) {
        if(!finite(settings_.gravity)||!std::isfinite(settings_.ground_height)||
           !std::isfinite(settings_.max_substep)||settings_.max_substep<1.0e-5f||settings_.max_substep>0.25f)
            throw std::runtime_error("Physics settings must be finite and max_substep positive");
    }
    const std::vector<SphereBody>& bodies() const noexcept{return bodies_;}
    void add_body(SphereBody body) {
        if(body.id.empty())throw std::runtime_error("Rigid body ID is required");
        if(std::any_of(bodies_.begin(),bodies_.end(),[&](const auto& b){return b.id==body.id;}))
            throw std::runtime_error("Rigid body ID already exists");
        if(!finite(body.position)||!finite(body.velocity)||!finite(body.force)||
           !std::isfinite(body.radius)||body.radius<=0.0f||
           !std::isfinite(body.mass)||body.mass<=0.0f||
           !std::isfinite(body.restitution)||body.restitution<0.0f||body.restitution>1.0f||
           !std::isfinite(body.friction)||body.friction<0.0f)
            throw std::runtime_error("Rigid body contains invalid physical properties");
        bodies_.push_back(std::move(body));
    }
    void apply_force(const std::string& id,const Vec3& force) {
        if(!finite(force))throw std::runtime_error("Applied force must be finite");
        auto it=std::find_if(bodies_.begin(),bodies_.end(),[&](const auto& b){return b.id==id;});
        if(it==bodies_.end())throw std::runtime_error("Rigid body not found");
        if(!it->is_static)it->force+=force;
    }
    void step(float delta_seconds) {
        if(!std::isfinite(delta_seconds)||delta_seconds<=0.0f||delta_seconds>0.25f)
            throw std::runtime_error("Physics step must be in (0, 0.25] seconds");
        const int steps=std::max(1,static_cast<int>(std::ceil(delta_seconds/settings_.max_substep)));
        const float dt=delta_seconds/static_cast<float>(steps);
        for(int step=0;step<steps;++step) {
            for(auto& body:bodies_) {
                if(body.is_static)continue;
                const Vec3 acceleration=settings_.gravity+body.force*(1.0f/body.mass);
                body.velocity+=acceleration*dt;
                body.position+=body.velocity*dt;
                solve_ground(body);
            }
            solve_sphere_pairs();
            for(auto& body:bodies_)solve_ground(body);
        }
        for(auto& body:bodies_)if(!body.is_static)body.force={};
    }
};

} // namespace titan::physics
