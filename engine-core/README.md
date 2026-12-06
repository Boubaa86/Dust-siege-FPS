# WARWORLD ENGINE STUDIO — Native Engine Core

Independent C++20 engine foundation. It does not embed or require another game engine.

## Implemented in milestone 0.3
- `.wproj` version 1 project reader.
- Native scene graph entities with stable IDs, names, optional parent links, transforms and typed JSON components.
- Legacy editor `objects[]` scene import into native entities.
- Scene validation: duplicate IDs, missing parents, parent cycles, empty names and non-finite transforms.
- `--inspect` and `--validate` command-line project checks.
- CTest unit tests for legacy import, hierarchy, components and invalid graphs.

## Build
Requires CMake 3.20+, a C++20 compiler and nlohmann-json 3.11+.

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
ctest --test-dir build --output-on-failure
./build/warworld-engine --inspect path/to/MyGame.wproj
./build/warworld-engine --validate path/to/MyGame.wproj
```

The scene graph is a working core module, not a finished renderer or complete game runtime. Rendering, physics, animation, scripting and native Android/Windows packaging remain future milestones. APK/EXE compilation is not yet available.