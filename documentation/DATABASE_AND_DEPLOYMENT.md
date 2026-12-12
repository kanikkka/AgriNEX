# Database Setup & Production Deployment Guide

## Database Setup
1. **Default Local Mode (Zero-Config):** FastAPI automatically executes `database/schema.sql` and seeds Punjab mandis, 30 days of historical prices, 5 storage facilities, and the demo farmer account into `database/agrinex.db` on startup.
2. **PostgreSQL Production Migration:**
   * Replace `AUTOINCREMENT` with `SERIAL` in `database/migrations/001_initial_schema.sql`.
   * Run `psql "$DATABASE_URL" -f database/migrations/001_initial_schema.sql`.

## Cloud Deployment
* **Backend (Render / Railway / Docker):**
  * Build Command: `pip install -r requirements.txt`
  * Start Command: `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`
  * Set environment variables from `.env.example`.
* **Frontend (Vercel / Netlify):**
  * Root Directory: `frontend`
  * Build Command: `npm run build`
  * Environment Variable: `NEXT_PUBLIC_API_URL=https://<your-backend-domain>/api/v1`
