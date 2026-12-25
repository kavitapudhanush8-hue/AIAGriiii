"""
Crop API endpoints (Phase 5 — ML-powered crop recommendation).
Uses trained scikit-learn classifier (crop_model.joblib) with rule-based fallback.
Logs recommendations to SQLite and exposes model evaluation metrics.
"""

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.services.knowledge_service import knowledge_service
from app.ml.crop_model import crop_ml_model
from app.database import log_crop_recommendation

router = APIRouter(prefix="/api/crops", tags=["crops"])


class CropRecommendRequest(BaseModel):
    nitrogen: float
    phosphorus: float
    potassium: float
    temperature: float
    humidity: float
    ph: float
    rainfall: float


CROP_META = {
    "Rice": {
        "emoji": "🌾", "category": "cereal",
        "description": "Best for high-humidity, high-rainfall areas with clayey or loamy soil.",
        "ideal": {"n": (60, 100), "p": (30, 60), "k": (30, 60), "temp": (20, 35), "humidity": (70, 90), "ph": (5.5, 7.0), "rain": (150, 300)},
        "tips": ["Use transplanting method", "Maintain 5cm water level during growth", "Apply basal fertilizer before transplanting"],
    },
    "Tomato": {
        "emoji": "🍅", "category": "vegetable",
        "description": "High-value crop for well-drained loamy soils with moderate climate.",
        "ideal": {"n": (50, 80), "p": (25, 50), "k": (30, 60), "temp": (15, 35), "humidity": (50, 70), "ph": (6.0, 7.0), "rain": (40, 100)},
        "tips": ["Use drip irrigation", "Install pheromone traps for fruit borer", "Stake plants for support"],
    },
    "Maize": {
        "emoji": "🌽", "category": "cereal",
        "description": "Highly productive cereal for well-drained loamy soils.",
        "ideal": {"n": (50, 80), "p": (25, 40), "k": (15, 30), "temp": (18, 35), "humidity": (50, 80), "ph": (5.8, 7.5), "rain": (50, 120)},
        "tips": ["Monitor for Fall Army Worm weekly", "Rotate with legumes", "Apply zinc sulfate if deficient"],
    },
    "Sugarcane": {
        "emoji": "🎋", "category": "cash_crop",
        "description": "High-sugar cash crop for deep loamy soils with warm climate.",
        "ideal": {"n": (80, 130), "p": (30, 60), "k": (50, 80), "temp": (21, 38), "humidity": (60, 80), "ph": (6.0, 7.5), "rain": (100, 200)},
        "tips": ["Ratoon crop for 2-3 cycles", "Use drip fertigation for efficiency", "Inter-crop with legumes"],
    },
    "Cotton": {
        "emoji": "🌿", "category": "cash_crop",
        "description": "White gold crop for black cotton soils with hot dry climate.",
        "ideal": {"n": (40, 70), "p": (20, 40), "k": (20, 40), "temp": (21, 35), "humidity": (40, 70), "ph": (6.5, 8.0), "rain": (50, 100)},
        "tips": ["Use Bt cotton for bollworm resistance", "Avoid excess nitrogen", "Monitor for pink bollworm"],
    },
    "Groundnut": {
        "emoji": "🥜", "category": "oilseed",
        "description": "Drought-tolerant oilseed for sandy loam soils.",
        "ideal": {"n": (10, 30), "p": (20, 40), "k": (20, 40), "temp": (20, 35), "humidity": (40, 70), "ph": (6.0, 7.0), "rain": (50, 100)},
        "tips": ["Low nitrogen needed — fixes own nitrogen", "Gypsum application at pegging stage", "Avoid waterlogging"],
    },
    "Wheat": {
        "emoji": "🌾", "category": "cereal",
        "description": "Rabi cereal for cooler climates and fertile loamy soils.",
        "ideal": {"n": (50, 80), "p": (25, 40), "k": (20, 40), "temp": (10, 25), "humidity": (40, 70), "ph": (6.0, 7.5), "rain": (30, 70)},
        "tips": ["Sow in October-November for best yield", "Crown root irrigation is critical", "Use certified disease-resistant varieties"],
    },
    "Green Gram": {
        "emoji": "🫘", "category": "pulse",
        "description": "Short-duration pulse that improves soil fertility.",
        "ideal": {"n": (10, 25), "p": (20, 35), "k": (15, 30), "temp": (25, 35), "humidity": (50, 75), "ph": (6.0, 7.5), "rain": (30, 80)},
        "tips": ["Rhizobium seed treatment for nitrogen fixation", "Good catch crop for rotations", "Harvest at 70-75% pod maturity"],
    },
    "Chilli": {
        "emoji": "🌶️", "category": "cash_crop",
        "description": "Major Andhra Pradesh spice crop thriving in warm loamy soils.",
        "ideal": {"n": (60, 100), "p": (30, 55), "k": (45, 75), "temp": (20, 34), "humidity": (48, 72), "ph": (6.0, 7.2), "rain": (55, 120)},
        "tips": ["Raise disease-free seedlings in raised nursery beds", "Use yellow/blue sticky traps for thrips and mites", "Ensure good drainage to prevent wilt"],
    },
    "Red Gram": {
        "emoji": "🫘", "category": "pulse",
        "description": "Deep-rooted drought-tolerant pigeonpea ideal for rainfed tracts.",
        "ideal": {"n": (15, 38), "p": (45, 75), "k": (18, 32), "temp": (20, 34), "humidity": (42, 66), "ph": (5.5, 7.2), "rain": (65, 130)},
        "tips": ["Treat seeds with Rhizobium & Trichoderma", "Ideal for intercropping with groundnut or cotton", "Monitor pods for Helicoverpa borer"],
    },
    "Banana": {
        "emoji": "🍌", "category": "fruit",
        "description": "High-return tropical fruit crop needing rich soil and steady moisture.",
        "ideal": {"n": (85, 125), "p": (65, 95), "k": (45, 65), "temp": (24, 33), "humidity": (72, 88), "ph": (5.6, 6.8), "rain": (95, 165)},
        "tips": ["Use tissue-culture disease-free suckers", "Apply drip fertigation in split doses", "Prop heavy bunches against wind"],
    },
    "Mango": {
        "emoji": "🥭", "category": "fruit",
        "description": "Premier orchard crop suited to warm climates and well-drained soils.",
        "ideal": {"n": (10, 40), "p": (18, 40), "k": (25, 45), "temp": (26, 36), "humidity": (45, 62), "ph": (5.2, 6.9), "rain": (85, 145)},
        "tips": ["Avoid irrigation during flower bud differentiation", "Prune crowded branches for sunlight", "Monitor for mango hoppers at flowering"],
    },
}


def _score_rule(crop_rule: dict, req: CropRecommendRequest) -> float:
    ideal = crop_rule["ideal"]

    def range_score(val, lo, hi):
        if lo <= val <= hi:
            return 1.0
        dist = min(abs(val - lo), abs(val - hi))
        max_dist = (hi - lo) / 2 + 10
        return max(0.0, 1.0 - dist / max_dist)

    score = (
        range_score(req.nitrogen, *ideal["n"]) * 1.5
        + range_score(req.phosphorus, *ideal["p"])
        + range_score(req.potassium, *ideal["k"])
        + range_score(req.temperature, *ideal["temp"]) * 2.0
        + range_score(req.humidity, *ideal["humidity"]) * 1.5
        + range_score(req.ph, *ideal["ph"]) * 2.0
        + range_score(req.rainfall, *ideal["rain"]) * 1.5
    )
    return score / 11.5


@router.get("")
async def list_crops():
    """List all available crops in the knowledge base."""
    crops = knowledge_service.list_crops()
    return {"crops": crops, "count": len(crops)}


@router.get("/search")
async def search_crops(q: str = Query(..., min_length=1)):
    """Search crops by name, category or description."""
    results = knowledge_service.search_crops(q)
    return {"results": results, "count": len(results)}


@router.get("/model-metrics")
async def get_model_metrics():
    """Return evaluation metrics comparing Logistic Regression, Decision Tree, and Random Forest."""
    metrics = crop_ml_model.get_metrics()
    if not metrics:
        return {"status": "not_trained", "message": "Run backend/scripts/train_crop_model.py to train the model."}
    return {"status": "ready", "metrics": metrics}


@router.post("/recommend")
async def recommend_crop(req: CropRecommendRequest):
    """Recommend top-3 crops using the trained ML model (falls back to agronomic rules)."""
    input_dict = req.model_dump()
    top_3 = []
    method = "rule_based"
    note = "Recommendations based on agronomic parameters. Consult your local agriculture office for confirmation."

    if crop_ml_model.is_ready:
        preds = crop_ml_model.predict_top_k(input_dict, top_k=3)
        if preds:
            method = f"ml_model ({crop_ml_model.model_name})"
            note = (
                f"Predicted by trained {crop_ml_model.model_name} classifier "
                f"(see /api/crops/model-metrics for evaluation scores). "
                "Consult your local agriculture officer before sowing."
            )
            for p in preds:
                name = p["name"]
                meta = CROP_META.get(name, {
                    "emoji": "🌱",
                    "category": "crop",
                    "description": f"Suitable crop predicted for your soil and climate conditions.",
                    "tips": ["Follow soil-test-based fertilizer application."],
                })
                pct = round(p["probability"] * 100, 1)
                top_3.append({
                    "name": name,
                    "emoji": meta["emoji"],
                    "category": meta["category"],
                    "description": meta["description"],
                    "score": pct,
                    "confidence": "High" if pct >= 55 else "Medium" if pct >= 25 else "Low",
                    "tips": meta["tips"],
                })

    if not top_3:
        scored = []
        for name, meta in CROP_META.items():
            s = _score_rule(meta, req)
            scored.append({
                "name": name,
                "emoji": meta["emoji"],
                "category": meta["category"],
                "description": meta["description"],
                "score": round(s * 100, 1),
                "confidence": "High" if s > 0.75 else "Medium" if s > 0.5 else "Low",
                "tips": meta["tips"],
            })
        scored.sort(key=lambda x: -x["score"])
        top_3 = scored[:3]

    try:
        log_crop_recommendation(input_dict, top_3, method)
    except Exception:
        pass

    return {
        "recommendations": top_3,
        "input": input_dict,
        "method": method,
        "note": note,
    }


@router.get("/{crop_name}")
async def get_crop_info(crop_name: str):
    """Get detailed information about a specific crop."""
    crop = knowledge_service.get_crop(crop_name)
    if not crop:
        results = knowledge_service.search_crops(crop_name)
        if results:
            return {"crop": results[0], "note": f"Exact match not found, showing closest result for '{crop_name}'"}
        raise HTTPException(status_code=404, detail=f"Crop '{crop_name}' not found in knowledge base.")
    return {"crop": crop}
