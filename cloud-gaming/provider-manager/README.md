# Warworld Cloud Provider Manager

Private, provider-neutral session allocator for multiple GPU hosts. It is an additive service: it does not edit the existing game, Hub, account system, API or APK.

## What it does

- Checks configured provider adapters in priority order.
- Skips unhealthy providers and providers at their session limit.
- Tries the next provider when a candidate fails before a session is allocated.
- Remembers which provider owns each created session so DELETE reaches the correct host.
- Keeps provider URLs/tokens server-side and never returns them to the browser.
- Exposes a protected provider-health view for the gateway.

## Required provider adapter contract

Each GPU host needs a private adapter implementing:

- `GET /health` -> `{ "ok": true }`
- `POST /v1/sessions` with `{ "game": "warworld-web", "client": "web|android", "quality": "auto|1080p60" }` and header `x-warworld-player-token`.
- `DELETE /v1/sessions/:sessionId`.

A successful create must return a unique upstream `sessionId`, a `wss://` `signalingUrl`, and a short-lived `sessionToken`. The GPU Host Agent verifies the Supabase access token against Auth and passes only the verified user UUID to its trusted runner.

## Environment

See [.env.example](.env.example). `WARWORLD_MANAGER_TOKEN` must match the gateway's private provider token. `WARWORLD_GPU_PROVIDERS` is a JSON array, ordered by `priority`; lower values are tried first. Each provider needs a unique ID, HTTPS adapter URL, private token and optional `maxSessions`.

Run with Node.js 20+:

```sh
npm test
npm run check
npm start
```

The test suite includes an HTTP integration test with two local mock providers. It verifies priority selection, automatic fallback when the primary reaches capacity, caller authentication, player-token forwarding, and correct session teardown routing.

## Important limitations

- This manager does not create GPU instances itself. It coordinates adapters that do.
- Saturn Cloud Hosted Free is not a suitable always-on game-stream host: its current documentation describes free GPU Jupyter access, while continuously running Deployments are listed for Hosted Pro and Enterprise. See [Saturn compatibility notes](../providers/saturn-cloud/README.md). Do not add a payment method.
- No free GPU provider is guaranteed to be always on. When all providers are unavailable, the gateway must preserve the existing local WebGL route.
- Session routing is held in memory. Restarting this manager loses its session map; use short session TTLs and graceful shutdown before production.
- Failover applies when creating a session. An already-running game session cannot be moved seamlessly to another GPU; it must reconnect and reload.
- This is not a distributed multi-GPU renderer. Multiple providers are failover capacity, not one combined GPU.

## Rollout

Keep this service private and deploy it separately from the live game. Point the gateway's `WARWORLD_STREAM_PROVIDER_URL` to this manager and its `WARWORLD_STREAM_PROVIDER_TOKEN` to `WARWORLD_MANAGER_TOKEN` only after a real adapter is implemented and tested. Never change the live game route until desktop and Android tests pass.
