import assert from "node:assert/strict";
import { createWarworldCloudClient } from "./cloud-gateway-client.mjs";

const calls = [];
const fakeFetch = async (url, options) => {
  calls.push({ url: String(url), options });
  const path = new URL(url).pathname;
  if (path.endsWith("/api/cloud/capabilities")) {
    return new Response(JSON.stringify({ streamingConfigured: false, localWebFallback: true }), { status: 200 });
  }
  if (path.endsWith("/api/cloud/sessions") && options.method === "POST") {
    return new Response(JSON.stringify({ sessionId: "session_abc-123", streamUrl: "https://stream.example.invalid/rtc" }), { status: 201 });
  }
  if (path.endsWith("/session_abc-123") && options.method === "DELETE") {
    return new Response(JSON.stringify({ closed: true }), { status: 200 });
  }
  return new Response(JSON.stringify({ error: "Unknown", code: "UNKNOWN" }), { status: 404 });
};

const client = createWarworldCloudClient({
  gatewayUrl: "https://gateway.example.invalid/",
  fetchImpl: fakeFetch
});

const caps = await client.getCapabilities();
assert.equal(caps.localWebFallback, true);
assert.equal(calls[0].options.cache, "no-store");
assert.equal(calls[0].options.credentials, "omit");

const created = await client.createSession({
  playerToken: "synthetic-player-token-0123456789",
  client: "untrusted-value",
  quality: "4k-ultra"
});
assert.deepEqual(created, {
  sessionId: "session_abc-123",
  streamUrl: "https://stream.example.invalid/rtc"
});
assert.deepEqual(JSON.parse(calls[1].options.body), { client: "web", quality: "auto" });
assert.equal(calls[1].options.headers.authorization, "Bearer synthetic-player-token-0123456789");
assert.equal(calls[1].options.redirect, "error");

const closed = await client.closeSession({
  sessionId: "session_abc-123",
  playerToken: "synthetic-player-token-0123456789"
});
assert.deepEqual(closed, { closed: true });

assert.throws(() => createWarworldCloudClient({ gatewayUrl: "http://remote.invalid" }), /HTTPS/);
assert.throws(() => client.createSession({ playerToken: "short" }), /token/);
assert.throws(() => client.closeSession({ sessionId: "bad/id", playerToken: "synthetic-player-token-0123456789" }), /identifier/);

const badStreamClient = createWarworldCloudClient({
  gatewayUrl: "https://gateway.example.invalid",
  fetchImpl: async () => new Response(JSON.stringify({ sessionId: "good_id", streamUrl: "http://insecure.invalid/rtc" }), { status: 200 })
});
await assert.rejects(
  badStreamClient.createSession({ playerToken: "synthetic-player-token-0123456789" }),
  /HTTPS/
);

console.log("Warworld cloud browser-client tests passed (mock fetch only).");
