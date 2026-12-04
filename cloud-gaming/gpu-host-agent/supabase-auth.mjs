const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function verifySupabasePlayerToken(accessToken, options = {}) {
  const baseUrl = String(options.url || process.env.SUPABASE_URL || "").trim();
  const publishableKey = String(options.publishableKey || process.env.SUPABASE_PUBLISHABLE_KEY || "").trim();
  if (!baseUrl || !publishableKey || typeof accessToken !== "string" || accessToken.length < 20 || accessToken.length > 4096) {
    return { ok: false, reason: "auth_not_configured_or_token_invalid" };
  }
  let endpoint;
  try {
    endpoint = new URL("/auth/v1/user", baseUrl);
    if (endpoint.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(endpoint.hostname)) {
      return { ok: false, reason: "supabase_url_must_use_https" };
    }
  } catch {
    return { ok: false, reason: "invalid_supabase_url" };
  }
  try {
    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        apikey: publishableKey,
        authorization: "Bearer " + accessToken,
        accept: "application/json"
      },
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) return { ok: false, reason: "supabase_rejected_token" };
    const user = await response.json();
    if (!user || typeof user.id !== "string" || !UUID_RE.test(user.id)) {
      return { ok: false, reason: "invalid_supabase_user" };
    }
    return { ok: true, userId: user.id };
  } catch {
    return { ok: false, reason: "supabase_auth_unavailable" };
  }
}
