import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function verifySupabaseUser(accessToken, { url, publishableKey }) {
  if (!url || !publishableKey || typeof accessToken !== "string" || accessToken.length < 20 || accessToken.length > 8192) {
    return null;
  }
  let endpoint;
  try {
    endpoint = new URL("/auth/v1/user", url);
    if (endpoint.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(endpoint.hostname)) return null;
  } catch { return null; }
  let response;
  try {
    response = await fetch(endpoint, {
      headers: {
        apikey: publishableKey,
        authorization: "Bearer " + accessToken,
        accept: "application/json"
      },
      signal: AbortSignal.timeout(5000)
    });
  } catch {
    return null;
  }
  if (!response.ok) return null;
  const user = await response.json().catch(() => null);
  if (!user || typeof user.id !== "string" || !/^[0-9a-f-]{36}$/i.test(user.id)) return null;
  return { id: user.id };
}

export function issueSessionTokens({ userId, secret, ttlSeconds = 900 }) {
  if (!secret || typeof userId !== "string") throw new Error("Session signing is not configured");
  const sessionId = randomUUID();
  const exp = Math.floor(Date.now() / 1000) + Math.min(3600, Math.max(60, Number(ttlSeconds) || 1800));
  const make = (peerId) => {
    const payload = Buffer.from(JSON.stringify({ sessionId, peerId, userId, exp })).toString("base64url");
    const signature = createHmac("sha256", secret).update(payload).digest("base64url");
    return payload + "." + signature;
  };
  return {
    sessionId,
    expiresAt: exp,
    playerToken: make("player"),
    hostToken: make("host")
  };
}

export function isProviderKeyValid(candidate, expected) {
  if (!candidate || !expected) return false;
  return safeEqual(candidate, expected);
}
