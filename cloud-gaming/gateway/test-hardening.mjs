import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import net from "node:net";

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => server.listen(0, "127.0.0.1", resolve).once("error", reject));
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

const providerRequests = [];
const provider = createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  providerRequests.push({
    method: req.method,
    url: req.url,
    playerToken: req.headers["x-warworld-player-token"],
    body: chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : undefined
  });
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ sessionId: "hardening_test", accepted: true }));
});

const providerPort = await freePort();
const gatewayPort = await freePort();
await new Promise((resolve, reject) => provider.listen(providerPort, "127.0.0.1", resolve).once("error", reject));
const origin = "https://dust-siege-game-v9.onrender.com";
const playerToken = "test-player-token-0123456789";
const child = spawn(process.execPath, ["server.mjs"], {
  cwd: new URL(".", import.meta.url),
  env: {
    ...process.env,
    PORT: String(gatewayPort),
    WARWORLD_ALLOWED_ORIGINS: origin,
    WARWORLD_STREAM_PROVIDER_URL: `http://127.0.0.1:${providerPort}`,
    WARWORLD_STREAM_PROVIDER_TOKEN: "mock-secret-for-tests"
  },
  stdio: "ignore"
});
const base = `http://127.0.0.1:${gatewayPort}`;

try {
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      if ((await fetch(`${base}/health`)).ok) { ready = true; break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, "gateway should start");

  const deniedOrigin = await fetch(`${base}/api/cloud/sessions`, {
    method: "POST",
    headers: { origin: "https://evil.invalid", authorization: `Bearer ${playerToken}` },
    body: "{}"
  });
  assert.equal(deniedOrigin.status, 403, "unknown browser origin must be rejected");

  const noAuth = await fetch(`${base}/api/cloud/sessions`, {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: "{}"
  });
  assert.equal(noAuth.status, 401, "session creation must require player login");

  const noDeleteAuth = await fetch(`${base}/api/cloud/sessions/hardening_test`, {
    method: "DELETE",
    headers: { origin }
  });
  assert.equal(noDeleteAuth.status, 401, "session close must require player login");

  const preflight = await fetch(`${base}/api/cloud/sessions`, {
    method: "OPTIONS",
    headers: { origin, "access-control-request-method": "POST" }
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get("access-control-allow-origin"), origin);
  assert.match(preflight.headers.get("access-control-allow-headers") || "", /authorization/i);

  const normalized = await fetch(`${base}/api/cloud/sessions`, {
    method: "POST",
    headers: { origin, "content-type": "application/json", authorization: `Bearer ${playerToken}` },
    body: JSON.stringify({ client: "unknown-client", quality: "4k-ultra", surprise: "not-forwarded" })
  });
  assert.equal(normalized.status, 200);
  assert.deepEqual(providerRequests[0], {
    method: "POST",
    url: "/v1/sessions",
    playerToken,
    body: { game: "warworld-web", client: "web", quality: "auto" }
  });

  // Exercise the configured per-IP request cap on a fresh process: 20 are allowed, then 429.
  let lastStatus = 0;
  for (let i = 0; i < 21; i++) {
    lastStatus = (await fetch(`${base}/not-a-route`)).status;
  }
  assert.equal(lastStatus, 429, "gateway should rate-limit bursts");

  console.log("Gateway hardening tests passed (mock provider, no live services).");
} finally {
  child.kill("SIGTERM");
  await new Promise((resolve) => provider.close(resolve));
}
