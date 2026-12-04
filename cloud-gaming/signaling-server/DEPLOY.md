# Deploy the signaling relay

This is an optional signaling-only service. It does not replace the game, gateway, provider manager or GPU host.

## Render Blueprint

1. Open Render and choose New → Blueprint.
2. Select the Warworld repository and the branch containing this draft.
3. Review `cloud-gaming/signaling-server/render.yaml`; confirm the plan is Free before applying.
4. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the existing Warworld Supabase project values.
5. Set `WARWORLD_PUBLIC_SIGNALING_URL` to the HTTPS URL Render assigns to this service.
6. Keep the generated `WARWORLD_SIGNALING_SECRET` and `WARWORLD_PROVIDER_KEY` private.
7. Put the provider key in the GPU Host Agent's private environment as `WARWORLD_SIGNALING_PROVIDER_KEY`; never put it in browser code.
8. Leave TURN variables empty until a public coturn relay with the matching REST shared secret is configured.

## API flow

The GPU Host Agent verifies the player's Supabase access token, then calls `POST /v1/provider-sessions` with the verified UUID and provider key. The server issues separate player/host tokens. The browser receives only the player token; the private GPU runner receives only the host token. The host agent revokes the signaling room on session teardown.

## Free-tier warning

Render Free services can spin down after inactivity and are not suitable for reliable realtime signaling or TURN relay traffic. This service does not host GPU video. Do not enter payment details or accept a paid plan.

## Before public use

- [ ] Verify a real Supabase login and expired-token rejection.
- [ ] Verify provider key rejection when missing or wrong.
- [ ] Verify player/host tokens are distinct and expire.
- [ ] Verify only two peers with the correct session/role can join.
- [ ] Verify early revocation closes both peers.
- [ ] Verify TURN from a mobile network.
- [ ] Verify a real GPU host runner starts and streams the game.
- [ ] Keep the existing browser WebGL fallback intact.
