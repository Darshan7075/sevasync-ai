"""
Priority Scoring Engine for SevaSync AI.
Computes a priority score (0-100) for each report based on
urgency, people affected, time sensitivity, and issue type.
"""

from datetime import datetime


# Issue severity weights (higher = more critical)
ISSUE_SEVERITY = {
    "health": 0.95,
    "water": 0.90,
    "food": 0.88,
    "safety": 0.85,
    "shelter": 0.80,
    "sanitation": 0.75,
    "electricity": 0.60,
    "education": 0.55,
    "transport": 0.50,
    "clothing": 0.45,
    "other": 0.40,
}

# Urgency multipliers
URGENCY_MULTIPLIER = {
    "High": 1.0,
    "Medium": 0.65,
    "Low": 0.35,
}


def compute_priority_score(
    urgency_level: str,
    people_affected: int,
    issue_type: str,
    date_reported: datetime = None,
) -> float:
    """
    Compute a priority score from 0 to 100.
    
    Formula:
        score = (urgency_weight * 35) + (people_weight * 25) + 
                (severity_weight * 25) + (time_weight * 15)
    
    Args:
        urgency_level: Low, Medium, or High
        people_affected: Number of people affected
        issue_type: Category of the issue
        date_reported: When the issue was reported
    
    Returns:
        Float priority score between 0 and 100
    """
    # 1. Urgency component (35% weight)
    urgency_weight = URGENCY_MULTIPLIER.get(urgency_level, 0.5)
    urgency_score = urgency_weight * 35

    # 2. People affected component (25% weight)
    # Scale: 0-10 (low), 10-50 (medium), 50-200 (high), 200+ (critical)
    if people_affected >= 200:
        people_score = 25
    elif people_affected >= 50:
        people_score = 18 + (people_affected - 50) / 150 * 7
    elif people_affected >= 10:
        people_score = 10 + (people_affected - 10) / 40 * 8
    else:
        people_score = people_affected / 10 * 10

    # 3. Issue severity component (25% weight)
    severity = ISSUE_SEVERITY.get(issue_type, 0.4)
    severity_score = severity * 25

    # 4. Time sensitivity component (15% weight) — older = higher priority
    if date_reported:
        now = datetime.utcnow()
        if isinstance(date_reported, str):
            try:
                date_reported = datetime.fromisoformat(date_reported)
            except ValueError:
                date_reported = now
        days_old = (now - date_reported).days
        if days_old >= 7:
            time_score = 15
        elif days_old >= 3:
            time_score = 10
        elif days_old >= 1:
            time_score = 7
        else:
            time_score = 3
    else:
        time_score = 5

    total = urgency_score + people_score + severity_score + time_score
    return round(min(total, 100), 2)


def classify_priority(score: float) -> str:
    """Classify a priority score into a human-readable label."""
    if score >= 75:
        return "Critical"
    elif score >= 55:
        return "High"
    elif score >= 35:
        return "Medium"
    else:
        return "Low"


def rank_reports(reports: list) -> list:
    """
    Rank a list of reports by priority score (descending).
    Each report should be a dict with the required fields.
    """
    for report in reports:
        report["priority_score"] = compute_priority_score(
            urgency_level=report.get("urgency", "Medium"),
            people_affected=report.get("people_affected", 0),
            issue_type=report.get("issue_type", "other"),
            date_reported=report.get("date_reported"),
        )
        report["priority_label"] = classify_priority(report["priority_score"])

    return sorted(reports, key=lambda x: x["priority_score"], reverse=True)
