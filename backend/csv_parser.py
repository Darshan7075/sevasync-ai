"""
CSV/Excel Parser for SevaSync AI.
Handles bulk data import from CSV and Excel files.
"""

import pandas as pd
import io
from typing import List, Dict
from nlp_engine import process_text, extract_issue_type, extract_urgency, extract_people_affected


# Known column aliases
COLUMN_ALIASES = {
    "area": ["area", "location", "place", "village", "city", "town", "district", "region", "area_name", "locality"],
    "issue_type": ["issue", "issue_type", "problem", "problem_type", "type", "category", "need"],
    "description": ["description", "desc", "details", "notes", "message", "text", "report", "observation"],
    "urgency": ["urgency", "urgency_level", "priority", "severity", "level"],
    "people_affected": ["people_affected", "affected", "count", "number", "people", "population", "beneficiaries"],
    "resource_needed": ["resource", "resource_needed", "resources", "needs", "requirement", "supply"],
    "date_reported": ["date", "date_reported", "reported_date", "timestamp", "when", "report_date"],
}


def normalize_column_name(col: str) -> str:
    """Map a column name to a standardized field name."""
    col_lower = col.strip().lower().replace(" ", "_")
    for standard_name, aliases in COLUMN_ALIASES.items():
        if col_lower in aliases:
            return standard_name
    return col_lower


def parse_csv(file_content: bytes, filename: str = "") -> List[Dict]:
    """
    Parse CSV or Excel file content into a list of structured records.
    """
    try:
        if filename.endswith((".xlsx", ".xls")):
            df = pd.read_excel(io.BytesIO(file_content))
        else:
            # Try different encodings
            for encoding in ["utf-8", "latin-1", "cp1252"]:
                try:
                    df = pd.read_csv(io.BytesIO(file_content), encoding=encoding)
                    break
                except UnicodeDecodeError:
                    continue
            else:
                df = pd.read_csv(io.BytesIO(file_content), encoding="utf-8", errors="replace")
    except Exception as e:
        raise ValueError(f"Failed to parse file: {str(e)}")

    # Normalize column names
    df.columns = [normalize_column_name(col) for col in df.columns]

    records = []
    for _, row in df.iterrows():
        record = {}

        # Extract known fields
        record["area"] = str(row.get("area", "Unknown Area")).strip()
        record["issue_type"] = str(row.get("issue_type", "")).strip()
        record["description"] = str(row.get("description", "")).strip()
        record["urgency"] = str(row.get("urgency", "Medium")).strip()
        record["resource_needed"] = str(row.get("resource_needed", "")).strip()
        record["date_reported"] = str(row.get("date_reported", "")).strip()

        # Parse people_affected as integer
        try:
            record["people_affected"] = int(float(row.get("people_affected", 0)))
        except (ValueError, TypeError):
            record["people_affected"] = 0

        # If description exists but issue_type is missing, use NLP to extract
        if record["description"] and not record["issue_type"]:
            record["issue_type"] = extract_issue_type(record["description"])

        if not record["issue_type"]:
            record["issue_type"] = "other"

        # Use NLP for urgency if not set properly
        if record["urgency"] not in ("Low", "Medium", "High"):
            if record["description"]:
                record["urgency"] = extract_urgency(record["description"])
            else:
                record["urgency"] = "Medium"

        # Use NLP for people_affected if 0 and description exists
        if record["people_affected"] == 0 and record["description"]:
            record["people_affected"] = extract_people_affected(record["description"])

        record["source_type"] = "csv"
        record["raw_text"] = " | ".join([f"{k}: {v}" for k, v in row.items() if pd.notna(v)])

        records.append(record)

    return records
