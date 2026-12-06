# WARWORLD HTML V26.2 — Consolidation & 200-feature roadmap

## Scope
Primary target: `warworld-v26.2-index.html` (mobile-first HTML/Three.js game).
This plan is additive. Do not delete, rename, or replace existing game systems, menus, modes, HUD, economy, auth, networking, or touch controls. Unity6 and Godot4 are out of scope for this selected track.

## Consolidation gate (must pass before feature work)
- Preserve and smoke-test the menu and mode selector (`#menu`, `#modes`).
- Preserve HUD and aiming controls (`#hud`, `#aimb`).
- Preserve weapon and map selectors (`#dsa-weapons`, `#dsu-maps`).
- Preserve shop balance/items/open/close (`#dsShopBalance`, `#dsShopItems`, `#dsShopOpen`, `#dsShopClose`).
- Preserve login/touch repairs and mobile menu z-index safeguards.
- Run the repository audit script and existing CI validation workflows.
- Test mobile portrait/landscape, desktop, offline startup failure messaging, and all current modes.
- Take a baseline backup and make each subsequent feature independently revertible.
- Never mark a check as passed without actually running it; attach test evidence to releases.

## Implementation order
1. Stabilization: broken references, syntax, startup sequence, responsive UI, touch target regressions, save/load safety.
2. Baseline gameplay: movement, map loading, HUD, weapons, shop/economy, bots, mode transitions.
3. Content additions: environment, character cosmetics, vehicles, missions, progression.
4. Online: auth/session, server-authoritative gameplay, matchmaking, moderation, telemetry and anti-cheat.
5. High-cost/infra features: streamed world, advanced rendering, large-player servers, cloud play.
6. Final regression, device profiling, accessibility, and release validation.

## Feature catalog — 200 ideas (planned, not yet implemented)

### World and environments (1–20)
1. Open-world regions; 2. French-inspired explorable towns; 3. Dense forests; 4. Climbable mountains; 5. Beaches; 6. Desert biomes; 7. Dynamic roads; 8. Enterable buildings; 9. Detailed interiors; 10. Secret bunkers; 11. Large bases; 12. Airfields; 13. Ports; 14. Rivers; 15. Lakes; 16. Bridge variants; 17. Procedural map option; 18. GPS and manual map search; 19. Persistent map changes; 20. Day/night cycle.
### Rendering and atmosphere (21–40)
21. PC ray-tracing option where supported; 22. Global illumination; 23. Dynamic shadows; 24. Reflections; 25. Volumetric fog; 26. Rain and puddles; 27. Snow cover; 28. Sandstorms; 29. Lightning; 30. Dynamic sun; 31. High-resolution textures; 32. Optional ultra textures; 33. Environment destruction; 34. Surface impact decals; 35. Mud footprints; 36. Contextual camouflage; 37. Smoke effects; 38. Dust particles; 39. LOD and culling; 40. Graphics presets from low to ultra.
### Soldier and character (41–60)
41. Detailed soldier models; 42. Walk animations; 43. Stamina-based sprint; 44. Slide; 45. Vaulting; 46. Obstacle traversal; 47. Reload animations; 48. Non-graphic visual damage; 49. Healing system; 50. Face customization; 51. Facial hair; 52. Hairstyles; 53. Uniforms; 54. Helmet accessories; 55. Tactical vests; 56. Backpacks; 57. Gloves and boots; 58. Squad animations; 59. Emotes; 60. Fatigue system.
### Gameplay systems (61–80)
61. Weapon categories; 62. Contextual recoil; 63. Movement-based spread; 64. Spatial weapon audio; 65. Attachments; 66. Ammo inventory; 67. Reload logic; 68. Optics; 69. Third-person view; 70. First-person immersion; 71. Training mode; 72. Stealth missions; 73. Defense missions; 74. Escort missions; 75. Zone capture; 76. Cover system; 77. Advanced bots; 78. Sound-reactive AI; 79. Search behavior; 80. Adaptive difficulty.
### Vehicles (81–100)
81. Jeeps; 82. APCs; 83. Tanks; 84. Helicopters; 85. Aircraft; 86. Trucks; 87. Motorcycles; 88. Wheel physics; 89. Fuel; 90. Vehicle repair; 91. Cosmetic damage; 92. Animated doors; 93. Passenger seats; 94. Squad transport; 95. Convoys; 96. Garage; 97. Vehicle customization; 98. Vehicle camouflage; 99. Parking; 100. Abandoned vehicles.
### Multiplayer and servers (101–120)
101. Global multiplayer; 102. Persistent servers; 103. Matchmaking; 104. Server browser; 105. Private matches; 106. Scalable player caps; 107. Text chat; 108. Optional voice chat; 109. Friends; 110. Party invites; 111. Squads; 112. Global leaderboard; 113. Squad rankings; 114. Clans; 115. Clan creation; 116. Clan competitions; 117. Match history; 118. Player stats; 119. Reconnect; 120. Server-side anti-cheat.
### Progression and economy (121–140)
121. XP; 122. Player levels; 123. Ranks; 124. Earnable currency; 125. In-game store; 126. Soldier cosmetics; 127. Vehicle cosmetics; 128. Unlocks; 129. Daily challenges; 130. Weekly challenges; 131. Secret objectives; 132. Login rewards; 133. Free progression pass; 134. Achievements; 135. Medals; 136. Prestige; 137. Skill tree; 138. Squad rewards; 139. Inventory; 140. Earned reward crates (no pay-to-win).
### Game modes (141–160)
141. Solo campaign; 142. Multiplayer; 143. Battle Royale; 144. Fictional zombie mode; 145. Survival; 146. Conquest; 147. Domination; 148. Escort; 149. Base defense; 150. Boss Rush; 151. Total War; 152. Creative; 153. Parkour; 154. Training; 155. Precision challenge; 156. Convoy escort; 157. Capture the flag; 158. Clan war; 159. Real-world-inspired exploration with privacy-safe location handling; 160. Sandbox.
### AI and procedural tech (161–180)
161. Allied squad AI; 162. Enemy AI; 163. Squad commands; 164. AI vehicle driving; 165. AI cover seeking; 166. AI squad communication; 167. Mission generation; 168. Map generation; 169. Building generation; 170. Weather simulation; 171. Traffic simulation; 172. Ambient civilian AI in fictional settings; 173. Navigation; 174. Boss AI; 175. Adaptive challenge; 176. Animation assistance; 177. Dialogue generation; 178. Scenario generation; 179. Cheat detection; 180. Performance optimization.
### Editor, export and ecosystem (181–200)
181. Map editor; 182. Terrain editor; 183. Building editor; 184. FBX import; 185. GLB import; 186. Texture import; 187. Visual scripting; 188. Script compilation; 189. HTML export; 190. Android APK build pipeline; 191. Windows EXE pipeline; 192. Live preview; 193. Plugin system; 194. 3D asset library; 195. Material editor; 196. Animation editor; 197. Versioned backups; 198. WARWORLD Hub publishing; 199. Integrated AI assistant; 200. Safe automated project upgrades with regression gates.

## Release rule
A feature is “implemented” only when code is merged, its required assets/services exist, the related tests pass, and the feature is verified on target devices. Graphics and server-scale ambitions are capability-gated; the roadmap does not promise that browser/mobile hardware supports every AAA effect.
