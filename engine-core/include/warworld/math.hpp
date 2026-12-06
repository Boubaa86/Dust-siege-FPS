#pragma once
#include <array>
#include <cmath>
#include <stdexcept>
#include "warworld/scene.hpp"

namespace warworld {

struct Vec4 {
    double x{0}, y{0}, z{0}, w{0};
};

inline double dot(const Vec3& a, const Vec3& b) {
    return a.x*b.x + a.y*b.y + a.z*b.z;
}
inline Vec3 cross(const Vec3& a, const Vec3& b) {
    return {a.y*b.z - a.z*b.y, a.z*b.x - a.x*b.z, a.x*b.y - a.y*b.x};
}
inline double length(const Vec3& v) { return std::sqrt(dot(v, v)); }
inline Vec3 normalize(const Vec3& v) {
    const double magnitude = length(v);
    if (magnitude < 1e-12) throw std::runtime_error("Cannot normalize a zero-length vector");
    return {v.x/magnitude, v.y/magnitude, v.z/magnitude};
}

struct Mat4 {
    std::array<double, 16> values{}; // row-major storage, column-vector multiplication

    double& at(std::size_t row, std::size_t column) { return values[row * 4 + column]; }
    double at(std::size_t row, std::size_t column) const { return values[row * 4 + column]; }

    static Mat4 identity() {
        Mat4 m;
        m.at(0,0) = m.at(1,1) = m.at(2,2) = m.at(3,3) = 1.0;
        return m;
    }
    static Mat4 translation(const Vec3& t) {
        Mat4 m = identity();
        m.at(0,3) = t.x; m.at(1,3) = t.y; m.at(2,3) = t.z;
        return m;
    }
    static Mat4 scaling(const Vec3& s) {
        Mat4 m{};
        m.at(0,0) = s.x; m.at(1,1) = s.y; m.at(2,2) = s.z; m.at(3,3) = 1.0;
        return m;
    }
    static Mat4 rotation_x(double radians) {
        Mat4 m = identity();
        const double c = std::cos(radians), s = std::sin(radians);
        m.at(1,1) = c; m.at(1,2) = -s;
        m.at(2,1) = s; m.at(2,2) = c;
        return m;
    }
    static Mat4 rotation_y(double radians) {
        Mat4 m = identity();
        const double c = std::cos(radians), s = std::sin(radians);
        m.at(0,0) = c; m.at(0,2) = s;
        m.at(2,0) = -s; m.at(2,2) = c;
        return m;
    }
    static Mat4 rotation_z(double radians) {
        Mat4 m = identity();
        const double c = std::cos(radians), s = std::sin(radians);
        m.at(0,0) = c; m.at(0,1) = -s;
        m.at(1,0) = s; m.at(1,1) = c;
        return m;
    }
    static Mat4 perspective(double vertical_fov_degrees, double aspect,
                            double near_plane, double far_plane) {
        if (!(vertical_fov_degrees > 0.0 && vertical_fov_degrees < 180.0) ||
            !(aspect > 0.0) || !(near_plane > 0.0) || !(far_plane > near_plane))
            throw std::runtime_error("Invalid perspective projection parameters");
        constexpr double pi = 3.14159265358979323846;
        const double f = 1.0 / std::tan(vertical_fov_degrees * pi / 360.0);
        Mat4 m{};
        m.at(0,0) = f / aspect;
        m.at(1,1) = f;
        m.at(2,2) = (far_plane + near_plane) / (near_plane - far_plane);
        m.at(2,3) = (2.0 * far_plane * near_plane) / (near_plane - far_plane);
        m.at(3,2) = -1.0;
        return m;
    }
    static Mat4 look_at(const Vec3& eye, const Vec3& target, const Vec3& up) {
        const Vec3 forward = normalize({target.x-eye.x, target.y-eye.y, target.z-eye.z});
        const Vec3 side = normalize(cross(forward, up));
        const Vec3 corrected_up = cross(side, forward);
        Mat4 m = identity();
        m.at(0,0) = side.x; m.at(0,1) = side.y; m.at(0,2) = side.z; m.at(0,3) = -dot(side, eye);
        m.at(1,0) = corrected_up.x; m.at(1,1) = corrected_up.y; m.at(1,2) = corrected_up.z; m.at(1,3) = -dot(corrected_up, eye);
        m.at(2,0) = -forward.x; m.at(2,1) = -forward.y; m.at(2,2) = -forward.z; m.at(2,3) = dot(forward, eye);
        return m;
    }

    Vec4 transform(const Vec4& v) const {
        return {
            at(0,0)*v.x + at(0,1)*v.y + at(0,2)*v.z + at(0,3)*v.w,
            at(1,0)*v.x + at(1,1)*v.y + at(1,2)*v.z + at(1,3)*v.w,
            at(2,0)*v.x + at(2,1)*v.y + at(2,2)*v.z + at(2,3)*v.w,
            at(3,0)*v.x + at(3,1)*v.y + at(3,2)*v.z + at(3,3)*v.w
        };
    }
    Vec3 transform_point(const Vec3& point) const {
        const Vec4 result = transform({point.x, point.y, point.z, 1.0});
        if (std::abs(result.w) < 1e-12) throw std::runtime_error("Point transformed to zero homogeneous w");
        return {result.x/result.w, result.y/result.w, result.z/result.w};
    }
};

inline Mat4 operator*(const Mat4& a, const Mat4& b) {
    Mat4 result{};
    for (std::size_t row = 0; row < 4; ++row)
        for (std::size_t column = 0; column < 4; ++column)
            for (std::size_t k = 0; k < 4; ++k)
                result.at(row, column) += a.at(row, k) * b.at(k, column);
    return result;
}

inline Mat4 compose_transform(const Transform& transform) {
    constexpr double pi = 3.14159265358979323846;
    constexpr double to_radians = pi / 180.0;
    return Mat4::translation(transform.position) *
           Mat4::rotation_z(transform.rotation.z * to_radians) *
           Mat4::rotation_y(transform.rotation.y * to_radians) *
           Mat4::rotation_x(transform.rotation.x * to_radians) *
           Mat4::scaling(transform.scale);
}

} // namespace warworld
