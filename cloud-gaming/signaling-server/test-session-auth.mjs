import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { issueSessionTokens, isProviderKeyValid, verifySupabaseUser } from "./session-auth.mjs";

const secret="unit-test-secret";
const issued=issueSessionTokens({userId:"11111111-1111-4111-8111-111111111111",secret,ttlSeconds:60});
assert.match(issued.sessionId,/^[0-9a-f-]{36}$/i);
assert.ok(issued.expiresAt>Math.floor(Date.now()/1000));
assert.notEqual(issued.playerToken,issued.hostToken);
for (const token of [issued.playerToken,issued.hostToken]) {
  const [payload,signature]=token.split(".");
  const expected=createHmac("sha256",secret).update(payload).digest("base64url");
  assert.equal(signature,expected);
  const claims=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));
  assert.equal(claims.sessionId,issued.sessionId);
  assert.equal(claims.userId,"11111111-1111-4111-8111-111111111111");
  assert.ok(claims.exp>Math.floor(Date.now()/1000));
}
assert.equal(isProviderKeyValid("provider-secret","provider-secret"),true);
assert.equal(isProviderKeyValid("wrong","provider-secret"),false);
assert.equal(await verifySupabaseUser("",{url:"https://example.supabase.co",publishableKey:"test"}),null);
console.log("Supabase session helper tests passed.");
