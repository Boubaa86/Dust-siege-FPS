import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import net from "node:net";

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => server.listen(0, "127.0.0.1", resolve).once("error", reject));
  const port = server.address().port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

const port = await freePort();
const origin = "https://dust-siege-game-v9.onrender.com";
const child = spawn(process.execPath, ["server.mjs"], {
  cwd: new URL(".", import.meta.url),
  env: { ...process.env, PORT: String(port), WARWORLD_ALLOWED_ORIGINS: origin },
  stdio: "ignore"
});
const base = `http://127.0.0.1:${port}`;

try {
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const response = await fetch(`${base}/health`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, "gateway should start and expose health endpoint");

  const health = await fetch(`${base}/health`);
  assert.deepEqual(await health.json(), { ok: true, service: "warworld-cloud-gateway" });

  const capabilities = await fetch(`${base}/api/cloud/capabilities`);
  const caps = await capabilities.json();
  assert.equal(capabilities.status, 200);
  assert.equal(caps.streamingConfigured, false);
  assert.equal(caps.localWebFallback, true);

  const noProvider = await fetch(`${base}/api/cloud/sessions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer example-player-token-123456", origin },
    body: JSON.stringify({ client: "web", quality: "auto" })
  });
  assert.equal(noProvider.status, 503);
  assert.equal((await noProvider.json()).code, "STREAM_PROVIDER_NOT_CONFIGURED");

  const deniedOrigin = await fetch(`${base}/api/cloud/capabilities`, {
    headers: { origin: "https://untrusted.invalid" }
  });
  assert.equal(deniedOrigin.status, 403);

  const missingRoute = await fetch(`${base}/missing`);
  assert.equal(missingRoute.status, 404);

  console.log("Gateway smoke tests passed.");
} finally {
  child.kill("SIGTERM");
}
