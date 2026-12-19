import math
import random
import os
import joblib
import numpy as np
from typing import List, Dict, Optional


# Skill to issue type mapping
SKILL_ISSUE_MAP = {
    "medical": ["health", "sanitation"],
    "teaching": ["education"],
    "logistics": ["transport", "food", "water", "clothing"],
    "construction": ["shelter", "sanitation", "electricity"],
    "counseling": ["safety", "education"],
    "cooking": ["food"],
    "driving": ["transport", "logistics"],
    "engineering": ["water", "electricity", "sanitation"],
    "social_work": ["safety", "education", "health"],
    "first_aid": ["health", "safety"],
    "communication": ["other"],
    "general": ["water", "food", "health", "education", "shelter", "sanitation", "electricity", "transport", "clothing", "safety", "other"],
}

# Load ML Models for matching
try:
    vol_vectorizer = joblib.load("models/volunteer_vectorizer.pkl")
    vol_knn = joblib.load("models/volunteer_knn.pkl")
    print("Volunteer ML Models Loaded")
except:
    vol_vectorizer = None
    vol_knn = None

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate distance between two points on Earth using the Haversine formula.
    Returns distance in kilometers.
    """
    R = 6371  # Earth's radius in km

    lat1, lon1, lat2, lon2 = map(math.radians, [lat1, lon1, lat2, lon2])

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = math.sin(dlat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
    c = 2 * math.asin(math.sqrt(a))

    return R * c


def compute_skill_match(volunteer_skills: str, issue_type: str) -> float:
    """
    Compute skill match score (0-1) between a volunteer's skills and an issue type.
    """
    skills = [s.strip().lower() for s in volunteer_skills.split(",")]
    max_score = 0.0

    for skill in skills:
        matched_issues = SKILL_ISSUE_MAP.get(skill, [])
        if issue_type in matched_issues:
            # Direct match
            max_score = max(max_score, 1.0)
        elif skill == "general":
            max_score = max(max_score, 0.5)

    return max_score


def compute_location_score(
    vol_lat: Optional[float], vol_lon: Optional[float],
    rep_lat: Optional[float], rep_lon: Optional[float]
) -> float:
    """
    Compute location proximity score (0-1).
    Closer = higher score.
    """
    if None in (vol_lat, vol_lon, rep_lat, rep_lon):
        return 0.5  # Unknown location, neutral score

    distance = haversine_distance(vol_lat, vol_lon, rep_lat, rep_lon)

    # Score based on distance (within 5km = 1.0, 50km = 0.5, 100km+ = 0.1)
    if distance <= 5:
        return 1.0
    elif distance <= 20:
        return 0.8
    elif distance <= 50:
        return 0.5
    elif distance <= 100:
        return 0.3
    else:
        return 0.1


def compute_availability_score(availability: str) -> float:
    """Compute availability score."""
    availability = availability.lower().strip()
    if availability == "available":
        return 1.0
    elif availability == "busy":
        return 0.3
    else:
        return 0.0



def compute_match_score(
    volunteer: Dict,
    report: Dict,
) -> Dict:
    """
    Compute overall match score (0-100) and reasons.
    
    Weights:
    - Skill match: 40%
    - Location proximity: 25%
    - Availability: 15%
    - Reliability & Rating: 10%
    - ML / Bonus: 10%
    """
    reasons = []
    
    # 1. Skill Match (40)
    skill_val = volunteer.get("skill") or volunteer.get("skills", "general")
    skill_score = compute_skill_match(skill_val, report.get("issue_type", "other"))
    if skill_score > 0.8:
        reasons.append("Expert skill match")
    elif skill_score > 0.4:
        reasons.append("General skill capability")

    # 2. Location (25)
    location_score = compute_location_score(
        volunteer.get("latitude"), volunteer.get("longitude"),
        report.get("latitude"), report.get("longitude")
    )
    if location_score > 0.9:
        reasons.append("Ultra-proximate (<5km)")
    elif location_score > 0.5:
        reasons.append("Nearby area")

    # 3. Availability (15)
    availability_score = compute_availability_score(volunteer.get("availability", "available"))
    if availability_score > 0.8:
        reasons.append("Available now")

    # 4. Reliability & Rating (10)
    rating = volunteer.get("rating", 5.0)
    tasks = volunteer.get("completed_tasks", 0)
    reliability_score = (rating / 5.0) * 0.7 + (min(tasks, 10) / 10.0) * 0.3
    if rating >= 4.5:
        reasons.append("High reliability rating")

    # 5. ML Similarity Score (10)
    ml_score = 0.5
    if vol_vectorizer and vol_knn:
        try:
            desc = report.get("description", "")
            vec = vol_vectorizer.transform([desc])
            # For simplicity, we check if this volunteer sits in the top KNN of the description
            # In a real KNN implementation, we'd compare the vol's specific vector.
            # Here we just use a heuristic: if skills overlap in ML space
            vol_combined = (volunteer.get("skill", "")).lower()
            if any(word in desc.lower() for word in vol_combined.split(",")):
                ml_score = 1.0
                reasons.append("ML-Optimized Match")
        except: pass

    total = (skill_score * 40) + (location_score * 25) + (availability_score * 15) + (reliability_score * 10) + (ml_score * 10)
    
    return {
        "score": round(total, 2),
        "reasons": reasons[:4] # Top 4 reasons
    }


def find_best_matches(
    report: Dict,
    volunteers: List[Dict],
    top_n: int = 5,
) -> List[Dict]:
    """
    Find the best matching volunteers for a given report.
    Returns top N matches sorted by match score.
    """
    matches = []

    for vol in volunteers:
        # Check if volunteer is busy or unavailable
        if str(vol.get("status", "")).lower() == "busy":
            continue
            
        res = compute_match_score(vol, report)
        matches.append({
            "volunteer": vol,
            "match_score": res["score"],
            "match_reason": ", ".join(res["reasons"])
        })

    matches.sort(key=lambda x: x["match_score"], reverse=True)
    return matches[:top_n]


def auto_assign(
    reports: List[Dict],
    volunteers: List[Dict],
) -> List[Dict]:
    """
    Automatically assign volunteers to high-priority reports.
    """
    assignments = []
    assigned_volunteers = set()

    # Sort reports by priority score (highest first)
    sorted_reports = sorted(reports, key=lambda r: r.get("priority_score", 0), reverse=True)

    for report in sorted_reports:
        if str(report.get("status", "")).lower() in ("assigned", "in-progress", "completed", "resolved"):
            continue

        available_vols = [
            v for v in volunteers
            if v["id"] not in assigned_volunteers
            and str(v.get("status", "")).lower() == "available"
        ]

        if not available_vols:
            break

        matches = find_best_matches(report, available_vols, top_n=1)

        if matches and matches[0]["match_score"] >= 60: # Higher threshold for auto-assignment
            best = matches[0]
            assignment = {
                "report_id": report["id"],
                "volunteer_id": best["volunteer"]["id"],
                "match_score": best["match_score"],
                "match_reason": best["match_reason"] + " (Auto-assigned)"
            }
            assignments.append(assignment)
            assigned_volunteers.add(best["volunteer"]["id"])

    return assignments

