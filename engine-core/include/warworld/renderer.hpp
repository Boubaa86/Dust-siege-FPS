#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <limits>
#include <stdexcept>
#include <string>
#include <utility>
#include <vector>

namespace warworld {

struct Color8 {
    std::uint8_t r{0}, g{0}, b{0}, a{255};
};

struct RasterVertex {
    float x{0}, y{0}, z{0}; // normalized device coordinates
    Color8 color{};
};

class RenderTarget {
public:
    RenderTarget(std::uint32_t width, std::uint32_t height)
        : width_(width), height_(height), pixels_(checked_area(width, height)),
          depth_(checked_area(width, height), std::numeric_limits<float>::infinity()) {
        if (width == 0 || height == 0) throw std::runtime_error("Render target dimensions must be non-zero");
    }

    std::uint32_t width() const { return width_; }
    std::uint32_t height() const { return height_; }

    void clear(Color8 color = {0, 0, 0, 255}) {
        std::fill(pixels_.begin(), pixels_.end(), color);
        std::fill(depth_.begin(), depth_.end(), std::numeric_limits<float>::infinity());
    }

    const Color8& pixel(std::uint32_t x, std::uint32_t y) const {
        if (x >= width_ || y >= height_) throw std::out_of_range("Pixel coordinate outside render target");
        return pixels_[static_cast<std::size_t>(y) * width_ + x];
    }

    void write_ppm(const std::string& path) const {
        std::ofstream output(path, std::ios::binary);
        if (!output) throw std::runtime_error("Cannot write render target: " + path);
        output << "P6\n" << width_ << " " << height_ << "\n255\n";
        for (const auto& pixel : pixels_) {
            const char rgb[] = {static_cast<char>(pixel.r), static_cast<char>(pixel.g), static_cast<char>(pixel.b)};
            output.write(rgb, sizeof(rgb));
        }
        if (!output) throw std::runtime_error("Failed while writing render target: " + path);
    }

private:
    static std::size_t checked_area(std::uint32_t width, std::uint32_t height) {
        if (width == 0 || height == 0 ||
            static_cast<std::uint64_t>(width) * height > 64ULL * 1024ULL * 1024ULL)
            throw std::runtime_error("Invalid or excessively large render target");
        return static_cast<std::size_t>(width) * height;
    }

    std::uint32_t width_, height_;
    std::vector<Color8> pixels_;
    std::vector<float> depth_;

    friend class SoftwareRasterizer;
};

class SoftwareRasterizer {
    static float edge(float ax, float ay, float bx, float by, float px, float py) {
        return (px - ax) * (by - ay) - (py - ay) * (bx - ax);
    }

    static std::uint8_t channel(float value) {
        return static_cast<std::uint8_t>(std::clamp(std::lround(value), 0L, 255L));
    }

public:
    // Reference CPU triangle rasterizer. Vertices are already in normalized device space.
    // Smaller NDC z values are closer to the camera. This is not the final GPU renderer.
    static void draw_triangle(RenderTarget& target, const RasterVertex& a,
                              const RasterVertex& b, const RasterVertex& c) {
        const auto finite_vertex = [](const RasterVertex& v) {
            return std::isfinite(v.x) && std::isfinite(v.y) && std::isfinite(v.z);
        };
        if (!finite_vertex(a) || !finite_vertex(b) || !finite_vertex(c)) return;
        const auto screen = [&](const RasterVertex& v) {
            return std::pair<float, float>{
                (v.x * 0.5f + 0.5f) * static_cast<float>(target.width_ - 1),
                (0.5f - v.y * 0.5f) * static_cast<float>(target.height_ - 1)
            };
        };
        const auto [ax, ay] = screen(a);
        const auto [bx, by] = screen(b);
        const auto [cx, cy] = screen(c);
        const float area = edge(ax, ay, bx, by, cx, cy);
        if (std::abs(area) < 1e-7f) return;

        const float max_screen_x = static_cast<float>(target.width_ - 1);
        const float max_screen_y = static_cast<float>(target.height_ - 1);
        const int min_x = static_cast<int>(std::clamp(std::floor(std::min({ax, bx, cx})), 0.0f, max_screen_x));
        const int max_x = static_cast<int>(std::clamp(std::ceil(std::max({ax, bx, cx})), 0.0f, max_screen_x));
        const int min_y = static_cast<int>(std::clamp(std::floor(std::min({ay, by, cy})), 0.0f, max_screen_y));
        const int max_y = static_cast<int>(std::clamp(std::ceil(std::max({ay, by, cy})), 0.0f, max_screen_y));
        if (min_x > max_x || min_y > max_y) return;

        for (int y = min_y; y <= max_y; ++y) {
            for (int x = min_x; x <= max_x; ++x) {
                const float px = static_cast<float>(x) + 0.5f;
                const float py = static_cast<float>(y) + 0.5f;
                const float wa = edge(bx, by, cx, cy, px, py) / area;
                const float wb = edge(cx, cy, ax, ay, px, py) / area;
                const float wc = edge(ax, ay, bx, by, px, py) / area;
                constexpr float epsilon = -1e-6f;
                if (wa < epsilon || wb < epsilon || wc < epsilon) continue;

                const float z = wa * a.z + wb * b.z + wc * c.z;
                const auto index = static_cast<std::size_t>(y) * target.width_ + static_cast<std::size_t>(x);
                if (z >= target.depth_[index]) continue;
                target.depth_[index] = z;
                target.pixels_[index] = {
                    channel(wa * a.color.r + wb * b.color.r + wc * c.color.r),
                    channel(wa * a.color.g + wb * b.color.g + wc * c.color.g),
                    channel(wa * a.color.b + wb * b.color.b + wc * c.color.b),
                    channel(wa * a.color.a + wb * b.color.a + wc * c.color.a)
                };
            }
        }
    }
};

} // namespace warworld
