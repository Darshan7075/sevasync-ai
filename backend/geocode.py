"""
Geocoding utilities for SevaSync AI.

Strategy:
- Prefer Google Geocoding API when `GOOGLE_MAPS_API_KEY` is provided.
- Fallback to OpenStreetMap Nominatim for a no-key demo experience.

This is intentionally lightweight (hackathon-friendly) and includes basic
timeouts + safe failure behavior.
"""

from __future__ import annotations

from dataclasses import dataclass
import os
from typing import Optional


@dataclass(frozen=True)
class GeoPoint:
    latitude: float
    longitude: float
    provider: str
    formatted_address: Optional[str] = None


async def geocode_area(area: str) -> Optional[GeoPoint]:
    area = (area or "").strip()
    if not area:
        return None

    key = os.getenv("GOOGLE_MAPS_API_KEY", "").strip()
    if key:
        result = await _geocode_google(area, key)
        if result:
            return result

    return await _geocode_nominatim(area)


async def _geocode_google(area: str, api_key: str) -> Optional[GeoPoint]:
    try:
        import httpx
    except Exception:
        return None

    url = "https://maps.googleapis.com/maps/api/geocode/json"
    params = {"address": area, "key": api_key}

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            res = await client.get(url, params=params)
            res.raise_for_status()
            data = res.json()
    except Exception:
        return None

    results = data.get("results") or []
    if not results:
        return None

    top = results[0]
    loc = (top.get("geometry") or {}).get("location") or {}
    lat = loc.get("lat")
    lng = loc.get("lng")
    if lat is None or lng is None:
        return None

    return GeoPoint(
        latitude=float(lat),
        longitude=float(lng),
        provider="google",
        formatted_address=top.get("formatted_address"),
    )


async def _geocode_nominatim(area: str) -> Optional[GeoPoint]:
    try:
        import httpx
    except Exception:
        return None

    url = "https://nominatim.openstreetmap.org/search"
    params = {"q": area, "format": "json", "limit": 1}
    headers = {
        # Nominatim requires a valid User-Agent identifying your app.
        "User-Agent": "SevaSync-AI/2.0 (hackathon demo)",
    }

    try:
        async with httpx.AsyncClient(timeout=8.0, headers=headers) as client:
            res = await client.get(url, params=params)
            res.raise_for_status()
            data = res.json()
    except Exception:
        return None

    if not data:
        return None

    top = data[0]
    lat = top.get("lat")
    lon = top.get("lon")
    if lat is None or lon is None:
        return None

    return GeoPoint(
        latitude=float(lat),
        longitude=float(lon),
        provider="nominatim",
        formatted_address=top.get("display_name"),
    )

