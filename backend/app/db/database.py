import os, sqlite3, json
import pandas as pd
from ..core.config import settings
from ..core.security import hash_password

def _find_project_root() -> str:
    cur = os.path.abspath(os.path.dirname(__file__))
    for _ in range(8):
        if os.path.exists(os.path.join(cur, "database", "schema.sql")):
            return cur
        cur = os.path.dirname(cur)
    return os.path.abspath("AgriNEX")

PROJECT_ROOT = _find_project_root()
SCHEMA_PATH = os.path.join(PROJECT_ROOT, "database", "schema.sql")
DATASET_PATH = os.path.join(PROJECT_ROOT, "ai-ml", "datasets", "punjab_agmarknet_weather_2024_2026.csv")


def get_connection(db_path: str | None = None) -> sqlite3.Connection:
    path = db_path or settings.DATABASE_PATH
    os.makedirs(os.path.dirname(path), exist_ok=True)
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_and_seed_db(db_path: str | None = None):
    conn = get_connection(db_path)
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        conn.executescript(f.read())

    # Seed Mandis
    mandis = [
        ("MND-LDH", "Khanna Grain Market (Ludhiana)", "Ludhiana", 30.7046, 76.2222, 2.5, 2.0, 2.0, 3.5),
        ("MND-ASR", "Bhagtanwala Mandi (Amritsar)", "Amritsar", 31.6134, 74.8765, 2.5, 2.0, 2.0, 4.2),
        ("MND-JAL", "Jalandhar City APMC Mandi", "Jalandhar", 31.3260, 75.5762, 2.5, 2.0, 2.0, 3.0),
        ("MND-PAT", "Rajpura New Grain Market (Patiala)", "Patiala", 30.4840, 76.5940, 2.5, 2.0, 2.0, 2.8),
        ("MND-BTI", "Bathinda Central Mandi", "Bathinda", 30.2110, 74.9455, 2.5, 2.0, 2.0, 3.1),
        ("MND-MOG", "Moga Main Grain Market", "Moga", 30.8230, 75.1742, 2.5, 2.0, 2.0, 2.6),
    ]
    conn.executemany(
        "INSERT OR IGNORE INTO mandis (id, name, district, latitude, longitude, arhti_commission_pct, market_fee_pct, rural_dev_fee_pct, avg_unloading_wait_hrs) VALUES (?,?,?,?,?,?,?,?,?)",
        mandis
    )

    # Seed Latest 30 Days of Mandi Prices from CSV dataset if empty
    count = conn.execute("SELECT COUNT(*) FROM mandi_prices").fetchone()[0]
    if count == 0 and os.path.exists(DATASET_PATH):
        df = pd.read_csv(DATASET_PATH)
        recent_dates = sorted(df["date"].unique())[-30:]
        sub = df[df["date"].isin(recent_dates)]
        records = [
            (r["mandi_id"], r["crop"], r["date"], float(r["min_price"]), float(r["modal_price"]), float(r["max_price"]), float(r["arrivals_qtls"]), float(r["msp"]))
            for _, r in sub.iterrows()
        ]
        conn.executemany(
            "INSERT INTO mandi_prices (mandi_id, crop, price_date, min_price, modal_price, max_price, arrivals_qtls, msp_reference) VALUES (?,?,?,?,?,?,?,?)",
            records
        )

    # Seed Storage Facilities (PRD Module 5: honest telemetry status—no fabricated live sensor claims unless IoT gateway connected)
    storages = [
        ("STR-01", "Punjab Agro Cold Chain Hub", "Cold Storage", "Ludhiana", "GT Road, Doraha, Ludhiana", 30.7931, 76.0235, "potato,onion", 50000, 14200, 115.0, 1, 3.8, 88.5, "Simulated/Reference Chamber Baseline (Connect MQTT Gateway for Live Stream)"),
        ("STR-02", "Doaba Multi-Commodity Cold Store", "Cold Storage", "Jalandhar", "Kapurthala Road, Jalandhar", 31.3412, 75.5341, "potato,onion", 40000, 9800, 110.0, 1, 4.1, 87.0, "Simulated/Reference Chamber Baseline (Connect MQTT Gateway for Live Stream)"),
        ("STR-03", "Markfed Scientific Grain Warehouse", "Dry Scientific Warehouse", "Patiala", "Sirhind Road, Patiala", 30.3610, 76.3869, "wheat,rice", 80000, 26500, 42.0, 0, None, None, "Manual Hygrometer Log (Verified Weekly by Warehouse Operator)"),
        ("STR-04", "Malwa FPO Modern Steel Silos", "FPO Silo", "Moga", "Ferozepur Road, Moga", 30.8165, 75.1510, "wheat,rice", 60000, 19400, 48.0, 1, 21.5, 56.0, "Simulated/Reference Silo Baseline (Connect MQTT Gateway for Live Stream)"),
        ("STR-05", "Majha Kisan Cold & Onion Curing Store", "Cold Storage", "Amritsar", "Tarn Taran Road, Amritsar", 31.5820, 74.8810, "onion,potato", 35000, 11200, 108.0, 0, None, None, "Manual Register Updated Daily (No Live IoT Sensor Attached)")
    ]
    conn.executemany(
        "INSERT OR IGNORE INTO storage_facilities (id, name, facility_type, district, address, latitude, longitude, supported_crops, total_capacity_qtls, available_capacity_qtls, rate_per_qtl_month, iot_enabled, iot_temp_c, iot_humidity_pct, telemetry_status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        storages
    )

    # Seed Demo Farmer Account (Gurpreet Singh) for instant testing & verification
    demo_exists = conn.execute("SELECT id FROM users WHERE email = ?", ("gurpreet.farmer@agrinex.in",)).fetchone()
    if not demo_exists:
        cur = conn.execute(
            """INSERT INTO users (full_name, email, phone, password_hash, role, village, district, latitude, longitude, land_acres, preferred_language, theme_preference)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
            ("Gurpreet Singh Gill", "gurpreet.farmer@agrinex.in", "+919814012345", hash_password("Farmer@2026"), "farmer", "Kharar", "Sahibzada Ajit Singh Nagar", 30.7446, 76.6468, 8.5, "pa", "light")
        )
        uid = cur.lastrowid
        conn.executemany(
            "INSERT INTO user_crops (user_id, crop_name, quantity_quintals, expected_sell_window) VALUES (?,?,?,?)",
            [(uid, "wheat", 120.0, "Next 7 Days"), (uid, "potato", 85.0, "Next 14 Days")]
        )
        conn.execute(
            """INSERT INTO transport_pools (creator_id, creator_name, origin_village, destination_mandi_id, destination_mandi_name, crop, vehicle_type, total_capacity_qtls, available_capacity_qtls, departure_date, estimated_total_cost, cost_per_quintal, distance_km, route_provider, status)
               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            (uid, "Gurpreet Singh Gill", "Kharar", "MND-PAT", "Rajpura New Grain Market (Patiala)", "wheat", "Tractor-Trolley (80 Qtl)", 80.0, 35.0, "2026-12-15", 2480.0, 31.0, 41.2, "OSRM Road Graph / Haversine Fallback", "open")
        )
        conn.executemany(
            "INSERT INTO notifications (user_id, category, title, message) VALUES (?,?,?,?)",
            [
                (uid, "price_alert", "Wheat Modal Price Above MSP in Khanna", "Khanna Grain Market modal wheat rate reached ₹2,512/Qtl (+₹87 over Rabi MSP ₹2,425)."),
                (uid, "forecast", "14-Day AI Forecast Peak Identified", "LSTM+Attention model projects optimal selling window in 6 days with +2.8% expected upside."),
                (uid, "weather", "Clear Harvest & Transit Weather", "Dry conditions (21°C, 48% humidity) forecasted across SAS Nagar & Patiala for the next 72 hours.")
            ]
        )

    conn.commit()
    conn.close()
