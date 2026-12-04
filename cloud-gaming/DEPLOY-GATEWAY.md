# Deploy the lightweight Warworld Cloud Gateway on Render

> This deploys only the gateway API. It does not host or stream the game, allocate a GPU, or modify the live game or Hub. Cloud session creation remains unavailable until a private provider adapter is configured.

## Automated checks (Node.js 20+)

From the `cloud-gaming/gateway` folder:

```bash
npm test
npm run check
```

- `test-smoke.mjs`: gateway startup, health/capabilities, safe fallback response, origin rejection and missing route.
- `test-hardening.mjs`: mock provider path; checks disallowed origin, login requirement on create and close, CORS preflight, safe normalization of unsupported client/quality values, request-field allowlisting and burst rate limiting.
- `npm run check`: syntax-checks the gateway and test scripts.

These tests use local mock services and test credentials only. They do not prove GPU streaming, provider credentials, WebRTC client, or live game integration. The checks are authored; execute them locally before deployment.

## Render Blueprint

1. Open the Render dashboard and choose **New → Blueprint**.
2. Select the Warworld repository and the `feature/warworld-cloud-gaming` branch.
3. Review the blueprint path: `cloud-gaming/render.yaml`.
4. Check the service is named `warworld-cloud-gateway` and is on the Free plan before applying.
5. Do not enter a provider token yet. The optional provider URL/token values are intentionally unset; endpoints show the safe fallback state.
6. Wait for deployment and open `/health`. Expected JSON: `{"ok":true,"service":"warworld-cloud-gateway"}`.
7. Open `/api/cloud/capabilities`. Expected `streamingConfigured:false` and `localWebFallback:true`.

If Render proposes a paid plan or add-on, stop and ask an adult before accepting. No GPU service is included.

## Important

- Do not connect this gateway URL to the public game yet; there is no streaming client integrated in the game.
- Provider API credentials must remain private in server environment variables, never in game JavaScript or the Hub.
- A real provider adapter and browser streaming client still need to be developed and tested in isolation before game integration.
