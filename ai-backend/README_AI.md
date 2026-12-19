# SevaSync AI backend

This FastAPI service integrates `../ml_models/src/predict.py` and the Gemini AI engine through `ai_routes.py`. It remains separate from the pre-existing `backend/` service because that service has a different API and data model.

The saved models and processed CSVs in `../ml_models/` are needed for prediction and ranking endpoints. Install `requirements.txt` from this directory.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/ai/status` | Model and assistant readiness |
| `POST` | `/api/ai/predict-urgency` | Experimental urgency classification |
| `POST` | `/api/ai/classify-report` | TF-IDF report classification |
| `POST` | `/api/ai/match-volunteers` | Explainable volunteer ranking |
| `POST` | `/api/ai/predict-resources` | City/category supply-demand estimates |
| `POST` | `/api/ai/assistant` | Gemini assistant when configured; local fallback otherwise |

## Run locally

```powershell
cd ai-backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload
```

Set `GEMINI_API_KEY` in the process environment to enable Gemini. Never put it in source control or expose it to the browser. `DATABASE_URL` can point to PostgreSQL; otherwise the API uses a local SQLite database. Set `ALLOWED_ORIGINS` to a comma-separated list of exact browser origins.

## Tests

```powershell
python -m unittest discover -s tests -v
```

With the pinned Starlette version, FastAPI's `TestClient` requires `httpx2`. The legacy `httpx` fallback is deprecated.

## Model artifacts

The checked-in artifacts enable urgency and report classification. Retraining is optional; use the pinned scikit-learn version in `requirements.txt` when replacing the artifacts. These models are experimental decision support, not a substitute for emergency triage.
