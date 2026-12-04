import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./server.mjs", import.meta.url), "utf8");
assert.match(source, /POST.*v1\/provider-sessions/);
assert.match(source, /req\.method==="DELETE" && revokeMatch/);
assert.match(source, /provider-sessions/);
assert.match(source, /createProviderSession\(userId\)/);
assert.match(source, /revokeProviderSession\(revokeMatch\[1\]\)/);
assert.match(source, /msg\?\.type==="ping"/);
assert.match(source, /sessionTimers\.has\(claims\.sessionId\)/);
assert.match(source, /127\\.0\\.0\\.1\|localhost/);
assert.match(source, /\["player", "host"\]/);
console.log("Provider session routes and peer-role checks are present.");
