import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const names = [
  "warworld-cloud-controller.mjs",
  "webrtc-player.mjs",
  "websocket-signaling.mjs",
  "warworld-cloud-ui.mjs"
];
for (const name of names) {
  const source = await readFile(new URL("./" + name, import.meta.url), "utf8");
  const published = await readFile(new URL("../../public/cloud-gaming/client/" + name, import.meta.url), "utf8");
  assert.equal(published, source, "Published browser module is out of sync: " + name);
}
const game = await readFile(new URL("../../public/index.html", import.meta.url), "utf8");
const renderSource = await readFile(new URL("../../warworld-v26.2-index.html", import.meta.url), "utf8");
assert.equal(game, renderSource, "public/index.html must match the file copied by Render's build command");
assert.ok(renderSource.includes("cloud-gaming/client/warworld-cloud-ui.mjs"));
assert.ok(renderSource.includes("cloud-gaming/client/warworld-cloud-ui.mjs"));
console.log("Render game source and public cloud modules are synchronized.");
