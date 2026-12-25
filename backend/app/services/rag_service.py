"""
RAG Retrieval Engine (Phase 4).

Builds a lightweight TF-IDF cosine-similarity vector index over the entire
AgriBot knowledge base (crops, soil, climate, irrigation, fertilizers, pests,
diseases, harvesting, and FAQ entries) with Telugu & English tokenization.
Returns top-ranked document chunks with exact source citations and scores.
"""

import math
import re
import logging
from collections import Counter
from dataclasses import dataclass
from typing import List, Dict

from app.services.knowledge_service import knowledge_service

logger = logging.getLogger("agribot.rag")

STOPWORDS = {
    "the", "is", "are", "was", "were", "a", "an", "in", "on", "at", "of",
    "to", "for", "with", "and", "or", "by", "from", "that", "this", "what",
    "how", "why", "when", "where", "which", "can", "do", "does", "should",
    "will", "be", "my", "me", "i", "it", "about", "tell", "give", "best",
}


def tokenize(text: str) -> List[str]:
    """Tokenize English + Telugu text cleanly."""
    # Keep ASCII words/numbers and Telugu Unicode block (\u0c00-\u0c7f)
    tokens = re.findall(r"[a-z0-9\u0c00-\u0c7f]+", text.lower())
    return [t for t in tokens if len(t) > 1 and t not in STOPWORDS]


@dataclass
class DocumentChunk:
    chunk_id: str
    source: str
    category: str
    title: str
    content: str
    tokens: List[str]
    tf: Dict[str, float]


class RagService:
    """In-memory TF-IDF vector retriever over the agriculture knowledge base."""

    def __init__(self):
        self.chunks: List[DocumentChunk] = []
        self.idf: Dict[str, float] = {}
        self.doc_norms: List[float] = []
        self._built = False

    def _add_chunk(self, chunk_id: str, source: str, category: str, title: str, content: str):
        content = content.strip()
        if not content:
            return
        tokens = tokenize(f"{title} {title} {content}")
        if not tokens:
            return
        counts = Counter(tokens)
        total = float(len(tokens))
        tf = {term: count / total for term, count in counts.items()}
        self.chunks.append(
            DocumentChunk(
                chunk_id=chunk_id,
                source=source,
                category=category,
                title=title,
                content=content,
                tokens=tokens,
                tf=tf,
            )
        )

    def build_index(self) -> None:
        """Index all crops (section-by-section) and FAQ entries."""
        if not knowledge_service._loaded:
            knowledge_service.load()

        self.chunks = []
        seen_crops = set()

        for crop in knowledge_service.crops.values():
            name = crop.get("name", "")
            if not name or name in seen_crops:
                continue
            seen_crops.add(name)
            te = crop.get("telugu_name", "")
            source = f"Crop Guide: {name}"
            header = f"{name} ({te})" if te else name

            # Overview & soil/climate chunk
            overview_parts = [f"{header} — {crop.get('description', '')}"]
            soil = crop.get("soil", {})
            if soil:
                overview_parts.append(
                    f"Soil types: {', '.join(soil.get('type', []))}. pH: {soil.get('ph_min', '')}-{soil.get('ph_max', '')}. {soil.get('notes', '')}"
                )
            climate = crop.get("climate", {})
            if climate:
                overview_parts.append(
                    f"Temperature: {climate.get('temperature_min', '')}-{climate.get('temperature_max', '')}°C. "
                    f"Rainfall: {climate.get('rainfall_min', '')}-{climate.get('rainfall_max', '')} {climate.get('rainfall_unit', 'cm')}."
                )
            sowing = crop.get("sowing", {})
            if sowing:
                overview_parts.append(
                    f"Seasons: {', '.join(sowing.get('season', []))}. Seed rate: {sowing.get('seed_rate', '')}. Spacing: {sowing.get('spacing', '')}."
                )
            self._add_chunk(f"{name}-overview", source, "crop_overview", f"{header} Soil & Climate", " ".join(overview_parts))

            # Water / irrigation chunk
            water = crop.get("water", {})
            if water:
                self._add_chunk(
                    f"{name}-water",
                    source,
                    "irrigation",
                    f"{header} Irrigation & Water",
                    f"Water requirement: {water.get('requirement', '')}. Methods: {', '.join(water.get('irrigation_method', []))}. {water.get('notes', '')}",
                )

            # Fertilizer chunk
            ferts = crop.get("fertilizers", {})
            if ferts:
                schedule = "; ".join(ferts.get("schedule", []))
                self._add_chunk(
                    f"{name}-fertilizer",
                    source,
                    "fertilizer",
                    f"{header} Fertilizers & Nutrients",
                    f"Nitrogen: {ferts.get('nitrogen', '')}. Phosphorus: {ferts.get('phosphorus', '')}. "
                    f"Potassium: {ferts.get('potassium', '')}. Schedule: {schedule}. "
                    f"Micronutrients: {ferts.get('micronutrients', '')}. {ferts.get('notes', '')}",
                )

            # Pests chunk
            pests = crop.get("pests", [])
            if pests:
                p_text = " | ".join(
                    f"{p.get('name', '')}: symptoms {p.get('symptoms', '')}; management {p.get('management', '')}"
                    for p in pests
                )
                self._add_chunk(f"{name}-pests", source, "pest", f"{header} Pests", p_text)

            # Diseases chunk
            diseases = crop.get("diseases", [])
            if diseases:
                d_text = " | ".join(
                    f"{d.get('name', '')} ({d.get('pathogen', '')}): symptoms {d.get('symptoms', '')}; management {d.get('management', '')}"
                    for d in diseases
                )
                self._add_chunk(f"{name}-diseases", source, "disease", f"{header} Diseases", d_text)

            # Harvesting chunk
            harv = crop.get("harvesting", {})
            if harv:
                self._add_chunk(
                    f"{name}-harvest",
                    source,
                    "harvesting",
                    f"{header} Harvesting & Yield",
                    f"Indicators: {harv.get('indicators', '')}. Yield: {harv.get('yield', '')}. "
                    f"Post-harvest: {harv.get('post_harvest', '')}. Method: {', '.join(harv.get('method', []))}.",
                )

        # FAQ chunks
        for idx, faq in enumerate(knowledge_service.faq):
            q = faq.get("question", "")
            a = faq.get("answer", "")
            tags = ", ".join(faq.get("tags", []))
            self._add_chunk(
                f"faq-{idx}",
                "Agriculture FAQ Database",
                faq.get("category", "faq"),
                q,
                f"Q: {q}\nA: {a}\nTags: {tags}",
            )

        # Compute IDF
        n_docs = len(self.chunks)
        df: Counter = Counter()
        for chunk in self.chunks:
            for term in chunk.tf.keys():
                df[term] += 1

        self.idf = {
            term: math.log((n_docs + 1) / (count + 1)) + 1.0
            for term, count in df.items()
        }

        # Precompute vector norms
        self.doc_norms = []
        for chunk in self.chunks:
            sq = sum((tf_val * self.idf[term]) ** 2 for term, tf_val in chunk.tf.items())
            self.doc_norms.append(math.sqrt(sq) if sq > 0 else 1.0)

        self._built = True
        logger.info(f"RAG TF-IDF index built: {n_docs} chunks, {len(self.idf)} unique terms")

    def retrieve(self, query: str, top_k: int = 4, min_score: float = 0.08) -> List[Dict]:
        """Retrieve top_k semantically similar chunks using TF-IDF cosine similarity."""
        if not self._built:
            self.build_index()

        q_tokens = tokenize(query)
        if not q_tokens:
            return []

        q_counts = Counter(q_tokens)
        q_total = float(len(q_tokens))
        q_weights = {
            term: (count / q_total) * self.idf.get(term, 1.0)
            for term, count in q_counts.items()
            if term in self.idf
        }
        if not q_weights:
            return []

        q_norm = math.sqrt(sum(w * w for w in q_weights.values())) or 1.0

        scored = []
        for idx, chunk in enumerate(self.chunks):
            dot = 0.0
            for term, q_w in q_weights.items():
                tf_val = chunk.tf.get(term)
                if tf_val is not None:
                    dot += q_w * (tf_val * self.idf[term])
            if dot > 0:
                score = dot / (q_norm * self.doc_norms[idx])
                if score >= min_score:
                    scored.append((score, chunk))

        scored.sort(key=lambda x: -x[0])
        return [
            {
                "chunk_id": chunk.chunk_id,
                "source": chunk.source,
                "category": chunk.category,
                "title": chunk.title,
                "content": chunk.content,
                "score": round(score, 4),
            }
            for score, chunk in scored[:top_k]
        ]

    def stats(self) -> Dict:
        if not self._built:
            self.build_index()
        return {
            "indexed_chunks": len(self.chunks),
            "vocabulary_size": len(self.idf),
            "engine": "TF-IDF Cosine Similarity Vector Index",
        }


rag_service = RagService()
rag_service.build_index()
