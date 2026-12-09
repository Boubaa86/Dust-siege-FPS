# Warworld cloud provider contract

The gateway is provider-neutral. A real streaming host must implement the private provider API below. The gateway authenticates itself with `WARWORLD_STREAM_PROVIDER_TOKEN` and forwards the player's login token in `x-warworld-player-token`. The provider must validate that player token against the trusted Warworld auth service; it must never trust the header blindly.

## Required endpoints

### Create a session

`POST /v1/sessions`

Headers:
- `Authorization: Bearer <provider-secret>`
- `X-Warworld-Player-Token: <player-token>`
- `Content-Type: application/json`

Body:
```json
{
  "game": "warworld-web",
  "client": "web",
  "quality": "auto"
}
```

Successful response (201):
```json
{
  "sessionId": "provider-session-id",
  "streamUrl": "https://stream.example/...",
  "mock": false
}
```

The real provider must allocate or select an authorized host, start the game, create a short-lived authenticated WebRTC signaling session, and return its HTTPS signaling URL. The URL is not automatically a playable video element; a compatible signaling client is a separate requirement.

### Close a session

`DELETE /v1/sessions/{sessionId}`

The provider must verify the player owns the session (using the forwarded player token or stored ownership) and release the host resources. Return JSON such as `{"closed":true}`.

## Free local mock

`mock-provider/server.mjs` imitates only the HTTP session lifecycle. It creates in-memory fake sessions and returns a reserved `mock.invalid` URL. **It does not launch a game, allocate a GPU, implement WebRTC, or stream video.**

Run locally with Node.js 20+:

```bash
node cloud-gaming/mock-provider/server.mjs
```

In a separate local terminal, configure the gateway to point at the mock:
- `WARWORLD_STREAM_PROVIDER_URL=http://127.0.0.1:3100`
- `WARWORLD_STREAM_PROVIDER_TOKEN=local-only-mock-secret-change-me`

For the gateway's local test only, its provider URL can be HTTP on localhost. Never use this mock secret or HTTP configuration in a public deployment.

## Security and operations checklist for a real provider

- Verify player identity and session ownership server-side.
- Enforce per-player concurrent-session and launch-rate limits.
- Use short-lived, unguessable signaling credentials; do not put long-lived secrets in URLs.
- Require HTTPS/WSS externally; restrict signaling origins and TURN credentials.
- Apply session idle timeout, explicit teardown, and crash cleanup.
- Keep provider secrets only in gateway/provider environment variables.
- Bound GPU instance size, session duration, and spend before enabling any paid capacity.
- Return structured errors without leaking host addresses, tokens, or infrastructure details.

No paid services are required to run this mock.
