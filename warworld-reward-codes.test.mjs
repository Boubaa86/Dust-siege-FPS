import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('./warworld-v26.2-index.html', import.meta.url), 'utf8');
const match = html.match(/<script id="warworld-player-reward-codes">([\\s\\S]*?)<\\/script>/);
assert.ok(match, 'the shared reward-code client helper must be embedded in the game page');
const context = { window: {} };
vm.runInNewContext(match[1], context);
const redeem = context.window.WWRewardCodes?.redeem;
assert.equal(typeof redeem, 'function', 'the game page must expose the reward-code redemption helper');

test('redeems the same server-generated admin reward code for the signed-in player', async () => {
  let request;
  const result = await redeem({
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ ok: true, rewardType: 'bank', rewardAmount: 1200, newBalance: 3400 }) };
    },
    apiBase: 'https://game-api.example',
    accessToken: 'session-token',
    code: ' ds-ab12-cd34 '
  });

  assert.equal(request.url, 'https://game-api.example/api/player/codes/redeem');
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers.authorization, 'Bearer session-token');
  assert.deepEqual(JSON.parse(request.options.body), { code: 'DS-AB12-CD34' });
  assert.equal(result.rewardType, 'bank');
  assert.equal(result.rewardAmount, 1200);
  assert.equal(result.newBalance, 3400);
});

test('rejects reward redemption without an authenticated session', async () => {
  await assert.rejects(
    () => redeem({ fetchImpl: async () => { throw new Error('must not fetch'); }, apiBase: 'https://game-api.example', accessToken: '', code: 'DS-123456' }),
    /Connecte-toi/
  );
});

test('surfaces server rejection instead of pretending the code was accepted', async () => {
  await assert.rejects(
    () => redeem({
      fetchImpl: async () => ({ ok: false, json: async () => ({ ok: false, error: 'Ce code a expiré.' }) }),
      apiBase: 'https://game-api.example',
      accessToken: 'session-token',
      code: 'DS-123456'
    }),
    /Ce code a expiré/
  );
});
