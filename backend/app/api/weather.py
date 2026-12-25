"""
Weather API endpoint — fetches live OpenWeatherMap data and farming advisories,
falling back gracefully to simulated data if no key is configured or the request fails.
"""
import logging
import random
from datetime import datetime, timedelta, timezone
from collections import defaultdict
import httpx
from fastapi import APIRouter, Query
from typing import Optional

from app.config import settings

logger = logging.getLogger("agribot.weather")
router = APIRouter(prefix="/api/weather", tags=["weather"])

# Indian agriculture regions with typical weather data
REGIONS = {
    "hyderabad": {"lat": 17.38, "lon": 78.46, "state": "Telangana"},
    "visakhapatnam": {"lat": 17.69, "lon": 83.22, "state": "Andhra Pradesh"},
    "vijayawada": {"lat": 16.50, "lon": 80.64, "state": "Andhra Pradesh"},
    "guntur": {"lat": 16.30, "lon": 80.44, "state": "Andhra Pradesh"},
    "warangal": {"lat": 17.97, "lon": 79.59, "state": "Telangana"},
    "nellore": {"lat": 14.44, "lon": 79.99, "state": "Andhra Pradesh"},
    "kurnool": {"lat": 15.83, "lon": 78.04, "state": "Andhra Pradesh"},
    "tirupati": {"lat": 13.65, "lon": 79.42, "state": "Andhra Pradesh"},
    "rajahmundry": {"lat": 17.00, "lon": 81.78, "state": "Andhra Pradesh"},
    "anantapur": {"lat": 14.68, "lon": 77.60, "state": "Andhra Pradesh"},
}

CONDITIONS = [
    "Partly Cloudy", "Sunny", "Cloudy", "Light Rain",
    "Thunderstorms", "Clear Sky", "Hazy", "Overcast"
]


def get_farming_advisory(temp: float, humidity: float, rain_prob: float, condition: str) -> list[str]:
    advisories = []
    if rain_prob > 70:
        advisories.append("🌧️ Heavy rain expected — delay pesticide and fertilizer application for 2-3 days.")
        advisories.append("💧 Check field drainage to prevent waterlogging.")
    if humidity > 80:
        advisories.append("🍄 High humidity — watch for fungal diseases. Spray preventive fungicide if needed.")
    if temp > 36:
        advisories.append("🌡️ Heat stress alert — increase irrigation frequency. Apply mulch to conserve soil moisture.")
    if temp < 15:
        advisories.append("❄️ Cold conditions — protect frost-sensitive crops with covers.")
    if rain_prob < 20 and humidity < 40:
        advisories.append("☀️ Dry conditions — ensure regular irrigation, especially at critical crop stages.")
    if 20 <= temp <= 30 and humidity < 70 and rain_prob < 40:
        advisories.append("✅ Favorable conditions for field operations, spraying, and harvesting.")
    if not advisories:
        advisories.append("🌾 Normal weather — continue regular farm operations.")
    return advisories


def generate_forecast(city: str = "Hyderabad") -> dict:
    now = datetime.now()
    base_temp = random.uniform(24, 34)
    base_humidity = random.uniform(45, 85)

    current = {
        "temperature": round(base_temp + random.uniform(-2, 2), 1),
        "feels_like": round(base_temp + random.uniform(-3, 3), 1),
        "humidity": round(base_humidity + random.uniform(-5, 5), 1),
        "rain_probability": round(random.uniform(10, 80), 0),
        "wind_speed": round(random.uniform(5, 25), 1),
        "wind_direction": random.choice(["N", "NE", "E", "SE", "S", "SW", "W", "NW"]),
        "condition": random.choice(CONDITIONS),
        "uv_index": random.randint(3, 11),
        "visibility": round(random.uniform(5, 15), 1),
        "pressure": round(random.uniform(1005, 1020), 1),
        "dew_point": round(base_temp - random.uniform(5, 12), 1),
        "sunrise": "06:10 AM",
        "sunset": "06:35 PM",
        "updated_at": now.strftime("%Y-%m-%d %H:%M"),
    }

    forecast = []
    for i in range(7):
        day = now + timedelta(days=i)
        day_temp = base_temp + random.uniform(-4, 4)
        rain_prob = round(random.uniform(10, 90), 0)
        forecast.append({
            "date": day.strftime("%Y-%m-%d"),
            "day": day.strftime("%A"),
            "temp_max": round(day_temp + random.uniform(2, 5), 1),
            "temp_min": round(day_temp - random.uniform(3, 7), 1),
            "humidity": round(random.uniform(45, 85), 1),
            "rain_probability": rain_prob,
            "condition": random.choice(CONDITIONS),
            "wind_speed": round(random.uniform(5, 20), 1),
        })

    advisories = get_farming_advisory(
        current["temperature"],
        current["humidity"],
        current["rain_probability"],
        current["condition"]
    )

    return {
        "city": city.title(),
        "current": current,
        "forecast": forecast,
        "farming_advisories": advisories,
        "data_source": "AgriBot Weather Service (Simulated)",
    }


def _deg_to_compass(deg: float) -> str:
    dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
    return dirs[int((deg + 22.5) // 45) % 8]


async def fetch_openweather(city: str, lat: Optional[float] = None, lon: Optional[float] = None) -> Optional[dict]:
    """Fetch live current weather + forecast from OpenWeatherMap."""
    api_key = (settings.weather_api_key or "").strip()
    if not api_key or api_key.startswith("your_"):
        return None

    base_params = {"appid": api_key, "units": "metric"}
    if lat is not None and lon is not None:
        base_params.update({"lat": lat, "lon": lon})
    else:
        query_city = city.strip()
        if "," not in query_city:
            query_city = f"{query_city},IN"
        base_params["q"] = query_city

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            cur_resp = await client.get("https://api.openweathermap.org/data/2.5/weather", params=base_params)
            if cur_resp.status_code != 200 and "q" in base_params and base_params["q"].endswith(",IN"):
                # Retry without ,IN suffix for international cities
                retry_params = {**base_params, "q": city.strip()}
                cur_resp = await client.get("https://api.openweathermap.org/data/2.5/weather", params=retry_params)
                if cur_resp.status_code == 200:
                    base_params = retry_params

            if cur_resp.status_code != 200:
                logger.warning(f"OpenWeatherMap current HTTP {cur_resp.status_code}: {cur_resp.text[:160]}")
                return None

            fc_resp = await client.get("https://api.openweathermap.org/data/2.5/forecast", params=base_params)
            cur = cur_resp.json()
            fc = fc_resp.json() if fc_resp.status_code == 200 else {"list": []}

        main = cur.get("main", {})
        wind = cur.get("wind", {})
        weather_info = (cur.get("weather") or [{}])[0]
        sys_info = cur.get("sys", {})
        temp = float(main.get("temp", 28))
        humidity = float(main.get("humidity", 60))
        condition = str(weather_info.get("description", "Clear Sky")).title()
        tz_offset = int(cur.get("timezone", 19800))

        def fmt_time(ts: Optional[int], fallback: str) -> str:
            if not ts:
                return fallback
            return datetime.fromtimestamp(ts + tz_offset, tz=timezone.utc).strftime("%I:%M %p")

        # Group 3-hour forecast entries by date
        grouped = defaultdict(list)
        for item in fc.get("list", []):
            dt_txt = item.get("dt_txt", "")
            if not dt_txt:
                continue
            date_key = dt_txt.split(" ")[0]
            grouped[date_key].append(item)

        forecast = []
        for date_key in sorted(grouped.keys())[:7]:
            entries = grouped[date_key]
            temps_max = [e["main"]["temp_max"] for e in entries if "main" in e]
            temps_min = [e["main"]["temp_min"] for e in entries if "main" in e]
            hums = [e["main"]["humidity"] for e in entries if "main" in e]
            pops = [e.get("pop", 0) * 100 for e in entries]
            winds = [e.get("wind", {}).get("speed", 0) * 3.6 for e in entries]
            mid_cond = (entries[len(entries) // 2].get("weather") or [{}])[0].get("description", condition).title()
            day_obj = datetime.strptime(date_key, "%Y-%m-%d")
            forecast.append({
                "date": date_key,
                "day": day_obj.strftime("%A"),
                "temp_max": round(max(temps_max), 1) if temps_max else round(temp + 2, 1),
                "temp_min": round(min(temps_min), 1) if temps_min else round(temp - 3, 1),
                "humidity": round(sum(hums) / len(hums), 1) if hums else round(humidity, 1),
                "rain_probability": round(max(pops), 0) if pops else 0,
                "condition": mid_cond,
                "wind_speed": round(sum(winds) / len(winds), 1) if winds else 0,
            })

        # Estimate rain probability from nearest forecast slice
        rain_prob = float(forecast[0]["rain_probability"]) if forecast else (70.0 if "rain" in condition.lower() else 10.0)
        dew_point = round(temp - ((100.0 - humidity) / 5.0), 1)

        current = {
            "temperature": round(temp, 1),
            "feels_like": round(float(main.get("feels_like", temp)), 1),
            "humidity": round(humidity, 1),
            "rain_probability": round(rain_prob, 0),
            "wind_speed": round(float(wind.get("speed", 0)) * 3.6, 1),
            "wind_direction": _deg_to_compass(float(wind.get("deg", 0))),
            "condition": condition,
            "uv_index": 7 if "clear" in condition.lower() or "sun" in condition.lower() else 4,
            "visibility": round(float(cur.get("visibility", 10000)) / 1000.0, 1),
            "pressure": round(float(main.get("pressure", 1013)), 1),
            "dew_point": dew_point,
            "sunrise": fmt_time(sys_info.get("sunrise"), "06:10 AM"),
            "sunset": fmt_time(sys_info.get("sunset"), "06:35 PM"),
            "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M"),
        }

        advisories = get_farming_advisory(temp, humidity, rain_prob, condition)

        return {
            "city": cur.get("name", city.title()),
            "current": current,
            "forecast": forecast,
            "farming_advisories": advisories,
            "data_source": "OpenWeatherMap (Live)",
        }
    except Exception as exc:
        logger.warning(f"OpenWeatherMap fetch failed, falling back to simulated data: {exc}")
        return None


@router.get("")
async def get_weather(
    city: Optional[str] = Query(default="Hyderabad", description="City name"),
    lat: Optional[float] = Query(default=None),
    lon: Optional[float] = Query(default=None),
):
    """Get weather data and farming advisories for a location."""
    live = await fetch_openweather(city or "Hyderabad", lat=lat, lon=lon)
    if live:
        return live
    return generate_forecast(city or "Hyderabad")


@router.get("/cities")
async def list_cities():
    """List available cities."""
    return {"cities": [city.title() for city in REGIONS.keys()]}
