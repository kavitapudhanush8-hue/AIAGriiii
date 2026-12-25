"""
Phase 5 — Trained ML Crop Recommendation Loader & Predictor.
"""

import json
import logging
from pathlib import Path
from typing import Optional, Dict, Any, List
import joblib
import numpy as np
import pandas as pd

logger = logging.getLogger("agribot.ml")

ML_DIR = Path(__file__).parent
MODEL_PATH = ML_DIR / "crop_model.joblib"
METRICS_PATH = ML_DIR / "metrics.json"


class CropMLModel:
    def __init__(self):
        self._bundle: Optional[Dict[str, Any]] = None
        self._metrics: Optional[Dict[str, Any]] = None
        self.load()

    def load(self) -> bool:
        if MODEL_PATH.exists():
            try:
                self._bundle = joblib.load(MODEL_PATH)
                if METRICS_PATH.exists():
                    self._metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
                logger.info(f"Loaded Crop ML model: {self._bundle.get('model_name')}")
                return True
            except Exception as exc:
                logger.warning(f"Failed to load Crop ML model: {exc}")
        return False

    @property
    def is_ready(self) -> bool:
        return self._bundle is not None

    @property
    def model_name(self) -> str:
        return self._bundle.get("model_name", "unknown") if self._bundle else "unavailable"

    def get_metrics(self) -> Optional[Dict[str, Any]]:
        if self._metrics is None and METRICS_PATH.exists():
            self._metrics = json.loads(METRICS_PATH.read_text(encoding="utf-8"))
        return self._metrics

    def predict_top_k(self, params: Dict[str, float], top_k: int = 3) -> List[Dict[str, Any]]:
        if not self._bundle:
            return []
        model = self._bundle["model"]
        features = self._bundle["features"]
        labels = list(model.classes_)
        X = pd.DataFrame([[float(params[f]) for f in features]], columns=features)
        probs = model.predict_proba(X)[0]
        top_idx = np.argsort(probs)[::-1][:top_k]
        return [
            {
                "name": str(labels[i]),
                "probability": round(float(probs[i]), 4),
            }
            for i in top_idx
        ]


crop_ml_model = CropMLModel()
