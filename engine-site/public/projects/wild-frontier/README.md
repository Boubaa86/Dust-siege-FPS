# TITAN: WILD FRONTIER

Standalone third-person exploration, survival and building game project inside TITAN ENGINE.

## Current status — v0.10.0
Playable WebGL prototype, **not yet an AAA release**. Includes a procedural valley, third-person movement, touch controls, resource gathering, shelter construction, stamina, reactive deer, a persistent campfire crafting station, cooked meals, day/night and local browser saves.

## Run
Open index.html through TITAN ENGINE or a static web server. Three.js is loaded from jsDelivr, so an internet connection is needed for the initial runtime load.

## Controls
- PC: WASD/arrows move, Shift sprint, E gather, drag mouse to orbit camera; use the Atelier button for campfire crafting and cooking.
- Android: virtual joystick and touch action buttons, including Atelier.
- Expedition quest: build the shelter, craft the campfire, cook a meal, then eat it. Quest progress is saved locally.
- Campfire recipe: 6 wood + 3 stone (unlocked after the shelter). Cook one meal with 2 berries while near the fire; eating a meal restores 45 stamina.

## AAA production target
The target is a premium Android + PC third-person open-world adventure. Read AAA_PRODUCTION_BLUEPRINT.md for quality pillars, modular architecture, platform budgets, asset requirements and production gates. Read asset-pipeline.json for machine-readable content rules.

## Important honesty
AAA is not achieved by increasing texture quality alone. The project still needs a polished vertical slice, authored world content, full animation, robust collision/physics, wildlife AI, expanded inventory/crafting/quests, audio, native Android/PC builds, real-device optimization and extensive QA. The production blueprint defines these gates; it does not claim they are already implemented.

## Preservation
Wild Frontier remains in its own folder. WARWORLD source files and existing TITAN ENGINE tools are not modified by the game runtime.
## External 3D assets (v0.9.0)

- Low Poly Tree — Mint CC0 1.0: https://mint.gg/free-3d-models/low-poly-tree
- Low Poly Grass Clump — Mint CC0 1.0: https://mint.gg/free-3d-models/low-poly-grass-clump
- Low Poly Soldier — Mint CC0 1.0: https://mint.gg/free-3d-models/low-poly-soldier
- GLB delivery URLs are served by cdn.mint.gg. Models are loaded at runtime through Three.js GLTFLoader. Procedural fallbacks remain active if a model cannot be fetched.

## Compte et sauvegarde cloud (v0.10.0)

- Depuis l'écran d'accueil, ouvre **Compte & sauvegarde cloud** pour créer un compte ou te connecter par e-mail.
- Les progrès sont stockés localement en continu et synchronisés au compte quand une session est ouverte.
- La partie peut toujours être jouée sans compte; les données locales restent le secours.
- La restauration cloud se fait à la connexion, puis sauvegarde auto périodique (30 s) et à la pause.
- Backend: Supabase Auth + Edge Function `wild-frontier-save`; les secrets privilégiés restent côté fonction.
- Table `titan_wild_frontier_saves` avec RLS par propriétaire.
