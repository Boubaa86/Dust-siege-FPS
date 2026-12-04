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
assert.match(game, /WarworldCloudAuth/);
assert.match(game, /cloud-gaming\/client\/warworld-cloud-ui\.mjs/);
console.log("Public Warworld game cloud modules are synchronized.");
