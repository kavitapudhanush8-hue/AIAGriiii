# AgriBot — AI-Powered Indian Farmer Assistant

AgriBot is a full-stack **React + TypeScript + FastAPI** farming assistant built with a light green crystal UI, complete **English & Telugu (`తెలుగు`)** localization with voice input/output, a **RAG-powered Groq AI chatbot**, a trained **scikit-learn Crop Recommendation ML model**, **leaf disease vision analysis** (with optional hosted inference API), **live OpenWeatherMap weather**, **mandi prices**, **SQLite persistence**, **automated tests**, and **Docker deployment**.

---

## 1. Phase Completion Summary (from `plan.md`)

| Phase | Module | Status | Implementation |
| --- | --- | --- | --- |
| 1 | Project Foundation | Complete | React + Vite + TypeScript frontend, FastAPI backend, `.env` configuration |
| 2 | Agriculture Knowledge Base | Complete | 10 crop JSON guides + structured FAQ in `data/` |
| 3 | Basic AI Chatbot | Complete | Intent & entity detection + knowledge base lookup (`backend/app/api/chat.py`) |
| 4 | RAG Agriculture Chatbot | Complete | TF-IDF cosine-similarity vector index (`backend/app/services/rag_service.py`) + live Groq LLM (`openai/gpt-oss-20b`) + source citations |
| 5 | Crop Recommendation ML | Complete | Trained dataset (`data/ml/crop_dataset.csv`), model comparison (`train_crop_model.py`), saved `Random Forest` (`crop_model.joblib`, **97.92% accuracy / 0.9791 macro F1**), metrics endpoint `/api/crops/model-metrics` |
| 6 | Plant Disease Detection | Complete | Live hosted endpoint support (`INFERENCE_API_KEY` + `DISEASE_MODEL_URL`) + deterministic HSV leaf-lesion vision analyzer (`backend/app/api/disease.py`) |
| 7 | Weather + Market Info | Complete | Live OpenWeatherMap integration with farming advisories (`weather.py`) + indicative mandi prices with MSP comparison (`market.py`) |
| 8 | Farmer Profile + Database | Complete | SQLite (`backend/app/database.py`), PBKDF2-SHA256 + HS256 JWT auth (`auth.py`), persisted profile/chat/ML/disease logs (`users.py`) |
| 9 | Telugu + English + Voice | Complete | Global `en`/`te` `LanguageContext` (switches entire UI + Groq AI replies to Telugu) + Web Speech API voice input & read-aloud (`ChatInput.tsx`, `ChatMessage.tsx`) |
| 10 | Professional UI/UX | Complete | Light green crystal glassmorphic theme, high-contrast chat badges, persistent side question history panel |
| 11 | Testing | Complete | Automated pytest suite in `backend/tests/test_api.py` covering every module |
| 12 | Deployment | Complete | `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml` |
| 13 | Documentation | Complete | Full README with architecture, ML evaluation, API reference, setup & deployment |

---

## 2. Architecture

```text
Frontend (React + TypeScript + Tailwind v4 + Web Speech API)
  ├── Light Green Crystal Theme + Global EN/Telugu Switcher
  ├── Question History Side Panel (localStorage + SQLite sync)
  └── Voice Input (SpeechRecognition) & Read-Aloud (speechSynthesis)
                │
                ▼
Backend API (FastAPI)
  ├── RAG Engine (TF-IDF Cosine Similarity Vector Index over data/)
  ├── Groq LLM Integration (openai/gpt-oss-20b, EN & Telugu replies)
  ├── Crop ML Model (Random Forest, 12 crops, joblib artifact)
  ├── Disease Analyzer (External Inference API + HSV Vision Segmentation)
  ├── Weather Service (OpenWeatherMap Live + Farming Advisories)
  ├── Market Service (APMC/MSP Indicative Prices)
  ├── Auth & Profile (PBKDF2 + JWT + SQLite Persistence)
  └── SQLite Database (agribot.db)
```

---

## 3. Crop Recommendation ML Results (Phase 5)

Trained via `python backend/scripts/train_crop_model.py` on **2,160 samples across 12 crops** (`Rice`, `Wheat`, `Maize`, `Cotton`, `Tomato`, `Chilli`, `Sugarcane`, `Groundnut`, `Green Gram`, `Red Gram`, `Banana`, `Mango`) using an 80/20 stratified train/test split:

| Model | Accuracy | Macro Precision | Macro Recall | Macro F1 |
| --- | ---: | ---: | ---: | ---: |
| Logistic Regression | 97.45% | 97.49% | 97.45% | 97.45% |
| Decision Tree | 94.91% | 95.16% | 94.91% | 94.94% |
| **Random Forest (Selected)** | **97.92%** | **97.93%** | **97.92%** | **97.91%** |

Artifacts saved at:
- Dataset: `data/ml/crop_dataset.csv`
- Model: `backend/app/ml/crop_model.joblib`
- Metrics & Confusion Matrix: `backend/app/ml/metrics.json`

---

## 4. Key API Endpoints

- `GET /health` — Service health check
- `POST /api/chat` — RAG + Groq AI chat (English & Telugu)
- `GET /api/chat/rag-stats` — Indexed RAG chunks & vocabulary stats
- `GET /api/chat/history` — Persisted conversations from SQLite
- `GET /api/crops` & `GET /api/crops/{name}` — Crop knowledge guides
- `POST /api/crops/recommend` — Trained ML crop recommendations (top 3)
- `GET /api/crops/model-metrics` — ML model comparison & confusion matrix
- `POST /api/disease/predict` — Leaf image disease detection (external API or HSV vision analysis)
- `GET /api/weather?city=Guntur` — Live OpenWeatherMap weather & farming advisories
- `GET /api/market` — Mandi prices with MSP comparison
- `POST /api/auth/register` & `POST /api/auth/login` — Account registration & JWT login
- `GET /api/profile` & `PUT /api/profile` — SQLite farmer profile & activity summary

---

## 5. Run Locally

### Backend
```bash
pip install -r backend/requirements.txt
# Copy .env.example to backend/.env and fill in your own API keys (never commit backend/.env)
cd backend
python scripts/train_crop_model.py   # optional: already trained
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend
```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173 (or set `VITE_API_BASE` if running backend on an alternate port).

---

## 6. Run Automated Tests (Phase 11)

```bash
cd backend
pytest -v
```

---

## 7. Docker Deployment (Phase 12)

Ensure `backend/.env` is configured with your API keys (without committing it to Git), then run:

```bash
docker compose up --build
```

- Frontend: http://localhost:5173 (served via Nginx, proxying `/api` and `/health` to backend)
- Backend API: http://localhost:8000/docs

---

## 8. Security Notes

- Keep live API keys only in `backend/.env` (gitignored) — restore placeholder values in `.env.example` before pushing to Git.
- Set `DEBUG=false` in production so HTTP client debug logs do not print request query parameters.
- Replace `SECRET_KEY` in `backend/.env` with a strong random value in production.
- Market prices and disease HSV segmentation are preliminary/indicative helpers; add `DISEASE_MODEL_URL` in `backend/.env` to route disease detection to your hosted CNN/Roboflow model.
