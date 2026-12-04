# Deploy the lightweight Warworld Cloud Gateway on Render

> This deploys only the gateway API. It does not host or stream the game or allocate a GPU. The optional cloud launcher is now present in `public/index.html`, but remains inactive until `window.WARWORLD_CLOUD_GATEWAY_URL` is configured and a real GPU host runner is ready.

## Checks

From `cloud-gaming/gateway` with Node.js 20+:

```bash
npm test
npm run check
```

These gateway checks cover the HTTP contract and safe fallback. The full cloud stack has separate tests under `client`, `provider-manager`, `gpu-host-agent`, and `signaling-server`. Do not claim tests passed until a verified CI run is visible.

## Render Blueprint

1. Open Render and choose **New → Blueprint**.
2. Select the Warworld repository and the feature branch containing the cloud stack.
3. Review `cloud-gaming/render.yaml`; confirm the service is `warworld-cloud-gateway` and the plan is Free.
4. Keep provider URL/token unset until the provider manager is deployed and configured.
5. For a test deployment, set `WARWORLD_STREAM_PROVIDER_URL` to the provider manager HTTPS URL and `WARWORLD_STREAM_PROVIDER_TOKEN` to the manager's private token.
6. Confirm `WARWORLD_ALLOWED_ORIGINS` contains only the exact game and Hub origins.
7. Open `/health` and `/api/cloud/capabilities`. With no provider configured, the gateway should report `streamingConfigured:false` and `localWebFallback:true`.

Render Free web services can spin down after inactivity and may restart. They are suitable for a hobby control-plane test, not a production real-time service. See [Render Free limitations](https://render.com/docs/free).

## Important

- Do not connect a paid GPU provider or enter payment details.
- Keep provider tokens private in Render environment variables; never place them in game JavaScript or the Hub.
- The gateway cannot make a fake runner produce video. A real GPU capture/encoder/WebRTC host is still required.
- The public local WebGL game remains the fallback.
