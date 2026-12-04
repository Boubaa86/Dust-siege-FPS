import http from "node:http";
import { randomUUID } from "node:crypto";

const PORT = Number(process.env.PORT || 3100);
const PROVIDER_TOKEN = process.env.MOCK_PROVIDER_TOKEN || "local-only-mock-secret-change-me";
const sessions = new Map();

function send(res, status, data) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff"
  });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 8192) reject(new Error("Body too large"));
    });
    req.on("end", () => {
      try { resolve(raw ? JSON.parse(raw) : {}); }
      catch { reject(new Error("Invalid JSON")); }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.headers.authorization !== `Bearer ${PROVIDER_TOKEN}`) {
    return send(res, 401, { error: "Mock provider authentication failed" });
  }

  const url = new URL(req.url || "/", "http://localhost");
  if (req.method === "POST" && url.pathname === "/v1/sessions") {
    try {
      const input = await readJson(req);
      const sessionId = randomUUID();
      const session = {
        sessionId,
        game: input.game === "warworld-web" ? "warworld-web" : "unknown",
        client: input.client === "android" ? "android" : "web",
        quality: input.quality === "1080p60" ? "1080p60" : "auto",
        createdAt: new Date().toISOString()
      };
      sessions.set(sessionId, session);
      // Deliberately fake endpoint: no WebRTC server or video stream exists.
      return send(res, 201, {
        sessionId,
        streamUrl: `https://mock.invalid/sessions/${sessionId}`,
        mock: true,
        note: "Simulation only; this URL does not stream video."
      });
    } catch {
      return send(res, 400, { error: "Invalid mock session request" });
    }
  }

  const match = url.pathname.match(/^\/v1\/sessions\/([A-Za-z0-9-]{1,100})$/);
  if (req.method === "DELETE" && match) {
    const existed = sessions.delete(match[1]);
    return send(res, existed ? 200 : 404, { closed: existed });
  }

  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, { ok: true, service: "warworld-mock-provider", activeSessions: sessions.size });
  }

  return send(res, 404, { error: "Not found" });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Warworld mock provider listening on http://127.0.0.1:${PORT}`);
});
