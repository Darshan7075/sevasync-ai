"""
Resource Recommendation Engine for SevaSync AI.
Suggests required resources and estimates quantities based on
the type of issue and number of people affected.
"""

import json
import math

# Resource templates per issue type
RESOURCE_TEMPLATES = {
    "water": {
        "items": [
            {"name": "Water Tankers (5000L)", "unit": "tankers", "per_person": 0.005},
            {"name": "Water Purification Tablets", "unit": "boxes", "per_person": 0.1},
            {"name": "Water Bottles (1L)", "unit": "bottles", "per_person": 3},
            {"name": "Water Storage Drums", "unit": "drums", "per_person": 0.02},
        ],
        "volunteers_needed_ratio": 0.02,
        "estimated_cost_per_person": 150,
    },
    "food": {
        "items": [
            {"name": "Food Kits (Family of 4)", "unit": "kits", "per_person": 0.28},
            {"name": "Ready-to-Eat Meals", "unit": "meals", "per_person": 3},
            {"name": "Rice (5kg bags)", "unit": "bags", "per_person": 0.25},
            {"name": "Dal/Lentils (1kg)", "unit": "packets", "per_person": 0.15},
            {"name": "Cooking Oil (1L)", "unit": "bottles", "per_person": 0.05},
        ],
        "volunteers_needed_ratio": 0.03,
        "estimated_cost_per_person": 250,
    },
    "health": {
        "items": [
            {"name": "First Aid Kits", "unit": "kits", "per_person": 0.1},
            {"name": "Medical Supplies Box", "unit": "boxes", "per_person": 0.05},
            {"name": "ORS Packets", "unit": "packets", "per_person": 1},
            {"name": "Masks \u0026 Sanitizers", "unit": "packs", "per_person": 0.5},
            {"name": "Medical Camp Setup", "unit": "camps", "per_person": 0.002},
        ],
        "volunteers_needed_ratio": 0.05,
        "estimated_cost_per_person": 500,
    },
    "education": {
        "items": [
            {"name": "School Supply Kits", "unit": "kits", "per_person": 0.8},
            {"name": "Textbooks Set", "unit": "sets", "per_person": 0.5},
            {"name": "Notebooks (pack of 5)", "unit": "packs", "per_person": 0.5},
            {"name": "Stationery Kits", "unit": "kits", "per_person": 0.8},
        ],
        "volunteers_needed_ratio": 0.08,
        "estimated_cost_per_person": 300,
    },
    "shelter": {
        "items": [
            {"name": "Emergency Tents (4-person)", "unit": "tents", "per_person": 0.25},
            {"name": "Blankets", "unit": "pieces", "per_person": 1},
            {"name": "Tarpaulin Sheets", "unit": "sheets", "per_person": 0.3},
            {"name": "Sleeping Mats", "unit": "mats", "per_person": 1},
        ],
        "volunteers_needed_ratio": 0.04,
        "estimated_cost_per_person": 800,
    },
    "sanitation": {
        "items": [
            {"name": "Portable Toilets", "unit": "units", "per_person": 0.02},
            {"name": "Cleaning Kits", "unit": "kits", "per_person": 0.1},
            {"name": "Disinfectant (5L)", "unit": "cans", "per_person": 0.02},
            {"name": "Garbage Bags (pack)", "unit": "packs", "per_person": 0.05},
        ],
        "volunteers_needed_ratio": 0.03,
        "estimated_cost_per_person": 200,
    },
    "electricity": {
        "items": [
            {"name": "Portable Generators", "unit": "units", "per_person": 0.01},
            {"name": "Solar Lanterns", "unit": "lanterns", "per_person": 0.25},
            {"name": "Batteries/Power Banks", "unit": "units", "per_person": 0.2},
            {"name": "Extension Cables", "unit": "cables", "per_person": 0.05},
        ],
        "volunteers_needed_ratio": 0.02,
        "estimated_cost_per_person": 350,
    },
    "transport": {
        "items": [
            {"name": "Transport Vehicles", "unit": "vehicles", "per_person": 0.01},
            {"name": "Fuel (Liters)", "unit": "liters", "per_person": 2},
        ],
        "volunteers_needed_ratio": 0.02,
        "estimated_cost_per_person": 100,
    },
    "clothing": {
        "items": [
            {"name": "Clothing Sets", "unit": "sets", "per_person": 1},
            {"name": "Winter Blankets", "unit": "blankets", "per_person": 0.5},
            {"name": "Footwear", "unit": "pairs", "per_person": 0.5},
        ],
        "volunteers_needed_ratio": 0.02,
        "estimated_cost_per_person": 200,
    },
    "safety": {
        "items": [
            {"name": "Emergency Communication Devices", "unit": "devices", "per_person": 0.05},
            {"name": "Safety Equipment Kits", "unit": "kits", "per_person": 0.1},
            {"name": "Flashlights", "unit": "flashlights", "per_person": 0.2},
        ],
        "volunteers_needed_ratio": 0.03,
        "estimated_cost_per_person": 150,
    },
}

# Mapping for aliases
ISSUE_MAPPING = {
    "medical": "health",
    "rescue": "safety",
    "fire": "safety",
    "floods": "shelter",
    "accident": "health",
    "water": "water",
    "food": "food",
    "sanitation": "sanitation",
    "hygiene": "sanitation",
    "clothing": "clothing",
    "electricity": "electricity",
    "power": "electricity",
    "transport": "transport",
}

def recommend_resources(issue_type: str, people_affected: int, urgency_level: str = "Medium", crisis_mode: bool = False) -> dict:
    """
    Generate resource recommendations based on issue type and affected population.
    
    Returns:
        dict with items, quantities, estimated_cost, volunteers_needed, and reasoning
    """
    lookup_key = ISSUE_MAPPING.get(issue_type.lower(), issue_type.lower())
    template = RESOURCE_TEMPLATES.get(lookup_key, {
        "items": [{"name": "General Aid Kit", "unit": "kits", "per_person": 0.25}],
        "volunteers_needed_ratio": 0.03,
        "estimated_cost_per_person": 200,
    })

    # Urgency multiplier for quantities
    urgency_mult = {"High": 1.3, "Medium": 1.0, "Low": 0.8}.get(urgency_level, 1.0)
    
    # Crisis Mode Multiplier (Autonomous Escalation)
    crisis_mult = 1.6 if crisis_mode else 1.0
    
    overall_mult = urgency_mult * crisis_mult

    items = []
    for item in template["items"]:
        qty = math.ceil(item["per_person"] * people_affected * overall_mult)
        if qty > 0:
            items.append({
                "name": item["name"],
                "quantity": qty,
                "unit": item["unit"],
                "item": item["name"] # For consistency in some frontend parts
            })

    volunteers_needed = max(2, math.ceil(
        people_affected * template["volunteers_needed_ratio"] * overall_mult
    ))

    estimated_cost = round(people_affected * template["estimated_cost_per_person"] * overall_mult)

    reasoning = (
        f"Based on {people_affected} affected people with {urgency_level} urgency"
        f"{' [CRISIS PROTOCOL ACTIVE]' if crisis_mode else ''}: "
        f"estimated {len(items)} resource types needed, "
        f"approximately {volunteers_needed} volunteers, "
        f"estimated cost ₹{estimated_cost:,}."
    )

    return {
        "items": items,
        "volunteers_needed": volunteers_needed,
        "estimated_cost": estimated_cost,
        "reasoning": reasoning,
    }


def generate_resource_json(issue_type: str, people_affected: int, urgency_level: str = "Medium") -> str:
    """Generate resource recommendations as a JSON string for database storage."""
    result = recommend_resources(issue_type, people_affected, urgency_level)
    return json.dumps(result)
