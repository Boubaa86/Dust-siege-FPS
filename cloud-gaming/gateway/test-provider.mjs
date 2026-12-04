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
    authorization: req.headers.authorization,
    playerToken: req.headers["x-warworld-player-token"],
    body: chunks.length ? JSON.parse(Buffer.concat(chunks).toString("utf8")) : undefined
  });
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify(req.method === "POST"
    ? { sessionId: "test-session_123", streamUrl: "https://stream.example.invalid/test" }
    : { closed: true }));
});

const providerPort = await freePort();
const gatewayPort = await freePort();
await new Promise((resolve, reject) => provider.listen(providerPort, "127.0.0.1", resolve).once("error", reject));
const origin = "https://dust-siege-game-v9.onrender.com";
const child = spawn(process.execPath, ["server.mjs"], {
  cwd: new URL(".", import.meta.url),
  env: {
    ...process.env,
    PORT: String(gatewayPort),
    WARWORLD_ALLOWED_ORIGINS: origin,
    WARWORLD_STREAM_PROVIDER_URL: `http://127.0.0.1:${providerPort}`,
    WARWORLD_STREAM_PROVIDER_TOKEN: "mock-provider-secret"
  },
  stdio: "ignore"
});
const base = `http://127.0.0.1:${gatewayPort}`;
const playerToken = "example-player-token-123456";

try {
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      if ((await fetch(`${base}/health`)).ok) { ready = true; break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, "gateway should start");

  const create = await fetch(`${base}/api/cloud/sessions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${playerToken}`,
      origin
    },
    body: JSON.stringify({ client: "android", quality: "1080p60", ignored: "must-not-forward" })
  });
  assert.equal(create.status, 200);
  assert.deepEqual(await create.json(), {
    sessionId: "test-session_123",
    streamUrl: "https://stream.example.invalid/test"
  });
  assert.deepEqual(providerRequests[0], {
    method: "POST",
    url: "/v1/sessions",
    authorization: "Bearer mock-provider-secret",
    playerToken,
    body: { game: "warworld-web", client: "android", quality: "1080p60" }
  });

  const close = await fetch(`${base}/api/cloud/sessions/test-session_123`, {
    method: "DELETE",
    headers: { authorization: `Bearer ${playerToken}`, origin }
  });
  assert.equal(close.status, 200);
  assert.deepEqual(await close.json(), { closed: true });
  assert.equal(providerRequests[1].method, "DELETE");
  assert.equal(providerRequests[1].url, "/v1/sessions/test-session_123");
  assert.equal(providerRequests[1].authorization, "Bearer mock-provider-secret");
  assert.equal(providerRequests[1].playerToken, playerToken);
  assert.equal(providerRequests[1].body, undefined);

  console.log("Gateway provider-adapter integration tests passed (mock provider only).");
} finally {
  child.kill("SIGTERM");
  await new Promise((resolve) => provider.close(resolve));
}
