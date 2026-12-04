import http from "node:http";
import { spawn } from "node:child_process";
import { timingSafeEqual, randomUUID } from "node:crypto";

const PORT = Number(process.env.PORT || 3200);
const TOKEN = process.env.WARWORLD_HOST_AGENT_TOKEN || "";
const START_COMMAND = process.env.WARWORLD_GPU_START_COMMAND || "";
const STOP_COMMAND = process.env.WARWORLD_GPU_STOP_COMMAND || "";
const TIMEOUT_MS = Math.max(1000, Math.min(30000, Number(process.env.WARWORLD_GPU_COMMAND_TIMEOUT_MS || 12000)));
const MAX_SESSIONS = Math.max(1, Math.min(8, Number(process.env.WARWORLD_GPU_MAX_SESSIONS || 1)));
const sessions = new Map();

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(JSON.stringify(body));
}
function authorized(req) {
  const value = String(req.headers.authorization || "");
  const supplied = Buffer.from(value.startsWith("Bearer ") ? value.slice(7) : "");
  const expected = Buffer.from(TOKEN);
  return expected.length >= 24 && supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
function runCommand(executable, payload) {
  return new Promise((resolve, reject) => {
    if (!executable) return reject(new Error("GPU runner command is not configured"));
    // No shell is used: environment values cannot inject shell syntax.
    const child = spawn(executable, [], { stdio: ["pipe", "pipe", "pipe"], shell: false });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), TIMEOUT_MS);
    child.stdout.setEncoding("utf8").on("data", chunk => { stdout += chunk; if (stdout.length > 32768) child.kill("SIGKILL"); });
    child.stderr.setEncoding("utf8").on("data", chunk => { stderr += chunk.slice(0, 2048); });
    child.on("error", error => { clearTimeout(timer); reject(error); });
    child.on("close", code => {
      clearTimeout(timer);
      if (code !== 0) return reject(new Error("GPU runner failed: " + stderr.slice(0, 300)));
      try { resolve(JSON.parse(stdout)); } catch { reject(new Error("GPU runner returned invalid JSON")); }
    });
    child.stdin.end(JSON.stringify(payload));
  });
}
async function gpuInfo() {
  return new Promise((resolve) => {
    const child = spawn("nvidia-smi", ["--query-gpu=name,memory.total,memory.free,utilization.gpu", "--format=csv,noheader"], { stdio: ["ignore", "pipe", "ignore"], shell: false });
    let output = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 3000);
    child.stdout.setEncoding("utf8").on("data", chunk => { output += chunk.slice(0, 2048); });
    child.on("error", () => { clearTimeout(timer); resolve({ available: false, details: null }); });
    child.on("close", code => {
      clearTimeout(timer);
      resolve(code === 0 && output.trim()
        ? { available: true, details: output.trim().split("\\n").slice(0, 4) }
        : { available: false, details: null });
    });
  });
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  if (req.method === "GET" && url.pathname === "/health") {
    if (!authorized(req)) return send(res, 401, { error: "Unauthorized" });
    const gpu = await gpuInfo();
    return send(res, 200, { ok: Boolean(START_COMMAND) && gpu.available, service: "warworld-gpu-host-agent", gpu, activeSessions: sessions.size, capacity: MAX_SESSIONS, canStart: Boolean(START_COMMAND) && gpu.available && sessions.size < MAX_SESSIONS });
  }
  if (!authorized(req)) return send(res, 401, { error: "Unauthorized" });
  if (req.method === "POST" && url.pathname === "/v1/sessions") {
    if (!START_COMMAND) return send(res, 503, { error: "GPU runner is not configured" });
    if (sessions.size >= MAX_SESSIONS) return send(res, 429, { error: "GPU host is at capacity" });
    const playerToken = String(req.headers["x-warworld-player-token"] || "");
    if (playerToken.length < 12 || playerToken.length > 4096) return send(res, 401, { error: "Player token required" });
    const gpu = await gpuInfo();
    if (!gpu.available) return send(res, 503, { error: "NVIDIA GPU is not detected" });
    try {
      const result = await runCommand(START_COMMAND, { game: "warworld-web", client: "web", playerToken });
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(String(result.sessionId || "")) || !/^wss:\/\//i.test(String(result.signalingUrl || "")) || typeof result.sessionToken !== "string" || result.sessionToken.length < 12) {
        return send(res, 502, { error: "GPU runner returned an invalid session response" });
      }
      const localId = randomUUID();
      sessions.set(localId, { upstreamId: result.sessionId });
      return send(res, 201, { sessionId: localId, signalingUrl: result.signalingUrl, sessionToken: result.sessionToken, status: result.status === "ready" ? "ready" : "starting", expiresAt: result.expiresAt });
    } catch (error) {
      return send(res, 503, { error: "GPU session could not be started", detail: error.message.slice(0, 200) });
    }
  }
  const match = url.pathname.match(/^\/v1\/sessions\/([0-9a-f-]{36})$/i);
  if (req.method === "DELETE" && match) {
    const session = sessions.get(match[1]);
    if (!session) return send(res, 404, { error: "Session not found" });
    try {
      if (STOP_COMMAND) await runCommand(STOP_COMMAND, { sessionId: session.upstreamId });
      sessions.delete(match[1]);
      return send(res, 200, { ok: true });
    } catch {
      return send(res, 502, { error: "GPU session stop failed; session retained for retry" });
    }
  }
  return send(res, 404, { error: "Not found" });
});
server.listen(PORT, "0.0.0.0", () => console.log("Warworld GPU host agent listening on " + PORT));
