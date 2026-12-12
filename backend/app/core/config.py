import os

class Settings:
    APP_NAME: str = "AgriNEX"
    APP_TAGLINE: str = "Smarter Farming. Better Markets. Higher Profits."
    SECRET_KEY: str = os.getenv("AGRINEX_SECRET_KEY", "agrinex-dev-secret-change-in-production-2026")
    DATABASE_PATH: str = os.getenv("AGRINEX_DB_PATH", os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "database", "agrinex.db")))
    OPENWEATHER_API_KEY: str = os.getenv("OPENWEATHER_API_KEY", "")
    NASA_FIRMS_MAP_KEY: str = os.getenv("NASA_FIRMS_MAP_KEY", "")
    DATA_GOV_IN_API_KEY: str = os.getenv("DATA_GOV_IN_API_KEY", "")
    TWILIO_ACCOUNT_SID: str = os.getenv("TWILIO_ACCOUNT_SID", "")
    TWILIO_AUTH_TOKEN: str = os.getenv("TWILIO_AUTH_TOKEN", "")
    TWILIO_WHATSAPP_NUMBER: str = os.getenv("TWILIO_WHATSAPP_NUMBER", "")
    OSRM_BASE_URL: str = os.getenv("OSRM_BASE_URL", "https://router.project-osrm.org")
    SUPPORT_EMAIL: str = os.getenv("AGRINEX_SUPPORT_EMAIL", "")
    SUPPORT_PHONE: str = os.getenv("AGRINEX_SUPPORT_PHONE", "")

settings = Settings()
