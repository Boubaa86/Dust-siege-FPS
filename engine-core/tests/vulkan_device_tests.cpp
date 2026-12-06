#include <cassert>
#include <iostream>
#include "warworld/vulkan_device.hpp"
int main() {
 warworld::VulkanDevice gpu("WARWORLD ENGINE device test");
 assert(gpu.instance()!=VK_NULL_HANDLE); assert(gpu.physical_device()!=VK_NULL_HANDLE);
 assert(gpu.device()!=VK_NULL_HANDLE); assert(gpu.graphics_queue()!=VK_NULL_HANDLE);
 assert(gpu.command_pool()!=VK_NULL_HANDLE); assert(!gpu.device_name().empty());
 std::cout<<"Vulkan graphics device: "<<gpu.device_name()<<'\n';
}
