import http from "node:http";
import { randomUUID, timingSafeEqual } from "node:crypto";

const PORT = Number(process.env.PORT || 3100);
const MANAGER_TOKEN = process.env.WARWORLD_MANAGER_TOKEN || "";
const REQUEST_TIMEOUT_MS = Math.min(8000, Math.max(1000, Number(process.env.WARWORLD_PROVIDER_TIMEOUT_MS || 3500)));
const MAX_BODY_BYTES = 16 * 1024;
const sessions = new Map();
const providerReservations = new Map();

function parseProviders(raw) {
  if (!raw) return [];
  let parsed;
  try { parsed = JSON.parse(raw); }
  catch { throw new Error("WARWORLD_GPU_PROVIDERS must be valid JSON"); }
  if (!Array.isArray(parsed) || parsed.length > 8) throw new Error("WARWORLD_GPU_PROVIDERS must be an array of at most 8 providers");
  const ids = new Set();
  return parsed.map((item) => {
    if (!item || typeof item !== "object") throw new Error("Invalid provider entry");
    const id = String(item.id || "");
    if (!/^[a-z0-9][a-z0-9_-]{1,39}$/.test(id) || ids.has(id)) throw new Error("Provider IDs must be unique lowercase identifiers");
    ids.add(id);
    const url = new URL(String(item.url || ""));
    if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
      throw new Error("Provider URLs must use HTTPS (HTTP is allowed only on localhost)");
    }
    const token = String(item.token || "");
    if (token.length < 24) throw new Error("Each provider requires a private token of at least 24 characters");
    return {
      id, url: url.origin, token,
      priority: Number.isFinite(Number(item.priority)) ? Number(item.priority) : 100,
      maxSessions: Math.max(1, Math.min(100, Number(item.maxSessions) || 1))
    };
  }).sort((a, b) => a.priority - b.priority || a.id.localeCompare(b.id));
}

let providers = [];
let configError = "";
try { providers = parseProviders(process.env.WARWORLD_GPU_PROVIDERS || "[]"); }
catch (error) { configError = error.message; console.error(configError); }

function send(res, status, data) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer"
  });
  res.end(JSON.stringify(data));
}

function authorized(req) {
  const header = String(req.headers.authorization || "");
  const supplied = header.startsWith("Bearer ") ? Buffer.from(header.slice(7)) : Buffer.alloc(0);
  const expected = Buffer.from(MANAGER_TOKEN);
  return expected.length >= 24 && supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Body too large"), { status: 413 }));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch { reject(Object.assign(new Error("Invalid JSON"), { status: 400 })); }
    });
    req.on("error", reject);
  });
}

async function requestProvider(provider, path, options = {}) {
  const response = await fetch(new URL(path, provider.url + "/"), {
    method: options.method || "GET",
    headers: {
      accept: "application/json",
      authorization: "Bearer " + provider.token,
      ...(options.playerToken ? { "x-warworld-player-token": options.playerToken } : {}),
      ...(options.body ? { "content-type": "application/json" } : {})
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; }
  catch { throw new Error("Provider returned invalid JSON"); }
  return { status: response.status, data };
}

async function isHealthy(provider) {
  try {
    const result = await requestProvider(provider, "/health");
    return result.status >= 200 && result.status < 300 && result.data?.ok !== false;
  } catch { return false; }
}

function activeCount(providerId) {
  let count = 0;
  for (const session of sessions.values()) if (session.providerId === providerId) count++;
  return count;
}

async function createSession(input, playerToken) {
  for (const provider of providers) {
    // Reserve capacity synchronously before the first await so parallel requests
    // cannot all select the same last free GPU slot.
    const reserved = providerReservations.get(provider.id) || 0;
    if (activeCount(provider.id) + reserved >= provider.maxSessions) continue;
    providerReservations.set(provider.id, reserved + 1);
    try {
      if (!await isHealthy(provider)) continue;
      const result = await requestProvider(provider, "/v1/sessions", {
        method: "POST",
        playerToken,
        body: {
          game: "warworld-web",
          client: input.client === "android" ? "android" : "web",
          quality: ["auto", "1080p60"].includes(input.quality) ? input.quality : "auto"
        }
      });
      if (result.status < 200 || result.status >= 300) continue;
      const upstream = result.data || {};
      const validUpstreamId = /^[A-Za-z0-9_-]{1,100}$/.test(String(upstream.sessionId || ""));
      const validStreamDetails = /^wss:\/\//i.test(String(upstream.signalingUrl || "")) &&
        typeof upstream.sessionToken === "string" && upstream.sessionToken.length >= 24;
      if (!validUpstreamId || !validStreamDetails) {
        // If a provider allocated a session but returned incomplete stream details,
        // clean it up before trying another host.
        if (validUpstreamId) {
          try {
            await requestProvider(provider, "/v1/sessions/" + encodeURIComponent(upstream.sessionId), {
              method: "DELETE",
              playerToken
            });
          } catch {}
        }
        continue;
      }
      const sessionId = randomUUID();
      sessions.set(sessionId, {
        providerId: provider.id,
        upstreamSessionId: upstream.sessionId,
        createdAt: Date.now()
      });
      return {
        status: 201,
        data: {
          sessionId,
          status: upstream.status === "ready" ? "ready" : "starting",
          signalingUrl: upstream.signalingUrl,
          sessionToken: upstream.sessionToken,
          expiresAt: upstream.expiresAt || new Date(Date.now() + 30 * 60_000).toISOString(),
          provider: provider.id
        }
      };
    } catch { /* try the next healthy provider */ }
    finally {
      const remaining = (providerReservations.get(provider.id) || 1) - 1;
      if (remaining > 0) providerReservations.set(provider.id, remaining);
      else providerReservations.delete(provider.id);
    }
  }
  return { status: 503, data: { error: "No GPU provider is currently ready", code: "NO_GPU_PROVIDER", localWebFallback: true } };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", "http://localhost");
    if (req.method === "GET" && url.pathname === "/health") {
      return send(res, 200, { ok: true, service: "warworld-cloud-provider-manager", configuredProviders: providers.length, configurationError: Boolean(configError) });
    }
    if (!authorized(req)) return send(res, 401, { error: "Unauthorized" });

    if (req.method === "GET" && url.pathname === "/v1/providers") {
      const list = await Promise.all(providers.map(async (p) => ({
        id: p.id,
        priority: p.priority,
        maxSessions: p.maxSessions,
        activeSessions: activeCount(p.id),
        pendingStarts: providerReservations.get(p.id) || 0,
        healthy: await isHealthy(p)
      })));
      return send(res, 200, { providers: list, localWebFallback: true });
    }

    if (req.method === "POST" && url.pathname === "/v1/sessions") {
      if (configError) return send(res, 500, { error: "Provider configuration is invalid" });
      const playerToken = String(req.headers["x-warworld-player-token"] || "");
      if (playerToken.length < 12 || playerToken.length > 4096) return send(res, 401, { error: "Valid player session required" });
      const input = await readJson(req);
      const result = await createSession(input, playerToken);
      return send(res, result.status, result.data);
    }

    const match = url.pathname.match(/^\/v1\/sessions\/([0-9a-f-]{36})$/i);
    if (req.method === "DELETE" && match) {
      const session = sessions.get(match[1]);
      if (!session) return send(res, 404, { error: "Session not found" });
      const playerToken = String(req.headers["x-warworld-player-token"] || "");
      if (playerToken.length < 12 || playerToken.length > 4096) return send(res, 401, { error: "Valid player login required to stop this session" });
      const provider = providers.find((p) => p.id === session.providerId);
      if (!provider) return send(res, 503, { error: "Session provider is unavailable" });
      try {
        const result = await requestProvider(provider, "/v1/sessions/" + encodeURIComponent(session.upstreamSessionId), {
          method: "DELETE",
          playerToken
        });
        if (result.status < 200 || result.status >= 300) return send(res, 502, { error: "Provider could not stop the session" });
        sessions.delete(match[1]);
        return send(res, 200, { ok: true, sessionId: match[1] });
      } catch {
        return send(res, 502, { error: "Provider could not stop the session" });
      }
    }
    return send(res, 404, { error: "Not found" });
  } catch (error) {
    const status = Number(error.status) || (error.name === "TimeoutError" ? 504 : 500);
    return send(res, status, { error: status === 413 ? "Request too large" : "Provider manager request failed" });
  }
});

server.listen(PORT, "0.0.0.0", () => console.log("Warworld provider manager listening on " + PORT));
