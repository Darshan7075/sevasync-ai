# SevaSync AI deployment

The newer dashboard is `sevasync-dashboard/`; its FastAPI API is `ai-backend/`. The existing Next.js app and API (`frontend/` and `backend/`) are preserved and are not the target of this Vite deployment.

## Vercel dashboard

Import this repository and configure:

- Root Directory: `sevasync-dashboard`
- Framework: Vite
- Build Command: `npm run build`
- Output Directory: `dist`

The SPA rewrite is in `sevasync-dashboard/vercel.json`. `VITE_GOOGLE_MAPS_API_KEY` is optional and must be configured in Vercel if the map provider requires it; never put a real key in `.env.example` or source control.

## Public demo mode

The Vite frontend is a public showcase using bundled sample data. Its API client is wired to an in-memory demo adapter and an inert `.invalid` base URL; it does not read or write Render production data. Demo edits are temporary and reset when the page is reloaded. `/login`, `/signup`, and `/volunteer-dashboard` redirect to `/dashboard`. No credentials, administrator identity, or JWT are created for demo visitors.

This frontend mode does not change `ai-backend/`: its bearer-token authentication and authorization remain enforced. Do not remove backend security to support the public demo. The Vercel demo does not need `VITE_API_URL`.

## Render API

The root `render.yaml` describes the service:

- Root Directory: `ai-backend`
- Build Command: `pip install -r requirements.txt`
- Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
- Required environment: `DATABASE_URL` (managed PostgreSQL URL), `ALLOWED_ORIGINS` (the exact Vercel origin)
- Optional environment: `GEMINI_API_KEY`

Use Render-managed PostgreSQL for persistence. The local SQLite fallback is suitable only for development because Render's service filesystem is ephemeral. Do not copy a local database into the deployment.

## Authentication and production setup

The API requires a signed bearer token for data and AI inference routes. User-management changes and operational mutations require an approved administrator. Public volunteer registrations remain pending until an administrator approves them; public signup cannot create administrators or approve accounts. The API no longer seeds demo users. Production login rejects the legacy demo email addresses, but existing database rows are not deleted.

Before deploying an authenticated production client that uses the API:

1. Configure Render's `JWT_SECRET` with a randomly generated value of at least 32 characters. Keep it in Render's environment settings, not in source control or chat.
2. Set `DATABASE_URL` to the existing PostgreSQL database and `ALLOWED_ORIGINS` to the exact Vercel origin (`https://sevasync-ai-phi.vercel.app`, without a trailing slash). Production startup fails closed if origins are missing or use plain HTTP.
3. Use the Render service shell to run `python create_admin.py` from the `ai-backend` root directory. The script prompts for the initial administrator credentials without echoing or placing them in command arguments. Do not paste the password into chat.
4. Approve volunteer registrations from the authenticated administrator UI, then test sign-in and protected AI endpoints.

The bootstrap script refuses to overwrite an existing account. If the chosen administrator email already exists, use a different email or have an authorized database operator handle that account securely. Do not use the removed demo credentials. Keep the Render shell and database restricted to authorized operators.

## Local verification

The FastAPI `TestClient` uses pinned `httpx2` for the installed Starlette release; install dependencies from `ai-backend/requirements.txt`.

```powershell
cd sevasync-dashboard
npm ci
npm run build

cd ..\ai-backend
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
```

ML unit tests are in `ml_models/tests/`.
