# WARWORLD CLOUD GAMING

Experimental, opt-in cloud-streaming foundation for the existing Warworld browser game. The existing local WebGL game remains the default and fallback.

## Current state

- A cloud launcher has been added to the published game HTML in this draft branch. It only starts a remote session when `window.WARWORLD_CLOUD_GATEWAY_URL` is explicitly configured.
- The browser client now has a session controller, WebRTC video player and secure WebSocket signaling adapter.
- The gateway forwards the signed-in Supabase access token to the private provider manager.
- The provider manager selects GPU hosts by priority, reserves capacity during concurrent starts, fails over to another host for new sessions and routes teardown to the correct host.
- The GPU Host Agent verifies the Supabase access token, asks the signaling service for distinct short-lived player/host credentials, passes only the host token to the private runner, returns only the player token to the browser and revokes the signaling room when the game stops.
- The signaling service supports player/host peer roles, signed 30-minute sessions, early revocation, STUN/TURN configuration and a 30-second WebSocket heartbeat.
- Mock unit/integration tests and a GitHub Actions workflow are included.

**Not complete yet:** a first browser-based GPU host runner is now included. It opens a local host page, asks the PC user to share the Warworld tab, creates the host-side WebRTC peer and forwards data-channel inputs into the game. It has not yet been tested on the actual NVIDIA PC or Samsung A53, and hardware encoding/latency/ICE traversal are not verified. No GPU provider has been connected and no cloud service has been deployed. The cloud button stays inactive until a gateway URL and a configured host are available.

## Architecture

1. **Game client:** optional cloud launcher; local WebGL stays available.
2. **Gateway:** public, rate-limited entry point for session start/stop.
3. **Provider manager:** private scheduler for up to eight GPU host adapters.
4. **GPU Host Agent:** runs on a machine that already has an NVIDIA GPU; verifies the player identity and invokes trusted runner executables.
5. **Signaling server:** issues separate player/host peer tokens and relays WebRTC offer/answer/ICE messages.
6. **GPU runner:** included as a browser-based local PC host. It captures the embedded game tab with `getDisplayMedia`, sends video through WebRTC and forwards remote inputs. It still needs hardware and real-device validation.

The browser receives only the player token. Provider keys, manager tokens, host tokens and signing secrets remain server-side.

## Free hosting reality

There is no verified, permanent, always-on free cloud GPU host for this game.

- Render Free can host lightweight control-plane services for experiments, but free web services spin down after 15 minutes without inbound traffic and may restart. They are not a production guarantee for realtime sessions. See [Render Free limitations](https://render.com/docs/free).
- Saturn Cloud Hosted Free is useful for short GPU notebook experiments, not an always-on game-streaming deployment. See [Saturn plans](https://saturncloud.io/plans/hosted/) and [resource quickstart](https://saturncloud.io/docs/user-guide/getting-started/quickstart/).
- Google Colab and Kaggle are notebook environments, not persistent public game-streaming hosts.
- The realistic no-GPU-rental option is to use a PC with a compatible NVIDIA GPU as the host. The PC must stay powered on and connected; this uses its electricity and upload bandwidth. A private HTTPS tunnel can expose the host agent without opening router ports.

Never add a payment method or choose a paid plan for this project.

## Deployment order

1. Run the tests and syntax checks for all four components: `client`, `signaling-server`, `gpu-host-agent`, and `provider-manager`.
2. Deploy the signaling service on a free control-plane host for a prototype. Set Supabase URL + publishable key, exact browser origins, public HTTPS URL and generated private secrets. Remember that a free host can sleep/restart.
3. Run the GPU Host Agent on the NVIDIA PC. Use the private signaling provider key and the Supabase publishable key. Keep port 3200 private; use a trusted HTTPS tunnel if remote access is needed.
4. Configure the included `start-session` and `stop-session` browser runners. On the GPU PC, open `http://127.0.0.1:3210` after a session request and approve tab sharing. See [runner guide](gpu-host-agent/runners/README.md).
5. Add the host agent's HTTPS URL and private token to `WARWORLD_GPU_PROVIDERS` in the provider manager.
6. Deploy the provider manager and gateway on free plans for testing. Set the gateway provider URL to the manager URL and set its private token to the manager's token.
7. Set `window.WARWORLD_CLOUD_GATEWAY_URL` to the gateway HTTPS URL in the game page only after the control plane and GPU runner are ready.
8. Test desktop and Android, including cold start, time-to-first-frame, input delay, FPS, bandwidth, packet loss, disconnect/reconnect, session teardown and all existing local game modes.

See [gateway deployment](DEPLOY-GATEWAY.md), [GPU host setup](gpu-host-agent/README.md), [signaling deployment](signaling-server/DEPLOY.md) and [browser client](client/README.md).

## API and session contract

- Gateway: `GET /api/cloud/capabilities`, `POST /api/cloud/sessions`, `DELETE /api/cloud/sessions/:sessionId`.
- Provider manager: `GET /v1/providers`, `POST /v1/sessions`, `DELETE /v1/sessions/:sessionId`.
- GPU Host Agent: authenticated `GET /health`, `POST /v1/sessions`, `DELETE /v1/sessions/:sessionId`.
- Signaling server: private `POST /v1/provider-sessions`, private `DELETE /v1/provider-sessions/:sessionId`, `GET /v1/ice-config`, WSS `/signal`.

## No-regression rules

- Do not replace or remove existing local WebGL functionality.
- Do not alter the game API, Hub, wallet, inventory, saves or multiplayer for this project.
- Do not merge or deploy this draft until CI is verified and the real GPU runner passes on desktop and Android.
- Never commit secrets, host tokens, provider keys or tunnel tokens.
