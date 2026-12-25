"""
Phase 5 — Crop Recommendation ML Training & Model Comparison Script.

Generates an agronomically calibrated dataset (data/ml/crop_dataset.csv),
compares Logistic Regression, Decision Tree, and Random Forest classifiers
using stratified train/test split, saves the best model to
backend/app/ml/crop_model.joblib, and writes evaluation metrics to
backend/app/ml/metrics.json.
"""

import json
from pathlib import Path
import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
)

ROOT_DIR = Path(__file__).parent.parent.parent
DATA_PATH = ROOT_DIR / "data" / "ml" / "crop_dataset.csv"
ML_DIR = Path(__file__).parent.parent / "app" / "ml"
MODEL_PATH = ML_DIR / "crop_model.joblib"
METRICS_PATH = ML_DIR / "metrics.json"

FEATURES = ["nitrogen", "phosphorus", "potassium", "temperature", "humidity", "ph", "rainfall"]

# Agronomic ranges (min, max) calibrated for Indian agriculture
CROP_PROFILES = {
    "Rice":        {"n": (65, 100), "p": (35, 60), "k": (35, 55), "temp": (21, 32), "humidity": (76, 92), "ph": (5.5, 6.8), "rain": (180, 290)},
    "Wheat":       {"n": (55, 85),  "p": (30, 50), "k": (20, 40), "temp": (11, 22), "humidity": (40, 62), "ph": (6.0, 7.4), "rain": (35, 75)},
    "Maize":       {"n": (60, 95),  "p": (35, 55), "k": (18, 35), "temp": (19, 30), "humidity": (52, 74), "ph": (5.8, 7.2), "rain": (60, 115)},
    "Cotton":      {"n": (100, 140),"p": (35, 60), "k": (15, 35), "temp": (22, 34), "humidity": (55, 82), "ph": (6.2, 7.9), "rain": (55, 105)},
    "Tomato":      {"n": (50, 82),  "p": (35, 62), "k": (35, 60), "temp": (18, 30), "humidity": (50, 70), "ph": (6.0, 7.0), "rain": (45, 95)},
    "Chilli":      {"n": (60, 100), "p": (30, 55), "k": (45, 75), "temp": (20, 34), "humidity": (48, 72), "ph": (6.0, 7.2), "rain": (55, 120)},
    "Sugarcane":   {"n": (90, 140), "p": (35, 65), "k": (55, 85), "temp": (22, 36), "humidity": (62, 84), "ph": (6.0, 7.5), "rain": (115, 200)},
    "Groundnut":   {"n": (12, 32),  "p": (25, 45), "k": (20, 40), "temp": (22, 34), "humidity": (42, 65), "ph": (6.0, 7.0), "rain": (50, 95)},
    "Green Gram":  {"n": (12, 30),  "p": (32, 55), "k": (15, 30), "temp": (26, 35), "humidity": (65, 88), "ph": (6.2, 7.4), "rain": (35, 75)},
    "Red Gram":    {"n": (15, 38),  "p": (45, 75), "k": (18, 32), "temp": (20, 34), "humidity": (42, 66), "ph": (5.5, 7.2), "rain": (65, 130)},
    "Banana":      {"n": (85, 125), "p": (65, 95), "k": (45, 65), "temp": (24, 33), "humidity": (72, 88), "ph": (5.6, 6.8), "rain": (95, 165)},
    "Mango":       {"n": (10, 40),  "p": (18, 40), "k": (25, 45), "temp": (26, 36), "humidity": (45, 62), "ph": (5.2, 6.9), "rain": (85, 145)},
}


def generate_dataset(samples_per_crop: int = 180, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    rows = []
    for crop, bounds in CROP_PROFILES.items():
        for _ in range(samples_per_crop):
            row = {"label": crop}
            for col, key in [
                ("nitrogen", "n"),
                ("phosphorus", "p"),
                ("potassium", "k"),
                ("temperature", "temp"),
                ("humidity", "humidity"),
                ("ph", "ph"),
                ("rainfall", "rain"),
            ]:
                lo, hi = bounds[key]
                mid = (lo + hi) / 2.0
                std = (hi - lo) / 4.2
                # Blend normal around center + slight noise to model realistic field variance
                val = rng.normal(mid, std)
                val = float(np.clip(val, lo - (hi - lo) * 0.12, hi + (hi - lo) * 0.12))
                row[col] = round(val, 2)
            rows.append(row)
    df = pd.DataFrame(rows).sample(frac=1.0, random_state=seed).reset_index(drop=True)
    return df


def main():
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    ML_DIR.mkdir(parents=True, exist_ok=True)

    df = generate_dataset(samples_per_crop=180, seed=42)
    df.to_csv(DATA_PATH, index=False)
    print(f"Saved dataset: {DATA_PATH} ({len(df)} rows, {df['label'].nunique()} crops)")

    X = df[FEATURES]
    y = df["label"]
    labels = sorted(y.unique())

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    candidates = {
        "Logistic Regression": Pipeline([
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=1000, random_state=42)),
        ]),
        "Decision Tree": DecisionTreeClassifier(max_depth=12, random_state=42),
        "Random Forest": RandomForestClassifier(n_estimators=180, max_depth=14, random_state=42, n_jobs=-1),
    }

    comparison = {}
    best_name = None
    best_f1 = -1.0
    best_model = None
    best_cm = None

    for name, model in candidates.items():
        model.fit(X_train, y_train)
        preds = model.predict(X_test)
        acc = accuracy_score(y_test, preds)
        prec = precision_score(y_test, preds, average="macro", zero_division=0)
        rec = recall_score(y_test, preds, average="macro", zero_division=0)
        f1 = f1_score(y_test, preds, average="macro", zero_division=0)
        comparison[name] = {
            "accuracy": round(float(acc), 4),
            "precision_macro": round(float(prec), 4),
            "recall_macro": round(float(rec), 4),
            "f1_macro": round(float(f1), 4),
        }
        print(f"  {name:22s} -> Acc: {acc:.4f} | Prec: {prec:.4f} | Rec: {rec:.4f} | F1: {f1:.4f}")
        if f1 > best_f1:
            best_f1 = f1
            best_name = name
            best_model = model
            best_cm = confusion_matrix(y_test, preds, labels=labels).tolist()

    # Feature importance if available
    feat_imp = {}
    if hasattr(best_model, "feature_importances_"):
        feat_imp = {
            feat: round(float(imp), 4)
            for feat, imp in zip(FEATURES, best_model.feature_importances_)
        }

    joblib.dump({"model": best_model, "features": FEATURES, "labels": labels, "model_name": best_name}, MODEL_PATH)

    metrics = {
        "best_model": best_name,
        "dataset_rows": int(len(df)),
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "num_crops": len(labels),
        "crops": labels,
        "features": FEATURES,
        "comparison": comparison,
        "feature_importances": feat_imp,
        "confusion_matrix": best_cm,
        "note": "Agronomically calibrated synthetic dataset for Indian crop conditions (Phase 5 ML pipeline).",
    }
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    print(f"\nBest model saved: {best_name} (F1={best_f1:.4f}) -> {MODEL_PATH}")
    print(f"Metrics saved -> {METRICS_PATH}")


if __name__ == "__main__":
    main()
