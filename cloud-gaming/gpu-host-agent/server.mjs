import http from "node:http";
import { spawn } from "node:child_process";
import { timingSafeEqual, randomUUID } from "node:crypto";
import { verifySupabasePlayerToken } from "./supabase-auth.mjs";

const PORT = Number(process.env.PORT || 3200);
const TOKEN = process.env.WARWORLD_HOST_AGENT_TOKEN || "";
const START_COMMAND = process.env.WARWORLD_GPU_START_COMMAND || "";
const STOP_COMMAND = process.env.WARWORLD_GPU_STOP_COMMAND || "";
const SIGNALING_PROVIDER_URL = process.env.WARWORLD_SIGNALING_PROVIDER_URL || "";
const SIGNALING_PROVIDER_KEY = process.env.WARWORLD_SIGNALING_PROVIDER_KEY || "";
const TIMEOUT_MS = Math.max(1000, Math.min(30000, Number(process.env.WARWORLD_GPU_COMMAND_TIMEOUT_MS || 12000)));
const MAX_SESSIONS = Math.max(1, Math.min(8, Number(process.env.WARWORLD_GPU_MAX_SESSIONS || 1)));
const sessions = new Map();
let pendingStarts = 0;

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
function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", chunk => {
      size += chunk.length;
      if (size > 16 * 1024) {
        reject(new Error("Request body too large"));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}
function parseRunnerCommand(value) {
  const raw = String(value || "").trim();
  if (!raw) throw new Error("GPU runner command is not configured");
  try {
    const parts = JSON.parse(raw);
    if (Array.isArray(parts) && parts.length > 0 && parts.length <= 16 &&
        parts.every(part => typeof part === "string" && part.length > 0 && part.length <= 2048)) {
      return { executable: parts[0], args: parts.slice(1) };
    }
  } catch {}
  return { executable: raw, args: [] };
}
function runCommand(commandValue, payload) {
  return new Promise((resolve, reject) => {
    let command;
    try { command = parseRunnerCommand(commandValue); }
    catch (error) { return reject(error); }
    // No shell is used: environment values cannot inject shell syntax.
    const child = spawn(command.executable, command.args, { stdio: ["pipe", "pipe", "pipe"], shell: false });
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
async function createSignalingSession(userId) {
  if (!SIGNALING_PROVIDER_URL || SIGNALING_PROVIDER_KEY.length < 24) {
    throw new Error("Private signaling provider endpoint is not configured");
  }
  const endpoint = new URL(SIGNALING_PROVIDER_URL);
  if (endpoint.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(endpoint.hostname)) {
    throw new Error("Signaling provider endpoint must use HTTPS");
  }
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-warworld-provider-key": SIGNALING_PROVIDER_KEY,
      accept: "application/json"
    },
    body: JSON.stringify({ userId }),
    signal: AbortSignal.timeout(6000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Signaling session could not be created");
  if (!/^[0-9a-f-]{36}$/i.test(String(data.sessionId || "")) ||
      !/^wss:\/\//i.test(String(data.signalingUrl || "")) ||
      typeof data.playerToken !== "string" || data.playerToken.length < 24 ||
      typeof data.hostToken !== "string" || data.hostToken.length < 24 ||
      data.playerToken === data.hostToken ||
      data.userId !== userId || !Number.isInteger(data.expiresAt) ||
      data.expiresAt <= Math.floor(Date.now() / 1000) ||
      data.expiresAt > Math.floor(Date.now() / 1000) + 1800) {
    throw new Error("Signaling service returned invalid peer credentials");
  }
  return data;
}
async function fetchSignalingIce(signalingUrl, hostToken) {
  const derivedOrigin = new URL(signalingUrl.replace(/^wss:/i, "https:")).origin;
  const endpoint = process.env.WARWORLD_SIGNALING_ICE_URL
    ? new URL(process.env.WARWORLD_SIGNALING_ICE_URL)
    : new URL("/v1/ice-config", derivedOrigin);
  if (endpoint.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(endpoint.hostname)) {
    throw new Error("Signaling ICE endpoint must use HTTPS");
  }
  const response = await fetch(endpoint, {
    headers: { authorization: "Bearer " + hostToken, accept: "application/json" },
    signal: AbortSignal.timeout(6000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !Array.isArray(data.iceServers)) {
    throw new Error("Signaling ICE configuration is unavailable");
  }
  return data.iceServers;
}
async function revokeSignalingSession(sessionId) {
  const base = new URL(SIGNALING_PROVIDER_URL);
  if (base.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(base.hostname)) {
    throw new Error("Signaling provider endpoint must use HTTPS");
  }
  const endpoint = new URL(encodeURIComponent(sessionId), base.toString().replace(/\/?$/, "/"));
  const response = await fetch(endpoint, {
    method: "DELETE",
    headers: { "x-warworld-provider-key": SIGNALING_PROVIDER_KEY, accept: "application/json" },
    signal: AbortSignal.timeout(6000)
  });
  if (!response.ok) throw new Error("Signaling session could not be revoked");
}
async function gpuInfo() {
  return new Promise(resolve => {
    const child = spawn("nvidia-smi", ["--query-gpu=name,memory.total,memory.free,utilization.gpu", "--format=csv,noheader"], { stdio: ["ignore", "pipe", "ignore"], shell: false });
    let output = "";
    const timer = setTimeout(() => child.kill("SIGKILL"), 3000);
    child.stdout.setEncoding("utf8").on("data", chunk => { output += chunk.slice(0, 2048); });
    child.on("error", () => { clearTimeout(timer); resolve({ available: false, details: null }); });
    child.on("close", code => {
      clearTimeout(timer);
      resolve(code === 0 && output.trim()
        ? { available: true, details: output.trim().split(/\r?\n/).slice(0, 4) }
        : { available: false, details: null });
    });
  });
}
async function createGpuSession(req, res) {
  if (!START_COMMAND || !STOP_COMMAND || !SIGNALING_PROVIDER_URL || SIGNALING_PROVIDER_KEY.length < 24) return send(res, 503, { error: "GPU runners and private signaling service are not fully configured" });
  if (sessions.size + pendingStarts >= MAX_SESSIONS) return send(res, 429, { error: "GPU host is at capacity" });
  const playerToken = String(req.headers["x-warworld-player-token"] || "");
  const identity = await verifySupabasePlayerToken(playerToken);
  if (!identity.ok) return send(res, 401, { error: "A valid Warworld player login is required" });
  let input;
  try { input = await readJson(req); }
  catch { return send(res, 400, { error: "Invalid or oversized JSON body" }); }
  pendingStarts++;
  let signaling = null;
  let upstreamId = "";
  try {
    const gpu = await gpuInfo();
    if (!gpu.available) return send(res, 503, { error: "NVIDIA GPU is not detected" });
    signaling = await createSignalingSession(identity.userId);
    const iceServers = await fetchSignalingIce(signaling.signalingUrl, signaling.hostToken);
    const result = await runCommand(START_COMMAND, {
      game: "warworld-web",
      userId: identity.userId,
      signalingSessionId: signaling.sessionId,
      signalingUrl: signaling.signalingUrl,
      hostToken: signaling.hostToken,
      iceServers,
      client: input.client === "android" ? "android" : "web",
      quality: ["auto", "1080p60"].includes(input.quality) ? input.quality : "auto"
    });
    upstreamId = String(result.sessionId || "");
    if (!/^[A-Za-z0-9_-]{1,100}$/.test(upstreamId)) {
      throw new Error("GPU runner returned an invalid session response");
    }
    const localId = randomUUID();
    sessions.set(localId, {
      upstreamId,
      userId: identity.userId,
      signalingSessionId: signaling.sessionId
    });
    return send(res, 201, {
      sessionId: localId,
      signalingUrl: signaling.signalingUrl,
      sessionToken: signaling.playerToken,
      status: result.status === "ready" ? "ready" : "starting",
      expiresAt: new Date(Number(signaling.expiresAt) * 1000).toISOString()
    });
  } catch {
    if (upstreamId && /^[A-Za-z0-9_-]{1,100}$/.test(upstreamId)) {
      try { await runCommand(STOP_COMMAND, { sessionId: upstreamId, userId: identity.userId }); } catch {}
    }
    if (signaling?.sessionId) {
      try { await revokeSignalingSession(signaling.sessionId); } catch {}
    }
    return send(res, 503, { error: "GPU session could not be started" });
  } finally {
    pendingStarts--;
  }
}
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  if (req.method === "GET" && url.pathname === "/health") {
    if (!authorized(req)) return send(res, 401, { error: "Unauthorized" });
    const gpu = await gpuInfo();
    return send(res, 200, { ok: Boolean(START_COMMAND && STOP_COMMAND && SIGNALING_PROVIDER_URL && SIGNALING_PROVIDER_KEY.length >= 24) && gpu.available, service: "warworld-gpu-host-agent", gpu, activeSessions: sessions.size, pendingStarts, capacity: MAX_SESSIONS, canStart: Boolean(START_COMMAND && STOP_COMMAND && SIGNALING_PROVIDER_URL && SIGNALING_PROVIDER_KEY.length >= 24) && gpu.available && sessions.size + pendingStarts < MAX_SESSIONS });
  }
  if (!authorized(req)) return send(res, 401, { error: "Unauthorized" });
  if (req.method === "POST" && url.pathname === "/v1/sessions") return createGpuSession(req, res);
  const match = url.pathname.match(/^\/v1\/sessions\/([0-9a-f-]{36})$/i);
  if (req.method === "DELETE" && match) {
    const session = sessions.get(match[1]);
    if (!session) return send(res, 404, { error: "Session not found" });
    const playerToken = String(req.headers["x-warworld-player-token"] || "");
    const identity = await verifySupabasePlayerToken(playerToken);
    if (!identity.ok) return send(res, 401, { error: "A valid Warworld player login is required" });
    if (identity.userId !== session.userId) return send(res, 403, { error: "This cloud session belongs to another player" });
    if (!STOP_COMMAND) return send(res, 503, { error: "GPU stop runner is not configured" });
    try {
      await runCommand(STOP_COMMAND, { sessionId: session.upstreamId, userId: session.userId });
      await revokeSignalingSession(session.signalingSessionId);
      sessions.delete(match[1]);
      return send(res, 200, { ok: true });
    } catch {
      return send(res, 502, { error: "GPU session stop failed; session retained for retry" });
    }
  }
  return send(res, 404, { error: "Not found" });
});
server.listen(PORT, "0.0.0.0", () => console.log("Warworld GPU host agent listening on " + PORT));
