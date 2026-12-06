# Vulkan backend bootstrap v0

Adds an optional native Vulkan 1.1 device layer.

## Implemented
- Owns a Vulkan instance with RAII cleanup.
- Enumerates physical devices and selects one with a graphics queue.
- Creates the logical device and retrieves its graphics queue.
- Creates a transient/resettable command pool.
- Exposes the selected GPU name for diagnostics.
- Cleans up correctly when construction fails partway through.

## Not implemented yet
This is the GPU-device foundation, **not yet a real-time renderer**. It does not create a window surface or swapchain, submit frame commands, upload meshes/textures, compile shaders, draw indexed geometry, implement PBR lighting, shadows, post-processing, or render the editor viewport. Those are later milestones.

## Build
Vulkan is optional for the rest of the core. When Vulkan development files are installed, CMake builds the warworld-vulkan library and its device smoke test. The test needs a working Vulkan implementation; CI installs Mesa's software Vulkan driver.
