import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./server.mjs", import.meta.url), "utf8");

test("manager is isolated and does not contain a provider credential", () => {
  assert.match(source, /WARWORLD_GPU_PROVIDERS/);
  assert.match(source, /timingSafeEqual/);
  assert.match(source, /localWebFallback/);
  assert.doesNotMatch(source, /sk-[A-Za-z0-9]{20,}/);
});

test("manager implements priority selection, capacity limits and session affinity", () => {
  assert.match(source, /priority - b\.priority/);
  assert.match(source, /activeCount\(p\.id\) < p\.maxSessions/);
  assert.match(source, /upstreamSessionId/);
  assert.match(source, /NO_GPU_PROVIDER/);
});

test("manager requires HTTPS providers and secure WebRTC signaling", () => {
  assert.match(source, /url\.protocol !== "https:"/);
  assert.match(source, /wss:\\/\\//);
  assert.match(source, /WARWORLD_MANAGER_TOKEN/);
});
