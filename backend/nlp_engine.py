"""
NLP Engine for SevaSync AI.
Extracts structured fields from unstructured text input.
Uses keyword-based extraction with pattern matching.
"""

import re
from datetime import datetime
from dateutil import parser as date_parser


# Issue type keywords mapping
ISSUE_KEYWORDS = {
    "water": ["water", "drinking", "bore well", "borewell", "pipeline", "tap", "drought", "flood", "waterlogging", "contaminated water", "clean water"],
    "food": ["food", "hunger", "ration", "meals", "nutrition", "starvation", "grocery", "grain", "rice", "wheat", "supply"],
    "health": ["health", "medical", "hospital", "doctor", "medicine", "disease", "sick", "fever", "malaria", "dengue", "covid", "clinic", "ambulance", "injury", "treatment"],
    "education": ["education", "school", "teacher", "books", "classroom", "exam", "study", "learning", "tutor", "student"],
    "shelter": ["shelter", "house", "roof", "tent", "housing", "homeless", "building", "construction", "damage"],
    "sanitation": ["sanitation", "toilet", "hygiene", "waste", "garbage", "sewage", "drainage", "cleaning"],
    "electricity": ["electricity", "power", "light", "solar", "generator", "outage", "blackout", "electrical"],
    "transport": ["transport", "road", "vehicle", "bus", "bridge", "travel", "commute", "traffic"],
    "clothing": ["clothing", "clothes", "blanket", "warm", "winter", "garment", "fabric"],
    "safety": ["safety", "crime", "violence", "theft", "security", "police", "protection", "abuse"],
}

# Urgency keywords
URGENCY_KEYWORDS = {
    "high": ["urgent", "critical", "emergency", "immediate", "severe", "dying", "death", "crisis", "desperate", "life-threatening", "asap", "right now", "help now"],
    "medium": ["moderate", "soon", "important", "needed", "required", "several", "many", "concern", "growing"],
    "low": ["minor", "small", "few", "eventually", "planning", "would like", "nice to have", "sometime"],
}

# Area/location patterns
AREA_PATTERNS = [
    r"(?:in|at|from|near|around|village|town|city|district|block|ward|area|region|sector|colony|locality)\s+([A-Z][a-zA-Z\s]{2,30})",
    r"([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:village|town|city|district|area|ward|colony|block|sector)",
]

# Number patterns for people affected
PEOPLE_PATTERNS = [
    r"(\d+)\s*(?:people|persons|families|households|children|women|men|individuals|residents|villagers|students|patients)",
    r"(?:about|around|approximately|nearly|over|more than)\s*(\d+)",
    r"(\d+)\s*(?:are|were|have been)\s*(?:affected|impacted|suffering|displaced|stranded)",
]


def extract_issue_type(text: str) -> str:
    """Extract the primary issue type from text."""
    text_lower = text.lower()
    scores = {}

    for issue, keywords in ISSUE_KEYWORDS.items():
        score = sum(1 for kw in keywords if kw in text_lower)
        if score > 0:
            scores[issue] = score

    if scores:
        return max(scores, key=scores.get)
    return "other"


def extract_urgency(text: str) -> str:
    """Extract urgency level from text."""
    text_lower = text.lower()

    for level, keywords in URGENCY_KEYWORDS.items():
        for kw in keywords:
            if kw in text_lower:
                return level.capitalize()

    return "Medium"


def extract_area(text: str) -> str:
    """Extract area/location name from text."""
    for pattern in AREA_PATTERNS:
        match = re.search(pattern, text)
        if match:
            area = match.group(1).strip()
            # Filter out common non-location words
            skip_words = {"The", "This", "That", "There", "They", "Their", "Please", "Help", "Need", "People"}
            if area.split()[0] not in skip_words:
                return _clean_area(area)

    # Fallback: look for capitalized multi-word phrases
    caps = re.findall(r"([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)", text)
    if caps:
        return _clean_area(caps[0])

    return "Unknown Area"


def _clean_area(area: str) -> str:
    """
    Clean up noisy area captures from free-form text.
    Example: "Andheri East Mumbai affecting" -> "Andheri East Mumbai"
    """
    a = (area or "").strip()
    if not a:
        return a

    # Cut off at common non-location continuation words
    cut_tokens = [
        "affecting",
        "affected",
        "need",
        "needs",
        "require",
        "requires",
        "requiring",
        "urgent",
        "immediately",
        "asap",
        "since",
        "for",
        "because",
        "due",
    ]
    lower = a.lower()
    for tok in cut_tokens:
        idx = lower.find(f" {tok}")
        if idx != -1:
            a = a[:idx].strip()
            lower = a.lower()

    # Trim trailing punctuation/stop-phrases
    a = re.split(r"[.;\n]", a)[0].strip()
    a = re.sub(r"\s{2,}", " ", a).strip(" ,")

    # Avoid very long "area" values: keep first ~6 words
    words = a.split()
    if len(words) > 6:
        a = " ".join(words[:6]).strip()

    return a or "Unknown Area"


def extract_people_affected(text: str) -> int:
    """Extract number of people affected."""
    for pattern in PEOPLE_PATTERNS:
        match = re.search(pattern, text)
        if match:
            try:
                return int(match.group(1))
            except (ValueError, IndexError):
                continue
    return 0


def extract_date(text: str) -> str:
    """Extract date from text."""
    # Try common date patterns
    date_patterns = [
        r"\d{1,2}[/-]\d{1,2}[/-]\d{2,4}",
        r"\d{4}[/-]\d{1,2}[/-]\d{1,2}",
        r"(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s*\d{4}",
        r"\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s*,?\s*\d{4}",
    ]

    for pattern in date_patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            try:
                parsed = date_parser.parse(match.group())
                return parsed.isoformat()
            except (ValueError, TypeError):
                continue

    return datetime.utcnow().isoformat()


def extract_resource_needed(text: str) -> str:
    """Extract resource needs from text."""
    text_lower = text.lower()
    resources = []

    resource_keywords = {
        "clean water supply": ["clean water", "drinking water", "water supply", "water tanker"],
        "food packets": ["food", "ration", "meals", "grocery"],
        "medical supplies": ["medicine", "medical", "first aid", "ambulance"],
        "doctors/medical staff": ["doctor", "nurse", "medical staff", "health worker"],
        "teaching supplies": ["books", "school supplies", "educational material"],
        "shelter materials": ["tent", "tarpaulin", "shelter", "building material"],
        "sanitation supplies": ["toilet", "sanitation", "cleaning supplies"],
        "generators/power": ["generator", "power", "electricity", "solar panel"],
        "vehicles/transport": ["vehicle", "transport", "bus", "truck"],
        "clothing/blankets": ["clothing", "blanket", "warm clothes"],
        "volunteers": ["volunteer", "help", "manpower", "workers"],
    }

    for resource, keywords in resource_keywords.items():
        for kw in keywords:
            if kw in text_lower:
                resources.append(resource)
                break

    return ", ".join(resources) if resources else "General assistance"


def process_text(text: str) -> dict:
    """
    Main NLP function: Process unstructured text and extract all fields.
    Returns a structured dictionary.
    """
    return {
        "area": extract_area(text),
        "issue_type": extract_issue_type(text),
        "urgency": extract_urgency(text),
        "people_affected": extract_people_affected(text),
        "resource_needed": extract_resource_needed(text),
        "date_reported": extract_date(text),
        "description": text.strip(),
        "raw_text": text.strip(),
    }


def process_chat_message(message: str) -> dict:
    """Process a WhatsApp-style chat message."""
    # Remove common WhatsApp artifacts
    cleaned = re.sub(r"^\d{1,2}:\d{2}\s*(?:AM|PM)?\s*-?\s*", "", message)
    cleaned = re.sub(r"^[A-Za-z\s]+:\s*", "", cleaned)  # Remove sender name
    return process_text(cleaned)


def classify_intent(text: str) -> str:
    """Simple AI intent classifier for chatbot."""
    text = text.lower()
    
    intents = {
        "urgent_area": ["urgent", "area", "emergency", "critical", "location", "where"],
        "ngo_help": ["ngo", "help", "organization", "support", "need help", "assistance"],
        "today_cases": ["today", "cases", "reports", "current", "active", "show", "status"],
        "blood_stock": ["blood", "stock", "bank", "plasma", "donation", "o+", "a+", "b+"],
        "volunteers": ["volunteer", "available", "manpower", "people", "active"],
        "greeting": ["hi", "hello", "hey", "who are you", "help me"]
    }
    
    scores = {intent: 0 for intent in intents}
    
    for intent, keywords in intents.items():
        for kw in keywords:
            if kw in text:
                scores[intent] += 1
                
    # Direct matching for exact phrases
    if "which area is urgent" in text: scores["urgent_area"] += 5
    if "which ngo needs help" in text: scores["ngo_help"] += 5
    if "show today's cases" in text or "show todays cases" in text: scores["today_cases"] += 5
    
    best_intent = max(scores, key=scores.get)
    if scores[best_intent] == 0:
        return "unknown"
    return best_intent
