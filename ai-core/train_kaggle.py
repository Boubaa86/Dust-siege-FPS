"""Train a first WARWORLD tactical decision tree in a Kaggle notebook.

The initial dataset is synthetic and is only a technical proof of concept.
Use reviewed, anonymized gameplay telemetry and human-reviewed labels before
using a model as a production combat expert.
"""
import json
import os
from datetime import datetime, timezone

import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier, _tree
from sklearn.metrics import accuracy_score, classification_report

FEATURES = ["health", "ammo", "enemyDistance", "enemyCount", "coverNearby", "alliesNearby", "objectiveDistance", "isUnderFire"]
ACTIONS = ["attack", "take_cover", "retreat", "flank", "support", "reload"]


def label_state(s):
    if s["ammo"] <= 0.12: return "reload"
    if s["health"] <= 0.18: return "take_cover" if s["coverNearby"] else "retreat"
    if s["health"] <= 0.38 and s["coverNearby"]: return "take_cover"
    if s["enemyCount"] >= 3 and s["coverNearby"]: return "take_cover"
    if s["isUnderFire"] and s["coverNearby"]: return "take_cover"
    if s["alliesNearby"] >= 1 and s["health"] >= 0.45 and s["enemyDistance"] <= 24: return "support"
    if s["enemyDistance"] >= 35 and s["objectiveDistance"] >= 20: return "flank"
    return "attack"


def make_dataset(n=30000, seed=42):
    rng = np.random.default_rng(seed)
    rows, labels = [], []
    for _ in range(n):
        s = {
            "health": float(rng.random()), "ammo": float(rng.random()),
            "enemyDistance": float(rng.uniform(0, 100)), "enemyCount": int(rng.integers(0, 8)),
            "coverNearby": int(rng.integers(0, 2)), "alliesNearby": int(rng.integers(0, 5)),
            "objectiveDistance": float(rng.uniform(0, 200)), "isUnderFire": int(rng.integers(0, 2)),
        }
        rows.append([s[k] for k in FEATURES]); labels.append(label_state(s))
    return np.asarray(rows, dtype=np.float32), np.asarray(labels)


def export_tree(clf):
    tree = clf.tree_
    def build(index):
        feature = tree.feature[index]
        if feature == _tree.TREE_UNDEFINED:
            return {"action": str(clf.classes_[int(np.argmax(tree.value[index][0]))])}
        return {"feature": FEATURES[int(feature)], "threshold": float(tree.threshold[index]),
                "left": build(int(tree.children_left[index])), "right": build(int(tree.children_right[index]))}
    return build(0)


def main():
    X, y = make_dataset()
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    clf = DecisionTreeClassifier(max_depth=8, min_samples_leaf=30, random_state=42)
    clf.fit(X_train, y_train)
    predictions = clf.predict(X_test)
    accuracy = accuracy_score(y_test, predictions)
    print(f"Validation accuracy on synthetic rules: {accuracy:.4f}")
    print(classification_report(y_test, predictions, zero_division=0))
    output = {
        "format": "warworld-tactical-tree-v1", "version": "0.1.0-kaggle-prototype",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "training_data": "synthetic-prototype-not-production-telemetry",
        "features": FEATURES, "actions": ACTIONS, "validation_accuracy": float(accuracy),
        "tree": export_tree(clf),
    }
    out_dir = "/kaggle/working" if os.path.isdir("/kaggle/working") else "."
    out_path = os.path.join(out_dir, "warworld-tactical-model.json")
    with open(out_path, "w", encoding="utf-8") as f: json.dump(output, f, ensure_ascii=False, separators=(",", ":"))
    print(f"Exported model: {out_path}")
    print("NOTE: this prototype learns synthetic rule labels; it is not yet a trained combat expert.")


if __name__ == "__main__": main()
