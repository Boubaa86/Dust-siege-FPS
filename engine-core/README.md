# WARWORLD ENGINE STUDIO — Native Engine Core

Independent C++20 engine foundation. It does not embed or require another game engine.

## Implemented in milestone 0.3
- `.wproj` version 1 project reader and format checks.
- Native scene graph entities with stable IDs, names, parent links, transforms and typed JSON components.
- Legacy editor `objects[]` scene import into native entities.
- Scene editing operations: create, reparent, add component and safe/cascade removal.
- Scene validation: duplicate IDs, missing parents, parent cycles, empty names and non-finite transforms.
- Built-in component metadata registry for camera, mesh renderer, lights, audio, physics and animation.
- `--inspect` and `--validate` command-line project checks.
- CTest tests for legacy import, hierarchy, components, editing operations and invalid graphs.

## Build
Requires CMake 3.20+, a C++20 compiler and nlohmann-json 3.11+ (for example via vcpkg on Windows).

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
ctest --test-dir build --output-on-failure
./build/warworld-engine --inspect path/to/MyGame.wproj
./build/warworld-engine --validate path/to/MyGame.wproj
```

On Windows, run the executable from `build/Release/warworld-engine.exe`.

## Not implemented yet
The scene graph and metadata registry are native core modules. Rendering, physics simulation, audio playback, animation evaluation, scripting execution and native Android/Windows game packaging are still future milestones. APK/EXE compilation is not yet available.