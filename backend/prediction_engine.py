"""
Predictive Intelligence Engine for SevaSync AI.
Uses historical data patterns to predict future demand zones,
volunteer shortages, and recurring problem areas.
"""

from datetime import datetime, timedelta
from collections import Counter, defaultdict
import math
import json


def predict_demand_zones(reports: list) -> list:
    """
    Analyze report patterns to predict future high-demand zones.
    Uses frequency analysis and recency weighting.
    """
    area_stats = defaultdict(lambda: {
        "count": 0,
        "total_priority": 0,
        "total_affected": 0,
        "issue_types": [],
        "recent_count": 0,
    })

    now = datetime.utcnow()

    for r in reports:
        area = r.get("area", "Unknown")
        stats = area_stats[area]
        stats["count"] += 1
        stats["total_priority"] += r.get("priority_score", 0)
        stats["total_affected"] += r.get("people_affected", 0)
        stats["issue_types"].append(r.get("issue_type", "other"))

        # Check if report is from last 7 days
        date_str = r.get("date_reported")
        if date_str:
            try:
                if isinstance(date_str, str):
                    dt = datetime.fromisoformat(date_str.replace("Z", "+00:00"))
                else:
                    dt = date_str
                if (now - dt.replace(tzinfo=None)).days <= 7:
                    stats["recent_count"] += 1
            except (ValueError, TypeError):
                pass

    predictions = []
    for area, stats in area_stats.items():
        # Demand score combines frequency, recency, and severity
        demand_score = (
            stats["count"] * 10 +
            stats["recent_count"] * 20 +
            stats["total_priority"] / max(stats["count"], 1) * 2 +
            min(stats["total_affected"] / 10, 50)
        )

        # Most common issue type
        type_counter = Counter(stats["issue_types"])
        dominant_issue = type_counter.most_common(1)[0][0] if type_counter else "other"

        # Trend: increasing if recent reports are proportionally high
        trend = "increasing" if stats["recent_count"] > stats["count"] * 0.4 else "stable" if stats["recent_count"] > stats["count"] * 0.2 else "decreasing"

        predictions.append({
            "area": area,
            "demand_score": round(min(demand_score, 100), 1),
            "total_reports": stats["count"],
            "recent_reports": stats["recent_count"],
            "avg_priority": round(stats["total_priority"] / max(stats["count"], 1), 1),
            "total_affected": stats["total_affected"],
            "dominant_issue": dominant_issue,
            "trend": trend,
            "risk_level": "Critical" if demand_score >= 70 else "High" if demand_score >= 45 else "Medium" if demand_score >= 25 else "Low",
        })

    predictions.sort(key=lambda x: x["demand_score"], reverse=True)
    return predictions


def predict_volunteer_shortage(reports: list, volunteers: list) -> dict:
    """
    Predict areas/skill categories with potential volunteer shortages.
    """
    # Count demand by issue type
    issue_demand = Counter()
    for r in reports:
        if r.get("status") in ("pending", "assigned"):
            issue_demand[r.get("issue_type", "other")] += 1

    # Count volunteer supply by skill
    from matching_engine import SKILL_ISSUE_MAP
    issue_supply = Counter()
    for v in volunteers:
        if v.get("availability") == "available":
            skills = [s.strip().lower() for s in v.get("skills", "").split(",")]
            for skill in skills:
                for issue in SKILL_ISSUE_MAP.get(skill, []):
                    issue_supply[issue] += 1

    shortages = []
    for issue_type, demand in issue_demand.items():
        supply = issue_supply.get(issue_type, 0)
        gap = demand - supply
        shortages.append({
            "issue_type": issue_type,
            "demand": demand,
            "supply": supply,
            "gap": gap,
            "shortage_level": "Critical" if gap >= 3 else "Moderate" if gap >= 1 else "Adequate",
        })

    shortages.sort(key=lambda x: x["gap"], reverse=True)

    total_demand = sum(d["demand"] for d in shortages)
    total_supply = len([v for v in volunteers if v.get("availability") == "available"])

    return {
        "total_demand": total_demand,
        "total_supply": total_supply,
        "overall_status": "Shortage" if total_demand > total_supply else "Adequate",
        "by_category": shortages,
    }


def detect_recurring_issues(reports: list) -> list:
    """
    Identify recurring problems in specific areas.
    """
    area_issue_map = defaultdict(lambda: defaultdict(list))
    
    for r in reports:
        area = r.get("area", "Unknown")
        issue = r.get("issue_type", "other")
        area_issue_map[area][issue].append({
            "id": r.get("id"),
            "date": r.get("date_reported"),
            "priority": r.get("priority_score", 0),
        })

    recurring = []
    for area, issues in area_issue_map.items():
        for issue_type, instances in issues.items():
            if len(instances) >= 2:
                avg_priority = sum(i["priority"] for i in instances) / len(instances)
                recurring.append({
                    "area": area,
                    "issue_type": issue_type,
                    "occurrence_count": len(instances),
                    "avg_priority": round(avg_priority, 1),
                    "severity": "Critical" if len(instances) >= 4 and avg_priority >= 60 else "High" if len(instances) >= 3 else "Moderate",
                    "recommendation": f"Consider establishing a permanent {issue_type} solution in {area}. This issue has been reported {len(instances)} times."
                })

    recurring.sort(key=lambda x: (x["occurrence_count"], x["avg_priority"]), reverse=True)
    return recurring
