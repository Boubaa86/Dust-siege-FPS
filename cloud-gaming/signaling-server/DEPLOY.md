# Deploy the signaling relay

This is an optional, separate service. It does not replace the game or gateway.

## Render Blueprint (free tier)

The repository root `render.yaml` does not include this service automatically. To deploy only the signaling relay, use the Render Blueprint flow and point it at `cloud-gaming/signaling-server/render.yaml` if supported, or create a Web Service manually with:
- Root directory: `cloud-gaming/signaling-server`
- Runtime: Docker
- Dockerfile: `Dockerfile`
- Plan: Free
- Health check: `/health`
- `WARWORLD_SIGNALING_SECRET`: generate a long random secret
- `WARWORLD_SIGNALING_ORIGINS`: exact browser origin(s), e.g. the game website origin

Do not deploy until the provider can issue matching short-lived peer tokens. The service will otherwise accept no authenticated sessions. Free services may sleep, have limited resources and may not be suitable for real-time streaming; test wake-up time and WebSocket stability. No service is deployed by this commit.
