import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";

const MANAGER_TOKEN = "test-manager-token-which-is-long-enough";
const PROVIDER_TOKEN = "test-provider-token-which-is-long-enough";
const PLAYER_TOKEN = "test-player-token-which-is-long-enough";

async function freePort() {
  const server = net.createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function startProvider(name, createDelayMs = 0) {
  const deleted = [];
  const receivedPlayerTokens = [];
  const receivedDeletePlayerTokens = [];
  const server = http.createServer(async (req, res) => {
    const auth = req.headers.authorization || "";
    if (auth !== "Bearer " + PROVIDER_TOKEN) {
      res.writeHead(401).end();
      return;
    }
    const url = new URL(req.url, "http://localhost");
    res.setHeader("content-type", "application/json");
    if (req.method === "GET" && url.pathname === "/health") {
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    if (req.method === "POST" && url.pathname === "/v1/sessions") {
      receivedPlayerTokens.push(req.headers["x-warworld-player-token"]);
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const input = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      if (createDelayMs) await new Promise(resolve => setTimeout(resolve, createDelayMs));
      res.writeHead(201).end(JSON.stringify({
        sessionId: name + "-session-" + receivedPlayerTokens.length,
        signalingUrl: "wss://signal.example.test/" + name,
        sessionToken: "short-lived-session-token-123",
        status: "ready"
      }));
      assert.equal(input.game, "warworld-web");
      return;
    }
    if (req.method === "DELETE" && url.pathname.startsWith("/v1/sessions/")) {
      receivedDeletePlayerTokens.push(req.headers["x-warworld-player-token"]);
      deleted.push(url.pathname.split("/").pop());
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(404).end();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { server, url: "http://127.0.0.1:" + server.address().port, deleted, receivedPlayerTokens, receivedDeletePlayerTokens };
}

test("manager authenticates, selects providers by priority/capacity, and routes teardown", async () => {
  const primary = await startProvider("primary", 150);
  const backup = await startProvider("backup");
  const managerPort = await freePort();
  const providers = [
    { id: "gpu-primary", url: primary.url, token: PROVIDER_TOKEN, priority: 10, maxSessions: 1 },
    { id: "gpu-backup", url: backup.url, token: PROVIDER_TOKEN, priority: 20, maxSessions: 1 }
  ];
  const child = spawn(process.execPath, ["server.mjs"], {
    cwd: fileURLToPath(new URL(".", import.meta.url)),
    env: {
      ...process.env,
      PORT: String(managerPort),
      WARWORLD_MANAGER_TOKEN: MANAGER_TOKEN,
      WARWORLD_GPU_PROVIDERS: JSON.stringify(providers),
      WARWORLD_PROVIDER_TIMEOUT_MS: "1500"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let logs = "";
  child.stdout.on("data", chunk => { logs += chunk.toString(); });
  child.stderr.on("data", chunk => { logs += chunk.toString(); });
  const base = "http://127.0.0.1:" + managerPort;
  async function waitForManager() {
    for (let i = 0; i < 50; i++) {
      if (child.exitCode !== null) throw new Error("Manager exited early: " + logs);
      try {
        const response = await fetch(base + "/health");
        if (response.ok) return;
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error("Manager did not become ready: " + logs);
  }
  try {
    await waitForManager();
    const denied = await fetch(base + "/v1/providers");
    assert.equal(denied.status, 401);

    const headers = {
      authorization: "Bearer " + MANAGER_TOKEN,
      "x-warworld-player-token": PLAYER_TOKEN,
      "content-type": "application/json"
    };
    // Start both requests together while the primary deliberately responds slowly.
    // The manager must reserve its only primary slot and route the other request to backup.
    const [first, second] = await Promise.all([
      fetch(base + "/v1/sessions", {
        method: "POST", headers, body: JSON.stringify({ client: "web", quality: "auto" })
      }),
      fetch(base + "/v1/sessions", {
        method: "POST", headers, body: JSON.stringify({ client: "android", quality: "1080p60" })
      })
    ]);
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);
    const [firstData, secondData] = await Promise.all([first.json(), second.json()]);
    assert.deepEqual([firstData.provider, secondData.provider].sort(), ["gpu-backup", "gpu-primary"]);
    const primaryData = firstData.provider === "gpu-primary" ? firstData : secondData;
    const backupData = firstData.provider === "gpu-backup" ? firstData : secondData;

    const third = await fetch(base + "/v1/sessions", {
      method: "POST", headers, body: JSON.stringify({ client: "web" })
    });
    assert.equal(third.status, 503);
    assert.equal((await third.json()).localWebFallback, true);

    assert.deepEqual(primary.receivedPlayerTokens, [PLAYER_TOKEN]);
    assert.deepEqual(backup.receivedPlayerTokens, [PLAYER_TOKEN]);

    const removeFirst = await fetch(base + "/v1/sessions/" + primaryData.sessionId, {
      method: "DELETE", headers: { authorization: headers.authorization, "x-warworld-player-token": PLAYER_TOKEN }
    });
    assert.equal(removeFirst.status, 200);
    assert.deepEqual(primary.deleted, ["primary-session-1"]);

    const removeSecond = await fetch(base + "/v1/sessions/" + backupData.sessionId, {
      method: "DELETE", headers: { authorization: headers.authorization, "x-warworld-player-token": PLAYER_TOKEN }
    });
    assert.equal(removeSecond.status, 200);
    assert.deepEqual(backup.deleted, ["backup-session-1"]);
    assert.deepEqual(primary.receivedDeletePlayerTokens, [PLAYER_TOKEN]);
    assert.deepEqual(backup.receivedDeletePlayerTokens, [PLAYER_TOKEN]);
  } finally {
    child.kill("SIGTERM");
    await Promise.all([primary.server, backup.server].map(server => new Promise(resolve => server.close(resolve))));
  }
});
