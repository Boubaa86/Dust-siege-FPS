# Warworld GPU runner executables

The GPU Host Agent calls two trusted executable files mounted at:

- `/opt/warworld/bin/start-session`
- `/opt/warworld/bin/stop-session`

These executables are intentionally not faked or stubbed in this repository. A working implementation must launch the real Warworld game process, create a host-side WebRTC peer using the short-lived `hostToken`, capture the game, encode video with the available hardware encoder, and process the `warworld-input` data channel.

## Start runner input

One JSON document on stdin:

```json
{
  "game": "warworld-web",
  "userId": "verified-supabase-user-uuid",
  "signalingSessionId": "short-lived-session-uuid",
  "signalingUrl": "wss://your-signaling-host/signal",
  "hostToken": "private-short-lived-host-peer-token",
  "client": "web",
  "quality": "auto"
}
```

It must print one JSON object on stdout with a provider-local session ID:

```json
{ "sessionId": "gpu-process-123", "status": "ready" }
```

Do not print or log `hostToken`.

## Stop runner input

```json
{ "sessionId": "gpu-process-123", "userId": "verified-supabase-user-uuid" }
```

It should stop the game capture/encoder/WebRTC process and return JSON such as `{ "ok": true }`.

## Why no fake runner is included

A process that returns a pretend WSS URL without sending actual encoded frames would look successful but produce a black screen. Warworld keeps this step explicit until a real, hardware-tested WebRTC capture/encoder runtime is available.
