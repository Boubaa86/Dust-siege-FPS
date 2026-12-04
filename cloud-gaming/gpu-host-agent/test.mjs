import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./server.mjs", import.meta.url), "utf8");

test("host agent authenticates requests and never enables shell execution", () => {
  assert.match(source, /timingSafeEqual/);
  assert.match(source, /expected\.length >= 24/);
  assert.match(source, /shell: false/);
  assert.doesNotMatch(source, /exec\(|shell: true/);
});

test("host agent checks GPU presence and limits sessions", () => {
  assert.match(source, /nvidia-smi/);
  assert.match(source, /sessions\.size \+ pendingStarts >= MAX_SESSIONS/);
  assert.match(source, /NVIDIA GPU is not detected/);
});

test("host agent requires secure WebRTC signaling from the runner", () => {
  assert.match(source, /wss:/);
  assert.match(source, /sessionToken/);
  assert.match(source, /WARWORLD_GPU_START_COMMAND/);
  assert.match(source, /createSignalingSession/);
  assert.match(source, /hostToken: signaling\.hostToken/);
  assert.match(source, /sessionToken: signaling\.playerToken/);
  assert.match(source, /revokeSignalingSession/);
  assert.match(source, /identity\.userId !== session\.userId/);
  assert.match(source, /x-warworld-player-token/);
  assert.match(source, /parseRunnerCommand/);
  assert.match(source, /fetchSignalingIce/);
});
