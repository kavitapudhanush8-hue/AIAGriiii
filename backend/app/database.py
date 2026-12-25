"""
SQLite Database Layer for AgriBot (Phase 8).

Persists:
- users (salted PBKDF2 password hashes)
- farmer_profiles
- chat_messages
- crop_recommendations
- disease_predictions
"""

import json
import sqlite3
import logging
from pathlib import Path
from datetime import datetime
from typing import Optional, List, Dict, Any

from app.config import settings

logger = logging.getLogger("agribot.db")


def _resolve_db_path() -> Path:
    url = settings.database_url or "sqlite:///./agribot.db"
    if url.startswith("sqlite:///"):
        raw = url.replace("sqlite:///", "", 1)
        return Path(raw).resolve()
    return (Path(__file__).parent.parent / "agribot.db").resolve()


DB_PATH = _resolve_db_path()


def get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create all AgriBot tables if they do not exist."""
    conn = get_connection()
    try:
        cur = conn.cursor()
        cur.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                password_hash TEXT NOT NULL,
                salt TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS farmer_profiles (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL DEFAULT 'Farmer',
                phone TEXT DEFAULT '',
                state TEXT DEFAULT 'Andhra Pradesh',
                district TEXT DEFAULT '',
                land_size TEXT DEFAULT '1-5 acres',
                primary_crops TEXT DEFAULT '[]',
                language TEXT DEFAULT 'en',
                notifications INTEGER DEFAULT 1,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS chat_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                conversation_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                intent TEXT,
                sources TEXT DEFAULT '[]',
                language TEXT DEFAULT 'en',
                created_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_chat_conv ON chat_messages(conversation_id);

            CREATE TABLE IF NOT EXISTS crop_recommendations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                input_json TEXT NOT NULL,
                recommendations_json TEXT NOT NULL,
                method TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS disease_predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT,
                disease TEXT NOT NULL,
                crop TEXT,
                confidence REAL,
                severity TEXT,
                model_version TEXT,
                created_at TEXT NOT NULL
            );
            """
        )
        # Ensure default farmer profile exists
        cur.execute("SELECT id FROM farmer_profiles WHERE id = 'default'")
        if not cur.fetchone():
            cur.execute(
                """
                INSERT INTO farmer_profiles
                (id, name, phone, state, district, land_size, primary_crops, language, notifications, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                ("default", "Farmer", "", "Andhra Pradesh", "", "1-5 acres", "[]", "en", 1, datetime.now().isoformat()),
            )
        conn.commit()
        logger.info(f"SQLite database initialized at {DB_PATH}")
    finally:
        conn.close()


# ==========================================
# Profile helpers
# ==========================================

def get_profile(profile_id: str = "default") -> Dict[str, Any]:
    conn = get_connection()
    try:
        cur = conn.execute("SELECT * FROM farmer_profiles WHERE id = ?", (profile_id,))
        row = cur.fetchone()
        if not row:
            return {
                "id": profile_id,
                "name": "Farmer",
                "phone": "",
                "state": "Andhra Pradesh",
                "district": "",
                "landSize": "1-5 acres",
                "primaryCrops": [],
                "language": "en",
                "notifications": True,
                "updatedAt": datetime.now().isoformat(),
            }
        return {
            "id": row["id"],
            "name": row["name"],
            "phone": row["phone"] or "",
            "state": row["state"] or "Andhra Pradesh",
            "district": row["district"] or "",
            "landSize": row["land_size"] or "1-5 acres",
            "primaryCrops": json.loads(row["primary_crops"] or "[]"),
            "language": row["language"] or "en",
            "notifications": bool(row["notifications"]),
            "updatedAt": row["updated_at"],
        }
    finally:
        conn.close()


def upsert_profile(data: Dict[str, Any], profile_id: str = "default") -> Dict[str, Any]:
    now = datetime.now().isoformat()
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO farmer_profiles
                (id, name, phone, state, district, land_size, primary_crops, language, notifications, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                phone = excluded.phone,
                state = excluded.state,
                district = excluded.district,
                land_size = excluded.land_size,
                primary_crops = excluded.primary_crops,
                language = excluded.language,
                notifications = excluded.notifications,
                updated_at = excluded.updated_at
            """,
            (
                profile_id,
                data.get("name", "Farmer"),
                data.get("phone", ""),
                data.get("state", "Andhra Pradesh"),
                data.get("district", ""),
                data.get("landSize", data.get("land_size", "1-5 acres")),
                json.dumps(data.get("primaryCrops", data.get("primary_crops", []))),
                data.get("language", "en"),
                1 if data.get("notifications", True) else 0,
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    return get_profile(profile_id)


# ==========================================
# Chat history helpers
# ==========================================

def save_chat_message(
    conversation_id: str,
    role: str,
    content: str,
    intent: Optional[str] = None,
    sources: Optional[List[str]] = None,
    language: str = "en",
) -> None:
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO chat_messages (conversation_id, role, content, intent, sources, language, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (conversation_id, role, content, intent, json.dumps(sources or []), language, datetime.now().isoformat()),
        )
        conn.commit()
    finally:
        conn.close()


def list_chat_conversations(limit: int = 30) -> List[Dict[str, Any]]:
    conn = get_connection()
    try:
        rows = conn.execute(
            """
            SELECT conversation_id,
                   COUNT(*) AS message_count,
                   MAX(created_at) AS updated_at,
                   (SELECT content FROM chat_messages m2
                    WHERE m2.conversation_id = m1.conversation_id AND m2.role = 'user'
                    ORDER BY m2.id DESC LIMIT 1) AS last_question,
                   (SELECT content FROM chat_messages m3
                    WHERE m3.conversation_id = m1.conversation_id
                    ORDER BY m3.id DESC LIMIT 1) AS last_message
            FROM chat_messages m1
            GROUP BY conversation_id
            ORDER BY updated_at DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
        return [
            {
                "conversation_id": r["conversation_id"],
                "message_count": r["message_count"],
                "last_question": (r["last_question"] or "")[:120],
                "last_message": (r["last_message"] or "")[:120],
                "updated_at": r["updated_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


def get_conversation_messages(conversation_id: str) -> List[Dict[str, Any]]:
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT role, content, intent, sources, language, created_at FROM chat_messages WHERE conversation_id = ? ORDER BY id ASC",
            (conversation_id,),
        ).fetchall()
        return [
            {
                "role": r["role"],
                "content": r["content"],
                "intent": r["intent"],
                "sources": json.loads(r["sources"] or "[]"),
                "language": r["language"],
                "timestamp": r["created_at"],
            }
            for r in rows
        ]
    finally:
        conn.close()


# ==========================================
# ML & Disease log helpers
# ==========================================

def log_crop_recommendation(input_data: Dict[str, Any], recommendations: List[Dict[str, Any]], method: str) -> None:
    conn = get_connection()
    try:
        conn.execute(
            "INSERT INTO crop_recommendations (input_json, recommendations_json, method, created_at) VALUES (?, ?, ?, ?)",
            (json.dumps(input_data), json.dumps(recommendations), method, datetime.now().isoformat()),
        )
        conn.commit()
    finally:
        conn.close()


def log_disease_prediction(filename: Optional[str], disease: str, crop: str, confidence: float, severity: str, model_version: str) -> None:
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO disease_predictions (filename, disease, crop, confidence, severity, model_version, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (filename, disease, crop, confidence, severity, model_version, datetime.now().isoformat()),
        )
        conn.commit()
    finally:
        conn.close()


def get_activity_summary() -> Dict[str, int]:
    conn = get_connection()
    try:
        return {
            "chat_messages": conn.execute("SELECT COUNT(*) FROM chat_messages").fetchone()[0],
            "conversations": conn.execute("SELECT COUNT(DISTINCT conversation_id) FROM chat_messages").fetchone()[0],
            "crop_recommendations": conn.execute("SELECT COUNT(*) FROM crop_recommendations").fetchone()[0],
            "disease_predictions": conn.execute("SELECT COUNT(*) FROM disease_predictions").fetchone()[0],
            "users": conn.execute("SELECT COUNT(*) FROM users").fetchone()[0],
        }
    finally:
        conn.close()


# Initialize schema on import
init_db()
