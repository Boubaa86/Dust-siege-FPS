cmake_minimum_required(VERSION 3.20)
project(WarworldEngineCore VERSION 0.10.0 LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
find_package(nlohmann_json 3.11 REQUIRED)

add_executable(warworld-engine src/main.cpp)
target_include_directories(warworld-engine PRIVATE include)
target_link_libraries(warworld-engine PRIVATE nlohmann_json::nlohmann_json)

include(CTest)
if(BUILD_TESTING)
  add_executable(warworld-scene-tests tests/scene_tests.cpp)
  add_executable(warworld-prefab-tests tests/prefab_tests.cpp)
  add_executable(warworld-asset-tests tests/asset_database_tests.cpp)
  add_executable(warworld-scanner-tests tests/asset_scanner_tests.cpp)
  add_executable(warworld-renderer-tests tests/renderer_tests.cpp)
  add_executable(warworld-math-tests tests/math_tests.cpp)
  add_executable(warworld-physics-tests tests/physics_tests.cpp)

  foreach(target
      warworld-scene-tests warworld-prefab-tests warworld-asset-tests
      warworld-scanner-tests warworld-renderer-tests warworld-math-tests
      warworld-physics-tests)
    target_include_directories(${target} PRIVATE include)
    target_link_libraries(${target} PRIVATE nlohmann_json::nlohmann_json)
    add_test(NAME ${target} COMMAND ${target})
  endforeach()
endif()

if(MSVC)
  target_compile_options(warworld-engine PRIVATE /W4 /permissive-)
  if(BUILD_TESTING)
    foreach(target
        warworld-scene-tests warworld-prefab-tests warworld-asset-tests
        warworld-scanner-tests warworld-renderer-tests warworld-math-tests
        warworld-physics-tests)
      target_compile_options(${target} PRIVATE /W4 /permissive- /UNDEBUG)
    endforeach()
  endif()
else()
  target_compile_options(warworld-engine PRIVATE -Wall -Wextra -Wpedantic)
  if(BUILD_TESTING)
    foreach(target
        warworld-scene-tests warworld-prefab-tests warworld-asset-tests
        warworld-scanner-tests warworld-renderer-tests warworld-math-tests
        warworld-physics-tests)
      target_compile_options(${target} PRIVATE -Wall -Wextra -Wpedantic -UNDEBUG)
    endforeach()
  endif()
endif()
