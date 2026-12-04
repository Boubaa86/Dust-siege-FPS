# Warworld Cloud Gaming — Selkies GPU smoke test

> This is a test deployment guide only. It does not activate cloud streaming on the public Warworld site, allocate a GPU, or change the existing game.

## What this test proves

1. A GPU-backed Linux desktop can run a modern browser.
2. Selkies can stream that desktop to a browser client.
3. The existing Warworld web build can be opened inside the remote browser.
4. Touch, keyboard, mouse, and network latency can be measured before integrating a session button into Warworld.

## Prerequisites

- A Linux host or GPU VM with Docker Engine and Docker Compose.
- An NVIDIA GPU and compatible NVIDIA Container Toolkit (the Selkies docs currently specify v1.20.1+ for this image path).
- A firewall/reverse proxy configured for HTTPS before exposing the service publicly.
- A unique, strong password. Do not use the example/default Selkies password.

This test may incur GPU hosting costs. Do not provision a paid machine without an adult's approval and an agreed spending limit.

## Configure

In this folder, create a local `.env` file (never commit it) with:

```dotenv
SELKIES_PASSWORD=replace-with-a-long-unique-password
SELKIES_USER=warworld-test
```

The compose file uses a placeholder variable. If it is unset, Compose should fail rather than deploy with a default password.

## Start / stop

```bash
docker compose up -d

docker compose logs -f selkies

docker compose down
```

Open the host's HTTPS endpoint in a browser. Selkies' self-signed certificate may cause a browser warning during a private test. For a public service, configure a valid TLS certificate and restrict access; do not ignore certificate warnings on unrelated sites.

After logging in, open Chromium/Chrome inside the streamed desktop and navigate to:

`https://dust-siege-game-v9.onrender.com`

This uses the current public browser game only as a smoke test. It is not yet a branded Warworld cloud-play integration.

## Test checklist

- [ ] Selkies login works with the private test credentials.
- [ ] Remote browser opens the current Warworld site.
- [ ] Game menu and at least one mode launch without a black screen.
- [ ] HUD, crosshair, touch controls, and menu buttons remain visible and usable.
- [ ] Video is stable at a chosen resolution/FPS.
- [ ] Measure first-frame time, FPS, end-to-end input delay, bandwidth, packet loss, and reconnect behavior.
- [ ] Stop the GPU instance when the test ends.

## Safety / integration boundary

- Never put a GPU provider API token, gateway admin token, or service password in browser JavaScript or the public game file.
- Keep cloud sessions opt-in; local WebGL launch remains the fallback.
- Do not merge this experimental branch into `main` until smoke tests and a regression checklist pass.
- A session allocator/provider adapter and the Warworld browser streaming client are still required for a real one-click cloud-play flow.

## Official Selkies documentation

- Getting started: https://docs.selkies.io/latest/start/
- GLX desktop image: https://github.com/selkies-project/docker-selkies-glx-desktop
