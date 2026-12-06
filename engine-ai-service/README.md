# TITAN ENGINE AI Gateway

A small server-side, OpenAI-compatible chat gateway for the Titan Engine studio.

## Environment variables
- `TITAN_AI_API_KEY`: required secret; set only in Render Environment, never in the browser or repository.
- `TITAN_AI_API_BASE`: optional OpenAI-compatible API base URL; defaults to `https://api.openai.com/v1`.
- `TITAN_AI_MODEL`: optional model name; defaults to `gpt-4o-mini`.
- `TITAN_ALLOWED_ORIGINS`: comma-separated allowed browser origins; defaults to the Titan Engine Render site.
- `PORT`: provided by Render.

## API
- `GET /health`: readiness and configuration state, never returns secrets.
- `POST /api/chat`: accepts `{messages:[{role,content}],task,context}`; returns `{answer,model,usage}`.

The gateway enforces origin checks, request-size limits, basic per-IP rate limiting, timeouts, role/content validation and never exposes the upstream API key.
The assistant generates text and advice. It does not claim to create GLB meshes; a dedicated 3D generation provider is a separate integration.
