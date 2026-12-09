# Deploy the signaling relay

This is an optional service. It does not replace the game or gateway.

## Render Blueprint

1. Open Render and choose New → Blueprint.
2. Select the Warworld repository and the feature/warworld-signaling-server branch.
3. Review cloud-gaming/signaling-server/render.yaml; confirm the plan is Free before applying.
4. Set SUPABASE_URL to the existing Warworld Supabase project URL.
5. Set SUPABASE_PUBLISHABLE_KEY to its publishable key (legacy anon key only if the project still uses it).
6. Set WARWORLD_PUBLIC_SIGNALING_URL to the HTTPS URL Render assigns to this service, without a trailing slash.
7. Set WARWORLD_SIGNALING_ORIGINS to the exact game and Hub browser origins that need access.
8. Keep the generated WARWORLD_SIGNALING_SECRET and WARWORLD_PROVIDER_KEY private. Copy the provider key and signing secret only into the trusted provider backend's private environment. Never place either in the game, Hub, APK, or browser.
9. Leave TURN variables empty until a coturn server with the matching REST shared secret is configured.

## API behavior

- POST /v1/sessions requires the private provider key plus the player's Supabase access token. Supabase Auth verifies the token before session tokens are issued.
- The response includes a player token and a host token. The trusted provider keeps the host token private and gives only the player token to the browser.
- GET /v1/ice-config accepts a short-lived session token and returns STUN plus short-lived TURN credentials when TURN is configured.
- GET /health is the health check.

The gateway/provider adapter must call this service server-to-server and must not forward the host token to a player.

## Free-tier warning

Render Free may sleep and is not appropriate for reliable real-time video or TURN relay traffic. This service is signaling only; no GPU or game process is hosted here. Do not enter payment details or accept a paid plan. For a no-cost GPU test, use a computer you already own with a compatible NVIDIA GPU and the separate Selkies test instructions. If the computer has no compatible GPU, this path cannot provide hardware video encoding.

## Required end-to-end checks before connecting the public game

- [ ] Supabase accepts a real signed-in player's access token; expired/invalid tokens are rejected.
- [ ] Provider key is rejected when missing or wrong.
- [ ] Host and player tokens are different and both expire.
- [ ] Only the two intended peers can join a session.
- [ ] TURN credentials work from a mobile network, not just local Wi-Fi.
- [ ] GPU host starts the game and sends a stable stream.
- [ ] Test on the Samsung A53 and keep local WebGL fallback working.

No live service is deployed by this code change.
