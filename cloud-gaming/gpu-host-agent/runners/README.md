# Warworld browser GPU runner

This directory contains the first real browser-based host runner:

- `start-session.mjs` launches a short-lived local host daemon and returns a provider-local session ID.
- `host-daemon.mjs` serves the host page only on the local machine (or the loopback-published Docker port) and gives the host token to that page once.
- `host-ui/index.html` and `host-ui/host.mjs` embed the game, ask the PC user to share this tab, create the host WebRTC peer, and forward the player's data-channel input to the game.
- `stop-session.mjs` stops the local host daemon.

## Local flow

1. A player requests a cloud session.
2. The Host Agent verifies the player's Supabase access token and asks the signaling service for separate player/host credentials.
3. The Host Agent fetches ICE configuration with the host token and starts this runner.
4. On the GPU PC, open `http://127.0.0.1:3210`.
5. Press **DÉMARRER LE STREAM** and choose **this tab** in the browser's screen-sharing prompt.
6. The host page creates the WebRTC offer. The remote player answers and receives the captured game tab.
7. The remote player's data-channel inputs are forwarded into the embedded game using a random per-session handshake.
8. When the player stops, the Host Agent stops the local daemon and revokes the signaling room.

## Security

- The host token is never placed in a URL or written to the session state file.
- The bootstrap endpoint is loopback-only, one-use and no-store.
- The host UI port 3210 must stay local. Only the authenticated Host Agent API port 3200 may be exposed through an HTTPS tunnel.
- The game input bridge accepts messages only from its parent frame at `http://127.0.0.1:3210` or `http://localhost:3210`, and only after a random handshake.

## Limitations

This uses the PC's browser to capture and encode the tab. Hardware encoding depends on the installed browser, drivers and GPU. A user must approve screen sharing for each session. The implementation is not yet certified by a real desktop/A53 streaming test; do not merge to production until those tests pass.
