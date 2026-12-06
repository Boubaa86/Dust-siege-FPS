#include <cassert>
#include <filesystem>
#include <fstream>
#include "warworld/renderer.hpp"

int main() {
    warworld::RenderTarget target(32, 32);
    target.clear({8, 10, 12, 255});
    const warworld::RasterVertex a{-0.8f, -0.8f, 0.5f, {0, 255, 0, 255}};
    const warworld::RasterVertex b{ 0.8f, -0.8f, 0.5f, {0, 255, 0, 255}};
    const warworld::RasterVertex c{ 0.0f,  0.8f, 0.5f, {0, 255, 0, 255}};
    warworld::SoftwareRasterizer::draw_triangle(target, a, b, c);

    const warworld::RasterVertex front_a{-0.8f, -0.8f, -0.5f, {255, 0, 0, 255}};
    const warworld::RasterVertex front_b{ 0.8f, -0.8f, -0.5f, {255, 0, 0, 255}};
    const warworld::RasterVertex front_c{ 0.0f,  0.8f, -0.5f, {255, 0, 0, 255}};
    warworld::SoftwareRasterizer::draw_triangle(target, front_a, front_b, front_c);

    const warworld::RasterVertex far_a{-0.8f, -0.8f, 0.9f, {0, 0, 255, 255}};
    const warworld::RasterVertex far_b{ 0.8f, -0.8f, 0.9f, {0, 0, 255, 255}};
    const warworld::RasterVertex far_c{ 0.0f,  0.8f, 0.9f, {0, 0, 255, 255}};
    warworld::SoftwareRasterizer::draw_triangle(target, far_a, far_b, far_c);

    const auto center = target.pixel(16, 16);
    assert(center.r > 240 && center.g < 10 && center.b < 10);
    const auto outside = target.pixel(0, 0);
    assert(outside.r == 8 && outside.g == 10 && outside.b == 12);

    const auto output = std::filesystem::temp_directory_path() / "warworld-renderer-test.ppm";
    target.write_ppm(output.string());
    assert(std::filesystem::file_size(output) > 32 * 32 * 3);
    std::filesystem::remove(output);
    return 0;
}
