"""
Stage 3: FastAPI AI & ML Router for SevaSync AI.

Integrates the Stage 2 ML prediction module (`ml_models/src/predict.py`) and
the existing Gemini AI engine (`backend/ai_engine.py`) into the existing FastAPI
application without modifying any legacy routes or exposing API keys.

Endpoints:
  - GET  /api/ai/status
  - POST /api/ai/predict-urgency
  - POST /api/ai/classify-report
  - POST /api/ai/match-volunteers
  - POST /api/ai/predict-resources
  - POST /api/ai/assistant
"""

from __future__ import annotations

import collections
import os
import sys
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

import ai_context
import ai_engine
import models
from auth import get_current_user
from database import get_db

# Make ml_models/src importable once at startup
BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BACKEND_DIR.parent
ML_SRC_DIR = PROJECT_ROOT / "ml_models" / "src"
ML_MODELS_DIR = PROJECT_ROOT / "ml_models" / "models"

if str(ML_SRC_DIR) not in sys.path:
    sys.path.insert(0, str(ML_SRC_DIR))

import predict as ml_predict  # noqa: E402

router = APIRouter(prefix="/api/ai", tags=["SevaSync AI & ML"])


# ---------- Request Schemas ----------


class UrgencyPredictionRequest(BaseModel):
    issue_type: str = Field(..., min_length=1, description="e.g., Medical, Food, Water, Shelter, Education")
    people_affected: int = Field(..., ge=0, description="Estimated number of people affected")
    area_name: str = Field(..., min_length=1, description="City or area name, e.g., Ahmedabad")
    vulnerable_group: Optional[str] = Field("None", description="Children, Elderly, Disabled, Women, or None")
    source_type: Optional[str] = Field("Mobile App", description="Report source channel")
    has_attachment: Optional[bool] = Field(False, description="Whether media/document evidence is attached")


class ReportClassificationRequest(BaseModel):
    description: str = Field(..., min_length=3, description="Free-text or templated report description")
    reported_issue_type: Optional[str] = Field(None, description="Optional user-selected issue type for mismatch check")


class VolunteerMatchRequest(BaseModel):
    required_skill: str = Field(..., min_length=1, description="Skill/issue needed, e.g., Medical")
    location: str = Field(..., min_length=1, description="Target city, e.g., Ahmedabad")
    min_hours_needed: int = Field(2, ge=0, le=24)
    top_k: int = Field(5, ge=1, le=50)
    preferred_language: Optional[str] = None


class ResourcePredictionRequest(BaseModel):
    city_filter: Optional[str] = Field(None, description="Optional city filter")
    category_filter: Optional[str] = Field(None, description="Optional category filter")
    safety_buffer_ratio: float = Field(0.2, ge=0.0, le=2.0)


class AssistantRequest(BaseModel):
    message: str = Field(..., min_length=1, description="Question or instruction for the AI NGO assistant")
    context: Optional[str] = Field(None, description="Optional concise situational context")


# ---------- Helper ----------


def _is_gemini_configured() -> bool:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    return bool(api_key) and api_key != "your_gemini_api_key_here" and ai_engine.model is not None


def _model_artifact_status() -> dict[str, bool]:
    return {
        "urgency_model.pkl": (ML_MODELS_DIR / "urgency_model.pkl").exists(),
        "text_classifier.pkl": (ML_MODELS_DIR / "text_classifier.pkl").exists(),
        "tfidf_vectorizer.pkl": (ML_MODELS_DIR / "tfidf_vectorizer.pkl").exists(),
    }


def _engine_load_status() -> dict[str, dict]:
    return ml_predict.preload_models()


# ---------- Endpoints ----------


@router.get("/status")
def get_ai_status():
    artifacts = _model_artifact_status()
    loaded = _engine_load_status()

    def _ml_state(files: tuple[str, ...]) -> str:
        if not all(artifacts.get(f) for f in files):
            return "model_missing"
        if all(loaded.get(f, {}).get("loaded") for f in files):
            return "ready"
        return "unavailable"

    return {
        "status": "ok",
        "artifacts": artifacts,
        "loaded_models": loaded,
        "engines": {
            "urgency_ml": _ml_state(("urgency_model.pkl",)),
            "text_classifier_ml": _ml_state(("text_classifier.pkl", "tfidf_vectorizer.pkl")),
            "volunteer_matching": "ready",
            "resource_allocation": "ready",
            "assistant_provider": "gemini" if _is_gemini_configured() else "local_fallback",
        },
        "gemini_configured": _is_gemini_configured(),
    }


@router.post("/predict-urgency", dependencies=[Depends(get_current_user)])
def api_predict_urgency(req: UrgencyPredictionRequest):
    try:
        result = ml_predict.predict_urgency(
            issue_type=req.issue_type,
            people_affected=req.people_affected,
            area_name=req.area_name,
            vulnerable_group=req.vulnerable_group or "None",
            source_type=req.source_type or "Mobile App",
            has_attachment=bool(req.has_attachment),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Urgency prediction failed: {exc}")

    if result.get("status") == "invalid_input":
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid input."))
    if result.get("status") == "model_unavailable":
        raise HTTPException(
            status_code=503,
            detail={
                "error": result.get("error"),
                "hint": "Train the urgency model first: cd ml_models && python src/train_urgency.py",
            },
        )
    return result


@router.post("/classify-report", dependencies=[Depends(get_current_user)])
def api_classify_report(req: ReportClassificationRequest):
    try:
        result = ml_predict.classify_report(
            description=req.description,
            reported_issue_type=req.reported_issue_type,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Report classification failed: {exc}")

    if result.get("status") == "invalid_input":
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid input."))
    if result.get("status") == "model_unavailable":
        raise HTTPException(
            status_code=503,
            detail={
                "error": result.get("error"),
                "hint": "Train the text classifier first: cd ml_models && python src/train_text_classifier.py",
            },
        )
    return result


@router.post("/match-volunteers", dependencies=[Depends(get_current_user)])
def api_match_volunteers(req: VolunteerMatchRequest, db: Session = Depends(get_db)):
    try:
        # Priority 2: Build live workload_map from active SQLite assignments
        workload_map: dict[int, int] = {}
        if db is not None and hasattr(db, "query"):
            active_assignments = (
                db.query(models.Assignment)
                .filter(models.Assignment.status == "Active")
                .all()
            )
            counts = collections.Counter(int(a.volunteer_id) for a in active_assignments if a.volunteer_id is not None)
            workload_map = dict(counts)

        result = ml_predict.recommend_volunteers(
            required_skill=req.required_skill,
            location=req.location,
            min_hours_needed=req.min_hours_needed,
            top_k=req.top_k,
            preferred_language=req.preferred_language,
            workload_map=workload_map,
        )
        result["live_active_assignments_checked"] = sum(workload_map.values())
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Volunteer matching failed: {exc}")

    if result.get("status") == "invalid_input":
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid input."))
    return result


@router.post("/predict-resources", dependencies=[Depends(get_current_user)])
def api_predict_resources(req: ResourcePredictionRequest, db: Session = Depends(get_db)):
    try:
        # Priority 3: Combine cleaned CSV baseline with any live SQLite resources & pending reports
        resources_list = None
        reports_list = None
        live_res_count = 0
        live_rep_count = 0

        if db is not None and hasattr(db, "query"):
            from resource_prediction import DEFAULT_REPORTS_CSV, DEFAULT_RESOURCES_CSV, load_csv_rows

            resources_list = load_csv_rows(DEFAULT_RESOURCES_CSV)
            reports_list = load_csv_rows(DEFAULT_REPORTS_CSV)

            db_resources = db.query(models.Resource).all()
            for r in db_resources:
                res_type = (r.type or "").strip()
                cat = (
                    "Food" if "food" in res_type.lower()
                    else "Medical" if "medical" in res_type.lower()
                    else "Water" if "water" in res_type.lower()
                    else "Shelter" if "shelter" in res_type.lower()
                    else "Education" if "education" in res_type.lower()
                    else res_type or "Other"
                )
                resources_list.append(
                    {
                        "location": r.location or "",
                        "issue_category": cat,
                        "quantity": r.quantity or 0,
                    }
                )
                live_res_count += 1

            db_reports = db.query(models.Report).filter(models.Report.status != "Resolved").all()
            for rep in db_reports:
                reports_list.append(
                    {
                        "area_name": rep.area or rep.city or "",
                        "validated_issue_type": rep.issue_type or "Other",
                        "people_affected": rep.people_affected or 0,
                        "validated_urgency_level": rep.urgency or "Medium",
                    }
                )
                live_rep_count += 1

        result = ml_predict.predict_resources(
            city_filter=req.city_filter,
            category_filter=req.category_filter,
            safety_buffer_ratio=req.safety_buffer_ratio,
            resources=resources_list,
            reports=reports_list,
        )
        result["live_db_records_merged"] = {
            "resources": live_res_count,
            "active_reports": live_rep_count,
        }
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Resource prediction failed: {exc}")

    if result.get("status") == "invalid_input":
        raise HTTPException(status_code=400, detail=result.get("error", "Invalid input."))
    return result


@router.post("/assistant", dependencies=[Depends(get_current_user)])
def api_assistant(req: AssistantRequest):
    message = req.message.strip()
    if not message:
        raise HTTPException(status_code=400, detail="message must not be empty.")

    try:
        context_data = ai_context.build_operational_context(message)
        reply, provider_used = ai_engine.AIEngine.ngo_assistant(
            message=message,
            context_data=context_data,
            user_context=req.context,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Assistant failed: {exc}")

    gemini_active = provider_used == "gemini"
    return {
        "status": "ok",
        "provider": provider_used,
        "reply": reply,
        "data_sources_used": context_data.get("sources_used", []),
        "context_summary": {
            "detected_city": context_data.get("detected_city"),
            "detected_skill": context_data.get("detected_skill"),
            "total_reports": context_data.get("reports", {}).get("total_reports", 0),
            "resource_summary": context_data.get("resources", {}).get("summary", {}),
            "volunteers_matched": len(context_data.get("volunteers", {}).get("matches", [])),
            "total_ngos": context_data.get("ngos", {}).get("total_ngos", 0),
        },
        "notice": (
            None
            if gemini_active
            else "GEMINI_API_KEY is not configured; returning data-grounded local fallback response."
        ),
        "disclaimer": (
            "Assistant responses are advisory only and must not be treated as final "
            "emergency or medical decisions."
        ),
    }
