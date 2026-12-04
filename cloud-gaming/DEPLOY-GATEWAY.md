# Deploy the lightweight Warworld Cloud Gateway on Render

> This deploys only the gateway API. It does not host or stream the game, allocate a GPU, or modify the live game or Hub. Cloud session creation will remain unavailable until a private provider adapter is configured.

## Automated checks (Node.js 20+)

From the `cloud-gaming/gateway` folder:

```bash
npm test
npm run check
```

- `test-smoke.mjs`: startup, health, capabilities, safe 503 fallback, origin rejection, and 404 handling.
- `test-provider.mjs`: mock-provider session create/delete lifecycle, confirms server-side provider credential and player-token forwarding, and verifies that unrecognized client fields are not forwarded.
- `npm run check`: syntax checks the gateway and both test files.

These tests use local mock services only. They do not test GPU allocation, real provider credentials, browser WebRTC streaming, or live game integration. They have been added to the repository; run them locally before deployment.

## Render Blueprint

1. Open the Render dashboard and choose **New → Blueprint**.
2. Select the Warworld repository and the `feature/warworld-cloud-gaming` branch.
3. Review the blueprint path: `cloud-gaming/render.yaml`.
4. Check the service is named `warworld-cloud-gateway` and is on the Free plan before applying.
5. Do not enter any provider token yet. The optional provider URL/token values are intentionally left unset; gateway endpoints will show the safe fallback state.
6. Wait for the deploy and open the service's `/health` endpoint. Expected JSON: `{"ok":true,"service":"warworld-cloud-gateway"}`.
7. Open `/api/cloud/capabilities`. Expected `streamingConfigured:false` and `localWebFallback:true`.

If Render proposes a paid plan or paid add-on, stop and ask an adult before accepting. No GPU service is included in this blueprint.

## Important

- Do not connect this gateway URL to the public game yet; there is no streaming client integrated in the game.
- Keep provider API credentials private in Render environment variables; never place them in game JavaScript or the Hub.
- The next milestone is a real provider adapter and browser streaming client, followed by isolated end-to-end testing and regression checks.
