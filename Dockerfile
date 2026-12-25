# ==========================================
# Stage 1: Build React + Vite Frontend
# ==========================================
FROM node:22-alpine AS frontend-build

WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ==========================================
# Stage 2: FastAPI Backend + Static Frontend
# ==========================================
FROM python:3.12-slim

WORKDIR /app

COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/app ./app
COPY backend/scripts ./scripts
COPY data ./data

# Copy built frontend into /app/static
COPY --from=frontend-build /frontend/dist ./static

# Ensure trained Crop ML model artifact exists
RUN if [ ! -f app/ml/crop_model.joblib ]; then python scripts/train_crop_model.py; fi

ENV BACKEND_HOST=0.0.0.0 \
    ENVIRONMENT=production \
    DEBUG=false

EXPOSE 8000

CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
