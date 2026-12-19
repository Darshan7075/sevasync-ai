"""
Reusable Prediction Interface for SevaSync AI (FastAPI-ready).

Provides structured dictionary outputs for:
  1. predict_urgency(...)
  2. classify_report(...)
  3. recommend_volunteers(...)
  4. predict_resources(...)

Lazy-loads and caches joblib `.pkl` artifacts so models are never retrained
or reloaded on every request. Handles missing model files gracefully.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

from resource_prediction import analyze_resources
from volunteer_matching import match_volunteers

SCRIPT_DIR = Path(__file__).resolve().parent
ML_ROOT = SCRIPT_DIR.parent
MODELS_DIR = ML_ROOT / "models"

_CACHE: dict[str, Any] = {}


def _clear_cache() -> None:
    _CACHE.clear()


def preload_models() -> dict[str, Any]:
    """
    Preload and cache all trained `.pkl` artifacts once (e.g. at FastAPI startup).
    Never raises if artifacts or joblib are missing — returns exact status per file.
    """
    status: dict[str, Any] = {}
    for filename in ("urgency_model.pkl", "tfidf_vectorizer.pkl", "text_classifier.pkl"):
        artifact, err = _load_joblib_artifact(filename)
        status[filename] = {
            "loaded": artifact is not None and err is None,
            "error": err,
        }
    return status


def _load_joblib_artifact(filename: str) -> tuple[Any | None, str | None]:
    path = MODELS_DIR / filename
    if not path.exists():
        return None, f"Model file not found: {path}. Run the Stage 2 training script first."
    cache_key = str(path.resolve())
    if cache_key in _CACHE:
        return _CACHE[cache_key], None
    try:
        import joblib
    except ImportError:
        return None, "joblib is not installed in the current Python environment."

    try:
        artifact = joblib.load(path)
    except Exception as exc:
        return None, f"Failed to load model file {filename}: {exc}"
    _CACHE[cache_key] = artifact
    return artifact, None


def _clean_text(text: str) -> str:
    text = str(text).lower().strip()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"\s+", " ", text)
    return text


def predict_urgency(
    issue_type: str,
    people_affected: int,
    area_name: str,
    vulnerable_group: str = "None",
    source_type: str = "Mobile App",
    has_attachment: bool = False,
    model_filename: str = "urgency_model.pkl",
) -> dict[str, Any]:
    """Predict urgency category using the saved Stage 2 urgency model."""
    if not issue_type or not str(issue_type).strip():
        return {"error": "issue_type must be a non-empty string.", "status": "invalid_input"}
    if people_affected is None or int(people_affected) < 0:
        return {"error": "people_affected must be a non-negative integer.", "status": "invalid_input"}

    model, err = _load_joblib_artifact(model_filename)
    if err or model is None:
        return {"error": err, "status": "model_unavailable"}

    import pandas as pd

    row = pd.DataFrame(
        [
            {
                "people_affected": int(people_affected),
                "validated_issue_type": str(issue_type).strip().title(),
                "vulnerable_group": str(vulnerable_group).strip().title() if vulnerable_group else "None",
                "area_name": str(area_name).strip().title(),
                "source_type": str(source_type).strip(),
                "has_attachment": str(bool(has_attachment)),
            }
        ]
    )

    pred = str(model.predict(row)[0])
    confidence = None
    top_factors: list[str] = []
    if hasattr(model, "predict_proba"):
        probs = model.predict_proba(row)[0]
        confidence = round(float(max(probs)), 4)

    # Extract transparent contributing factors from the trained Pipeline
    try:
        pre = model.named_steps.get("preprocessor")
        clf = model.named_steps.get("classifier")
        if pre is not None and clf is not None and hasattr(clf, "coef_"):
            feature_names = pre.get_feature_names_out()
            transformed = pre.transform(row)
            vec = transformed.toarray()[0] if hasattr(transformed, "toarray") else transformed[0]
            class_idx = list(clf.classes_).index(pred)
            contributions = vec * clf.coef_[class_idx]
            ranked = sorted(
                zip(feature_names, contributions),
                key=lambda item: abs(item[1]),
                reverse=True,
            )
            for fname, weight in ranked[:3]:
                clean_name = fname.replace("num__", "").replace("cat__", "").replace("_", " ")
                direction = "increases" if weight > 0 else "reduces"
                top_factors.append(f"{clean_name} ({direction} {pred} likelihood)")
    except Exception:
        top_factors = []

    return {
        "status": "ok",
        "model_type": "ml_classifier_experimental_rule_backed",
        "predicted_urgency_level": pred,
        "confidence": confidence,
        "top_contributing_factors": top_factors,
        "factors_used": {
            "issue_type": str(issue_type).strip().title(),
            "people_affected": int(people_affected),
            "area_name": str(area_name).strip().title(),
            "vulnerable_group": str(vulnerable_group).strip().title() if vulnerable_group else "None",
            "has_attachment": bool(has_attachment),
        },
        "disclaimer": (
            "Experimental model trained on rule-backed validated_urgency_level "
            "because original CSV urgency labels were random."
        ),
    }


def classify_report(
    description: str,
    reported_issue_type: str | None = None,
    vectorizer_filename: str = "tfidf_vectorizer.pkl",
    classifier_filename: str = "text_classifier.pkl",
) -> dict[str, Any]:
    """Classify a community report description and detect issue_type mismatches."""
    if not description or not str(description).strip():
        return {"error": "description must be a non-empty string.", "status": "invalid_input"}

    vectorizer, err_v = _load_joblib_artifact(vectorizer_filename)
    clf, err_c = _load_joblib_artifact(classifier_filename)
    if err_v or err_c or vectorizer is None or clf is None:
        return {"error": err_v or err_c, "status": "model_unavailable"}

    cleaned = _clean_text(description)
    vec = vectorizer.transform([cleaned])
    pred = str(clf.predict(vec)[0])
    confidence = None
    if hasattr(clf, "predict_proba"):
        probs = clf.predict_proba(vec)[0]
        confidence = round(float(max(probs)), 4)

    mismatch = False
    mismatch_reason = "No reported issue_type provided."
    if reported_issue_type and str(reported_issue_type).strip():
        rep_norm = str(reported_issue_type).strip().title()
        mismatch = rep_norm != pred.title()
        mismatch_reason = (
            f"Description predicts '{pred}' but reported issue_type is '{rep_norm}'."
            if mismatch
            else f"Reported issue_type '{rep_norm}' agrees with description."
        )

    return {
        "status": "ok",
        "model_type": "tfidf_logistic_regression_experimental",
        "predicted_category": pred,
        "confidence": confidence,
        "mismatch_detected": mismatch,
        "mismatch_reason": mismatch_reason,
        "disclaimer": (
            "Experimental classifier trained on 25 unique templated descriptions; "
            "use as assistive triage, not final emergency classification."
        ),
    }


def recommend_volunteers(
    required_skill: str,
    location: str,
    min_hours_needed: int = 2,
    top_k: int = 5,
    preferred_language: str | None = None,
    volunteers: list[dict[str, Any]] | None = None,
    workload_map: dict[int, int] | None = None,
) -> dict[str, Any]:
    """Wrapper around Model 1 (transparent volunteer matching engine)."""
    try:
        res = match_volunteers(
            required_skill=required_skill,
            location=location,
            volunteers=volunteers,
            min_hours_needed=min_hours_needed,
            top_k=top_k,
            preferred_language=preferred_language,
            workload_map=workload_map,
        )
        res["status"] = "ok"
        return res
    except ValueError as exc:
        return {"status": "invalid_input", "error": str(exc)}


def predict_resources(
    city_filter: str | None = None,
    category_filter: str | None = None,
    safety_buffer_ratio: float = 0.2,
    resources: list[dict[str, Any]] | None = None,
    reports: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Wrapper around Model 2 (resource shortage and allocation engine)."""
    try:
        res = analyze_resources(
            resources=resources,
            reports=reports,
            city_filter=city_filter,
            category_filter=category_filter,
            safety_buffer_ratio=safety_buffer_ratio,
        )
        res["status"] = "ok"
        return res
    except ValueError as exc:
        return {"status": "invalid_input", "error": str(exc)}
