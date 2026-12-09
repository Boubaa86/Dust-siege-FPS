# Warworld browser cloud-gateway client

This small module wraps the current gateway's capabilities and session API. It is an isolated integration helper, **not a streaming player**: it does not establish WebRTC, render remote frames, send keyboard/touch/gamepad input, or alter the existing Warworld menu/game loop.

## Example

```js
import { createWarworldCloudClient } from "./cloud-gateway-client.mjs";

const cloud = createWarworldCloudClient({
  gatewayUrl: "https://YOUR-GATEWAY.onrender.com"
});

// Obtain this token from the existing authenticated Warworld login flow.
// Do not hardcode it, put it in localStorage, or log it.
const playerToken = getCurrentWarworldPlayerToken();

const capabilities = await cloud.getCapabilities();
if (capabilities.streamingConfigured) {
  const session = await cloud.createSession({
    playerToken,
    client: "web", // or "android"
    quality: "auto" // or "1080p60"
  });

  // Next milestone: pass session.streamUrl into a separately implemented,
  // verified WebRTC streaming client. Do not treat this URL as a ready player.
  console.log("Cloud session created:", session.sessionId);

  // Call when user exits cloud session:
  await cloud.closeSession({ sessionId: session.sessionId, playerToken });
} else {
  // Keep the existing local browser game available.
}
```

## Security notes

- The gateway URL must use HTTPS. HTTP is accepted only for localhost development.
- The module requires a player token from the established login flow; it does not implement login.
- Credentials are passed only as a request header, with `cache: no-store`, `credentials: omit`, and `redirect: error`.
- Do not persist tokens in localStorage/sessionStorage, expose provider secrets in browser code, or print tokens to logs.
- The stream endpoint must be HTTPS.
- The module validates session identifiers before issuing close requests.
- Use `AbortSignal` when appropriate to cancel in-flight calls.
- Cloud is opt-in only; preserve existing local game as fallback.

## Tests

With Node.js 20+:

```bash
node test-client.mjs
```

Tests use mocked fetch responses and synthetic tokens only. Run locally before integrating. Actual WebRTC, mobile touch controls, browser compatibility, provider authentication, and game regressions remain untested.
