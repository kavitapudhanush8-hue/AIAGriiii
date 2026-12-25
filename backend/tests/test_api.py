"""
Phase 11 — Automated Test Suite for AgriBot Backend.
Covers Phases 1 through 9: Health, Knowledge Base, RAG Engine, Chat,
Crop Recommendation ML + metrics, Disease Vision Analysis, Weather, Market,
Auth (register/login), and SQLite Profile persistence.
"""

import io
import uuid
import numpy as np
from PIL import Image
from fastapi.testclient import TestClient

from app.main import app
from app.services.rag_service import rag_service

client = TestClient(app)


def _make_leaf_png(rgb: tuple[int, int, int]) -> bytes:
    rng = np.random.default_rng(7)
    arr = np.zeros((160, 160, 3), dtype=np.int16)
    arr[:, :] = rgb
    arr += rng.integers(-6, 7, size=arr.shape)
    arr = np.clip(arr, 0, 255).astype(np.uint8)
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, format="PNG")
    return buf.getvalue()


def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "healthy"
    assert data["service"] == "AgriBot API"


def test_knowledge_base_crops():
    resp = client.get("/api/crops")
    assert resp.status_code == 200
    crops = resp.json()["crops"]
    assert len(crops) >= 8
    assert "Rice" in crops

    detail = client.get("/api/crops/rice")
    assert detail.status_code == 200
    assert detail.json()["crop"]["name"] == "Rice"


def test_rag_retrieval_engine():
    stats = client.get("/api/chat/rag-stats")
    assert stats.status_code == 200
    assert stats.json()["indexed_chunks"] >= 20

    hits = rag_service.retrieve("fertilizer schedule for rice paddy", top_k=3)
    assert len(hits) >= 1
    assert any("Rice" in h["source"] for h in hits)


def test_crop_ml_recommendation_and_metrics():
    metrics_resp = client.get("/api/crops/model-metrics")
    assert metrics_resp.status_code == 200
    m = metrics_resp.json()["metrics"]
    assert m["best_model"] in ("Logistic Regression", "Decision Tree", "Random Forest")
    assert m["comparison"][m["best_model"]]["accuracy"] >= 0.90

    rec_resp = client.post(
        "/api/crops/recommend",
        json={
            "nitrogen": 85,
            "phosphorus": 45,
            "potassium": 42,
            "temperature": 26,
            "humidity": 84,
            "ph": 6.1,
            "rainfall": 230,
        },
    )
    assert rec_resp.status_code == 200
    body = rec_resp.json()
    assert len(body["recommendations"]) == 3
    assert body["recommendations"][0]["name"] == "Rice"
    assert "ml_model" in body["method"]


def test_disease_vision_detection_healthy_and_blight():
    green_png = _make_leaf_png((46, 155, 58))
    r1 = client.post("/api/disease/predict", files={"file": ("healthy.png", green_png, "image/png")})
    assert r1.status_code == 200
    assert "Healthy" in r1.json()["analysis"]["disease"]
    assert "vision_metrics" in r1.json()["analysis"]

    brown_png = _make_leaf_png((118, 66, 36))
    r2 = client.post("/api/disease/predict", files={"file": ("blight.png", brown_png, "image/png")})
    assert r2.status_code == 200
    assert "Blight" in r2.json()["analysis"]["disease"]


def test_weather_and_market():
    w = client.get("/api/weather", params={"city": "Hyderabad"})
    assert w.status_code == 200
    assert "current" in w.json()
    assert "farming_advisories" in w.json()

    m = client.get("/api/market")
    assert m.status_code == 200
    assert m.json()["total"] > 0


def test_auth_register_and_login():
    unique_email = f"farmer-{uuid.uuid4().hex[:8]}@agribot.local"
    reg = client.post(
        "/api/auth/register",
        json={"name": "Test Farmer", "email": unique_email, "password": "strongpassword123"},
    )
    assert reg.status_code == 200
    assert "access_token" in reg.json()

    login = client.post(
        "/api/auth/login",
        json={"email": unique_email, "password": "strongpassword123"},
    )
    assert login.status_code == 200
    assert login.json()["user"]["email"] == unique_email

    bad = client.post(
        "/api/auth/login",
        json={"email": unique_email, "password": "wrongpassword"},
    )
    assert bad.status_code == 401


def test_profile_sqlite_roundtrip():
    pid = f"test-{uuid.uuid4().hex[:8]}"
    payload = {
        "name": "Ramesh",
        "phone": "+91 9876543210",
        "state": "Andhra Pradesh",
        "district": "Guntur",
        "landSize": "5-10 acres",
        "primaryCrops": ["Rice", "Chilli"],
        "language": "te",
        "notifications": True,
    }
    put_r = client.put(f"/api/profile?profile_id={pid}", json=payload)
    assert put_r.status_code == 200
    assert put_r.json()["status"] == "saved"

    get_r = client.get(f"/api/profile?profile_id={pid}")
    assert get_r.status_code == 200
    prof = get_r.json()["profile"]
    assert prof["name"] == "Ramesh"
    assert prof["district"] == "Guntur"
    assert prof["language"] == "te"
    assert "Chilli" in prof["primaryCrops"]


def test_chat_persists_to_sqlite_and_returns_sources():
    conv_id = f"conv-{uuid.uuid4().hex[:8]}"
    resp = client.post(
        "/api/chat",
        json={"message": "What fertilizer is best for paddy?", "conversation_id": conv_id, "language": "en"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["conversation_id"] == conv_id
    assert len(data["response"]) > 20
    assert len(data["sources"]) >= 1

    hist = client.get(f"/api/chat/history/{conv_id}")
    assert hist.status_code == 200
    assert len(hist.json()["messages"]) == 2
