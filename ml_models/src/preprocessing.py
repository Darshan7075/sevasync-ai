"""
Stage 1: Dataset Validation and Preprocessing for SevaSync AI.

This script uses ONLY the Python standard library so it can run immediately
in any Python 3 environment (before or after installing scikit-learn/pandas).

What it does:
1. Audits all 4 raw CSV datasets in sevasync-dashboard/public/:
   - community_reports_1000.csv
   - volunteers_1000.csv
   - resources_500.csv
   - ngos_300.csv
2. Verifies missing values, exact duplicates, distributions, and label quality.
3. Explicitly flags unreliable labels (original_issue_type vs description mismatches
   and random-like original_urgency_score with near-zero correlation to impact).
4. Produces cleaned, analysis-ready CSVs in ml_models/data/processed/ with
   clearly documented, rule-backed urgency targets (marked as synthetic/rule-based).
5. Produces a city x category supply-vs-demand summary table for resource allocation.
6. Writes a complete JSON audit report to ml_models/reports/stage1_validation_report.json.
"""

from __future__ import annotations

import collections
import csv
import datetime
import json
import math
import os
import re
import statistics
from pathlib import Path

# Resolve paths relative to this file: ml_models/src/preprocessing.py
SCRIPT_DIR = Path(__file__).resolve().parent
ML_ROOT = SCRIPT_DIR.parent
PROJECT_ROOT = ML_ROOT.parent
RAW_DATA_DIR = PROJECT_ROOT / "sevasync-dashboard" / "public"
PROCESSED_DIR = ML_ROOT / "data" / "processed"
REPORTS_DIR = ML_ROOT / "reports"

KNOWN_ISSUES = ("Food", "Medical", "Shelter", "Water", "Education")

ISSUE_SEVERITY_WEIGHT = {
    "Medical": 3.0,
    "Water": 2.4,
    "Food": 2.0,
    "Shelter": 2.0,
    "Education": 0.8,
}

VULNERABLE_GROUP_WEIGHT = {
    "Children": 1.6,
    "Elderly": 1.6,
    "Disabled": 1.8,
    "Women": 1.3,
    "None": 0.0,
}

RESOURCE_TO_CATEGORY = {
    "Food Packets": "Food",
    "Medical Kits": "Medical",
    "Shelter Kits": "Shelter",
    "Water Bottles": "Water",
    "Education Kits": "Education",
}


def load_csv(path: Path) -> tuple[list[str], list[dict[str, str]]]:
    with path.open(newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        rows = list(reader)
        return list(reader.fieldnames or []), rows


def save_csv(path: Path, fieldnames: list[str], rows: list[dict]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)


def pearson_r(xs: list[float], ys: list[float]) -> float | None:
    if len(xs) < 2 or len(xs) != len(ys):
        return None
    mx = statistics.mean(xs)
    my = statistics.mean(ys)
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    den_x = sum((x - mx) ** 2 for x in xs)
    den_y = sum((y - my) ** 2 for y in ys)
    if den_x == 0 or den_y == 0:
        return None
    return round(num / math.sqrt(den_x * den_y), 4)


def audit_basic(name: str, cols: list[str], rows: list[dict[str, str]]) -> dict:
    missing = {
        c: sum(1 for r in rows if r.get(c) is None or str(r.get(c, "")).strip() == "")
        for c in cols
    }
    seen = set()
    duplicates = 0
    for r in rows:
        key = tuple(str(r.get(c, "")).strip() for c in cols)
        if key in seen:
            duplicates += 1
        seen.add(key)

    return {
        "file": name,
        "row_count": len(rows),
        "column_count": len(cols),
        "columns": cols,
        "missing_values": {k: v for k, v in missing.items() if v > 0},
        "total_missing_cells": sum(missing.values()),
        "exact_duplicates": duplicates,
    }


def extract_issue_from_description(description: str) -> str | None:
    desc_lower = description.lower()
    for issue in KNOWN_ISSUES:
        if issue.lower() in desc_lower:
            return issue
    return None


def compute_validated_urgency(
    issue_type: str,
    people_affected: int,
    vulnerable_group: str,
    has_attachment: bool,
) -> tuple[int, str]:
    """
    Transparent, defensible rule-based urgency score (1-10) for Stage 1.
    Used ONLY because the raw CSV urgency_score is uniformly random (r=0.0515).
    """
    impact_score = min(4.0, (people_affected / 100.0) * 4.0)
    severity_score = ISSUE_SEVERITY_WEIGHT.get(issue_type, 1.5)
    vuln_score = VULNERABLE_GROUP_WEIGHT.get(vulnerable_group, 0.0)
    evidence_score = 0.5 if has_attachment else 0.0

    raw = 1.0 + impact_score + severity_score + vuln_score + evidence_score
    score = int(round(max(1.0, min(10.0, raw))))

    if score >= 8:
        level = "Critical"
    elif score >= 6:
        level = "High"
    elif score >= 4:
        level = "Medium"
    else:
        level = "Low"

    return score, level


def process_community_reports() -> tuple[dict, list[dict]]:
    cols, rows = load_csv(RAW_DATA_DIR / "community_reports_1000.csv")
    audit = audit_basic("community_reports_1000.csv", cols, rows)

    cleaned: list[dict] = []
    people_vals: list[float] = []
    orig_urg_vals: list[float] = []
    val_urg_vals: list[float] = []
    mismatch_count = 0
    unique_descriptions = set()

    for r in rows:
        report_id = int(r["report_id"].strip())
        source_type = r["source_type"].strip()
        area_name = r["area_name"].strip()
        latitude = float(r["latitude"].strip())
        longitude = float(r["longitude"].strip())
        original_issue = r["issue_type"].strip()
        description = r["description"].strip()
        people = int(float(r["people_affected"].strip()))
        vulnerable_group = r["vulnerable_group"].strip()
        timestamp = r["timestamp"].strip()
        attachment = r["attachment"].strip()
        original_urgency = int(float(r["urgency_score"].strip()))

        unique_descriptions.add(description)
        desc_issue = extract_issue_from_description(description)
        mismatch = desc_issue is not None and desc_issue.lower() != original_issue.lower()
        if mismatch:
            mismatch_count += 1

        # Prefer the description's stated issue only for the validated copy
        # while keeping original_issue_type intact for full transparency.
        validated_issue = desc_issue if desc_issue else original_issue
        has_attachment = attachment.lower() != "none"

        val_score, val_level = compute_validated_urgency(
            issue_type=validated_issue,
            people_affected=people,
            vulnerable_group=vulnerable_group,
            has_attachment=has_attachment,
        )

        people_vals.append(float(people))
        orig_urg_vals.append(float(original_urgency))
        val_urg_vals.append(float(val_score))

        cleaned.append(
            {
                "report_id": report_id,
                "source_type": source_type,
                "area_name": area_name,
                "latitude": round(latitude, 6),
                "longitude": round(longitude, 6),
                "original_issue_type": original_issue,
                "description_issue_type": desc_issue or "Unknown",
                "issue_description_mismatch": mismatch,
                "validated_issue_type": validated_issue,
                "description": description,
                "people_affected": people,
                "vulnerable_group": vulnerable_group,
                "has_attachment": has_attachment,
                "attachment": attachment,
                "timestamp": timestamp,
                "original_urgency_score": original_urgency,
                "validated_urgency_score": val_score,
                "validated_urgency_level": val_level,
                "urgency_label_source": "rule_based_validated_target",
            }
        )

    audit["unique_descriptions"] = len(unique_descriptions)
    audit["issue_description_match_count"] = len(rows) - mismatch_count
    audit["issue_description_mismatch_count"] = mismatch_count
    audit["issue_description_match_rate"] = round(
        (len(rows) - mismatch_count) / max(len(rows), 1), 4
    )
    audit["original_issue_distribution"] = dict(
        collections.Counter(r["original_issue_type"] for r in cleaned).most_common()
    )
    audit["original_urgency_distribution"] = dict(
        sorted(collections.Counter(r["original_urgency_score"] for r in cleaned).items())
    )
    audit["validated_urgency_distribution"] = dict(
        collections.Counter(r["validated_urgency_level"] for r in cleaned).most_common()
    )
    audit["people_vs_original_urgency_r"] = pearson_r(people_vals, orig_urg_vals)
    audit["people_vs_validated_urgency_r"] = pearson_r(people_vals, val_urg_vals)
    audit["reliability_verdict"] = (
        "Original labels are unreliable (80% issue/description mismatch, "
        "r=0.0515 urgency correlation, only 25 unique templated descriptions). "
        "Cleaned dataset preserves originals and adds clearly tagged rule-based targets."
    )

    out_cols = list(cleaned[0].keys())
    save_csv(PROCESSED_DIR / "community_reports_cleaned.csv", out_cols, cleaned)
    return audit, cleaned


def process_volunteers() -> dict:
    cols, rows = load_csv(RAW_DATA_DIR / "volunteers_1000.csv")
    audit = audit_basic("volunteers_1000.csv", cols, rows)

    cleaned: list[dict] = []
    for r in rows:
        match = re.search(r"\d+", r["available_time"])
        hours = int(match.group(0)) if match else 0
        cleaned.append(
            {
                "volunteer_id": int(r["volunteer_id"].strip()),
                "skill": r["skill"].strip(),
                "preferred_task": r["preferred_task"].strip(),
                "location": r["location"].strip(),
                "available_time": r["available_time"].strip(),
                "available_hours_per_day": hours,
                "language": r["language"].strip(),
                "transport": r["transport"].strip(),
                "task_history": int(float(r["task_history"].strip())),
                "rating_reliability": round(float(r["rating_reliability"].strip()), 2),
            }
        )

    audit["skill_distribution"] = dict(
        collections.Counter(r["skill"] for r in cleaned).most_common()
    )
    audit["location_distribution"] = dict(
        collections.Counter(r["location"] for r in cleaned).most_common()
    )
    audit["avg_rating_reliability"] = round(
        statistics.mean(r["rating_reliability"] for r in cleaned), 3
    )
    audit["avg_task_history"] = round(
        statistics.mean(r["task_history"] for r in cleaned), 2
    )
    audit["suitability"] = (
        "Suitable for transparent multi-factor volunteer matching & ranking algorithm."
    )

    save_csv(PROCESSED_DIR / "volunteers_cleaned.csv", list(cleaned[0].keys()), cleaned)
    return audit


def process_resources() -> tuple[dict, list[dict]]:
    cols, rows = load_csv(RAW_DATA_DIR / "resources_500.csv")
    audit = audit_basic("resources_500.csv", cols, rows)

    cleaned: list[dict] = []
    for r in rows:
        res_type = r["type"].strip()
        qty = int(float(r["quantity"].strip()))
        cleaned.append(
            {
                "resource_id": int(r["resource_id"].strip()),
                "type": res_type,
                "issue_category": RESOURCE_TO_CATEGORY.get(res_type, "Other"),
                "quantity": qty,
                "location": r["location"].strip(),
                "expiry_availability": r["expiry_availability"].strip(),
            }
        )

    audit["type_distribution"] = dict(
        collections.Counter(r["type"] for r in cleaned).most_common()
    )
    audit["location_distribution"] = dict(
        collections.Counter(r["location"] for r in cleaned).most_common()
    )
    audit["quantity_stats"] = {
        "min": min(r["quantity"] for r in cleaned),
        "max": max(r["quantity"] for r in cleaned),
        "mean": round(statistics.mean(r["quantity"] for r in cleaned), 2),
        "total_units": sum(r["quantity"] for r in cleaned),
    }
    audit["suitability"] = (
        "No historical demand/consumption logs exist. Suitable for city x category "
        "supply-vs-demand balance, shortage alerts, and allocation recommendations "
        "(not validated time-series forecasting)."
    )

    save_csv(PROCESSED_DIR / "resources_cleaned.csv", list(cleaned[0].keys()), cleaned)
    return audit, cleaned


def process_ngos() -> dict:
    cols, rows = load_csv(RAW_DATA_DIR / "ngos_300.csv")
    audit = audit_basic("ngos_300.csv", cols, rows)

    cleaned: list[dict] = []
    for r in rows:
        rt_match = re.search(r"\d+", r["responseTime"])
        rt_minutes = int(rt_match.group(0)) if rt_match else None
        cleaned.append(
            {
                "name": r["name"].strip(),
                "mission": r["mission"].strip(),
                "sector": r["sector"].strip(),
                "coverage": r["coverage"].strip(),
                "rating": round(float(r["rating"].strip()), 2),
                "active_missions": int(float(r["activeMissions"].strip())),
                "response_time_raw": r["responseTime"].strip(),
                "response_time_minutes": rt_minutes if rt_minutes is not None else -1,
                "members": int(float(r["members"].strip())),
                "contact": r["contact"].strip(),
            }
        )

    audit["note"] = (
        "Filename suggests 300 NGOs, but file actually contains only 30 records. "
        "Coverage cities only partially overlap with the 5 Gujarat cities in reports/volunteers/resources."
    )
    audit["coverage_distribution"] = dict(
        collections.Counter(r["coverage"] for r in cleaned).most_common()
    )

    save_csv(PROCESSED_DIR / "ngos_cleaned.csv", list(cleaned[0].keys()), cleaned)
    return audit


def build_city_resource_balance(reports: list[dict], resources: list[dict]) -> dict:
    demand_people: dict[tuple[str, str], int] = collections.defaultdict(int)
    demand_reports: dict[tuple[str, str], int] = collections.defaultdict(int)
    supply_units: dict[tuple[str, str], int] = collections.defaultdict(int)

    for r in reports:
        key = (r["area_name"], r["validated_issue_type"])
        demand_people[key] += int(r["people_affected"])
        demand_reports[key] += 1

    for res in resources:
        key = (res["location"], res["issue_category"])
        supply_units[key] += int(res["quantity"])

    all_keys = sorted(set(demand_people.keys()) | set(supply_units.keys()))
    balance_rows: list[dict] = []
    shortage_count = 0

    for city, category in all_keys:
        est_demand = demand_people[(city, category)]
        avail = supply_units[(city, category)]
        gap = avail - est_demand
        coverage_ratio = round(avail / max(est_demand, 1), 2)
        if gap < 0:
            status = "Shortage"
            shortage_count += 1
        elif coverage_ratio < 1.5:
            status = "Low Buffer"
        else:
            status = "Adequate"

        balance_rows.append(
            {
                "city": city,
                "category": category,
                "report_count": demand_reports[(city, category)],
                "estimated_demand_units": est_demand,
                "available_supply_units": avail,
                "surplus_or_gap": gap,
                "coverage_ratio": coverage_ratio,
                "status": status,
            }
        )

    save_csv(
        PROCESSED_DIR / "city_resource_balance.csv",
        list(balance_rows[0].keys()),
        balance_rows,
    )
    return {
        "total_city_category_pairs": len(balance_rows),
        "shortage_pairs": shortage_count,
        "output_file": "data/processed/city_resource_balance.csv",
    }


def main() -> None:
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    print("\n===== SEVASYNC AI - STAGE 1: DATA VALIDATION & PREPROCESSING =====\n")

    reports_audit, cleaned_reports = process_community_reports()
    volunteers_audit = process_volunteers()
    resources_audit, cleaned_resources = process_resources()
    ngos_audit = process_ngos()
    balance_summary = build_city_resource_balance(cleaned_reports, cleaned_resources)

    summary = {
        "generated_at": datetime.datetime.now().isoformat(timespec="seconds"),
        "stage": "Stage 1 - Dataset Validation & Preprocessing",
        "datasets": {
            "community_reports": reports_audit,
            "volunteers": volunteers_audit,
            "resources": resources_audit,
            "ngos": ngos_audit,
        },
        "city_resource_balance": balance_summary,
        "model_readiness": {
            "urgency_prediction_rf": (
                "Experimental / rule-backed only: original urgency_score has r="
                f"{reports_audit['people_vs_original_urgency_r']} correlation with people_affected. "
                "Training must use validated_urgency_level with clear experimental disclaimer."
            ),
            "report_text_classification_tfidf": (
                "Experimental / templated text: only "
                f"{reports_audit['unique_descriptions']} unique descriptions exist. "
                "Useful for pipeline demonstration and mismatch detection, not real-world NLP accuracy."
            ),
            "volunteer_matching_ranking": (
                "Ready: volunteers_1000.csv has clean, consistent city/skill/hours/rating fields."
            ),
            "resource_demand_allocation": (
                "Ready for balance/shortage allocation; NOT ready for time-series forecasting "
                "(no historical consumption logs)."
            ),
        },
    }

    report_path = REPORTS_DIR / "stage1_validation_report.json"
    report_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    # Print concise summary to console
    print(f"1. community_reports_1000.csv: {reports_audit['row_count']} rows, "
          f"{reports_audit['unique_descriptions']} unique descriptions, "
          f"{reports_audit['issue_description_mismatch_count']} mismatches "
          f"({reports_audit['issue_description_match_rate']*100:.1f}% match), "
          f"r(orig)={reports_audit['people_vs_original_urgency_r']}, "
          f"r(validated)={reports_audit['people_vs_validated_urgency_r']}")
    print(f"   Validated urgency distribution: {reports_audit['validated_urgency_distribution']}")
    print(f"2. volunteers_1000.csv: {volunteers_audit['row_count']} rows, "
          f"avg rating={volunteers_audit['avg_rating_reliability']}, "
          f"avg tasks={volunteers_audit['avg_task_history']}")
    print(f"3. resources_500.csv: {resources_audit['row_count']} rows, "
          f"total units={resources_audit['quantity_stats']['total_units']}")
    print(f"4. ngos_300.csv: {ngos_audit['row_count']} rows (filename says 300, actual is 30)")
    print(f"5. City x Category balance: {balance_summary['total_city_category_pairs']} pairs, "
          f"{balance_summary['shortage_pairs']} shortages")
    print(f"\nSaved cleaned CSVs to: {PROCESSED_DIR}")
    print(f"Saved audit report to: {report_path}\n")


if __name__ == "__main__":
    main()
