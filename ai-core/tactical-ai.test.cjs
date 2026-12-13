const test = require('node:test');
const assert = require('node:assert/strict');
const ai = require('./tactical-ai.js');

test('critical health chooses cover when available', () => {
  const d = ai.decide({health:0.1,ammo:0.8,coverNearby:true});
  assert.equal(d.action,'take_cover');
  assert.equal(d.source,'safe-fallback');
});

test('empty magazine chooses reload', () => {
  const d = ai.decide({health:0.9,ammo:0.02});
  assert.equal(d.action,'reload');
});

test('distant target chooses flank', () => {
  const d = ai.decide({health:0.9,ammo:0.8,enemyDistance:60,objectiveDistance:80});
  assert.equal(d.action,'flank');
});

test('nearby squad member can trigger support', () => {
  const d = ai.decide({health:0.8,ammo:0.8,enemyDistance:12,alliesNearby:2});
  assert.equal(d.action,'support');
});

test('invalid model is rejected', () => {
  assert.throws(() => ai.setModel({format:'bad',tree:{action:'attack'}}), /invalide/);
});

test('valid decision-tree model can be loaded', () => {
  ai.setModel({format:'warworld-tactical-tree-v1',version:'test',tree:{action:'flank'}});
  assert.equal(ai.decide({health:1,ammo:1}).action,'flank');
  assert.equal(ai.getModelInfo().loaded,true);
});
