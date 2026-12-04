# Warworld signaling server

Node.js 20+ WebSocket relay and session-token issuer. This component is isolated from the live game.

## Local setup

Copy .env.example to .env and fill the values privately. Never commit .env.

```sh
npm install
npm test
npm start
```

Health: http://localhost:8787/health; WebSocket: ws://localhost:8787/signal (localhost development only). Production requires HTTPS/WSS behind a TLS reverse proxy and exact origin allowlisting.

## Supabase-authenticated session creation

The trusted provider backend calls POST /v1/sessions with:
- x-warworld-provider-key: private server-to-server key.
- Authorization: Bearer <Supabase access token>: the player's existing Warworld access token.

The server validates the access token against Supabase Auth /auth/v1/user using the project's publishable key, then issues a 15-minute session with distinct playerToken and hostToken. The endpoint returns both tokens to the trusted provider only. Never send hostToken or either signing secret to browser code. The provider must give only playerToken to the signed-in player and pass hostToken to the private game host.

The provider key must be shared privately with the provider backend. Supabase service-role/secret keys are not needed here and must never be placed in a browser or mobile app.

## ICE / STUN / TURN

The player can request GET /v1/ice-config with its short-lived session token as a Bearer token. The endpoint returns a public STUN server and, when configured, short-lived TURN REST credentials for coturn. Configure WARWORLD_TURN_URLS and WARWORLD_TURN_SHARED_SECRET with the same REST secret as your coturn server. TURN credentials expire automatically.

STUN alone is not enough for every network. A reachable TURN relay is needed for some mobile networks, symmetric NATs, and restrictive firewalls. Self-hosting coturn can be free in software cost, but it still needs a publicly reachable machine, bandwidth, firewall rules, and possibly router port forwarding. A free sleeping web host is not a reliable TURN relay.

## WebSocket protocol

The client sends {type:authenticate,sessionToken}; the server replies {type:authenticated,ok:true}. It relays only offer, answer, and ice-candidate to the other peer in the same session. Maximum two peers per session. Health exposes only aggregate room count.

## What this does not do yet

This server authenticates and connects the two WebRTC peers. It does not allocate a GPU, start a 3D game process, encode or deliver game video, or manage a fleet of hosts. The host token is the secure hand-off for the next private runner/provider component. The existing browser game remains the fallback.

## Security / operations

Use TLS, exact browser origins, strong independent secrets, firewall rules, monitoring, token rotation, and a TURN relay where needed. Rooms are in memory; sessions are lost on restart and multiple replicas need shared coordination. Do not treat the free Render plan as a production real-time signaling or media host.

## Tests

npm test checks token formatting, signature generation assumptions, and helper behavior. Browser-to-browser WebRTC, actual TURN traversal, Supabase project credentials, and GPU video streaming still require end-to-end testing.
