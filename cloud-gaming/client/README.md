# Warworld WebRTC browser player

This module is an isolated browser-side WebRTC playback/input component. It does not modify the live game or create a streaming server.

## Adapter contract

Inject a signaling adapter with:
- `connect({ sessionToken })`
- `send(message)`
- `onMessage(handler)`, returning an unsubscribe function
- optional `close()`

Signaling messages supported:
- `{ type: "offer", description: RTCSessionDescriptionInit }`
- `{ type: "answer", description: RTCSessionDescriptionInit }`
- `{ type: "ice-candidate", candidate: RTCIceCandidateInit }`

The player answers remote offers, sends local ICE candidates and queues remote ICE candidates until the remote description is installed. The provider must implement the matching signaling protocol and create the peer connection on its side.

## Video and controls

Attach an existing `<video playsinline autoplay>` element and call `start({ sessionToken, iceServers })`. Incoming media tracks are attached to the video. The module creates a `warworld-input` data channel and accepts only small JSON messages whose `kind` is one of `move`, `look`, `button`, `key`, or `touch`.

Example:
```js
const player = new WarworldWebRTCPlayer(video, signalingAdapter, {
  onState: (state) => console.log(state),
  onError: (error) => console.error(error)
});
await player.start({ sessionToken, iceServers: [] });
player.sendInput({ kind: "look", x: 0.1, y: -0.05 });
await player.stop();
```

The signaling adapter and its message transport are intentionally provider-specific and are not included. Do not place provider secrets in this module. Use short-lived session tokens, HTTPS/WSS, and TURN when required by network topology.

## Local checks

Run `node test-webrtc-player.mjs` with Node.js 20+. The test uses a fake peer connection and synthetic credentials; it does not contact a real provider or prove video streaming works.

## Current limitations

- No actual provider signaling service or GPU worker is included.
- No real video stream, audio, TURN configuration, touch overlay, or game-menu integration is provided yet.
- Keep local WebGL play as the default until real desktop and Android tests pass.
