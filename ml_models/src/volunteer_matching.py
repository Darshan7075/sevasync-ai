"""
Model 1: Smart Volunteer Matching & Ranking Engine (Transparent Algorithm).

NOTE: This is intentionally a transparent multi-factor recommendation engine,
NOT a supervised ML model, because the dataset has no historical assignment
outcome labels.

Uses ml_models/data/processed/volunteers_cleaned.csv with columns:
  volunteer_id, skill, preferred_task, location, available_time,
  available_hours_per_day, language, transport, task_history, rating_reliability
"""

from __future__ import annotations

import csv
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
ML_ROOT = SCRIPT_DIR.parent
DEFAULT_VOLUNTEERS_CSV = ML_ROOT / "data" / "processed" / "volunteers_cleaned.csv"

# Transparent scoring weights (sum = 100)
WEIGHTS = {
    "skill_match": 35.0,
    "preferred_task_match": 10.0,
    "location_match": 20.0,
    "availability_hours": 12.0,
    "transport": 8.0,
    "rating_reliability": 10.0,
    "task_history": 5.0,
}

# Map issue types to compatible volunteer skills
ISSUE_TO_SKILL_COMPATIBILITY = {
    "Medical": {"Medical", "Rescue"},
    "Food": {"Food", "Rescue"},
    "Water": {"Water", "Rescue"},
    "Shelter": {"Rescue", "Food"},
    "Education": {"Education"},
}


def load_volunteers(csv_path: Path | str = DEFAULT_VOLUNTEERS_CSV) -> list[dict[str, Any]]:
    path = Path(csv_path)
    if not path.exists():
        raise FileNotFoundError(f"Volunteers dataset not found: {path}")

    volunteers: list[dict[str, Any]] = []
    with path.open(newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            volunteers.append(
                {
                    "volunteer_id": int(row["volunteer_id"]),
                    "skill": row["skill"].strip(),
                    "preferred_task": row["preferred_task"].strip(),
                    "location": row["location"].strip(),
                    "available_time": row["available_time"].strip(),
                    "available_hours_per_day": int(float(row["available_hours_per_day"])),
                    "language": row["language"].strip(),
                    "transport": row["transport"].strip(),
                    "task_history": int(float(row["task_history"])),
                    "rating_reliability": float(row["rating_reliability"]),
                }
            )
    return volunteers


def _score_single_volunteer(
    volunteer: dict[str, Any],
    required_skill: str,
    location: str,
    min_hours_needed: int = 2,
    preferred_language: str | None = None,
    current_workload_tasks: int = 0,
) -> dict[str, Any]:
    req_skill_norm = required_skill.strip().title()
    loc_norm = location.strip().title()
    v_skill = str(volunteer.get("skill", "")).strip().title()
    v_pref = str(volunteer.get("preferred_task", "")).strip().title()
    v_loc = str(volunteer.get("location", "")).strip().title()
    v_hours = int(volunteer.get("available_hours_per_day", 0))
    v_transport = str(volunteer.get("transport", "None")).strip().title()
    v_rating = float(volunteer.get("rating_reliability", 0.0))
    v_tasks = int(volunteer.get("task_history", 0))
    v_lang = str(volunteer.get("language", "")).strip().title()

    reasons: list[str] = []
    warnings: list[str] = []
    missing_skills: list[str] = []
    score = 0.0

    # 1. Skill match
    compatible = ISSUE_TO_SKILL_COMPATIBILITY.get(req_skill_norm, {req_skill_norm})
    if v_skill == req_skill_norm:
        score += WEIGHTS["skill_match"]
        reasons.append(f"Exact skill match ({v_skill})")
    elif v_skill in compatible:
        score += WEIGHTS["skill_match"] * 0.65
        reasons.append(f"Compatible secondary skill ({v_skill} for {req_skill_norm})")
        missing_skills.append(req_skill_norm)
    else:
        missing_skills.append(req_skill_norm)
        warnings.append(f"Skill gap: has {v_skill}, task needs {req_skill_norm}")

    # 2. Preferred task match
    if v_pref == req_skill_norm:
        score += WEIGHTS["preferred_task_match"]
        reasons.append(f"Prefers {req_skill_norm} tasks")

    # 3. Location match
    if v_loc == loc_norm:
        score += WEIGHTS["location_match"]
        reasons.append(f"Located in target city ({v_loc})")
    else:
        warnings.append(f"Different city ({v_loc} vs {loc_norm})")

    # 4. Availability hours
    if v_hours <= 0:
        warnings.append("Unavailable (0 hrs/day)")
    elif v_hours >= min_hours_needed:
        bonus_ratio = min(1.0, v_hours / 8.0)
        score += WEIGHTS["availability_hours"] * (0.6 + 0.4 * bonus_ratio)
        reasons.append(f"Available {v_hours} hrs/day (meets {min_hours_needed}h min)")
    else:
        score += WEIGHTS["availability_hours"] * 0.25
        warnings.append(
            f"Availability conflict: {v_hours} hrs/day < {min_hours_needed} hrs required"
        )

    # 5. Transport
    if v_transport == "Car":
        score += WEIGHTS["transport"]
        reasons.append("Has Car transport")
    elif v_transport == "Bike":
        score += WEIGHTS["transport"] * 0.65
        reasons.append("Has Bike transport")
    else:
        warnings.append("No personal transport")

    # 6. Reliability rating (assume 0-5 scale)
    rating_ratio = max(0.0, min(1.0, v_rating / 5.0))
    score += WEIGHTS["rating_reliability"] * rating_ratio
    if v_rating >= 4.2:
        reasons.append(f"High reliability rating ({v_rating:.2f}/5)")

    # 7. Experience (task_history capped at 50)
    exp_ratio = max(0.0, min(1.0, v_tasks / 50.0))
    score += WEIGHTS["task_history"] * exp_ratio
    if v_tasks >= 30:
        reasons.append(f"Experienced ({v_tasks} past tasks)")

    # Optional soft bonus for language match
    if preferred_language and v_lang == preferred_language.strip().title():
        score = min(100.0, score + 3.0)
        reasons.append(f"Speaks preferred language ({v_lang})")

    # Workload penalty if caller supplies active task count
    if current_workload_tasks > 0:
        penalty = min(20.0, current_workload_tasks * 5.0)
        score = max(0.0, score - penalty)
        warnings.append(f"Active workload penalty (-{penalty:.0f} for {current_workload_tasks} active tasks)")

    return {
        "volunteer_id": volunteer["volunteer_id"],
        "skill": v_skill,
        "preferred_task": v_pref,
        "location": v_loc,
        "available_hours_per_day": v_hours,
        "transport": v_transport,
        "language": v_lang,
        "task_history": v_tasks,
        "rating_reliability": v_rating,
        "match_score": round(score, 2),
        "reasons": reasons,
        "missing_skills": missing_skills,
        "conflicts_or_warnings": warnings,
    }


def match_volunteers(
    required_skill: str,
    location: str,
    volunteers: list[dict[str, Any]] | None = None,
    min_hours_needed: int = 2,
    top_k: int = 5,
    preferred_language: str | None = None,
    exclude_unavailable: bool = True,
    workload_map: dict[int, int] | None = None,
) -> dict[str, Any]:
    """Rank volunteers for a specific need and return explainable recommendations."""
    if not required_skill or not required_skill.strip():
        raise ValueError("required_skill must be a non-empty string.")
    if not location or not location.strip():
        raise ValueError("location must be a non-empty string.")
    if min_hours_needed < 0:
        raise ValueError("min_hours_needed cannot be negative.")
    if top_k <= 0:
        raise ValueError("top_k must be greater than 0.")

    pool = volunteers if volunteers is not None else load_volunteers()
    if not pool:
        return {
            "algorithm": "weighted_transparent_ranking_v1",
            "model_type": "rule_based_recommendation",
            "query": {
                "required_skill": required_skill,
                "location": location,
                "min_hours_needed": min_hours_needed,
            },
            "total_evaluated": 0,
            "matches": [],
            "note": "No volunteers available in the dataset.",
        }

    workload = workload_map or {}
    candidates: list[dict[str, Any]] = []

    for v in pool:
        hours = int(v.get("available_hours_per_day", 0))
        if exclude_unavailable and hours <= 0:
            continue
        vid = int(v.get("volunteer_id", -1))
        scored = _score_single_volunteer(
            volunteer=v,
            required_skill=required_skill,
            location=location,
            min_hours_needed=min_hours_needed,
            preferred_language=preferred_language,
            current_workload_tasks=int(workload.get(vid, 0)),
        )
        candidates.append(scored)

    candidates.sort(
        key=lambda x: (x["match_score"], x["rating_reliability"], x["task_history"]),
        reverse=True,
    )

    return {
        "algorithm": "weighted_transparent_ranking_v1",
        "model_type": "rule_based_recommendation",
        "weights": WEIGHTS,
        "query": {
            "required_skill": required_skill.strip().title(),
            "location": location.strip().title(),
            "min_hours_needed": min_hours_needed,
            "preferred_language": preferred_language,
            "top_k": top_k,
        },
        "total_evaluated": len(candidates),
        "matches": candidates[:top_k],
    }


if __name__ == "__main__":
    print("\n===== MODEL 1: SMART VOLUNTEER MATCHING (TEST RUN) =====\n")
    examples = [
        {"required_skill": "Medical", "location": "Ahmedabad", "min_hours_needed": 4, "top_k": 3},
        {"required_skill": "Water", "location": "Surat", "min_hours_needed": 3, "top_k": 3},
    ]
    for ex in examples:
        res = match_volunteers(**ex)
        print(f"Query: {ex['required_skill']} in {ex['location']} (min {ex['min_hours_needed']} hrs/day)")
        print(f"Evaluated: {res['total_evaluated']} volunteers")
        for i, m in enumerate(res["matches"], 1):
            print(
                f"  #{i} Volunteer {m['volunteer_id']} | score={m['match_score']}/100 | "
                f"skill={m['skill']} | city={m['location']} | hrs={m['available_hours_per_day']} | "
                f"transport={m['transport']} | rating={m['rating_reliability']}"
            )
            print(f"     Reasons: {', '.join(m['reasons'])}")
            if m["conflicts_or_warnings"]:
                print(f"     Warnings: {', '.join(m['conflicts_or_warnings'])}")
        print()
