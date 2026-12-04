# Warworld GPU Host Agent

An authenticated adapter for a machine that already has an NVIDIA GPU and a separately installed Warworld streaming runtime.

## Safety and scope

- It does not install GPU drivers, create cloud instances, encode the game, or provide WebRTC by itself.
- It detects NVIDIA hardware with `nvidia-smi`.
- It verifies the player's Supabase access token against the Supabase Auth `/auth/v1/user` endpoint before starting a GPU session. Invalid or unverifiable tokens are rejected.
- The raw access token is never passed to the GPU runner; only the verified Supabase user UUID is passed.
- It calls fixed executable paths configured by the operator. Commands run without a shell and receive one JSON document on stdin.
- The start runner must return `sessionId`, `signalingUrl` (WSS only), `sessionToken`, and optionally `status` / `expiresAt`.
- The stop runner receives the upstream `sessionId` and verified `userId`.
- Keep the agent on a private network or behind HTTPS. Never expose its bearer token to browser code.

## Setup

1. Install Node.js 20+ and NVIDIA drivers; confirm `nvidia-smi` works.
2. Install a real Warworld GPU streaming runtime and create trusted start/stop runner executables.
3. Copy `.env.example` to `.env`; configure Supabase URL + publishable key, a random host token (at least 24 characters), and absolute runner paths.
4. Run `npm test`, `npm run check`, then `npm start`.
5. Configure the provider manager with this agent's HTTPS URL and the same private token.

The start runner is intentionally external: the exact game capture/encoder/WebRTC stack depends on the GPU host and must be validated before this agent can create playable sessions.

## Runner contract

The start executable receives one JSON object on stdin:
`{ "game": "warworld-web", "userId": "<verified UUID>", "client": "web|android", "quality": "auto|1080p60" }`

It must print one JSON object to stdout:
`{ "sessionId": "provider-id", "signalingUrl": "wss://...", "sessionToken": "short-lived-token", "status": "starting" }`

The stop executable receives:
`{ "sessionId": "provider-id", "userId": "<verified UUID>" }`

## API

- `GET /health` (authenticated): GPU detection, active/pending session count and capacity.
- `POST /v1/sessions` (authenticated): verifies `x-warworld-player-token` with Supabase, then starts one session.
- `DELETE /v1/sessions/:sessionId` (authenticated): stops the matching runner session.

No live Warworld deployment is changed by this service.
