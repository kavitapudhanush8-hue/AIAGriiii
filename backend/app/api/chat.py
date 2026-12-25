"""
Enhanced Chat API — Intent detection + knowledge base lookup.
Provides intelligent farming Q&A without a full LLM.
"""

import uuid
import re
import logging
from datetime import datetime
import httpx
from fastapi import APIRouter, HTTPException

from app.config import settings
from app.database import save_chat_message, list_chat_conversations, get_conversation_messages
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.knowledge_service import knowledge_service
from app.services.rag_service import rag_service

logger = logging.getLogger("agribot.chat")
router = APIRouter(prefix="/api/chat", tags=["chat"])

# In-memory conversation store
conversations: dict = {}


# ==========================================
# Intent keywords
# ==========================================

GREETING_KEYWORDS = {"hello", "hi", "hey", "namaste", "help", "start", "begin", "welcome"}
CROP_KEYWORDS = {"crop", "crops", "plant", "grow", "sow", "farming", "cultivate", "harvest", "yield", "seed"}
SOIL_KEYWORDS = {"soil", "ph", "acidic", "alkaline", "loam", "clay", "sandy", "organic", "compost", "manure"}
FERTILIZER_KEYWORDS = {"fertilizer", "npk", "urea", "dap", "potash", "nitrogen", "phosphorus", "potassium", "nutrient"}
PEST_KEYWORDS = {"pest", "insect", "bug", "caterpillar", "aphid", "worm", "fly", "mite", "control", "pesticide"}
DISEASE_KEYWORDS = {"disease", "blight", "rust", "fungal", "viral", "bacterial", "rot", "wilt", "spot", "lesion"}
WATER_KEYWORDS = {"water", "irrigat", "drip", "sprinkler", "flood", "rainfall", "moisture", "drought"}
WEATHER_KEYWORDS = {"weather", "rain", "temperature", "climate", "forecast", "season", "monsoon"}
MARKET_KEYWORDS = {"market", "price", "msp", "sell", "buy", "cost", "rupee", "profit", "apmc", "mandi"}

CROP_NAMES = {
    "rice", "wheat", "maize", "corn", "tomato", "cotton", "sugarcane",
    "groundnut", "soybean", "onion", "potato", "chilli", "turmeric",
    "mango", "banana", "green gram", "black gram", "chickpea"
}


def detect_intent(message: str) -> tuple[str, str | None]:
    """Detect user intent from message. Returns (intent, entity)."""
    lower = message.lower()
    words = set(lower.split())

    if any(kw in words for kw in GREETING_KEYWORDS):
        return "greeting", None

    # Check for specific crop mentions
    for crop in CROP_NAMES:
        if crop in lower:
            return "crop_query", crop

    # Check knowledge base crops
    for crop_key in knowledge_service.crops.keys():
        if crop_key in lower and len(crop_key) > 2:
            return "crop_query", crop_key

    if any(kw in lower for kw in MARKET_KEYWORDS):
        return "market_query", None
    if any(kw in lower for kw in WEATHER_KEYWORDS):
        return "weather_query", None
    if any(kw in lower for kw in DISEASE_KEYWORDS):
        return "disease_query", None
    if any(kw in lower for kw in PEST_KEYWORDS):
        return "pest_query", None
    if any(kw in lower for kw in FERTILIZER_KEYWORDS):
        return "fertilizer_query", None
    if any(kw in lower for kw in SOIL_KEYWORDS):
        return "soil_query", None
    if any(kw in lower for kw in WATER_KEYWORDS):
        return "water_query", None
    if any(kw in lower for kw in CROP_KEYWORDS):
        return "general_crop", None

    return "default", None


def build_response(intent: str, entity: str | None, message: str) -> tuple[str, list[str]]:
    """Build a context-aware response based on intent."""
    sources = ["AgriBot Knowledge Base"]

    if intent == "greeting":
        return (
            "🌾 **Namaste! Welcome to AgriBot!** I'm your AI farming assistant.\n\n"
            "I can help you with:\n"
            "• 🌱 **Crop information** — soil, water, fertilizers, seasons\n"
            "• 🐛 **Pest & disease** identification and management\n"
            "• 💧 **Irrigation** guidance and water management\n"
            "• 🌦️ **Weather** impacts on farming\n"
            "• 💰 **Market prices** and selling tips\n"
            "• 🧪 **Soil health** and fertilizer advice\n\n"
            "**Try asking:** 'Tell me about tomato cultivation' or 'How to control pests in cotton?'\n\n"
            "What can I help you with today? 🌻",
            sources
        )

    if intent == "crop_query" and entity:
        crop = knowledge_service.get_crop(entity)
        if crop:
            sources.append(f"Crop Database: {crop['name']}")
            name = crop.get("name", entity.title())
            sci = crop.get("scientific_name", "")
            te = crop.get("telugu_name", "")
            desc = crop.get("description", "")
            soil = crop.get("soil", {})
            climate = crop.get("climate", {})
            sowing = crop.get("sowing", {})
            ferts = crop.get("fertilizers", {})
            pests = crop.get("pests", [])
            diseases = crop.get("diseases", [])
            harvesting = crop.get("harvesting", {})

            msg = lower = message.lower()
            # Smart sub-topic detection
            if any(k in msg for k in ["pest", "insect", "bug"]):
                if pests:
                    resp = f"🐛 **Pest Management for {name}:**\n\n"
                    for p in pests:
                        resp += f"**{p['name']}**\n"
                        resp += f"• Symptoms: {p.get('symptoms', '')}\n"
                        resp += f"• Management: {p.get('management', '')}\n\n"
                    return resp, sources

            if any(k in msg for k in ["disease", "blight", "wilt", "rot"]):
                if diseases:
                    resp = f"🔬 **Disease Management for {name}:**\n\n"
                    for d in diseases:
                        resp += f"**{d['name']}** ({d.get('pathogen', '')})\n"
                        resp += f"• Symptoms: {d.get('symptoms', '')}\n"
                        resp += f"• Management: {d.get('management', '')}\n\n"
                    return resp, sources

            if any(k in msg for k in ["fertilizer", "npk", "manure", "nutrient", "nitrogen"]):
                resp = f"🧪 **Fertilizer Guide for {name}:**\n\n"
                resp += f"• Nitrogen: {ferts.get('nitrogen', 'N/A')}\n"
                resp += f"• Phosphorus: {ferts.get('phosphorus', 'N/A')}\n"
                resp += f"• Potassium: {ferts.get('potassium', 'N/A')}\n\n"
                if ferts.get("schedule"):
                    resp += "**Application Schedule:**\n"
                    for s in ferts["schedule"]:
                        resp += f"• {s}\n"
                if ferts.get("micronutrients"):
                    resp += f"\n**Micronutrients:** {ferts['micronutrients']}"
                return resp, sources

            if any(k in msg for k in ["water", "irrigat", "drip"]):
                water = crop.get("water", {})
                resp = f"💧 **Irrigation Guide for {name}:**\n\n"
                resp += f"• Water Requirement: {water.get('requirement', 'Moderate')}\n"
                methods = water.get("irrigation_method", [])
                if methods:
                    resp += f"• Methods: {', '.join(methods)}\n"
                if water.get("notes"):
                    resp += f"• Notes: {water['notes']}\n"
                return resp, sources

            if any(k in msg for k in ["harvest", "yield", "income"]):
                resp = f"🌾 **Harvesting Guide for {name}:**\n\n"
                resp += f"• Indicators: {harvesting.get('indicators', 'N/A')}\n"
                resp += f"• Yield: {harvesting.get('yield', 'N/A')}\n"
                resp += f"• Post-harvest: {harvesting.get('post_harvest', 'N/A')}\n"
                methods = harvesting.get("method", [])
                if methods:
                    resp += f"• Method: {', '.join(methods)}\n"
                return resp, sources

            # Full crop overview
            resp = f"🌱 **{name}** ({sci})\n"
            if te:
                resp += f"Telugu: {te}\n\n"
            resp += f"{desc}\n\n"

            if soil:
                resp += f"**🌍 Soil:** {', '.join(soil.get('type', []))} | pH: {soil.get('ph_min', '')}-{soil.get('ph_max', '')}\n"

            if climate:
                resp += f"**🌡️ Climate:** {climate.get('temperature_min', '')}-{climate.get('temperature_max', '')}°C | Rainfall: {climate.get('rainfall_min', '')}-{climate.get('rainfall_max', '')} {climate.get('rainfall_unit', 'cm')}\n"

            if sowing:
                seasons = ", ".join(sowing.get("season", []))
                resp += f"**📅 Seasons:** {seasons}\n"
                resp += f"**🌱 Seed Rate:** {sowing.get('seed_rate', 'N/A')}\n"
                resp += f"**📏 Spacing:** {sowing.get('spacing', 'N/A')}\n"

            if ferts:
                resp += f"\n**🧪 Fertilizers (per acre):**\n• N: {ferts.get('nitrogen', 'N/A')} | P: {ferts.get('phosphorus', 'N/A')} | K: {ferts.get('potassium', 'N/A')}\n"

            if harvesting:
                resp += f"\n**🌾 Yield:** {harvesting.get('yield', 'N/A')}\n"

            pests_list = [p["name"] for p in pests]
            if pests_list:
                resp += f"\n**🐛 Key Pests:** {', '.join(pests_list)}\n"

            diseases_list = [d["name"] for d in diseases]
            if diseases_list:
                resp += f"**🔬 Key Diseases:** {', '.join(diseases_list)}\n"

            resp += f"\n💡 *Ask me about pests, diseases, fertilizers, or irrigation for {name} specifically!*"
            return resp, sources

    # FAQ lookup for other intents
    faq_results = knowledge_service.search_faq(message, max_results=2)
    if faq_results:
        sources.append("Agriculture FAQ Database")
        resp = f"📚 **Here's what I found:**\n\n"
        for faq in faq_results:
            resp += f"**Q: {faq.get('question', '')}**\n"
            resp += f"{faq.get('answer', '')}\n\n"
        return resp, sources

    # Intent-specific fallbacks
    intent_responses = {
        "market_query": (
            "💰 **Market Prices & Selling Tips:**\n\n"
            "• **APMC Mandis** — Regulated markets with auction system. Visit nearest mandi for live prices.\n"
            "• **e-NAM** — National Agriculture Market (enam.gov.in) for online price discovery.\n"
            "• **MSP** — Minimum Support Price set by government for major crops. Check at agricoop.nic.in\n"
            "• **FPO** — Join a Farmer Producer Organization for collective bargaining power.\n\n"
            "📱 *Use our Market Prices page for current price data!*"
        ),
        "weather_query": (
            "🌦️ **Weather & Farming Decisions:**\n\n"
            "• **IMD Advisories** — Check India Meteorological Department (imd.gov.in) for agro-advisories.\n"
            "• **High Humidity** → Increases fungal disease risk. Spray preventive fungicides.\n"
            "• **Upcoming Rain** → Delay pesticide/fertilizer application by 2-3 days.\n"
            "• **High Temperature** → Increase irrigation frequency; apply mulch.\n"
            "• **Cold Wave** → Cover sensitive crops; delay sowing if temperature drops below minimum.\n\n"
            "📱 *Use our Weather page for location-specific forecasts!*"
        ),
        "soil_query": (
            "🌍 **Soil Health Tips:**\n\n"
            "• **pH Testing** — Test soil at nearest Krishi Vigyan Kendra (KVK) for free.\n"
            "• **Ideal pH** — Most crops grow best in pH 6.0-7.0.\n"
            "• **Acidic Soil (pH <6)** → Apply agricultural lime (1-2 tonnes/acre).\n"
            "• **Alkaline Soil (pH >8)** → Apply gypsum or sulfur.\n"
            "• **Organic Matter** → Add FYM (5 tonnes/acre) or vermicompost (1 tonne/acre).\n"
            "• **Get a Soil Health Card** — Apply at your local agriculture office.\n\n"
            "🧪 *Regular soil testing every 2-3 years is recommended.*"
        ),
        "fertilizer_query": (
            "🧪 **Fertilizer Guide:**\n\n"
            "• **Urea** — 46% N. Use as top-dressing for vegetative growth.\n"
            "• **DAP** — 18% N + 46% P. Best as basal dose at sowing.\n"
            "• **MOP (Potash)** — 60% K₂O. Important for fruit quality and disease resistance.\n"
            "• **Always base fertilizer application on soil test results.**\n\n"
            "**Organic options:**\n"
            "• FYM (Farm Yard Manure): 5-10 tonnes/acre\n"
            "• Vermicompost: 1-2 tonnes/acre\n"
            "• Neem cake: 100-200 kg/acre (also controls soil pests)\n\n"
            "💡 *Ask me about fertilizers for a specific crop (e.g., 'fertilizers for tomato')*"
        ),
        "pest_query": (
            "🐛 **General Pest Management (IPM Approach):**\n\n"
            "• **Monitor weekly** — Walk through fields to detect early infestation.\n"
            "• **Pheromone traps** — Effective for fruit borers and armyworms.\n"
            "• **Yellow/Blue sticky traps** — For whiteflies, thrips, and aphids.\n"
            "• **Neem-based sprays** — Environmentally safe: Neem oil 2ml/L or Azadirachtin 0.3%.\n"
            "• **Chemical control** — Use only when pest population crosses Economic Threshold Level (ETL).\n"
            "• **Rotate pesticides** — Prevent resistance by alternating chemical groups.\n\n"
            "💡 *Tell me which crop and I'll give specific pest management advice!*"
        ),
        "disease_query": (
            "🔬 **General Disease Management:**\n\n"
            "• **Fungal diseases** → Spray Mancozeb, Copper oxychloride, or Propiconazole.\n"
            "• **Bacterial diseases** → Copper-based bactericides; remove infected plants.\n"
            "• **Viral diseases** → Control insect vectors (whitefly, thrips, aphids); use resistant varieties.\n"
            "• **Prevention tips:**\n"
            "  - Avoid waterlogging and overhead irrigation\n"
            "  - Ensure proper plant spacing for air circulation\n"
            "  - Use certified disease-free seeds\n"
            "  - Practice crop rotation\n\n"
            "💡 *Upload leaf photos in our Disease Detection page for AI identification!*"
        ),
        "water_query": (
            "💧 **Irrigation & Water Management:**\n\n"
            "• **Drip Irrigation** — Saves 30-50% water; prevents leaf diseases; enables fertigation.\n"
            "• **Sprinkler** — Good for vegetables and field crops in light soils.\n"
            "• **Critical Stages** — Never miss irrigation at flowering and fruit set stages.\n"
            "• **Deficit signs** — Wilting, leaf curling, dry soil at 5cm depth.\n"
            "• **Overwatering signs** — Yellowing, root rot, waterlogging.\n\n"
            "**Government Schemes:**\n"
            "• PM-KUSUM: Subsidies for drip irrigation equipment\n"
            "• PMKSY: Per Drop More Crop scheme\n\n"
            "💡 *Tell me which crop for specific irrigation schedules!*"
        ),
    }

    if intent in intent_responses:
        return intent_responses[intent], sources

    # Generic response with FAQ search
    return (
        "🌾 **AgriBot — Agriculture Assistant**\n\n"
        "I can help you with information about:\n"
        "• **Crops** — Type any crop name (rice, tomato, maize, cotton...)\n"
        "• **Soil** — pH, testing, improvement\n"
        "• **Fertilizers** — NPK, organic, application schedule\n"
        "• **Pests & Diseases** — Identification and management\n"
        "• **Irrigation** — Drip, sprinkler, scheduling\n"
        "• **Market** — Prices, MSP, selling strategies\n"
        "• **Weather** — Farming decisions based on weather\n\n"
        "💡 *Try asking: 'Tell me about tomato' or 'How to control pests in cotton?'*",
        sources
    )


TENGLISH_WORDS = {
    "vari", "panta", "pantaku", "eruvu", "eruvulu", "nela", "nelalu", "neeru",
    "ela", "enti", "emi", "manchidi", "manchivi", "purugu", "purugulu", "tegulu",
    "mirchi", "patti", "cheppandi", "cheyali", "kavali", "untaadi", "untundi",
    "raavali", "pettali", "vachindi", "naku", "naa", "maa", "kosam", "dhara",
    "dharalu", "vaatavaranam", "varsham", "evaru", "eppudu", "ekkuva", "takkuva",
    "vundhi", "undi", "vadi", "tella", "pachani", "aaku", "aakulu", "gurinchi",
}

HINGLISH_WORDS = {
    "kya", "kaise", "kaun", "fasal", "mitti", "khad", "paani", "pani", "kheti",
    "mein", "batao", "chahiye", "mera", "meri", "dhan", "gehu", "beej", "dawai",
    "keede", "bimari", "mausam", "barish", "mandi", "bhav", "kisan", "liye",
}


def detect_reply_language(message: str, requested: str) -> str:
    """Resolve reply language from explicit selection or auto-detect from user text."""
    req = (requested or "auto").strip().lower()
    if req in ("en", "hi", "te", "tenglish"):
        return req

    # Script checks first (most reliable)
    if re.search(r"[\u0c00-\u0c7f]", message):
        return "te"
    if re.search(r"[\u0900-\u097f]", message):
        return "hi"

    words = set(re.findall(r"[a-z]+", message.lower()))
    if len(words & TENGLISH_WORDS) >= 1 and len(words & TENGLISH_WORDS) >= len(words & HINGLISH_WORDS):
        return "tenglish"
    if len(words & HINGLISH_WORDS) >= 2:
        return "hi"
    return "en"


async def call_groq_llm(
    message: str,
    kb_context: str,
    history: list[dict],
    language: str,
) -> tuple[str | None, str | None]:
    """Call Groq OpenAI-compatible Chat Completions API if configured."""
    api_key = (settings.llm_api_key or "").strip()
    if not api_key or api_key.startswith("your_"):
        return None, None

    lang_note = {
        "te": "Respond strictly in clear, simple Telugu script (తెలుగు) using familiar farming terms.",
        "hi": "Respond strictly in clear, simple Hindi Devanagari script (हिन्दी) using familiar farming terms.",
        "tenglish": (
            "IMPORTANT LANGUAGE RULE: You MUST reply in TENGLISH (Telugu language written in English/Roman letters). "
            "Do NOT reply in plain English and do NOT use Telugu Unicode script. "
            "Every sentence must be natural spoken Telugu spelled using English letters (only keep scientific/chemical names or units in English). "
            "Example style:\n"
            "- **Matti rakam**: Vari pantaku bankamatti (clay) mariyu clay-loam nelalu chala manchivi. Neeru nilva unde bhoomi avasaram.\n"
            "- **pH viluva**: Nela pH 5.5 nundi 7.0 madhya undali. Matti test cheyinchukoni eruvulu veyali."
        ),
        "en": "Respond in clear, practical English tailored for Indian farmers.",
    }.get(language, "Respond in clear, practical English tailored for Indian farmers.")

    system_prompt = (
        "You are AgriBot, a helpful, practical AI farming assistant for Indian farmers "
        "(especially Andhra Pradesh & Telangana). "
        f"{lang_note}\n"
        "Give concise, actionable, structured advice (bullet points where helpful) covering "
        "soil, crops, pests, diseases, irrigation, weather, or market tips.\n"
        "If reference context from the AgriBot knowledge base is provided below, incorporate "
        "accurate details from it.\n\n"
        f"Reference context:\n{kb_context[:2500]}"
    )

    api_messages = [{"role": "system", "content": system_prompt}]
    for item in history[-6:]:
        if item.get("role") in ("user", "assistant"):
            api_messages.append({"role": item["role"], "content": item["content"]})

    # Ensure the latest user message is present
    if not api_messages or api_messages[-1].get("content") != message:
        api_messages.append({"role": "user", "content": message})

    # Use larger 120B model for multilingual/Tenglish fluency and accuracy
    model_to_use = "openai/gpt-oss-120b" if language in ("te", "hi", "tenglish") else settings.llm_model

    payload = {
        "model": model_to_use,
        "messages": api_messages,
        "temperature": 0.35,
        "frequency_penalty": 0.3,
        "max_tokens": 1100,
    }

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(
                "https://api.groq.com/openai/v1/chat/completions",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json=payload,
            )
        if resp.status_code != 200:
            logger.warning(f"Groq API returned HTTP {resp.status_code}: {resp.text[:200]}")
            return None, None
        data = resp.json()
        content = data["choices"][0]["message"]["content"].strip()
        model_used = data.get("model", settings.llm_model)
        return content, model_used
    except Exception as exc:
        logger.warning(f"Groq API call failed, falling back to knowledge base: {exc}")
        return None, None


@router.post("", response_model=ChatResponse)
async def send_message(request: ChatRequest):
    """Send a message to AgriBot and receive a RAG + LLM-powered response."""
    try:
        conv_id = request.conversation_id or str(uuid.uuid4())

        if conv_id not in conversations:
            conversations[conv_id] = []

        conversations[conv_id].append({
            "role": "user",
            "content": request.message,
            "timestamp": datetime.now().isoformat(),
        })

        intent, entity = detect_intent(request.message)
        kb_text, kb_sources = build_response(intent, entity, request.message)

        # Phase 4: Retrieve semantically ranked chunks from RAG TF-IDF vector index
        rag_chunks = rag_service.retrieve(request.message, top_k=3)
        rag_context_parts = [
            f"[{ch['title']} | score={ch['score']}]\n{ch['content']}"
            for ch in rag_chunks
        ]
        combined_context = "\n\n".join(rag_context_parts + ([kb_text] if kb_text else []))
        rag_sources = []
        for ch in rag_chunks:
            if ch["source"] not in rag_sources:
                rag_sources.append(ch["source"])

        resolved_lang = detect_reply_language(request.message, request.language)

        llm_text, model_used = await call_groq_llm(
            message=request.message,
            kb_context=combined_context,
            history=conversations[conv_id],
            language=resolved_lang,
        )

        if llm_text:
            response_text = llm_text
            merged = [f"Groq AI ({model_used})"] + rag_sources + [s for s in kb_sources if s != "AgriBot Knowledge Base"]
            # deduplicate preserving order
            sources = list(dict.fromkeys(merged))[:4]
        else:
            response_text = kb_text
            merged = rag_sources + kb_sources
            sources = list(dict.fromkeys(merged))[:4] if merged else kb_sources

        conversations[conv_id].append({
            "role": "assistant",
            "content": response_text,
            "timestamp": datetime.now().isoformat(),
        })

        # Phase 8: Persist conversation turns in SQLite
        try:
            save_chat_message(conv_id, "user", request.message, intent=intent, sources=[], language=resolved_lang)
            save_chat_message(conv_id, "assistant", response_text, intent=intent, sources=sources, language=resolved_lang)
        except Exception as db_exc:
            logger.warning(f"Failed to persist chat message to SQLite: {db_exc}")

        return ChatResponse(
            response=response_text,
            conversation_id=conv_id,
            intent=intent,
            language=resolved_lang,
            sources=sources,
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat service error: {str(e)}")


@router.get("/rag-stats")
async def get_rag_stats():
    """Return RAG vector index statistics (Phase 4)."""
    return rag_service.stats()


@router.get("/history")
async def get_chat_history():
    """Get persisted chat conversations from SQLite (Phase 8)."""
    db_convs = list_chat_conversations()
    if db_convs:
        return {"conversations": db_convs}
    history = []
    for conv_id, messages in conversations.items():
        if messages:
            history.append({
                "conversation_id": conv_id,
                "message_count": len(messages),
                "last_message": messages[-1]["content"][:100] if messages else "",
                "updated_at": messages[-1].get("timestamp", ""),
            })
    return {"conversations": history}


@router.get("/history/{conversation_id}")
async def get_conversation(conversation_id: str):
    """Get full message history for a specific conversation from SQLite."""
    return {"conversation_id": conversation_id, "messages": get_conversation_messages(conversation_id)}
