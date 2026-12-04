import assert from "node:assert/strict";
import { issueSessionTokens, isProviderKeyValid, verifySupabaseUser } from "./session-auth.mjs";

const issued=issueSessionTokens({userId:"11111111-1111-4111-8111-111111111111",secret:"unit-test-secret",ttlSeconds:60});
assert.match(issued.sessionId,/^[0-9a-f-]{36}$/i);
assert.ok(issued.expiresAt>Math.floor(Date.now()/1000));
assert.notEqual(issued.playerToken,issued.hostToken);
assert.equal(issued.playerToken.split(".").length,2);
assert.equal(isProviderKeyValid("provider-secret","provider-secret"),true);
assert.equal(isProviderKeyValid("wrong","provider-secret"),false);
assert.equal(await verifySupabaseUser("",{url:"https://example.supabase.co",publishableKey:"test"}),null);
console.log("Supabase session helper tests passed.");
