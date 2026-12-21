# Routino — Adaptive AI Daily Routine Planning Assistant

## Requirements
- Python 3.10+
- Node.js 20+
- VS Code

## Backend
```powershell
cd backend
py -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```
Open http://127.0.0.1:8000/docs

The starter runs with SQLite by default. Add GEMINI_API_KEY to backend/.env to enable Gemini task parsing. Without a key, a basic rule-based parser is used.

## Frontend
Open a second terminal:
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
Open http://localhost:5173

## Notes
- This is a runnable MVP starter, not a production-ready multi-user service.
- The local starter uses SQLite and does not yet enforce authentication or Supabase RLS.
- Before public deployment, add Supabase Auth, per-user ownership to every database record, authorization checks, schedule version history, timezone-aware scheduling, and robust constraint validation.
- Do not expose Gemini or Supabase service-role secrets in frontend code.
