# Warworld Cloud browser client

This directory contains the browser-side WebRTC player, secure WebSocket signaling adapter and gateway/session controller.

## Session flow

`WarworldCloudController`:
1. Gets the current Supabase access token through a callback supplied by the game.
2. Requests a cloud session from the gateway.
3. Fetches ICE configuration using the short-lived player token.
4. Connects the WebRTC player to the signaling WebSocket.
5. Exposes `sendInput({ kind, ... })` for the game's keyboard/touch controls.
6. Stops the remote player and asks the gateway to tear down the session.

Example:

```js
const cloud = new WarworldCloudController({
  gatewayUrl: "https://YOUR_GATEWAY_HOST",
  getAccessToken: async () => (await supabase.auth.getSession()).data.session?.access_token,
  video: document.querySelector("#cloud-video"),
  onState: state => console.log(state),
  onError: error => console.error(error)
});
await cloud.start({ client: "web", quality: "auto" });
cloud.sendInput({ kind: "key", key: "w", pressed: true });
await cloud.stop();
```

The game must provide `window.WARWORLD_CLOUD_GATEWAY_URL` and an authenticated Supabase session. The Render build copies `warworld-v26.2-index.html` into `public/index.html`; both entries include the optional launcher. Guest mode remains local WebGL. Do not put provider keys, host tokens or signaling signing secrets in this client.

## Tests

`npm test` runs mocked player, signaling and controller tests. They do not prove a real GPU host or video stream works.

## Current limitations

- The controller is not yet injected into the live game menu.
- A trusted GPU runner still needs to start the 3D game, capture/encode video and create the host WebRTC peer using the host token.
- TURN must be configured for networks where STUN cannot connect.
- Keep local WebGL as the default until real desktop and Android tests pass.
