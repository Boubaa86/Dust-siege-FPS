import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, mkdir, writeFile, chmod, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HOST_TOKEN = "host-agent-integration-token-at-least-24";
const PLAYER_TOKEN = "valid-supabase-access-token-for-integration";
const USER_ID = "123e4567-e89b-42d3-a456-426614174000";
const SIGNALING_KEY = "private-signaling-provider-key-at-least-24";
const PLAYER_PEER_TOKEN = "signed-player-peer-session-token-value";
const HOST_PEER_TOKEN = "signed-host-peer-session-token-value";
const SIGNALING_SESSION_ID = "223e4567-e89b-42d3-a456-426614174000";

async function freePort() {
  const server = net.createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server.address().port;
}

test("GPU host agent verifies Supabase identity, enforces capacity, and starts/stops a runner", async () => {
  const temp = await mkdtemp(path.join(os.tmpdir(), "warworld-host-agent-"));
  const bin = path.join(temp, "bin");
  await mkdir(bin);
  const logPath = path.join(temp, "runner.jsonl");
  const nvidiaPath = path.join(bin, "nvidia-smi");
  const startPath = path.join(temp, "start-runner");
  const stopPath = path.join(temp, "stop-runner");

  await writeFile(nvidiaPath, "#!/usr/bin/env node\nprocess.stdout.write('NVIDIA Test GPU, 8192 MiB, 4096 MiB, 12 %\\n');\n");
  const runnerSource = kind => `#!/usr/bin/env node
let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", chunk => input += chunk);
process.stdin.on("end", () => {
  const data = JSON.parse(input || "{}");
  require("node:fs").appendFileSync(process.env.TEST_RUNNER_LOG, JSON.stringify({ runner: "${kind}", data }) + "\\n");
  if ("${kind}" === "start") {
    process.stdout.write(JSON.stringify({
      sessionId: "gpu-session-1",
      signalingUrl: "wss://signal.example.test/room-1",
      sessionToken: "short-lived-stream-session-token",
      status: "ready"
    }));
  } else process.stdout.write(JSON.stringify({ ok: true }));
});
`;
  await writeFile(startPath, runnerSource("start"));
  await writeFile(stopPath, runnerSource("stop"));
  await Promise.all([nvidiaPath, startPath, stopPath].map(file => chmod(file, 0o755)));

  const signalingCreated = [];
  const signalingRevoked = [];
  const signalingServer = http.createServer(async (req, res) => {
    if (req.headers["x-warworld-provider-key"] !== SIGNALING_KEY) {
      res.writeHead(401).end("{}");
      return;
    }
    res.setHeader("content-type", "application/json");
    if (req.method === "GET" && req.url === "/v1/ice-config" &&
        req.headers.authorization === "Bearer " + HOST_PEER_TOKEN) {
      res.end(JSON.stringify({ iceServers: [{ urls: ["stun:stun.example.test:3478"] }] }));
      return;
    }
    if (req.method === "POST" && req.url === "/v1/provider-sessions") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      signalingCreated.push(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      res.writeHead(201).end(JSON.stringify({
        sessionId: SIGNALING_SESSION_ID,
        signalingUrl: "wss://signal.example.test/signal",
        playerToken: PLAYER_PEER_TOKEN,
        hostToken: HOST_PEER_TOKEN,
        userId: USER_ID,
        expiresAt: Math.floor(Date.now() / 1000) + 900
      }));
      return;
    }
    const match = req.url.match(/^\/v1\/provider-sessions\/([0-9a-f-]{36})$/i);
    if (req.method === "DELETE" && match) {
      signalingRevoked.push(match[1]);
      res.end(JSON.stringify({ ok: true }));
      return;
    }
    res.writeHead(404).end("{}");
  });
  const signalingPort = await listen(signalingServer);

  const authServer = http.createServer((req, res) => {
    if (req.url !== "/auth/v1/user" || req.headers.apikey !== "test-publishable-key" || req.headers.authorization !== "Bearer " + PLAYER_TOKEN) {
      res.writeHead(401).end("{}");
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: USER_ID }));
  });
  const authPort = await listen(authServer);
  const agentPort = await freePort();
  const child = spawn(process.execPath, ["server.mjs"], {
    cwd: fileURLToPath(new URL(".", import.meta.url)),
    env: {
      ...process.env,
      PORT: String(agentPort),
      PATH: bin + path.delimiter + process.env.PATH,
      WARWORLD_HOST_AGENT_TOKEN: HOST_TOKEN,
      WARWORLD_GPU_START_COMMAND: startPath,
      WARWORLD_GPU_STOP_COMMAND: stopPath,
      WARWORLD_GPU_MAX_SESSIONS: "1",
      SUPABASE_URL: "http://127.0.0.1:" + authPort,
      SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
      WARWORLD_SIGNALING_PROVIDER_URL: "http://127.0.0.1:" + signalingPort + "/v1/provider-sessions",
      WARWORLD_SIGNALING_PROVIDER_KEY: SIGNALING_KEY,
      WARWORLD_SIGNALING_ICE_URL: "http://127.0.0.1:" + signalingPort + "/v1/ice-config",
      TEST_RUNNER_LOG: logPath
    },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let logs = "";
  child.stdout.on("data", chunk => { logs += chunk.toString(); });
  child.stderr.on("data", chunk => { logs += chunk.toString(); });
  const base = "http://127.0.0.1:" + agentPort;
  const authHeaders = { authorization: "Bearer " + HOST_TOKEN };
  async function waitForAgent() {
    for (let i = 0; i < 50; i++) {
      if (child.exitCode !== null) throw new Error("GPU host agent exited early: " + logs);
      try {
        const response = await fetch(base + "/health", { headers: authHeaders });
        if (response.ok) return;
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error("GPU host agent did not become ready: " + logs);
  }

  try {
    await waitForAgent();
    const health = await (await fetch(base + "/health", { headers: authHeaders })).json();
    assert.equal(health.gpu.available, true);
    assert.equal(health.canStart, true);

    const denied = await fetch(base + "/v1/sessions", {
      method: "POST",
      headers: { ...authHeaders, "content-type": "application/json" },
      body: JSON.stringify({ client: "web" })
    });
    assert.equal(denied.status, 401);

    const invalidPlayer = await fetch(base + "/v1/sessions", {
      method: "POST",
      headers: { ...authHeaders, "content-type": "application/json", "x-warworld-player-token": "invalid-player-token-value" },
      body: JSON.stringify({ client: "web" })
    });
    assert.equal(invalidPlayer.status, 401);

    const created = await fetch(base + "/v1/sessions", {
      method: "POST",
      headers: { ...authHeaders, "content-type": "application/json", "x-warworld-player-token": PLAYER_TOKEN },
      body: JSON.stringify({ client: "web", quality: "auto" })
    });
    assert.equal(created.status, 201);
    const session = await created.json();
    assert.equal(session.signalingUrl, "wss://signal.example.test/signal");
    assert.equal(session.sessionToken, PLAYER_PEER_TOKEN);
    assert.deepEqual(signalingCreated, [{ userId: USER_ID }]);

    const atCapacity = await fetch(base + "/v1/sessions", {
      method: "POST",
      headers: { ...authHeaders, "content-type": "application/json", "x-warworld-player-token": PLAYER_TOKEN },
      body: JSON.stringify({ client: "web" })
    });
    assert.equal(atCapacity.status, 429);

    const deniedRemove = await fetch(base + "/v1/sessions/" + session.sessionId, {
      method: "DELETE",
      headers: { ...authHeaders, "x-warworld-player-token": "invalid-player-token-value" }
    });
    assert.equal(deniedRemove.status, 401);

    const removed = await fetch(base + "/v1/sessions/" + session.sessionId, {
      method: "DELETE",
      headers: { ...authHeaders, "x-warworld-player-token": PLAYER_TOKEN }
    });
    assert.equal(removed.status, 200);

    const logLines = (await readFile(logPath, "utf8")).trim().split("\n").map(line => JSON.parse(line));
    assert.deepEqual(logLines.map(line => line.runner), ["start", "stop"]);
    assert.equal(logLines[0].data.userId, USER_ID);
    assert.equal(logLines[0].data.signalingSessionId, SIGNALING_SESSION_ID);
    assert.equal(logLines[0].data.signalingUrl, "wss://signal.example.test/signal");
    assert.equal(logLines[0].data.hostToken, HOST_PEER_TOKEN);
    assert.deepEqual(logLines[0].data.iceServers, [{ urls: ["stun:stun.example.test:3478"] }]);
    assert.equal("playerToken" in logLines[0].data, false);
    assert.equal("accessToken" in logLines[0].data, false);
    assert.equal("playerToken" in logLines[0].data, false);
    assert.equal(logLines[1].data.sessionId, "gpu-session-1");
    assert.deepEqual(signalingRevoked, [SIGNALING_SESSION_ID]);
  } finally {
    child.kill("SIGTERM");
    if (child.exitCode === null) await once(child, "exit");
    await Promise.all([authServer, signalingServer].map(server => new Promise(resolve => server.close(resolve))));
    await rm(temp, { recursive: true, force: true });
  }
});
