# Warworld Cloud — strict €0 streaming plan

## Decision

The target remains real remote rendering and video/audio streaming to the browser or Android WebView. The budget is strictly €0: no paid GPU, paid TURN relay, paid database tier, paid bandwidth, or trial that silently converts to billing.

**Important feasibility limit:** a permanent, always-on public cloud gaming server with a dedicated GPU and predictable performance cannot be promised at €0. Free GPU notebook services are not a production hosting substitute. In particular, Google Colab explicitly prohibits hosting media streaming services and remote proxies on its managed runtimes; do not use it to tunnel or host Warworld streaming. Kaggle free GPU notebooks are intended for interactive notebook computation, have limited/queued GPU availability, and are not an always-on game-host contract.

## Safe zero-cost modes

1. **Development / integration:** use a local machine the user controls as the GPU worker, only if it has a compatible GPU and hardware video encoder. Selkies can be used to validate browser streaming. If there is no compatible GPU, software encoding may work as a functional demo but is not expected to deliver good 3D gaming performance.
2. **Public gateway:** keep the existing Render free web service for lightweight authentication/session brokering only. It must not render the game or relay high-bandwidth video.
3. **Connectivity:** use public STUN for initial tests. TURN is only needed when direct peer connectivity fails. Do not promise universal connectivity without a reachable TURN relay; do not run an unauthorized relay on notebook services.
4. **No-host mode:** if no GPU worker is online, the cloud capabilities endpoint must report streaming unavailable and the existing local WebGL game remains available. Do not show a fake “connecting” spinner indefinitely.

## Architecture

- Existing Warworld HTML/Three.js game remains the source build and is not rewritten.
- Render Cloud Gateway authenticates the existing player and creates/ends short-lived sessions.
- A private worker adapter allocates a local/self-hosted GPU worker and starts the existing game in a hardware-accelerated browser.
- Selkies captures desktop/application output and provides browser delivery; use WebRTC mode when validated on the target browser/device.
- Browser player receives video/audio and sends bounded input events back to the remote session.
- Existing Render game API and Supabase remain authoritative for account, profile, wallet, inventory, shop, saves and multiplayer data. The stream worker must not create a second wallet or independent player profile.

## Session lifecycle

1. Player chooses Play via Cloud; this is opt-in and separate from the current Play button.
2. Gateway validates the player's existing bearer token and origin, then checks provider health/capacity.
3. If no worker is available, return a clear 503 CLOUD_UNAVAILABLE response immediately and keep local play usable.
4. If a worker is available, issue a short-lived, player-bound session token; never expose provider/admin credentials.
5. Worker launches the existing game build, verifies the game-ready signal, and returns a one-time signaling endpoint.
6. Browser establishes WebRTC, attaches media tracks, and sends only allowlisted controls.
7. On leave, timeout, network loss or token expiry, close peer connections and stop the worker/session.
8. Enforce per-player session limits, idle timeout, rate limits and automatic cleanup.

## Required milestones before public enablement

- [ ] Run gateway unit/security tests and CI; fix failures.
- [ ] Validate Supabase JWT verification against the real existing project without exposing service-role keys.
- [ ] Run Selkies on a user-controlled compatible GPU host; verify hardware encoding (not just GPU visibility).
- [ ] Test WebRTC on mobile Chrome and Android WebView, including restrictive NAT/mobile networks.
- [ ] Test direct STUN and document TURN failure cases.
- [ ] Implement a real worker/provider adapter; mock provider is development-only.
- [ ] Implement the actual WebRTC player and touch-control mapping.
- [ ] Add the cloud button behind a feature flag; preserve local WebGL fallback.
- [ ] Regression-test all modes, maps, menus, HUD/crosshair, touch controls, shop, avatar, wallet, saves, multiplayer, Hub and reconnect.
- [ ] Confirm no billing can occur and all infrastructure is within the €0 limit before public deployment.

## Performance targets (measured, not promised)

Start with adaptive 720p/30 and only offer 1080p/60 when the worker and connection sustain it. Record time-to-first-frame, end-to-end input latency, FPS, bitrate, packet loss, reconnect rate and worker startup time. A phone benefits from offloaded rendering, but streaming still depends on server GPU, network quality and startup time.

## Current status

The repository has gateway/session groundwork and draft pull requests. A mock provider, client scaffolding or Docker/Selkies instructions are not proof of a functioning GPU stream. No public game integration, GPU worker, production TURN relay or end-to-end stream should be marked complete until the milestones above pass. Keep the existing public game and Hub unchanged until then.
