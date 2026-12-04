import test from "node:test";
import assert from "node:assert/strict";
import { verifySupabasePlayerToken } from "./supabase-auth.mjs";

test("rejects missing configuration and malformed access tokens", async () => {
  assert.equal((await verifySupabasePlayerToken("short", { url: "", publishableKey: "" })).ok, false);
});

test("validates the access token with Supabase Auth and returns only the user ID", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), "https://example.supabase.co/auth/v1/user");
    assert.equal(options.headers.authorization, "Bearer valid-access-token-for-test");
    assert.equal(options.headers.apikey, "test-publishable-key");
    return new Response(JSON.stringify({ id: "123e4567-e89b-42d3-a456-426614174000" }), { status: 200 });
  };
  try {
    const result = await verifySupabasePlayerToken("valid-access-token-for-test", {
      url: "https://example.supabase.co",
      publishableKey: "test-publishable-key"
    });
    assert.deepEqual(result, { ok: true, userId: "123e4567-e89b-42d3-a456-426614174000" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("fails closed when Supabase rejects the token", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 401 });
  try {
    const result = await verifySupabasePlayerToken("valid-access-token-for-test", {
      url: "https://example.supabase.co",
      publishableKey: "test-publishable-key"
    });
    assert.equal(result.ok, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
