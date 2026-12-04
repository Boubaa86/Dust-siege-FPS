# Warworld GPU Host Agent

An authenticated adapter for a machine that already has an NVIDIA GPU and a supported desktop browser.

## What is included

- Supabase Auth verification before a session is allocated.
- Private signaling session creation with separate short-lived player and host tokens.
- A local browser host runner. It serves a private host page at `http://127.0.0.1:3210`, embeds the Warworld game, captures the tab after a user click, creates the host WebRTC peer, and forwards remote keyboard/mouse inputs into the game.
- A Host Agent API that starts/stops the browser host runner, detects NVIDIA hardware with `nvidia-smi`, enforces session capacity and verifies session ownership on teardown.
- A private HTTPS tunnel option for the Host Agent API. The local host page port is never exposed publicly.

The browser uses the GPU only if its driver/browser selects hardware video encoding. This has not yet been benchmarked on the target PC.

## Setup on a Windows or Linux PC

1. Install the latest NVIDIA driver and Node.js 20+. Confirm `nvidia-smi` works in a terminal.
2. Use Chrome or Edge with WebRTC and tab screen-sharing support.
3. Copy `.env.example` to `.env` and set Supabase URL + publishable key, host-agent token, private signaling URL/key, and the game URL. Never share secrets in chat or commit `.env`.
4. Keep the runner commands as JSON arrays from the example. They run Node scripts without a shell.
5. In a terminal, open this folder and run `npm install` (no third-party dependencies), `npm test`, then `npm start`.
6. Expose only the Host Agent API on port 3200 through a trusted HTTPS tunnel if the provider manager is not on the same machine. Do not expose port 3210.
7. When a remote player requests a cloud session, open `http://127.0.0.1:3210` on the GPU PC, press **DÉMARRER LE STREAM**, and choose **this tab** in the browser's screen-sharing prompt. Leave the tab open during the session.

The Host Agent is intentionally not exposed directly to the internet. Use the private bearer token and HTTPS tunnel for the manager-to-agent connection.

## Docker option

The included `compose.yaml` uses an NVIDIA CUDA runtime, maps the Host Agent API and local host UI to localhost only, and optionally runs Cloudflare Tunnel for port 3200. The host UI is available on the PC at `http://127.0.0.1:3210`; it is not routed through Cloudflare.

For a Windows desktop browser, running the Node Host Agent natively is generally simpler than running the host UI inside a container. Docker is intended for a Linux NVIDIA host with the required browser/display environment.

## Runner contract

The included `runners/start-session.mjs` starts the local host page with the short-lived host token and ICE server configuration. `runners/stop-session.mjs` stops that local host page. The token is passed to the local daemon in process memory/environment and is served once over loopback; it is never put in a URL or returned to the player.

The host page uses `getDisplayMedia` after a user gesture, then sends video via WebRTC. The remote browser sends `key`, `look`, `move`, and `button` messages through a data channel. The game accepts them only from the parent frame on the local host origin and after a random per-session handshake.

## API

- `GET /health` (authenticated): GPU detection, active/pending session count and capacity.
- `POST /v1/sessions` (authenticated): verifies `x-warworld-player-token`, requests peer credentials and starts the host runner.
- `DELETE /v1/sessions/:sessionId` (authenticated): verifies the same signed-in player owns the session, stops the runner and revokes signaling.

## Limitations

- This is a self-hosted PC GPU option, not a free remote cloud GPU. The PC must stay powered on and connected; it uses the PC's electricity and upload bandwidth.
- The browser host page requires a person at the PC to click the screen-share prompt for each session.
- The stream has not yet been tested end-to-end on the actual PC or Samsung A53. Hardware encoding, latency, mobile network ICE traversal and synthetic input compatibility still need real-device testing.
- STUN is provided by default. Some networks require a separately hosted TURN relay.
- Free control-plane hosts may sleep/restart. No always-on cloud availability is promised.
