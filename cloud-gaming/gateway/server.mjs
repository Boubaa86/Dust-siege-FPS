import http from "node:http";

const PORT = Number(process.env.PORT || 3000);
const PROVIDER_URL = (process.env.WARWORLD_STREAM_PROVIDER_URL || "").replace(/\/+$/, "");
const PROVIDER_TOKEN = process.env.WARWORLD_STREAM_PROVIDER_TOKEN || "";
const ALLOWED_ORIGINS = new Set(
  (process.env.WARWORLD_ALLOWED_ORIGINS || "")
    .split(",").map((value) => value.trim()).filter(Boolean)
);
const PROVIDER_TIMEOUT_MS = Math.min(
  15000,
  Math.max(1000, Number(process.env.WARWORLD_STREAM_PROVIDER_TIMEOUT_MS || 8000))
);
const MAX_BODY_BYTES = 8 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;
const requests = new Map();

function send(res, status, data, extraHeaders = {}) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    ...extraHeaders
  });
  res.end(payload);
}

function cors(req, res) {
  const origin = req.headers.origin;
  if (!origin) return true;
  if (!ALLOWED_ORIGINS.has(origin)) return false;
  res.setHeader("access-control-allow-origin", origin);
  res.setHeader("vary", "Origin");
  res.setHeader("access-control-allow-methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("access-control-allow-headers", "authorization, content-type");
  res.setHeader("access-control-max-age", "600");
  return true;
}

function rateLimited(req) {
  const forwarded = String(req.headers["x-forwarded-for"] || "");
  const ip = (forwarded.split(",")[0] || req.socket.remoteAddress || "unknown").trim();
  const now = Date.now();
  const entry = requests.get(ip);
  if (!entry || now - entry.start >= RATE_WINDOW_MS) {
    requests.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX;
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error("Body too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("Invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function providerReady() {
  return Boolean(PROVIDER_URL && PROVIDER_TOKEN);
}

async function providerRequest(path, { method, body, playerToken } = {}) {
  const url = new URL(path, PROVIDER_URL + "/");
  const headers = {
    "accept": "application/json",
    "authorization": "Bearer " + PROVIDER_TOKEN
  };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (playerToken) headers["x-warworld-player-token"] = playerToken;

  const response = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS)
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; }
  catch { throw new Error("Provider returned invalid JSON"); }
  return { status: response.status, data };
}

const server = http.createServer(async (req, res) => {
  try {
    if (!cors(req, res)) return send(res, 403, { error: "Origin not allowed" });
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "cache-control": "no-store" });
      return res.end();
    }

    const url = new URL(req.url || "/", "http://localhost");
    if (req.method === "GET" && url.pathname === "/health") {
      return send(res, 200, { ok: true, service: "warworld-cloud-gateway" });
    }
    if (req.method === "GET" && url.pathname === "/api/cloud/capabilities") {
      return send(res, 200, {
        service: "warworld-cloud-gateway",
        streamingConfigured: providerReady(),
        transport: "webrtc",
        game: "warworld-web",
        qualityModes: ["auto", "1080p60"],
        localWebFallback: true
      });
    }

    if (rateLimited(req)) return send(res, 429, { error: "Too many requests" });

    if (req.method === "POST" && url.pathname === "/api/cloud/sessions") {
      if (!providerReady()) {
        return send(res, 503, {
          error: "Cloud streaming is not configured yet",
          code: "STREAM_PROVIDER_NOT_CONFIGURED",
          localWebFallback: true
        });
      }
      const auth = String(req.headers.authorization || "");
      if (!auth.startsWith("Bearer ") || auth.length < 20) {
        return send(res, 401, { error: "Warworld login required" });
      }
      const input = await readJson(req);
      const client = input.client === "android" ? "android" : "web";
      const quality = ["auto", "1080p60"].includes(input.quality) ? input.quality : "auto";
      const result = await providerRequest("/v1/sessions", {
        method: "POST",
        body: { game: "warworld-web", client, quality },
        playerToken: auth.slice(7)
      });
      return send(res, result.status, result.data);
    }

    const closeMatch = url.pathname.match(/^\/api\/cloud\/sessions\/([A-Za-z0-9_-]{1,100})$/);
    if (req.method === "DELETE" && closeMatch) {
      if (!providerReady()) return send(res, 503, { error: "Cloud streaming is not configured yet" });
      const auth = String(req.headers.authorization || "");
      if (!auth.startsWith("Bearer ") || auth.length < 20) {
        return send(res, 401, { error: "Warworld login required" });
      }
      const result = await providerRequest(
        "/v1/sessions/" + encodeURIComponent(closeMatch[1]),
        { method: "DELETE", playerToken: auth.slice(7) }
      );
      return send(res, result.status, result.data);
    }

    return send(res, 404, { error: "Not found" });
  } catch (error) {
    const status = Number(error.status) || (error.name === "TimeoutError" ? 504 : 502);
    return send(res, status, {
      error: status === 504 ? "Streaming provider timeout" : "Cloud gateway request failed"
    });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("Warworld Cloud Gateway listening on port " + PORT);
});
