import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const port = 32000 + (process.pid % 20000);
const secret = "test-provider-secret-only";
const origin = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ["cloud-gaming/mock-provider/server.mjs"], {
  env: { ...process.env, PORT: String(port), MOCK_PROVIDER_TOKEN: secret },
  stdio: "ignore"
});

async function request(path, options = {}) {
  return fetch(origin + path, {
    ...options,
    headers: {
      authorization: `Bearer ${secret}`,
      ...(options.headers || {})
    }
  });
}

try {
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await request("/health");
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(100);
  }
  assert.equal(ready, true, "mock provider should start");

  const createdResponse = await request("/v1/sessions", {
    method: "POST",
    headers: { "content-type": "application/json", "x-warworld-player-token": "synthetic-player-token" },
    body: JSON.stringify({ game: "warworld-web", client: "web", quality: "auto" })
  });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  assert.match(created.sessionId, /^[0-9a-f-]{36}$/i);
  assert.equal(created.mock, true);
  assert.match(created.streamUrl, /^https:\/\/mock\.invalid\//);
  assert.match(created.note, /does not stream video/);

  const healthWithSession = await request("/health");
  assert.equal((await healthWithSession.json()).activeSessions, 1);

  const closedResponse = await request(`/v1/sessions/${created.sessionId}`, { method: "DELETE" });
  assert.equal(closedResponse.status, 200);
  assert.deepEqual(await closedResponse.json(), { closed: true });

  const missingClose = await request(`/v1/sessions/${created.sessionId}`, { method: "DELETE" });
  assert.equal(missingClose.status, 404);

  const denied = await fetch(origin + "/health");
  assert.equal(denied.status, 401);

  console.log("Warworld mock-provider lifecycle tests passed (local process only).");
} finally {
  child.kill("SIGTERM");
}
