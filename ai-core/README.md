# WARWORLD AI CORE — Tactical AI prototype

This folder adds an isolated first step toward tactical NPC intelligence. It does not replace the current game engine, player systems, modes, server, or existing AI.

## Included

- `tactical-ai.js`: browser/Node-compatible inference module with a safe fallback policy.
- `train_kaggle.py`: trains a small decision tree and exports `warworld-tactical-model.json`.

## Available actions

`attack`, `take_cover`, `retreat`, `flank`, `support`, `reload`.

## Train on Kaggle

1. Open https://www.kaggle.com/code and create a notebook.
2. Select a CPU or GPU accelerator. This small decision-tree prototype does not need a GPU; save GPU quota for larger experiments.
3. Paste the contents of `train_kaggle.py` into a code cell and run it.
4. Download `warworld-tactical-model.json` from the notebook output.
5. Review the report and model before any live integration.

The initial dataset is synthetic and encodes transparent example rules. A high validation score only means the model learned those generated rules; it does not prove better gameplay. A later phase should use reviewed, anonymized gameplay telemetry and human-reviewed labels.

## Browser use

Load `tactical-ai.js`, then optionally load a model JSON and call `WarworldTacticalAI.setModel(model)`.

```js
const decision = WarworldTacticalAI.decide({
  health: 0.7, ammo: 0.6, enemyDistance: 18, enemyCount: 2,
  coverNearby: true, alliesNearby: 1, objectiveDistance: 40, isUnderFire: false
});
console.log(decision.action, decision.reason);
```

Without a trained model, the module uses its deterministic safe fallback. The game must explicitly connect this module to its NPC decision loop in a separate, tested integration change. This commit intentionally does not alter `public/index.html` or server routes.
