(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.WarworldTacticalAI = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ACTIONS = Object.freeze(['attack', 'take_cover', 'retreat', 'flank', 'support', 'reload']);
  const FEATURES = Object.freeze(['health', 'ammo', 'enemyDistance', 'enemyCount', 'coverNearby', 'alliesNearby', 'objectiveDistance', 'isUnderFire']);

  function clamp(value, min, max) {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
  }

  function normalizeState(state) {
    const s = state || {};
    return {
      health: clamp(s.health, 0, 1), ammo: clamp(s.ammo, 0, 1),
      enemyDistance: clamp(s.enemyDistance, 0, 200), enemyCount: clamp(s.enemyCount, 0, 20),
      coverNearby: s.coverNearby ? 1 : 0, alliesNearby: clamp(s.alliesNearby, 0, 10),
      objectiveDistance: clamp(s.objectiveDistance, 0, 500), isUnderFire: s.isUnderFire ? 1 : 0
    };
  }

  function fallbackDecision(s) {
    if (s.ammo <= 0.12) return { action: 'reload', reason: 'Munitions presque épuisées' };
    if (s.health <= 0.18) return { action: s.coverNearby ? 'take_cover' : 'retreat', reason: 'Santé critique' };
    if (s.health <= 0.38 && s.coverNearby) return { action: 'take_cover', reason: 'Se mettre à couvert pour survivre' };
    if (s.enemyCount >= 3 && s.coverNearby) return { action: 'take_cover', reason: 'Plusieurs ennemis repérés' };
    if (s.isUnderFire && s.coverNearby) return { action: 'take_cover', reason: 'Sous le feu ennemi' };
    if (s.alliesNearby >= 1 && s.health >= 0.45 && s.enemyDistance <= 24) return { action: 'support', reason: 'Soutenir les alliés proches' };
    if (s.enemyDistance >= 35 && s.objectiveDistance >= 20) return { action: 'flank', reason: 'Contourner pour se rapprocher de l’objectif' };
    return { action: 'attack', reason: 'Engager la cible détectée' };
  }

  function evaluateTree(node, features) {
    let current = node;
    let steps = 0;
    while (current && current.action == null && steps++ < 64) {
      const value = Number(features[current.feature]);
      current = value <= current.threshold ? current.left : current.right;
    }
    if (!current || !ACTIONS.includes(current.action)) return null;
    return current.action;
  }

  let model = null;
  function setModel(nextModel) {
    if (!nextModel || nextModel.format !== 'warworld-tactical-tree-v1' || !nextModel.tree) {
      throw new TypeError('Modèle WARWORLD invalide ou format non pris en charge.');
    }
    model = nextModel;
    return true;
  }

  function decide(state) {
    const features = normalizeState(state);
    if (model) {
      const action = evaluateTree(model.tree, features);
      if (action) return { action, reason: 'Décision du modèle Kaggle', source: 'kaggle-model', features };
    }
    const fallback = fallbackDecision(features);
    return { ...fallback, source: 'safe-fallback', features };
  }

  function getModelInfo() {
    return model ? { loaded: true, version: model.version || 'unknown', trainedAt: model.trained_at || null } : { loaded: false, version: null, trainedAt: null };
  }

  return Object.freeze({ ACTIONS, FEATURES, decide, setModel, getModelInfo, normalizeState });
});
