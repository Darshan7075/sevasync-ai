"""
Duplicate Detection Module for SevaSync AI.
Detects similar/duplicate reports using text similarity and field matching.
"""

from difflib import SequenceMatcher


def text_similarity(text1: str, text2: str) -> float:
    """Compute similarity ratio between two texts (0-1)."""
    if not text1 or not text2:
        return 0.0
    return SequenceMatcher(None, text1.lower(), text2.lower()).ratio()


def field_similarity(report1: dict, report2: dict) -> float:
    """
    Compute overall similarity between two reports based on multiple fields.
    
    Weights:
    - Description text: 40%
    - Area match: 25%
    - Issue type match: 20%
    - People affected proximity: 15%
    """
    # Description similarity
    desc_sim = text_similarity(
        report1.get("description", ""),
        report2.get("description", "")
    )

    # Area similarity
    area_sim = text_similarity(
        report1.get("area", ""),
        report2.get("area", "")
    )

    # Issue type match
    issue_sim = 1.0 if report1.get("issue_type") == report2.get("issue_type") else 0.0

    # People affected proximity
    p1 = report1.get("people_affected", 0) or 0
    p2 = report2.get("people_affected", 0) or 0
    if max(p1, p2) > 0:
        people_sim = 1.0 - abs(p1 - p2) / max(p1, p2)
    else:
        people_sim = 1.0

    total = (desc_sim * 0.4) + (area_sim * 0.25) + (issue_sim * 0.2) + (people_sim * 0.15)
    return round(total, 3)


def find_duplicates(new_report: dict, existing_reports: list, threshold: float = 0.65) -> list:
    """
    Find potential duplicate reports from existing reports.
    
    Args:
        new_report: The new report to check
        existing_reports: List of existing report dicts
        threshold: Minimum similarity score to consider as duplicate (0-1)
    
    Returns:
        List of potential duplicates with similarity scores
    """
    duplicates = []

    for existing in existing_reports:
        if existing.get("id") == new_report.get("id"):
            continue
        
        similarity = field_similarity(new_report, existing)
        
        if similarity >= threshold:
            duplicates.append({
                "report_id": existing.get("id"),
                "similarity": round(similarity * 100, 1),
                "area": existing.get("area"),
                "issue_type": existing.get("issue_type"),
                "description": existing.get("description", "")[:100],
            })

    duplicates.sort(key=lambda x: x["similarity"], reverse=True)
    return duplicates
