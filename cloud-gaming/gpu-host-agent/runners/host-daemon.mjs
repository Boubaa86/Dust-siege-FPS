import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const PORT = Number(process.env.WW_HOST_PORT || 3210);
const BIND_HOST = process.env.WW_HOST_BIND_HOST || "127.0.0.1";
const UI_DIR = fileURLToPath(new URL("./host-ui/", import.meta.url));
let hostToken = process.env.WW_HOST_TOKEN || "";
let bootstrapUsed = false;

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, {
    "content-type": type,
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer"
  });
  res.end(type.startsWith("application/json") ? JSON.stringify(body) : body);
}
function localAddress(address = "") {
  return address === "::1" || address === "127.0.0.1" ||
    address.startsWith("::ffff:127.") || address.startsWith("172.") ||
    address.startsWith("10.") || address.startsWith("192.168.");
}
function allowedPageOrigin(origin) {
  return !origin || origin === "http://127.0.0.1:" + PORT || origin === "http://localhost:" + PORT;
}
const gameUrl = process.env.WW_GAME_URL || "https://dust-siege-game-v9.onrender.com";
const game = new URL(gameUrl);
if (game.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(game.hostname)) {
  throw new Error("WARWORLD_GAME_URL must use HTTPS");
}
let iceServers = [];
try { iceServers = JSON.parse(process.env.WW_ICE_SERVERS || "[]"); } catch {}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");
  if (req.method === "GET" && url.pathname === "/health") {
    return send(res, 200, { ok: true, service: "warworld-local-host-ui" });
  }
  if (!localAddress(req.socket.remoteAddress || "")) {
    return send(res, 403, { error: "Local access only" });
  }
  if (!allowedPageOrigin(req.headers.origin)) {
    return send(res, 403, { error: "Origin not allowed" });
  }
  if (req.method === "GET" && url.pathname === "/api/bootstrap") {
    if (bootstrapUsed || !hostToken) return send(res, 410, { error: "Host bootstrap already used or expired" });
    bootstrapUsed = true;
    const payload = {
      sessionId: process.env.WW_SESSION_ID,
      signalingUrl: process.env.WW_SIGNALING_URL,
      hostToken,
      iceServers,
      gameUrl: game.href,
      userId: process.env.WW_USER_ID,
      expiresAt: process.env.WW_EXPIRES_AT
    };
    hostToken = "";
    return send(res, 200, payload);
  }
  if (req.method === "GET" && url.pathname === "/") {
    try {
      const html = await readFile(path.join(UI_DIR, "index.html"), "utf8");
      return send(res, 200, html, "text/html; charset=utf-8");
    } catch { return send(res, 500, { error: "Host UI is missing" }); }
  }
  if (req.method === "GET" && url.pathname === "/host.mjs") {
    try {
      const script = await readFile(path.join(UI_DIR, "host.mjs"), "utf8");
      return send(res, 200, script, "text/javascript; charset=utf-8");
    } catch { return send(res, 404, { error: "Host script is missing" }); }
  }
  return send(res, 404, { error: "Not found" });
});
server.listen(PORT, BIND_HOST, () => {
  console.log("Warworld local host UI listening on " + BIND_HOST + ":" + PORT);
});
process.on("SIGTERM", () => server.close(() => process.exit(0)));
process.on("SIGINT", () => server.close(() => process.exit(0)));
