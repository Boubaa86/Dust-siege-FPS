# Warworld signaling server

Node.js 20+ WebSocket relay and short-lived session-token issuer. This component is isolated from the live game.

## Local setup

Copy `.env.example` to `.env` and fill values privately. Never commit `.env`.

```sh
npm install
npm test
npm run check
npm start
```

Health: `https://your-host/health`; WebSocket: `wss://your-host/signal`. Production requires TLS and exact origin allowlisting.

## Session flow

1. The provider manager sends a player request to the private GPU Host Agent.
2. The GPU Host Agent validates the Supabase access token against Auth and obtains the verified user UUID.
3. The GPU Host Agent calls `POST /v1/provider-sessions` with `x-warworld-provider-key` and that verified UUID.
4. This server returns a player token and a separate host token, both signed, session-scoped and valid for 15 minutes.
5. The host agent gives only the player token to the browser and passes only the host token to the private streaming runner.
6. Both peers connect over WSS and authenticate as the distinct `player` and `host` roles.
7. When the game stops, the host agent calls `DELETE /v1/provider-sessions/:sessionId` to close the room and revoke the session early.

The local GPU host UI is served only on `127.0.0.1:3210`; the signaling relay explicitly allows that local origin so the host peer can connect. The provider key and signing secret must never be placed in the game, Hub, APK, or browser. The host token must never be returned to the player. The browser sends a small application heartbeat every 30 seconds so an idle signaling socket can remain active during a stream; free hosting can still restart at any time.

## API

- `GET /health`: health check.
- `POST /v1/provider-sessions`: private provider-key endpoint; accepts a verified Supabase user UUID and issues peer tokens.
- `DELETE /v1/provider-sessions/:sessionId`: private provider-key endpoint; revokes tokens and closes connected peers.
- `POST /v1/sessions`: alternate provider endpoint that verifies a Supabase access token directly.
- `GET /v1/ice-config`: accepts a short-lived peer token and returns STUN plus TURN REST credentials when TURN is configured.
- `GET /signal` (WebSocket upgrade): authenticates the peer token and relays only offer, answer and ICE candidate messages to the other peer.

## ICE / TURN

STUN alone is not enough for every network. A reachable TURN relay is needed for some mobile networks, symmetric NATs and restrictive firewalls. Configure `WARWORLD_TURN_URLS` and `WARWORLD_TURN_SHARED_SECRET` with the same REST secret as your coturn server. TURN credentials expire automatically.

A TURN relay requires a publicly reachable machine, bandwidth, firewall rules and possibly router port forwarding. A free sleeping web host is not a reliable TURN relay.

## Free-tier warning

Render Free may sleep and is not appropriate for reliable real-time video or TURN relay traffic. This service is signaling only; no GPU or game process is hosted here. Do not select a paid plan or enter payment details. The local browser WebGL game remains the fallback.

## Current limitations

This service authenticates and connects two WebRTC peers. It does not allocate GPU hardware, start a 3D game process, encode or deliver game video, or manage a fleet of hosts. The actual host runner and a publicly reachable TURN service still need to be installed and tested.

Rooms and expiry timers are in memory. Restarting the service disconnects all active rooms. Do not treat the free Render plan as a production real-time signaling or media host.
