# Warworld signaling server (free self-hosted component)

Node.js 20+ WebSocket relay for a single two-peer WebRTC session. It is an isolated component and does not change the live game.

## Run locally

```sh
cd cloud-gaming/signaling-server
npm install
WARWORLD_SIGNALING_SECRET="replace-with-a-long-random-secret" \
WARWORLD_SIGNALING_ORIGINS="http://localhost:5173" npm start
```

Health: `http://localhost:8787/health`; WebSocket: `ws://localhost:8787/signal` (localhost development only). Production must use HTTPS/WSS behind a TLS reverse proxy and set an exact origin allowlist.

## Session token

The session provider must issue a short-lived HMAC-SHA256 token using the exact same secret:
`base64url(JSON({sessionId, peerId, exp})) + "." + base64url(HMAC_SHA256(secret, payloadPart))`.

- `sessionId`: 1-100 URL-safe characters.
- `peerId`: 1-80 URL-safe characters, unique inside a session.
- `exp`: Unix seconds, future and no more than one hour away.
- Token is sent in the first WebSocket application message, not in the URL.
- Never expose the HMAC secret to the browser. The provider creates one token per peer.

## Protocol

Client sends `{type:"authenticate",sessionToken}`; server replies `{type:"authenticated",ok:true}`. It relays only `offer`, `answer`, and `ice-candidate` to the other peer in the same session. Maximum two peers per session. Health endpoint exposes only aggregate room count.

## Limits

This is signaling only. It does not host the game, allocate GPU, encode video, provide STUN/TURN, or authenticate users against Supabase itself. The session provider must verify the user's existing Warworld login before issuing signed peer tokens. Production requires TLS, firewalling, monitoring, token rotation, and a TURN service where direct ICE connectivity fails.

## Tests

`npm test` checks token encoding/tamper assumptions with synthetic data. End-to-end WebSocket tests and real browser-to-browser connectivity must still be run locally before use.
