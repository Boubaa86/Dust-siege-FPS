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
for (const [label, html] of [["public entry", game], ["Render build source", renderSource]]) {
  assert.ok(html.includes("window.WarworldCloudAuth"), label + " is missing the Supabase cloud auth bridge");
  assert.ok(html.includes("warworld-host-init"), label + " is missing the local host input bridge");
  assert.ok(html.includes('src="./cloud-gaming/client/warworld-cloud-ui.mjs"'), label + " is missing the cloud launcher module");
}
console.log("Render game source and public cloud modules are synchronized.");
