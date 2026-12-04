# Warworld GPU Host Agent

A small authenticated adapter that runs on a machine which already has an NVIDIA GPU and a separately installed Warworld streaming runtime.

## Safety and scope

- It does not install GPU drivers, create cloud instances, encode the game, or provide WebRTC by itself.
- It detects NVIDIA hardware with `nvidia-smi`.
- It calls fixed executable paths configured by the operator. Commands run without a shell and receive one JSON document on stdin.
- The start runner must authenticate/validate the supplied Warworld player token and return `sessionId`, `signalingUrl` (WSS only), `sessionToken`, and optionally `status` / `expiresAt`.
- The stop runner receives the upstream `sessionId`.
- Keep the agent on a private network or behind HTTPS. Never expose its bearer token to browser code.

## Setup

1. Install Node.js 20+ and NVIDIA drivers; confirm `nvidia-smi` works.
2. Install a real Warworld GPU streaming runtime and create two trusted runner executables (start/stop).
3. Copy `.env.example` to `.env`, set a random token of at least 24 characters and the absolute runner paths.
4. Run `npm test`, `npm run check`, then `npm start`.
5. Configure the provider manager with this agent's HTTPS URL and the same private token.

The start runner is intentionally external: the exact game capture/encoder/WebRTC stack depends on the GPU host and must be validated before this agent can create playable sessions.

## API

- `GET /health` (authenticated): GPU detection, active session count and capacity.
- `POST /v1/sessions` (authenticated): starts one session through the configured runner; requires `x-warworld-player-token`.
- `DELETE /v1/sessions/:sessionId` (authenticated): stops the matching runner session.

No live Warworld deployment is changed by this service.
