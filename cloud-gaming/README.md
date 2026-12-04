# WARWORLD CLOUD GAMING

This is an isolated, additive cloud-streaming foundation for the existing browser game. It does **not** replace or edit the current game, Hub, Supabase integration, Render game site, or APK.

## Current game baseline

- Game entry point: `warworld-v26.2-index.html`
- Render static game: `https://dust-siege-game-v9.onrender.com`
- Existing game API: `https://dust-siege-server-1.onrender.com`
- Existing Hub: `https://dust-siege-hub.onrender.com`
- Existing account, save, shop and player services remain authoritative.

The current game is a browser-based Three.js/WebGL application. It has no WebRTC client or remote-rendering integration today. Therefore this first milestone creates a separate session gateway contract without changing the game runtime.

## Architecture

1. **Existing browser game** remains the playable fallback and source of truth for gameplay.
2. **Cloud gateway** authenticates/limits session requests and brokers them to a GPU streaming provider.
3. **GPU worker** runs the unchanged browser game in a hardware-accelerated browser session and captures/encodes its output.
4. **WebRTC transport** delivers video/audio to the browser or Android WebView and returns input events.
5. **Existing game API + Supabase** continue to own profiles, currency, inventory, saves and community data.

The gateway is provider-neutral. It does not pretend that a Render web service has a GPU. The actual GPU worker must run on a GPU-capable host in a supported region. Frankfurt is the preferred first region for a France-based audience, subject to provider availability and measured latency.

## Proposed streaming stack

- **Selkies** is the first streaming technology to prototype. It provides a browser-based remote desktop/application stream, GPU-aware capture/encoding, and optional WebRTC transport. It can run in a GPU-enabled container; a TURN service may be required depending on network topology. See [Selkies documentation](https://docs.selkies.io/latest/start/) and [project site](https://selkies.io/).
- **Runpod GPU Pods** are the first host candidate to cost-check because they support custom containers and on-demand GPU instances. This is a candidate, not a provisioned resource. See [Runpod pricing](https://www.runpod.io/pricing).
- **Render** remains suitable for the lightweight gateway/API, not the GPU rendering worker.

The first technical spike should run one isolated browser session containing the existing Warworld HTML page, then verify GPU acceleration, input capture, sound, browser compatibility, WebRTC connectivity and session cleanup before integrating the game menu.

## Gateway

Node.js 20+, built-in modules only:

- `GET /health`: liveness check.
- `GET /api/cloud/capabilities`: tells clients whether streaming is configured.
- `POST /api/cloud/sessions`: requests a streaming session from the configured provider.
- `DELETE /api/cloud/sessions/:sessionId`: requests session shutdown.

Required environment:
- `WARWORLD_STREAM_PROVIDER_URL`: HTTPS base URL for the private provider adapter.
- `WARWORLD_STREAM_PROVIDER_TOKEN`: private server-side provider credential.
- `WARWORLD_ALLOWED_ORIGINS`: comma-separated exact origins allowed to call the gateway.

Optional:
- `PORT`: supplied by Render.
- `WARWORLD_STREAM_PROVIDER_TIMEOUT_MS`: defaults to 8000.

The gateway never returns the provider credential. It forwards the caller's existing bearer token to the provider as player identity context; the provider must validate it against the existing Warworld auth system before allocating a session.

## Provider adapter contract

The configured provider must expose:
- `POST /v1/sessions` with JSON `{ "game": "warworld-web", "client": "web|android", "quality": "auto|1080p60" }`.
- `DELETE /v1/sessions/:sessionId`.

A successful create response should contain:
`{ "sessionId": "...", "status": "starting|ready", "signalingUrl": "wss://...", "sessionToken": "...", "expiresAt": "ISO-8601" }`.

The client must connect to the returned signaling URL using WebRTC. Do not put provider admin credentials in browser code.

## Rollout / no-regression rules

1. Keep this branch isolated until the gateway contract and provider have been tested.
2. Deploy the gateway separately; do not change the existing Render game site's build command or publish path.
3. Configure an actual GPU provider and private environment values before enabling session creation.
4. Add an opt-in **Play via Cloud** route to the game only after the WebRTC client is implemented and tested. Keep the current local-WebGL Play route as fallback.
5. Verify menu, every mode, map loading, HUD/crosshair, touch controls, shop, avatar, wallet, saves, multiplayer, Hub and reconnect behaviour before rollout.
6. Only promote the cloud route after real device tests on desktop and Android.

## Important performance truth

Cloud streaming reduces the amount of 3D rendering work performed by a phone, but it does not automatically make startup faster. The game still has to start on the remote GPU, and video streaming adds network latency and bandwidth use. Measure cold-start time, time-to-first-frame, end-to-end input latency, frame rate, bitrate, packet loss and reconnect success. Target 1080p/60 only when the GPU and network can sustain it; adapt resolution and bitrate dynamically.

## Cost and safety

Do not provision paid GPU capacity until the provider, hourly price, idle shutdown and maximum concurrent sessions are known and explicitly approved. Use short-lived session tokens, HTTPS/WSS, per-player quotas, strict origin allowlists and automatic session expiry. Never commit secrets.
