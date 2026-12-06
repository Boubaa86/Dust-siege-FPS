#pragma once
#include <vulkan/vulkan.h>
#include <cstdint>
#include <string>
namespace warworld {
class VulkanDevice {
public:
 explicit VulkanDevice(const std::string& application_name="WARWORLD ENGINE STUDIO");
 ~VulkanDevice();
 VulkanDevice(const VulkanDevice&)=delete;
 VulkanDevice& operator=(const VulkanDevice&)=delete;
 VulkanDevice(VulkanDevice&&)=delete;
 VulkanDevice& operator=(VulkanDevice&&)=delete;
 VkInstance instance() const noexcept { return instance_; }
 VkPhysicalDevice physical_device() const noexcept { return physical_device_; }
 VkDevice device() const noexcept { return device_; }
 VkQueue graphics_queue() const noexcept { return graphics_queue_; }
 std::uint32_t graphics_queue_family() const noexcept { return graphics_queue_family_; }
 VkCommandPool command_pool() const noexcept { return command_pool_; }
 std::string device_name() const;
private:
 void destroy() noexcept;
 VkInstance instance_{VK_NULL_HANDLE}; VkPhysicalDevice physical_device_{VK_NULL_HANDLE};
 VkDevice device_{VK_NULL_HANDLE}; VkQueue graphics_queue_{VK_NULL_HANDLE};
 VkCommandPool command_pool_{VK_NULL_HANDLE}; std::uint32_t graphics_queue_family_{0};
};
}
