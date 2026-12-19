# SevaSync AI

SevaSync AI contains two application stacks. The original GitHub Next.js frontend and API remain in `frontend/` and `backend/`. The newer Vite dashboard and its FastAPI/ML API are kept alongside them in `sevasync-dashboard/`, `ai-backend/`, and `ml_models/`.

## New dashboard and AI API

- Dashboard: `sevasync-dashboard/` (Vite, React)
- FastAPI service: `ai-backend/`
- ML code, tested model artifacts, and sanitized processed datasets: `ml_models/`

Run the dashboard with `npm ci` and `npm run dev` from `sevasync-dashboard/`. Run the API from `ai-backend/` with `uvicorn main:app --reload`; install its dependencies from `requirements.txt` first. The dashboard reads `VITE_API_URL`, and the API reads `ALLOWED_ORIGINS` and `DATABASE_URL`.

See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for deployment configuration and production safety requirements.

## Data and secrets

Local `.env` files, `past.env*`, virtual environments, build output, and database files are excluded from Git. The dashboard's public sample CSVs are sanitized; model runtime data contains no volunteer contact fields. Never add API keys or production database URLs to source control.
