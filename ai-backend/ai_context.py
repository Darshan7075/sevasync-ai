"""
Stage 5: PII-safe operational context builder for the SevaSync AI NGO Assistant.

Retrieves ONLY aggregate counts and anonymized matching/resource facts from:
  - ml_models/data/processed/community_reports_cleaned.csv
  - ml_models/data/processed/ngos_cleaned.csv
  - ml_models/src/volunteer_matching.py
  - ml_models/src/resource_prediction.py

Never sends personal contact info, emails, phone numbers, or passwords to
external AI providers. Handles missing or empty datasets gracefully.
"""

from __future__ import annotations

import collections
import csv
import sys
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
ML_SRC_DIR = PROJECT_ROOT / "ml_models" / "src"
PROCESSED_DIR = PROJECT_ROOT / "ml_models" / "data" / "processed"

if str(ML_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(ML_SRC_DIR))

from resource_prediction import analyze_resources  # noqa: E402
from volunteer_matching import match_volunteers  # noqa: E402

KNOWN_CITIES = ("Ahmedabad", "Surat", "Vadodara", "Rajkot", "Navsari")
KNOWN_SKILLS = ("Medical", "Food", "Water", "Shelter", "Rescue", "Education")


def _detect_entity(text: str, candidates: tuple[str, ...]) -> str | None:
    lower = text.lower()
    for item in candidates:
        if item.lower() in lower:
            return item
    return None


def _summarize_reports(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {"available": False, "total_reports": 0}

    with path.open(newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))

    if not rows:
        return {"available": True, "total_reports": 0}

    urgency_counts = collections.Counter(
        r.get("validated_urgency_level", "Unknown") for r in rows
    )
    issue_counts = collections.Counter(
        r.get("validated_issue_type", "Unknown") for r in rows
    )
    city_counts = collections.Counter(r.get("area_name", "Unknown") for r in rows)
    total_people = sum(int(float(r.get("people_affected", 0) or 0)) for r in rows)

    return {
        "available": True,
        "total_reports": len(rows),
        "total_people_affected": total_people,
        "urgency_breakdown": dict(urgency_counts.most_common()),
        "issue_breakdown": dict(issue_counts.most_common()),
        "city_breakdown": dict(city_counts.most_common()),
    }


def _summarize_ngos(path: Path) -> dict[str, Any]:
    if not path.exists():
        return {"available": False, "total_ngos": 0}

    with path.open(newline="", encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))

    if not rows:
        return {"available": True, "total_ngos": 0}

    coverage_counts = collections.Counter(r.get("coverage", "Unknown") for r in rows)
    return {
        "available": True,
        "total_ngos": len(rows),
        "coverage_cities": dict(coverage_counts.most_common()),
    }


def build_operational_context(
    message: str,
    reports_csv: Path | None = None,
    ngos_csv: Path | None = None,
    resources_override: list[dict[str, Any]] | None = None,
    reports_override: list[dict[str, Any]] | None = None,
    volunteers_override: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """
    Build a concise, non-PII operational context dictionary grounded in real data.
    """
    city = _detect_entity(message, KNOWN_CITIES)
    skill = _detect_entity(message, KNOWN_SKILLS)

    sources_used: list[str] = []

    # Reports summary
    if reports_override is not None:
        reports_summary = {
            "available": True,
            "total_reports": len(reports_override),
            "total_people_affected": sum(
                int(float(r.get("people_affected", 0) or 0)) for r in reports_override
            ),
            "urgency_breakdown": dict(
                collections.Counter(
                    r.get("validated_urgency_level", "Unknown") for r in reports_override
                )
            ),
        }
        sources_used.append("reports_override")
    else:
        reports_summary = _summarize_reports(
            reports_csv or (PROCESSED_DIR / "community_reports_cleaned.csv")
        )
        if reports_summary.get("available"):
            sources_used.append("community_reports_cleaned.csv")

    # Resource summary (via Model 2)
    try:
        resource_data = analyze_resources(
            resources=resources_override,
            reports=reports_override,
            city_filter=city,
            category_filter=skill if skill in ("Food", "Medical", "Shelter", "Water", "Education") else None,
        )
        resource_summary = {
            "available": True,
            "summary": resource_data["summary"],
            "priority_pairs": resource_data["allocations"][:3],
            "forecasting_disclaimer": resource_data["forecasting_disclaimer"],
        }
        sources_used.append("resource_prediction_engine")
    except Exception as exc:
        resource_summary = {"available": False, "error": str(exc), "summary": {}, "priority_pairs": []}

    # Volunteer matching (via Model 1) when user asks about volunteers or names a skill/city
    msg_lower = message.lower()
    wants_volunteers = any(
        kw in msg_lower for kw in ("volunteer", "agent", "staff", "team", "match", "available", "help")
    )
    volunteer_summary: dict[str, Any] = {"queried": False, "matches": []}
    if wants_volunteers or (skill and city):
        try:
            q_skill = skill or "Medical"
            q_city = city or "Ahmedabad"
            vm = match_volunteers(
                required_skill=q_skill,
                location=q_city,
                volunteers=volunteers_override,
                min_hours_needed=2,
                top_k=3,
            )
            # Only keep anonymized operational fields (no contact info)
            volunteer_summary = {
                "queried": True,
                "query": {"skill": q_skill, "city": q_city},
                "total_evaluated": vm["total_evaluated"],
                "matches": [
                    {
                        "volunteer_id": m["volunteer_id"],
                        "skill": m["skill"],
                        "location": m["location"],
                        "available_hours_per_day": m["available_hours_per_day"],
                        "transport": m["transport"],
                        "rating_reliability": m["rating_reliability"],
                        "match_score": m["match_score"],
                    }
                    for m in vm["matches"]
                ],
            }
            sources_used.append("volunteer_matching_engine")
        except Exception as exc:
            volunteer_summary = {"queried": False, "error": str(exc), "matches": []}

    # NGOs summary
    ngo_summary = _summarize_ngos(ngos_csv or (PROCESSED_DIR / "ngos_cleaned.csv"))
    if ngo_summary.get("available"):
        sources_used.append("ngos_cleaned.csv")

    return {
        "detected_city": city,
        "detected_skill": skill,
        "sources_used": sources_used,
        "reports": reports_summary,
        "resources": resource_summary,
        "volunteers": volunteer_summary,
        "ngos": ngo_summary,
    }
