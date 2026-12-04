import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import net from "node:net";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";

async function freePort() {
  const server = net.createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
function runNode(script, input, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script], {
      cwd: fileURLToPath(new URL(".", import.meta.url)),
      env: { ...process.env, ...env },
      stdio: ["pipe", "pipe", "pipe"]
    });
    let stdout = "", stderr = "";
    child.stdout.setEncoding("utf8").on("data", chunk => { stdout += chunk; });
    child.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", code => {
      if (code !== 0) reject(new Error("Runner exited " + code + ": " + stderr));
      else {
        try { resolve(JSON.parse(stdout)); }
        catch { reject(new Error("Runner returned invalid JSON: " + stdout + " " + stderr)); }
      }
    });
    child.stdin.end(JSON.stringify(input));
  });
}

test("browser host runner starts a private local page and tears it down", async () => {
  const port = await freePort();
  const input = {
    hostToken: "a-valid-host-peer-token-with-at-least-24-chars",
    signalingUrl: "wss://signal.example.test/signal",
    signalingSessionId: "123e4567-e89b-42d3-a456-426614174000",
    userId: "123e4567-e89b-42d3-a456-426614174001",
    iceServers: [{ urls: ["stun:stun.example.test:3478"] }],
    expiresAt: Math.floor(Date.now() / 1000) + 1800
  };
  let sessionId = null;
  try {
    const started = await runNode("runners/start-session.mjs", input, {
      WARWORLD_HOST_UI_PORT: String(port),
      WARWORLD_HOST_BIND_HOST: "127.0.0.1",
      WARWORLD_GAME_URL: "https://game.example.test/"
    });
    sessionId = started.sessionId;
    assert.equal(started.status, "starting");
    const base = "http://127.0.0.1:" + port;
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try {
        const response = await fetch(base + "/health");
        if (response.ok) { ready = true; break; }
      } catch {}
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    assert.equal(ready, true);
    const page = await fetch(base + "/");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /DÉMARRER LE STREAM/);
    const script = await fetch(base + "/host.mjs");
    assert.equal(script.status, 200);
    const bootstrapResponse = await fetch(base + "/api/bootstrap");
    assert.equal(bootstrapResponse.status, 200);
    const bootstrap = await bootstrapResponse.json();
    assert.equal(bootstrap.hostToken, input.hostToken);
    assert.equal(bootstrap.signalingUrl, input.signalingUrl);
    assert.deepEqual(bootstrap.iceServers, input.iceServers);
    assert.equal(bootstrap.gameUrl, "https://game.example.test/");
    const secondBootstrap = await fetch(base + "/api/bootstrap");
    assert.equal(secondBootstrap.status, 410);
  } finally {
    if (sessionId) {
      await runNode("runners/stop-session.mjs", { sessionId, userId: input.userId }).catch(() => {});
    }
  }
});
