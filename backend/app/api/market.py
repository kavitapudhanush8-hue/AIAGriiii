"""
Market Prices API endpoint — simulated mandi prices for major crops.
"""
import random
from datetime import datetime, timedelta
from fastapi import APIRouter, Query
from typing import Optional

router = APIRouter(prefix="/api/market", tags=["market"])

# Base MSP prices (₹/quintal) — approximate 2024-25 values
CROP_MSP = {
    "Rice": 2300,
    "Wheat": 2275,
    "Maize": 2090,
    "Cotton": 7121,
    "Groundnut": 6783,
    "Sugarcane": 340,
    "Tomato": 1800,
    "Onion": 1200,
    "Potato": 1100,
    "Chilli": 5500,
    "Turmeric": 7000,
    "Soybean": 4892,
    "Green Gram": 8682,
    "Black Gram": 7400,
    "Chickpea": 5440,
    "Sunflower": 7280,
    "Sesame": 8635,
    "Banana": 1500,
    "Mango": 3000,
}

MARKETS = [
    "Guntur APMC", "Vijayawada Mandi", "Kurnool APMC",
    "Warangal Mandi", "Hyderabad APMC", "Nellore Mandi",
    "Rajahmundry APMC", "Anantapur Mandi", "Tirupati APMC"
]

TREND_ICONS = {"up": "📈", "down": "📉", "stable": "➡️"}


def generate_market_data(crop_filter: Optional[str] = None, market_filter: Optional[str] = None) -> dict:
    today = datetime.now()
    prices = []

    crops = list(CROP_MSP.keys())
    if crop_filter:
        crops = [c for c in crops if crop_filter.lower() in c.lower()]

    markets = MARKETS
    if market_filter:
        markets = [m for m in markets if market_filter.lower() in m.lower()]

    if not markets:
        markets = MARKETS[:3]

    for crop in crops:
        base_price = CROP_MSP[crop]
        for market in markets[:3]:  # limit per crop
            variation = random.uniform(-0.15, 0.25)
            price = round(base_price * (1 + variation), 0)
            prev_price = round(base_price * (1 + random.uniform(-0.1, 0.2)), 0)
            change = price - prev_price
            trend = "up" if change > 20 else "down" if change < -20 else "stable"

            prices.append({
                "crop": crop,
                "market": market,
                "price": price,
                "unit": "quintal" if crop not in ["Sugarcane"] else "tonne",
                "currency": "INR",
                "msp": base_price,
                "prev_price": prev_price,
                "change": round(change, 0),
                "change_pct": round(change / prev_price * 100, 1),
                "trend": trend,
                "trend_icon": TREND_ICONS[trend],
                "date": today.strftime("%Y-%m-%d"),
                "quality": random.choice(["FAQ", "Grade A", "Super Fine"]),
                "arrivals": f"{random.randint(100, 5000)} quintals",
            })

    # Historical prices (last 7 days) for top crop
    top_crop = crops[0] if crops else "Rice"
    history = []
    base = CROP_MSP.get(top_crop, 2000)
    for i in range(7):
        d = today - timedelta(days=6 - i)
        history.append({
            "date": d.strftime("%m/%d"),
            "price": round(base * (1 + random.uniform(-0.1, 0.2)), 0),
        })

    return {
        "prices": prices,
        "history": history,
        "history_crop": top_crop,
        "total": len(prices),
        "as_of": today.strftime("%Y-%m-%d %H:%M"),
        "data_source": "AgriBot Market Service (Indicative Prices)",
        "disclaimer": "Prices are indicative only. Verify with your local APMC before selling.",
    }


@router.get("")
async def get_market_prices(
    crop: Optional[str] = Query(default=None, description="Filter by crop name"),
    market: Optional[str] = Query(default=None, description="Filter by market name"),
):
    """Get market prices for agricultural commodities."""
    return generate_market_data(crop, market)


@router.get("/crops")
async def list_market_crops():
    """List all crops with market data."""
    return {"crops": list(CROP_MSP.keys()), "msp": CROP_MSP}


@router.get("/markets")
async def list_markets():
    """List all available markets."""
    return {"markets": MARKETS}
