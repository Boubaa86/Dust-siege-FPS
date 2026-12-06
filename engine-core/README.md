# WARWORLD ENGINE STUDIO — Engine Core

This is the independent native-engine foundation. It does not embed or require Godot, Unity, or Unreal.

## Current status
- Project container: `.wproj`, JSON, version 1.
- Scene payload: versioned object list with stable object identifiers planned for the next migration.
- Native C++ core: initial command-line project inspection scaffold.
- Renderer, physics, animation, scripting VM and platform packagers: not implemented yet.

## Build
Requires CMake 3.20+, a C++20 compiler and nlohmann-json 3.11+.

```sh
cmake -S . -B build
cmake --build build --config Release
./build/warworld-engine --inspect path/to/MyGame.wproj
```

This is a foundation, not a finished game runtime or APK/EXE compiler.
