import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

async function readInput() {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  return JSON.parse(raw || "{}");
}
const input = await readInput();
if (typeof input.hostToken !== "string" || input.hostToken.length < 24 ||
    typeof input.signalingUrl !== "string" || !input.signalingUrl.startsWith("wss://") ||
    typeof input.signalingSessionId !== "string" || !Array.isArray(input.iceServers)) {
  throw new Error("Missing host WebRTC session details");
}
const sessionId = randomUUID();
const port = Number(process.env.WARWORLD_HOST_UI_PORT || 3210);
const stateDir = path.join(os.tmpdir(), "warworld-gpu-sessions");
await mkdir(stateDir, { recursive: true });
const statePath = path.join(stateDir, sessionId + ".json");
const daemonPath = fileURLToPath(new URL("./host-daemon.mjs", import.meta.url));
const daemon = spawn(process.execPath, [daemonPath], {
  detached: true,
  shell: false,
  stdio: "ignore",
  env: {
    ...process.env,
    WW_HOST_PORT: String(port),
    WW_HOST_BIND_HOST: process.env.WARWORLD_HOST_BIND_HOST || "127.0.0.1",
    WW_HOST_TOKEN: input.hostToken,
    WW_SIGNALING_URL: input.signalingUrl,
    WW_SESSION_ID: input.signalingSessionId,
    WW_USER_ID: input.userId || "",
    WW_ICE_SERVERS: JSON.stringify(input.iceServers),
    WW_GAME_URL: process.env.WARWORLD_GAME_URL || "https://dust-siege-game-v9.onrender.com",
    WW_EXPIRES_AT: String(input.expiresAt || "")
  }
});
daemon.unref();
let ready = false;
for (let i = 0; i < 50; i++) {
  if (daemon.exitCode !== null) break;
  try {
    const response = await fetch("http://127.0.0.1:" + port + "/health", { signal: AbortSignal.timeout(500) });
    if (response.ok) { ready = true; break; }
  } catch {}
  await new Promise(resolve => setTimeout(resolve, 100));
}
if (!ready) {
  try { process.kill(daemon.pid, "SIGTERM"); } catch {}
  throw new Error("Local host UI failed to start; check that port " + port + " is free");
}
await writeFile(statePath, JSON.stringify({ daemonPid: daemon.pid, port }), { mode: 0o600 });
process.stdout.write(JSON.stringify({ sessionId, status: "starting" }));
