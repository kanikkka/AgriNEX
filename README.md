# AgriNEX — AI-Powered Agriculture Intelligence & Smart Supply Chain Platform

**Tagline:** *"Smarter Farming. Better Markets. Higher Profits."*  
**Target Region:** Punjab, India | **Core Crops:** Wheat, Rice (Paddy/Basmati), Potato, Onion  
**Languages:** English, हिन्दी (Hindi), ਪੰਜਾਬੀ (Punjabi — Gurmukhi)

---

## Project Architecture

```text
AgriNEX/
├── frontend/                  # Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Recharts
├── backend/                   # Python FastAPI REST API, Auth/RBAC, OSRM & External Data Integrations
├── ai-ml/                     # PyTorch LSTM + Bahdanau Attention & GradientBoosting/XGBoost Models + CV Grading
├── database/                  # SQLite/PostgreSQL Schema, Migrations & Seed Data
├── assets/                    # Original AgriNEX SVG & PNG Logos (Light/Dark), Favicon, Crop Icons & Illustrations
├── translations/              # Centralized i18n JSON Dictionaries (en.json, hi.json, pa.json)
├── tests/                     # End-to-End Automated QA & Integration Suite
├── documentation/             # API Documentation, Database Setup, Deployment Guide & QA Test Report
├── .env.example               # Environment Variable Template (No Hardcoded Secrets)
└── requirements.txt           # Python Backend & AI/ML Dependencies
```

---

## Quick Start (Local Development)

### 1. Backend & AI/ML Setup
```bash
cd AgriNEX
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux / macOS:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env

# Start FastAPI server on http://localhost:8000
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Frontend Setup
```bash
cd AgriNEX/frontend
npm install
npm run dev
# Open http://localhost:3000
```

### 3. Demo Farmer Credentials (Pre-Seeded)
* **Email:** `gurpreet.farmer@agrinex.in`
* **Password:** `Farmer@2026`
* **Default Profile:** Gurpreet Singh Gill (Kharar, SAS Nagar, Punjab — Wheat 120 Qtl, Potato 85 Qtl)

---

## External Integrations & Required Credentials
* **OSRM Routing:** Uses `https://router.project-osrm.org` by default with automatic Haversine Punjab road-tortuosity fallback when offline.
* **Agmarknet / data.gov.in:** Uses verified Punjab historical mandi dataset (`ai-ml/datasets/punjab_agmarknet_weather_2024_2026.csv`); set `DATA_GOV_IN_API_KEY` in `.env` for live sync.
* **OpenWeatherMap:** Set `OPENWEATHER_API_KEY` in `.env` (falls back to Punjab IMD seasonal baseline when unset).
* **NASA FIRMS Satellite Fire Signals:** Set `NASA_FIRMS_MAP_KEY` in `.env` for real-time VIIRS active fire hotspots.
* **WhatsApp & Voice IVR:** Twilio-compatible webhooks ready at `/api/v1/webhooks/whatsapp` and `/api/v1/webhooks/ivr` (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_NUMBER`).
