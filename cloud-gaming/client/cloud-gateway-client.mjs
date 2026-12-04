const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

function normalizeGatewayUrl(value) {
  let url;
  try { url = new URL(value); }
  catch { throw new TypeError("Gateway URL must be a valid absolute URL"); }
  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(localHost && url.protocol === "http:")) {
    throw new TypeError("Gateway URL must use HTTPS (HTTP is allowed only on localhost)");
  }
  url.pathname = url.pathname.replace(/\/+$/, "");
  url.search = "";
  url.hash = "";
  return url.toString().replace(/\/$/, "");
}

function requirePlayerToken(token) {
  if (typeof token !== "string" || token.length < 20 || token.length > 4096) {
    throw new TypeError("A valid Warworld player token is required");
  }
  return token;
}

async function requestJson(fetchImpl, url, options = {}) {
  const response = await fetchImpl(url, {
    ...options,
    headers: {
      accept: "application/json",
      ...(options.headers || {})
    },
    cache: "no-store",
    credentials: "omit",
    redirect: "error"
  });
  const raw = await response.text();
  let payload = {};
  try { payload = raw ? JSON.parse(raw) : {}; }
  catch { throw new Error("Cloud gateway returned invalid JSON"); }
  if (!response.ok) {
    const error = new Error(typeof payload.error === "string" ? payload.error : "Cloud gateway request failed");
    error.status = response.status;
    error.code = typeof payload.code === "string" ? payload.code : "CLOUD_GATEWAY_ERROR";
    error.localWebFallback = payload.localWebFallback === true;
    throw error;
  }
  return payload;
}

/**
 * Small browser API wrapper for the Warworld cloud gateway.
 * It intentionally does not implement WebRTC or persist player credentials.
 */
export function createWarworldCloudClient({ gatewayUrl, fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("Fetch implementation is required");
  const baseUrl = normalizeGatewayUrl(gatewayUrl);

  return Object.freeze({
    async getCapabilities({ signal } = {}) {
      return requestJson(fetchImpl, `${baseUrl}/api/cloud/capabilities`, { method: "GET", signal });
    },

    async createSession({ playerToken, client = "web", quality = "auto", signal } = {}) {
      const token = requirePlayerToken(playerToken);
      const safeClient = client === "android" ? "android" : "web";
      const safeQuality = ["auto", "1080p60"].includes(quality) ? quality : "auto";
      const session = await requestJson(fetchImpl, `${baseUrl}/api/cloud/sessions`, {
        method: "POST",
        signal,
        headers: {
          authorization: `Bearer ${token}`,
          "content-type": "application/json"
        },
        body: JSON.stringify({ client: safeClient, quality: safeQuality })
      });
      if (typeof session.sessionId !== "string" || !SESSION_ID_PATTERN.test(session.sessionId)) {
        throw new Error("Cloud gateway returned an invalid session identifier");
      }
      if (typeof session.streamUrl !== "string") {
        throw new Error("Cloud gateway did not return a stream URL");
      }
      let streamUrl;
      try { streamUrl = new URL(session.streamUrl); }
      catch { throw new Error("Cloud gateway returned an invalid stream URL"); }
      if (streamUrl.protocol !== "https:") {
        throw new Error("Cloud stream URL must use HTTPS");
      }
      return Object.freeze({ sessionId: session.sessionId, streamUrl: streamUrl.toString() });
    },

    async closeSession({ sessionId, playerToken, signal } = {}) {
      const token = requirePlayerToken(playerToken);
      if (typeof sessionId !== "string" || !SESSION_ID_PATTERN.test(sessionId)) {
        throw new TypeError("A valid cloud session identifier is required");
      }
      return requestJson(fetchImpl, `${baseUrl}/api/cloud/sessions/${encodeURIComponent(sessionId)}`, {
        method: "DELETE",
        signal,
        headers: { authorization: `Bearer ${token}` }
      });
    }
  });
}
