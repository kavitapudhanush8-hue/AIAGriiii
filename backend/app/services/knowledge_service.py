"""
Agriculture Knowledge Service

Loads and serves structured crop, disease, and FAQ data
from JSON files in the data/ directory.
"""

import json
import os
import logging
from pathlib import Path
from typing import Optional, List, Dict, Any

logger = logging.getLogger("agribot.knowledge")

# Path to data directory (supports both local repo layout and Docker /app/data layout)
_LOCAL_DATA_DIR = Path(__file__).parent.parent.parent.parent / "data"
_CONTAINER_DATA_DIR = Path(__file__).parent.parent.parent / "data"
DATA_DIR = _LOCAL_DATA_DIR if _LOCAL_DATA_DIR.exists() else _CONTAINER_DATA_DIR


class KnowledgeService:
    """Service for loading and querying agriculture knowledge base."""

    def __init__(self):
        self.crops: Dict[str, Any] = {}
        self.faq: List[Dict] = []
        self._loaded = False

    def load(self):
        """Load all knowledge data from JSON files."""
        if self._loaded:
            return

        # Load crops
        crops_dir = DATA_DIR / "crops"
        if crops_dir.exists():
            for file in crops_dir.glob("*.json"):
                try:
                    with open(file, encoding="utf-8") as f:
                        crop = json.load(f)
                        # Index by name and common aliases
                        name = crop["name"].lower()
                        self.crops[name] = crop
                        # Also index by Telugu name if present
                        if "telugu_name" in crop:
                            self.crops[crop["telugu_name"]] = crop
                        # Index by file stem
                        self.crops[file.stem.lower()] = crop
                except Exception as e:
                    logger.error(f"Failed to load {file}: {e}")

        # Load FAQ
        faq_file = DATA_DIR / "faq" / "agriculture_faq.json"
        if faq_file.exists():
            try:
                with open(faq_file, encoding="utf-8") as f:
                    self.faq = json.load(f)
            except Exception as e:
                logger.error(f"Failed to load FAQ: {e}")

        self._loaded = True
        logger.info(f"Knowledge base loaded: {len(self.crops)} crop entries, {len(self.faq)} FAQ entries")

    def get_crop(self, name: str) -> Optional[Dict]:
        """Get crop information by name (case-insensitive)."""
        if not self._loaded:
            self.load()
        return self.crops.get(name.lower())

    def list_crops(self) -> List[str]:
        """Return a list of unique crop names."""
        if not self._loaded:
            self.load()
        seen = set()
        result = []
        for crop in self.crops.values():
            n = crop["name"]
            if n not in seen:
                seen.add(n)
                result.append(n)
        return sorted(result)

    def search_crops(self, query: str) -> List[Dict]:
        """Search crops by name, category or keyword."""
        if not self._loaded:
            self.load()
        query_lower = query.lower()
        results = []
        seen = set()
        for crop in self.crops.values():
            name = crop["name"]
            if name in seen:
                continue
            if (query_lower in name.lower() or
                    query_lower in crop.get("category", "").lower() or
                    query_lower in crop.get("description", "").lower()):
                results.append(crop)
                seen.add(name)
        return results

    def search_faq(self, query: str, max_results: int = 3) -> List[Dict]:
        """Search FAQ by keywords."""
        if not self._loaded:
            self.load()
        query_lower = query.lower()
        scored = []
        for faq in self.faq:
            score = 0
            text = (faq.get("question", "") + " " + faq.get("answer", "") + " " +
                    " ".join(faq.get("tags", []))).lower()
            for word in query_lower.split():
                if word in text:
                    score += 1
            if score > 0:
                scored.append((score, faq))
        scored.sort(key=lambda x: -x[0])
        return [faq for _, faq in scored[:max_results]]

    def get_crop_context(self, crop_name: str) -> str:
        """Build a text summary of a crop for RAG context."""
        crop = self.get_crop(crop_name)
        if not crop:
            return ""

        lines = [
            f"Crop: {crop['name']} ({crop.get('scientific_name', '')})",
            f"Telugu: {crop.get('telugu_name', '')}",
            f"Category: {crop.get('category', '')}",
            f"Description: {crop.get('description', '')}",
        ]

        soil = crop.get("soil", {})
        if soil:
            lines.append(f"Soil: {', '.join(soil.get('type', []))} | pH: {soil.get('ph_min', '')}-{soil.get('ph_max', '')}")
            if soil.get("notes"):
                lines.append(f"Soil notes: {soil['notes']}")

        climate = crop.get("climate", {})
        if climate:
            lines.append(f"Temperature: {climate.get('temperature_min', '')}–{climate.get('temperature_max', '')}°C")
            lines.append(f"Rainfall: {climate.get('rainfall_min', '')}–{climate.get('rainfall_max', '')} {climate.get('rainfall_unit', 'mm')}")

        water = crop.get("water", {})
        if water:
            lines.append(f"Water requirement: {water.get('requirement', '')} | Methods: {', '.join(water.get('irrigation_method', []))}")

        sowing = crop.get("sowing", {})
        if sowing:
            lines.append(f"Season: {', '.join(sowing.get('season', []))}")
            lines.append(f"Seed rate: {sowing.get('seed_rate', '')}")
            lines.append(f"Spacing: {sowing.get('spacing', '')}")

        fertilizers = crop.get("fertilizers", {})
        if fertilizers:
            lines.append(f"Fertilizers — N: {fertilizers.get('nitrogen', '')} | P: {fertilizers.get('phosphorus', '')} | K: {fertilizers.get('potassium', '')}")
            if fertilizers.get("notes"):
                lines.append(f"Fertilizer notes: {fertilizers['notes']}")

        pests = crop.get("pests", [])
        if pests:
            lines.append(f"Key pests: {', '.join(p['name'] for p in pests)}")

        diseases = crop.get("diseases", [])
        if diseases:
            lines.append(f"Key diseases: {', '.join(d['name'] for d in diseases)}")

        harvesting = crop.get("harvesting", {})
        if harvesting:
            lines.append(f"Yield: {harvesting.get('yield', '')}")

        precautions = crop.get("precautions", [])
        if precautions:
            lines.append("Precautions: " + "; ".join(precautions))

        return "\n".join(lines)


# Singleton instance
knowledge_service = KnowledgeService()
knowledge_service.load()
