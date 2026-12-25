"""
Disease Detection API endpoint (Phase 6).

1. If INFERENCE_API_KEY + DISEASE_MODEL_URL are configured, calls the live hosted inference API.
2. Otherwise performs deterministic computer-vision leaf feature analysis using OpenCV/HSV
   color segmentation (healthy green, yellowing chlorosis, brown/dark necrotic lesions,
   pale/white powdery mildew patches) mapped to AgriBot disease guidance.
3. Logs all predictions to SQLite.
"""

import base64
import io
import logging
import httpx
import numpy as np
from PIL import Image
from fastapi import APIRouter, UploadFile, File, HTTPException

from app.config import settings
from app.database import log_disease_prediction

logger = logging.getLogger("agribot.disease")
router = APIRouter(prefix="/api/disease", tags=["disease"])

DISEASE_DB = {
    "healthy": {
        "disease": "Healthy Leaf (No Major Disease Detected)",
        "crop": "General Crop",
        "severity": "Low",
        "symptoms": ["Uniform vibrant green chlorophyll coloration", "Minimal spotting or necrotic lesions", "No visible powdery fungal layer"],
        "causes": "Leaf appears healthy based on color & lesion ratio analysis.",
        "management": [
            "Continue regular irrigation based on soil moisture",
            "Maintain balanced NPK nutrition",
            "Keep monitoring leaves weekly for early pest or disease signs",
        ],
        "prevention": [
            "Ensure good air circulation and proper spacing",
            "Avoid overhead watering late in the evening",
            "Maintain clean field bunds free of weeds",
        ],
        "color": "#16a34a",
    },
    "late_blight": {
        "disease": "Late Blight / Necrotic Leaf Spot",
        "crop": "Tomato / Potato / Chilli",
        "severity": "High",
        "symptoms": ["Dark brown or water-soaked necrotic lesions", "Spreading dead tissue patches", "Potential stem or fruit rot under humidity"],
        "causes": "Fungal / oomycete infection (e.g., Phytophthora infestans or Alternaria) favored by humid weather.",
        "management": [
            "Spray Metalaxyl + Mancozeb @ 2.5 g/L at first symptom",
            "Follow with Cymoxanil + Mancozeb if disease progresses",
            "Remove and destroy heavily infected leaves",
            "Improve drainage to reduce prolonged leaf wetness",
        ],
        "prevention": [
            "Avoid overhead irrigation; prefer drip irrigation",
            "Space plants adequately for airflow",
            "Use certified disease-free seeds",
            "Apply preventive copper-based sprays during humid spells",
        ],
        "color": "#ef4444",
    },
    "yellowing_chlorosis": {
        "disease": "Leaf Yellowing / Early Chlorosis (Mosaic or Nutrient Deficiency)",
        "crop": "Paddy / Cotton / Tomato / Chilli",
        "severity": "Moderate",
        "symptoms": ["Widespread yellowing between or along leaf veins", "Reduced chlorophyll intensity", "Possible early pest sucking damage or N/Fe/Zn deficiency"],
        "causes": "Nitrogen/micronutrient deficiency, viral vector stress (whiteflies/aphids/thrips), or waterlogging.",
        "management": [
            "Check soil drainage and test for nitrogen, iron, or zinc deficiency",
            "Apply foliar micronutrient spray (ZnSO4 / FeSO4 as per crop recommendation)",
            "Inspect leaf undersides for aphids, thrips, or whiteflies; use neem oil 2 ml/L",
            "Remove severely mottled viral-infected plants to limit spread",
        ],
        "prevention": [
            "Use balanced split nitrogen doses based on soil testing",
            "Install yellow/blue sticky traps for sucking pests",
            "Use virus-resistant hybrids and certified seed",
        ],
        "color": "#f59e0b",
    },
    "powdery_mildew": {
        "disease": "Powdery Mildew / Fungal Leaf Blast",
        "crop": "Chilli / Paddy / Pulses / Cucurbits",
        "severity": "High",
        "symptoms": ["Pale white, grayish, or powdery patches across the leaf surface", "Lesions with lighter centers (resembling mildew or blast spots)", "Leaf curling or premature drying"],
        "causes": "Fungal spores (Erysiphe / Pyricularia spp.) favored by cool nights, heavy dew, and dense canopy.",
        "management": [
            "Spray Wettable Sulfur @ 2-3 g/L (for powdery mildew) or Tricyclazole 75 WP @ 0.6 g/L (for paddy blast)",
            "Apply Hexaconazole or Propiconazole @ 1 ml/L for severe infection",
            "Ensure field airflow and avoid excess nitrogen",
        ],
        "prevention": [
            "Plant resistant varieties",
            "Maintain proper row spacing",
            "Scout fields during cool, humid mornings",
        ],
        "color": "#8b5cf6",
    },
}


def analyze_leaf_image(image_bytes: bytes) -> dict:
    """Analyze leaf pixel ratios in HSV color space for deterministic preliminary diagnosis."""
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    img.thumbnail((320, 320))
    arr = np.asarray(img, dtype=np.float32) / 255.0

    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    cmax = np.maximum(np.maximum(r, g), b)
    cmin = np.minimum(np.minimum(r, g), b)
    delta = cmax - cmin

    hue = np.zeros_like(cmax)
    mask = delta > 1e-5
    r_m = mask & (cmax == r)
    g_m = mask & (cmax == g)
    b_m = mask & (cmax == b)
    hue[r_m] = (60.0 * ((g[r_m] - b[r_m]) / delta[r_m]) + 360.0) % 360.0
    hue[g_m] = (60.0 * ((b[g_m] - r[g_m]) / delta[g_m]) + 120.0) % 360.0
    hue[b_m] = (60.0 * ((r[b_m] - g[b_m]) / delta[b_m]) + 240.0) % 360.0

    sat = np.where(cmax > 1e-5, delta / (cmax + 1e-5), 0.0)
    val = cmax

    # Masks for leaf tissue regions
    healthy_green = (hue >= 68) & (hue <= 165) & (sat >= 0.18) & (val >= 0.18)
    yellow_chlorosis = (hue >= 36) & (hue < 68) & (sat >= 0.22) & (val >= 0.28)
    brown_necrotic = ((hue < 36) | (hue >= 340)) & (sat >= 0.20) & (val >= 0.12) & (val <= 0.72)
    powdery_white = (sat <= 0.14) & (val >= 0.72)

    # Exclude pure white outer background from total leaf proxy where possible
    leaf_like = healthy_green | yellow_chlorosis | brown_necrotic
    leaf_pixels = int(np.sum(leaf_like))
    total_pixels = max(1, int(arr.shape[0] * arr.shape[1]))

    if leaf_pixels < total_pixels * 0.05:
        # Very low green/leaf ratio — include white patches carefully
        denom = float(total_pixels)
    else:
        denom = float(leaf_pixels)

    green_ratio = float(np.sum(healthy_green)) / denom
    yellow_ratio = float(np.sum(yellow_chlorosis)) / denom
    brown_ratio = float(np.sum(brown_necrotic)) / denom
    white_ratio = float(np.sum(powdery_white)) / float(total_pixels)

    # Decision rule based on dominant abnormal tissue signal
    if brown_ratio >= 0.22:
        key = "late_blight"
        conf = min(0.92, 0.58 + brown_ratio * 0.55)
    elif yellow_ratio >= 0.24:
        key = "yellowing_chlorosis"
        conf = min(0.90, 0.56 + yellow_ratio * 0.55)
    elif white_ratio >= 0.35 and green_ratio >= 0.15:
        key = "powdery_mildew"
        conf = min(0.86, 0.52 + white_ratio * 0.45)
    else:
        key = "healthy"
        conf = min(0.94, 0.60 + green_ratio * 0.30)

    entry = dict(DISEASE_DB[key])
    entry["confidence"] = round(conf, 3)
    entry["vision_metrics"] = {
        "healthy_green_pct": round(min(100.0, green_ratio * 100), 1),
        "yellow_chlorosis_pct": round(min(100.0, yellow_ratio * 100), 1),
        "brown_lesion_pct": round(min(100.0, brown_ratio * 100), 1),
        "pale_powdery_pct": round(min(100.0, white_ratio * 100), 1),
    }
    return entry


@router.post("/predict")
async def predict_disease(file: UploadFile = File(...)):
    """Analyze uploaded plant leaf image using external inference API or local HSV vision analysis."""
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please upload an image file (JPG, PNG, etc.)")

    content = await file.read()
    if len(content) < 500:
        raise HTTPException(status_code=400, detail="Image file too small. Please upload a clear leaf image.")

    api_key = (settings.inference_api_key or "").strip()
    model_url = (settings.disease_model_url or "").strip()

    # 1. Try external hosted inference endpoint if both key + model URL are configured
    if api_key and not api_key.startswith("your_") and model_url:
        try:
            encoded = base64.b64encode(content).decode("utf-8")
            async with httpx.AsyncClient(timeout=25.0) as client:
                resp = await client.post(
                    model_url,
                    params={"api_key": api_key},
                    content=encoded,
                    headers={"Content-Type": "application/x-www-form-urlencoded"},
                )
            if resp.status_code == 200:
                data = resp.json()
                preds = data.get("predictions") or []
                top = preds[0] if isinstance(preds, list) and preds else None
                if top:
                    label = top.get("class") or top.get("label") or "Detected Condition"
                    conf = float(top.get("confidence", 0.0))
                    sev = "High" if conf >= 0.8 else "Moderate" if conf >= 0.5 else "Low"
                    try:
                        log_disease_prediction(file.filename, label, "Uploaded Leaf", conf, sev, "External Inference API")
                    except Exception:
                        pass
                    return {
                        "filename": file.filename,
                        "file_size_kb": round(len(content) / 1024, 1),
                        "analysis": {
                            "disease": label,
                            "crop": "Uploaded Leaf",
                            "confidence": round(conf, 3),
                            "severity": sev,
                            "symptoms": [f"Model detected: {label}"],
                            "causes": "Detected via configured external inference API.",
                            "management": ["Consult your local agricultural extension officer for targeted treatment."],
                            "prevention": ["Monitor crops regularly and maintain field hygiene."],
                            "color": "#16a34a",
                        },
                        "model_version": "External Inference API (Live)",
                        "note": "Prediction returned by your configured DISEASE_MODEL_URL endpoint.",
                        "disclaimer": "Always consult your local agriculture extension officer for confirmation before treatment.",
                    }
        except Exception as exc:
            logger.warning(f"External inference API call failed, using local vision analyzer: {exc}")

    # 2. Deterministic local HSV vision-based leaf analysis
    try:
        result = analyze_leaf_image(content)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not decode image: {exc}")

    has_key = bool(api_key and not api_key.startswith("your_"))
    model_version = "AgriBot-Vision-HSV-v2.0 (Key Connected)" if has_key else "AgriBot-Vision-HSV-v2.0"
    note = (
        "Preliminary image-pixel analysis completed using HSV leaf segmentation. "
        "Add DISEASE_MODEL_URL in backend/.env to route directly to your hosted Roboflow CNN model."
        if has_key
        else "Preliminary image-pixel analysis completed using HSV leaf segmentation."
    )

    try:
        log_disease_prediction(
            file.filename, result["disease"], result["crop"], result["confidence"], result["severity"], model_version
        )
    except Exception:
        pass

    return {
        "filename": file.filename,
        "file_size_kb": round(len(content) / 1024, 1),
        "analysis": result,
        "model_version": model_version,
        "note": note,
        "disclaimer": "Always consult your local agriculture extension officer for confirmation before treatment.",
    }


@router.get("/diseases")
async def list_diseases():
    """List all disease categories supported by the analyzer."""
    return {
        "diseases": [{"disease": d["disease"], "crop": d["crop"], "severity": d["severity"]} for d in DISEASE_DB.values()],
        "count": len(DISEASE_DB),
    }
