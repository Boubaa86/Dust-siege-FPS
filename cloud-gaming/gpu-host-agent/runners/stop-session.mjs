import { readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

let raw = "";
for await (const chunk of process.stdin) raw += chunk;
const input = JSON.parse(raw || "{}");
if (typeof input.sessionId !== "string" || !/^[0-9a-f-]{36}$/i.test(input.sessionId)) {
  throw new Error("Invalid GPU host session ID");
}
const statePath = path.join(os.tmpdir(), "warworld-gpu-sessions", input.sessionId + ".json");
let state;
try { state = JSON.parse(await readFile(statePath, "utf8")); }
catch { process.stdout.write(JSON.stringify({ ok: true, alreadyStopped: true })); process.exit(0); }
try { process.kill(Number(state.daemonPid), "SIGTERM"); } catch {}
await rm(statePath, { force: true });
process.stdout.write(JSON.stringify({ ok: true }));
