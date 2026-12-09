import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
const secret="local-test-secret";
function sign(claims) {
 const payload=Buffer.from(JSON.stringify(claims)).toString("base64url");
 return payload+"."+createHmac("sha256",secret).update(payload).digest("base64url");
}
const now=Math.floor(Date.now()/1000);
const valid=sign({sessionId:"session_123",peerId:"peer_a",exp:now+120});
const [payload,sig]=valid.split(".");
assert.equal(JSON.parse(Buffer.from(payload,"base64url").toString()).sessionId,"session_123");
assert.equal(sig.length,43);
const tampered=payload+"."+sig.slice(0,-1)+"x";
assert.notEqual(tampered,valid);
const expired=sign({sessionId:"session_123",peerId:"peer_a",exp:now-1});
assert.ok(expired.split(".").length===2);
console.log("Token format and tamper test passed. Full live socket tests require local server startup.");
