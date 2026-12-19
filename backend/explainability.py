"""
Explainable AI Module for SevaSync AI.
Generates human-readable explanations for AI decisions.
"""


def explain_priority(
    urgency_level: str,
    people_affected: int,
    issue_type: str,
    priority_score: float,
    duplicate_count: int = 0,
    nearby_volunteers: int = 0,
) -> str:
    """
    Generate a human-readable explanation for why a report received its priority score.
    """
    reasons = []

    # Urgency factor
    if urgency_level == "High":
        reasons.append("⚠️ Marked as HIGH urgency by the reporter")
    elif urgency_level == "Medium":
        reasons.append("📋 Moderate urgency level reported")
    else:
        reasons.append("✅ Low urgency level — not time-critical")

    # People affected factor
    if people_affected >= 200:
        reasons.append(f"🚨 Large-scale impact: {people_affected} people affected")
    elif people_affected >= 50:
        reasons.append(f"👥 Significant number of people affected ({people_affected})")
    elif people_affected >= 10:
        reasons.append(f"👤 Moderate number of people affected ({people_affected})")
    else:
        reasons.append(f"Individual/small group impact ({people_affected} people)")

    # Issue type factor
    critical_issues = {"health", "water", "food", "safety"}
    if issue_type in critical_issues:
        reasons.append(f"🏥 Critical issue category: {issue_type.title()}")
    else:
        reasons.append(f"📌 Issue category: {issue_type.title()}")

    # Duplicate factor
    if duplicate_count >= 3:
        reasons.append(f"🔄 Reported {duplicate_count + 1} times — indicates persistent/widespread issue")
    elif duplicate_count >= 1:
        reasons.append(f"🔄 Duplicate reports detected ({duplicate_count + 1} total)")

    # Volunteer coverage
    if nearby_volunteers == 0:
        reasons.append("❌ No nearby volunteers available — coverage gap")
    elif nearby_volunteers <= 2:
        reasons.append(f"⚡ Limited volunteer coverage ({nearby_volunteers} nearby)")

    # Score classification
    if priority_score >= 75:
        conclusion = f"📊 Priority Score: {priority_score}/100 → CRITICAL — Immediate action required"
    elif priority_score >= 55:
        conclusion = f"📊 Priority Score: {priority_score}/100 → HIGH — Urgent attention needed"
    elif priority_score >= 35:
        conclusion = f"📊 Priority Score: {priority_score}/100 → MEDIUM — Scheduled response"
    else:
        conclusion = f"📊 Priority Score: {priority_score}/100 → LOW — Monitor and plan"

    reasons.append(conclusion)
    return " | ".join(reasons)


def explain_match(
    volunteer_name: str,
    skill_match: float,
    location_km: float,
    availability: str,
    match_score: float,
) -> str:
    """
    Explain why a particular volunteer was matched to a task.
    """
    parts = [f"Volunteer: {volunteer_name}"]

    if skill_match >= 0.8:
        parts.append("✅ Strong skill match for this issue type")
    elif skill_match >= 0.5:
        parts.append("📋 Moderate skill relevance")
    else:
        parts.append("⚠️ Limited skill match — general volunteer")

    if location_km is not None:
        if location_km <= 5:
            parts.append(f"📍 Very close ({location_km:.1f} km away)")
        elif location_km <= 20:
            parts.append(f"📍 Nearby ({location_km:.1f} km away)")
        else:
            parts.append(f"📍 {location_km:.1f} km away")
    else:
        parts.append("📍 Location unknown")

    parts.append(f"Status: {availability.title()}")
    parts.append(f"Match Score: {match_score}/100")

    return " | ".join(parts)


def explain_resource_recommendation(issue_type: str, people_affected: int, urgency_level: str) -> str:
    """
    Explain why certain resources were recommended.
    """
    return (
        f"Resources recommended based on: {issue_type.title()} issue affecting "
        f"{people_affected} people at {urgency_level} urgency. Quantities scaled "
        f"to population with {'1.3x' if urgency_level == 'High' else '1.0x' if urgency_level == 'Medium' else '0.8x'} "
        f"urgency multiplier."
    )
