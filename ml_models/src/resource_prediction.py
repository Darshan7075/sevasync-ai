"""
Model 2: NGO Resource Shortage & Allocation Engine (Transparent Rule-Based).

NOTE: Historical demand/consumption time-series logs are NOT present in the
available CSV datasets. Therefore this module performs transparent
city x category supply-vs-demand estimation, shortage alerting, and
allocation recommendations — NOT time-series forecasting.

Uses:
  - ml_models/data/processed/resources_cleaned.csv
  - ml_models/data/processed/community_reports_cleaned.csv
"""

from __future__ import annotations

import collections
import csv
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
ML_ROOT = SCRIPT_DIR.parent
DEFAULT_RESOURCES_CSV = ML_ROOT / "data" / "processed" / "resources_cleaned.csv"
DEFAULT_REPORTS_CSV = ML_ROOT / "data" / "processed" / "community_reports_cleaned.csv"

# Multipliers based on validated urgency level to reflect surge/safety buffer
URGENCY_DEMAND_MULTIPLIER = {
    "Critical": 1.35,
    "High": 1.15,
    "Medium": 1.0,
    "Low": 0.85,
}

CATEGORY_TO_RESOURCE_TYPE = {
    "Food": "Food Packets",
    "Medical": "Medical Kits",
    "Shelter": "Shelter Kits",
    "Water": "Water Bottles",
    "Education": "Education Kits",
}


def load_csv_rows(path: Path | str) -> list[dict[str, str]]:
    p = Path(path)
    if not p.exists():
        raise FileNotFoundError(f"Dataset not found: {p}")
    with p.open(newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def analyze_resources(
    resources: list[dict[str, Any]] | None = None,
    reports: list[dict[str, Any]] | None = None,
    city_filter: str | None = None,
    category_filter: str | None = None,
    safety_buffer_ratio: float = 0.2,
) -> dict[str, Any]:
    """
    Calculate supply, urgency-weighted demand, shortages, and allocation suggestions.
    """
    if safety_buffer_ratio < 0:
        raise ValueError("safety_buffer_ratio cannot be negative.")

    res_rows = resources if resources is not None else load_csv_rows(DEFAULT_RESOURCES_CSV)
    rep_rows = reports if reports is not None else load_csv_rows(DEFAULT_REPORTS_CSV)

    if not res_rows and not rep_rows:
        return {
            "engine": "city_category_supply_demand_v1",
            "model_type": "rule_based_allocation",
            "forecasting_disclaimer": (
                "No historical consumption time-series exists; estimates reflect "
                "snapshot demand derived from community reports and urgency weights."
            ),
            "summary": {
                "total_pairs": 0,
                "shortages": 0,
                "low_buffer": 0,
                "adequate": 0,
            },
            "allocations": [],
        }

    supply_by_key: dict[tuple[str, str], int] = collections.defaultdict(int)
    demand_by_key: dict[tuple[str, str], float] = collections.defaultdict(float)
    people_by_key: dict[tuple[str, str], int] = collections.defaultdict(int)
    reports_count: dict[tuple[str, str], int] = collections.defaultdict(int)
    critical_reports: dict[tuple[str, str], int] = collections.defaultdict(int)

    for r in res_rows:
        city = str(r.get("location", "")).strip().title()
        cat = str(r.get("issue_category", "")).strip().title()
        if not city or not cat:
            continue
        qty = int(float(r.get("quantity", 0)))
        supply_by_key[(city, cat)] += qty

    for rep in rep_rows:
        city = str(rep.get("area_name", "")).strip().title()
        cat = str(rep.get("validated_issue_type", rep.get("issue_type", ""))).strip().title()
        if not city or not cat:
            continue
        people = int(float(rep.get("people_affected", 0)))
        urgency = str(rep.get("validated_urgency_level", "Medium")).strip().title()
        mult = URGENCY_DEMAND_MULTIPLIER.get(urgency, 1.0)

        people_by_key[(city, cat)] += people
        demand_by_key[(city, cat)] += people * mult
        reports_count[(city, cat)] += 1
        if urgency in ("Critical", "High"):
            critical_reports[(city, cat)] += 1

    all_keys = sorted(set(supply_by_key.keys()) | set(demand_by_key.keys()))
    city_norm = city_filter.strip().title() if city_filter else None
    cat_norm = category_filter.strip().title() if category_filter else None

    allocations: list[dict[str, Any]] = []
    shortages = 0
    low_buffer = 0
    adequate = 0

    for city, cat in all_keys:
        if city_norm and city != city_norm:
            continue
        if cat_norm and cat != cat_norm:
            continue

        available = supply_by_key[(city, cat)]
        raw_people = people_by_key[(city, cat)]
        est_demand = int(round(demand_by_key[(city, cat)]))
        target_stock = int(round(est_demand * (1.0 + safety_buffer_ratio)))
        gap = available - est_demand
        coverage_ratio = round(available / max(est_demand, 1), 2)

        if available < est_demand:
            status = "Shortage"
            shortages += 1
            recommended_dispatch = est_demand - available
            explanation = (
                f"Critical shortage: {available} units available vs {est_demand} "
                f"urgency-weighted demand ({raw_people} people affected, "
                f"{critical_reports[(city, cat)]} high/critical reports). "
                f"Recommend dispatching at least {recommended_dispatch} units."
            )
        elif available < target_stock:
            status = "Low Buffer"
            low_buffer += 1
            recommended_dispatch = target_stock - available
            explanation = (
                f"Covers base demand ({est_demand}) but below {int(safety_buffer_ratio*100)}% "
                f"safety buffer ({target_stock}). Recommend topping up {recommended_dispatch} units."
            )
        else:
            status = "Adequate"
            adequate += 1
            recommended_dispatch = 0
            explanation = (
                f"Adequate stock: {available} units cover {est_demand} urgency-weighted "
                f"demand (coverage ratio {coverage_ratio}x)."
            )

        allocations.append(
            {
                "city": city,
                "category": cat,
                "resource_type": CATEGORY_TO_RESOURCE_TYPE.get(cat, cat),
                "report_count": reports_count[(city, cat)],
                "high_or_critical_reports": critical_reports[(city, cat)],
                "people_affected": raw_people,
                "available_units": available,
                "estimated_demand_units": est_demand,
                "target_stock_with_buffer": target_stock,
                "surplus_or_gap": gap,
                "coverage_ratio": coverage_ratio,
                "status": status,
                "recommended_additional_units": recommended_dispatch,
                "explanation": explanation,
            }
        )

    # Sort most urgent / lowest coverage first
    allocations.sort(key=lambda x: (x["coverage_ratio"], -x["high_or_critical_reports"]))

    return {
        "engine": "city_category_supply_demand_v1",
        "model_type": "rule_based_allocation",
        "urgency_multipliers": URGENCY_DEMAND_MULTIPLIER,
        "safety_buffer_ratio": safety_buffer_ratio,
        "forecasting_disclaimer": (
            "No historical consumption time-series exists; demand estimates are "
            "rule-based snapshots from community_reports_cleaned.csv and validated urgency."
        ),
        "summary": {
            "total_pairs": len(allocations),
            "shortages": shortages,
            "low_buffer": low_buffer,
            "adequate": adequate,
        },
        "allocations": allocations,
    }


if __name__ == "__main__":
    print("\n===== MODEL 2: RESOURCE SHORTAGE & ALLOCATION (TEST RUN) =====\n")
    result = analyze_resources()
    print("Summary:", result["summary"])
    print("\nLowest-coverage city x category pairs:")
    for row in result["allocations"][:5]:
        print(
            f"  {row['city']} | {row['resource_type']} | status={row['status']} | "
            f"avail={row['available_units']} | est_demand={row['estimated_demand_units']} | "
            f"ratio={row['coverage_ratio']}x"
        )
        print(f"    -> {row['explanation']}")
