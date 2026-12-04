# Warworld GPU Host Agent

An authenticated adapter for a machine that already has an NVIDIA GPU and a separately installed Warworld streaming runtime.

## Safety and scope

- It does not install GPU drivers, create cloud instances, encode the game, or provide WebRTC by itself.
- It detects NVIDIA hardware with `nvidia-smi`.
- It verifies the player's Supabase access token against Auth before allocating a session. The raw access token is never passed to the GPU runner.
- It requests a short-lived signaling session from the private signaling service using a provider key. The browser receives only the signed player token; the runner receives only the separate signed host token.
- It calls fixed executable paths configured by the operator. Commands run without a shell and receive one JSON document on stdin.
- It reserves capacity before asynchronous GPU/session startup to prevent parallel requests exceeding the configured limit.
- Keep the agent on a private network or behind HTTPS. Never expose its bearer token or signaling provider key to browser code.

## Setup

1. Install Node.js 20+ and NVIDIA drivers; confirm `nvidia-smi` works.
2. Install a real Warworld GPU streaming runtime and create trusted start/stop runner executables.
3. Configure Supabase URL + publishable key, the host-agent token, the private signaling endpoint/key and absolute runner paths.
4. Run `npm test`, `npm run check`, then `npm start`.
5. Configure the provider manager with this agent's HTTPS URL and the same private host-agent token.

The start runner is intentionally external: the exact game capture/encoder/WebRTC stack depends on the GPU host and must be validated before this agent can create playable sessions.

## Run on a PC with an NVIDIA GPU

This is a self-hosted GPU option, not a free remote cloud GPU. The PC must stay powered on and connected to the internet while a player uses it.

1. Install NVIDIA drivers and Docker Desktop/Compose with GPU support. Confirm the host can run `nvidia-smi`.
2. Copy `.env.example` to `.env` and fill it in locally. Never send secrets in chat or commit the file.
3. Put real `start-session` and `stop-session` executables in `runners/`. The contract is documented in [runners/README.md](runners/README.md). No pretend runner is included because it would create a black screen.
4. Start the private agent with `docker compose up -d --build`. The API is bound to localhost only.
5. For remote access, a parent/guardian can configure a Cloudflare Tunnel and route a dedicated HTTPS hostname to `http://warworld-gpu-host-agent:3200`. Add the tunnel token to the local `.env`, then run `docker compose --profile tunnel up -d`.
6. Add that HTTPS hostname and the host-agent token to the provider manager's private `WARWORLD_GPU_PROVIDERS` configuration.

Do not expose port 3200 directly to the internet. Use HTTPS through a trusted tunnel/reverse proxy and keep the host-agent token private. Cloudflare account setup and any third-party terms should be handled with a parent/guardian.

This PC-hosted path is free of GPU rental charges, but it uses the PC's electricity, internet upload bandwidth and GPU. It is not an always-on cloud server.


## Runner contract

The start executable receives one JSON object on stdin:

`{ "game":"warworld-web", "userId":"<verified UUID>", "signalingSessionId":"<UUID>", "signalingUrl":"wss://...", "hostToken":"<private short-lived token>", "client":"web|android", "quality":"auto|1080p60" }`

It must print one JSON object to stdout:

`{ "sessionId":"provider-runtime-id", "status":"starting" }`

The stop executable receives:

`{ "sessionId":"provider-runtime-id", "userId":"<verified UUID>" }`

Never log or return the host token. The host runner uses it to authenticate as the host peer on the signaling WebSocket.

## API

- `GET /health` (authenticated): GPU detection, active/pending session count and capacity.
- `POST /v1/sessions` (authenticated): verifies `x-warworld-player-token` with Supabase, requests distinct player/host signaling tokens, then starts the runner.
- `DELETE /v1/sessions/:sessionId` (authenticated): stops the matching runner and revokes its signaling room.

## Tests

`npm test` includes helper tests and a local end-to-end test with fake Supabase Auth, fake NVIDIA detection and fake runner executables. It checks login validation, player/host token separation, capacity, start/stop and signaling-session revocation. These tests do not prove that a real GPU encoder or video stream works.

No live Warworld deployment is changed by this service.
