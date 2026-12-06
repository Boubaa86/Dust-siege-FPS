# TITAN: WILD FRONTIER

Standalone third-person exploration, survival and building game project inside TITAN ENGINE.

## Current status — v0.1.0
Playable WebGL prototype, **not yet an AAA release**. Includes a procedural valley, third-person movement, touch controls, resource gathering, basic shelter construction, wandering deer, day/night and local browser saves.

## Run
Open index.html through TITAN ENGINE or a static web server. Three.js is loaded from jsDelivr, so an internet connection is needed for the initial runtime load.

## Controls
- PC: WASD/arrows move, Shift sprint, E gather, drag mouse to orbit camera.
- Android: virtual joystick and touch action buttons.

## AAA production target
The target is a premium Android + PC third-person open-world adventure. Read AAA_PRODUCTION_BLUEPRINT.md for quality pillars, modular architecture, platform budgets, asset requirements and production gates. Read asset-pipeline.json for machine-readable content rules.

## Important honesty
AAA is not achieved by increasing texture quality alone. The project still needs a polished vertical slice, authored world content, full animation, robust collision/physics, wildlife AI, inventory/crafting/quests, audio, native Android/PC builds, real-device optimization and extensive QA. The production blueprint defines these gates; it does not claim they are already implemented.

## Preservation
Wild Frontier remains in its own folder. WARWORLD source files and existing TITAN ENGINE tools are not modified by the game runtime.