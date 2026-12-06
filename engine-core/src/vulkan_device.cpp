#include "warworld/vulkan_device.hpp"
#include <stdexcept>
#include <vector>
namespace warworld {
namespace {
void check_vk(VkResult r,const char* op) {
 if(r!=VK_SUCCESS) throw std::runtime_error(std::string(op)+" failed with VkResult "+std::to_string(static_cast<int>(r)));
}
}
VulkanDevice::VulkanDevice(const std::string& app_name) {
 if(app_name.empty()) throw std::runtime_error("Vulkan application name is required");
 VkApplicationInfo app{VK_STRUCTURE_TYPE_APPLICATION_INFO};
 app.pApplicationName=app_name.c_str(); app.applicationVersion=VK_MAKE_VERSION(0,1,0);
 app.pEngineName="WARWORLD ENGINE"; app.engineVersion=VK_MAKE_VERSION(0,1,0); app.apiVersion=VK_API_VERSION_1_1;
 VkInstanceCreateInfo ii{VK_STRUCTURE_TYPE_INSTANCE_CREATE_INFO}; ii.pApplicationInfo=&app;
 check_vk(vkCreateInstance(&ii,nullptr,&instance_),"vkCreateInstance");
 try {
  std::uint32_t count=0; check_vk(vkEnumeratePhysicalDevices(instance_,&count,nullptr),"vkEnumeratePhysicalDevices(count)");
  if(!count) throw std::runtime_error("No Vulkan-capable GPU was found");
  std::vector<VkPhysicalDevice> devices(count);
  check_vk(vkEnumeratePhysicalDevices(instance_,&count,devices.data()),"vkEnumeratePhysicalDevices(list)");
  bool found=false;
  for(auto candidate:devices) {
   std::uint32_t n=0; vkGetPhysicalDeviceQueueFamilyProperties(candidate,&n,nullptr);
   std::vector<VkQueueFamilyProperties> families(n); vkGetPhysicalDeviceQueueFamilyProperties(candidate,&n,families.data());
   for(std::uint32_t i=0;i<n;++i) if(families[i].queueCount&&(families[i].queueFlags&VK_QUEUE_GRAPHICS_BIT)) {
    physical_device_=candidate; graphics_queue_family_=i; found=true; break;
   }
   if(found) break;
  }
  if(!found) throw std::runtime_error("No Vulkan graphics queue is available");
  constexpr float priority=1.0f;
  VkDeviceQueueCreateInfo qi{VK_STRUCTURE_TYPE_DEVICE_QUEUE_CREATE_INFO};
  qi.queueFamilyIndex=graphics_queue_family_; qi.queueCount=1; qi.pQueuePriorities=&priority;
  VkPhysicalDeviceFeatures features{};
  VkDeviceCreateInfo di{VK_STRUCTURE_TYPE_DEVICE_CREATE_INFO};
  di.queueCreateInfoCount=1; di.pQueueCreateInfos=&qi; di.pEnabledFeatures=&features;
  check_vk(vkCreateDevice(physical_device_,&di,nullptr,&device_),"vkCreateDevice");
  vkGetDeviceQueue(device_,graphics_queue_family_,0,&graphics_queue_);
  VkCommandPoolCreateInfo pi{VK_STRUCTURE_TYPE_COMMAND_POOL_CREATE_INFO};
  pi.queueFamilyIndex=graphics_queue_family_; pi.flags=VK_COMMAND_POOL_CREATE_RESET_COMMAND_BUFFER_BIT|VK_COMMAND_POOL_CREATE_TRANSIENT_BIT;
  check_vk(vkCreateCommandPool(device_,&pi,nullptr,&command_pool_),"vkCreateCommandPool");
 } catch(...) { destroy(); throw; }
}
VulkanDevice::~VulkanDevice(){ destroy(); }
void VulkanDevice::destroy() noexcept {
 if(device_!=VK_NULL_HANDLE) {
  if(command_pool_!=VK_NULL_HANDLE) vkDestroyCommandPool(device_,command_pool_,nullptr);
  vkDestroyDevice(device_,nullptr);
 }
 command_pool_=VK_NULL_HANDLE; device_=VK_NULL_HANDLE; graphics_queue_=VK_NULL_HANDLE; physical_device_=VK_NULL_HANDLE;
 if(instance_!=VK_NULL_HANDLE) vkDestroyInstance(instance_,nullptr);
 instance_=VK_NULL_HANDLE;
}
std::string VulkanDevice::device_name() const {
 if(physical_device_==VK_NULL_HANDLE) return {};
 VkPhysicalDeviceProperties p{}; vkGetPhysicalDeviceProperties(physical_device_,&p); return p.deviceName;
}
}
