# Warworld WebSocket signaling adapter

A browser-side signaling transport for the isolated WebRTC player. It is not a signaling server and does not provide video by itself.

## Usage

```js
import { WarworldWebSocketSignaling } from "./websocket-signaling.mjs";
import { WarworldWebRTCPlayer } from "./webrtc-player.mjs";

const signaling = new WarworldWebSocketSignaling("wss://your-provider.example/signal");
const player = new WarworldWebRTCPlayer(videoElement, signaling);
await player.start({ sessionToken: shortLivedSessionToken, iceServers });
```

## Server protocol

1. Browser opens WSS and sends `{"type":"authenticate","sessionToken":"..."}`.
2. Server validates the short-lived token against the session provider and replies `{"type":"authenticated","ok":true}` or rejects.
3. Server relays only `offer`, `answer`, and `ice-candidate` messages to the matching peer.
4. Server must enforce session membership, message-size limits, rate limits, expiry, origin policy and TLS. It must never trust a token merely because it is non-empty.

The client accepts only WSS in production. Plain WS is allowed only for localhost development. The session token is sent as the first application message because browser WebSocket APIs do not allow setting arbitrary authorization headers.

## Security notes

- Use short-lived, single-session tokens; never use provider admin credentials in browser code.
- Do not put session tokens in URL query strings or logs.
- The provider must verify the token cryptographically or against the existing Warworld auth/session service.
- Configure TURN for restrictive networks; STUN alone is not guaranteed to connect.
- The adapter enforces a 16 KiB signaling message cap and an allowlist of message types.

## Tests

Run `node test-websocket-signaling.mjs` with Node.js 20+. Tests use a fake WebSocket only and do not connect to a real server.
