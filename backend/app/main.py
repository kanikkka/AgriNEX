"""
AgriNEX FastAPI Backend Application
Implements all 7 PRD Modules, Auth/RBAC, Persistent SQLite/PostgreSQL CRUD,
AI/ML LSTM+Attention Inference, OSRM Transport Optimization, CV Quality Grading,
and Multilingual Farmer Assistant (EN / HI / PA).
"""
import os, sys, json, uuid
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, HTTPException, Depends, Header, UploadFile, File, Form, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)

from backend.app.core.config import settings
from backend.app.core.security import hash_password, verify_password, create_access_token, decode_access_token
from backend.app.db.database import get_connection, init_and_seed_db
from backend.app.schemas.models import (
    RegisterRequest, LoginRequest, ProfileUpdateRequest, PasswordChangeRequest,
    CropItemRequest, TransportCalcRequest, PoolCreateRequest, PoolJoinRequest,
    StorageBookingRequest, AssistantQueryRequest
)
from backend.app.services.external_integrations import (
    PUNJAB_LOCATIONS, MSP_SCHEDULE, FESTIVAL_CALENDAR,
    get_osrm_route, get_weather_and_fire_intel
)

# Import AI/ML Inference module
AIML_DIR = os.path.join(ROOT_DIR, "ai-ml")
if AIML_DIR not in sys.path:
    sys.path.insert(0, AIML_DIR)
from models.inference import predict_crop_prices, assess_grain_image_quality

UPLOAD_DIR = os.path.join(ROOT_DIR, "backend", "uploads", "quality")
os.makedirs(UPLOAD_DIR, exist_ok=True)

app = FastAPI(
    title="AgriNEX API",
    description="AI-Powered Agriculture Intelligence & Smart Supply Chain Platform for Punjab",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=os.path.join(ROOT_DIR, "backend", "uploads")), name="uploads")


@app.on_event("startup")
def on_startup():
    init_and_seed_db()


def get_current_user(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication token missing or invalid")
    token = authorization.split(" ", 1)[1].strip()
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired session token")
    conn = get_connection()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (payload["sub"],)).fetchone()
    conn.close()
    if not user:
        raise HTTPException(status_code=401, detail="User account not found")
    return dict(user)


def get_optional_user(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        return None
    try:
        return get_current_user(authorization)
    except HTTPException:
        return None


def serialize_user(u: dict) -> dict:
    conn = get_connection()
    crops = [dict(r) for r in conn.execute("SELECT id, crop_name, quantity_quintals, expected_sell_window FROM user_crops WHERE user_id = ?", (u["id"],)).fetchall()]
    conn.close()
    return {
        "id": u["id"],
        "full_name": u["full_name"],
        "email": u["email"],
        "phone": u["phone"],
        "role": u["role"],
        "village": u["village"],
        "district": u["district"],
        "state": u["state"],
        "latitude": u["latitude"],
        "longitude": u["longitude"],
        "land_acres": u["land_acres"],
        "preferred_language": u["preferred_language"],
        "theme_preference": u["theme_preference"],
        "low_bandwidth_mode": bool(u["low_bandwidth_mode"]),
        "whatsapp_opt_in": bool(u["whatsapp_opt_in"]),
        "crops": crops,
        "created_at": u["created_at"]
    }


@app.get("/api/v1/health")
def health_check():
    return {"status": "ok", "service": "AgriNEX Backend", "timestamp": datetime.utcnow().isoformat()}


# ==================== AUTHENTICATION & PROFILE (FR-01, FR-02) ====================
@app.post("/api/v1/auth/register")
def register_user(req: RegisterRequest):
    conn = get_connection()
    existing = conn.execute("SELECT id FROM users WHERE email = ? OR phone = ?", (req.email.lower().strip(), req.phone.strip())).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=400, detail="An account with this email or phone number already exists")

    coords = PUNJAB_LOCATIONS.get(req.village, PUNJAB_LOCATIONS.get(req.district, (30.7446, 76.6468)))
    pw_hash = hash_password(req.password)
    cur = conn.execute(
        """INSERT INTO users (full_name, email, phone, password_hash, role, village, district, latitude, longitude, land_acres, preferred_language)
           VALUES (?,?,?,?,?,?,?,?,?,?,?)""",
        (req.full_name.strip(), req.email.lower().strip(), req.phone.strip(), pw_hash, req.role, req.village, req.district, coords[0], coords[1], req.land_acres, req.preferred_language)
    )
    user_id = cur.lastrowid
    valid_crops = [c.lower() for c in req.crops if c.lower() in ("wheat", "rice", "potato", "onion")] or ["wheat"]
    for c in valid_crops:
        conn.execute("INSERT INTO user_crops (user_id, crop_name, quantity_quintals) VALUES (?,?,?)", (user_id, c, 50.0))

    conn.execute(
        "INSERT INTO notifications (user_id, category, title, message) VALUES (?,?,?,?)",
        (user_id, "account", "Welcome to AgriNEX", f"Account created for {req.full_name}. Personalized mandi & AI price tracking is active.")
    )
    conn.commit()
    user = dict(conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone())
    conn.close()

    token = create_access_token(user["id"], user["email"], user["role"])
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@app.post("/api/v1/auth/login")
def login_user(req: LoginRequest):
    conn = get_connection()
    row = conn.execute("SELECT * FROM users WHERE email = ?", (req.email.lower().strip(),)).fetchone()
    conn.close()
    if not row or not verify_password(req.password, row["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    user = dict(row)
    token = create_access_token(user["id"], user["email"], user["role"])
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@app.get("/api/v1/auth/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return serialize_user(current_user)


@app.put("/api/v1/profile")
def update_profile(req: ProfileUpdateRequest, current_user: dict = Depends(get_current_user)):
    conn = get_connection()
    updates = {}
    for field in ["full_name", "phone", "village", "district", "land_acres", "preferred_language", "theme_preference"]:
        val = getattr(req, field)
        if val is not None:
            updates[field] = val
    if req.low_bandwidth_mode is not None:
        updates["low_bandwidth_mode"] = 1 if req.low_bandwidth_mode else 0
    if req.whatsapp_opt_in is not None:
        updates["whatsapp_opt_in"] = 1 if req.whatsapp_opt_in else 0
    if "village" in updates or "district" in updates:
        loc_key = updates.get("village", current_user["village"])
        coords = PUNJAB_LOCATIONS.get(loc_key, PUNJAB_LOCATIONS.get(updates.get("district", current_user["district"]), (30.7446, 76.6468)))
        updates["latitude"], updates["longitude"] = coords

    if updates:
        set_clause = ", ".join([f"{k} = ?" for k in updates.keys()])
        vals = list(updates.values()) + [datetime.utcnow().isoformat(), current_user["id"]]
        conn.execute(f"UPDATE users SET {set_clause}, updated_at = ? WHERE id = ?", vals)
        conn.commit()

    updated = dict(conn.execute("SELECT * FROM users WHERE id = ?", (current_user["id"],)).fetchone())
    conn.close()
    return serialize_user(updated)


@app.post("/api/v1/profile/password")
def change_password(req: PasswordChangeRequest, current_user: dict = Depends(get_current_user)):
    if not verify_password(req.current_password, current_user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    conn = get_connection()
    conn.execute("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", (hash_password(req.new_password), datetime.utcnow().isoformat(), current_user["id"]))
    conn.execute("INSERT INTO notifications (user_id, category, title, message) VALUES (?,?,?,?)", (current_user["id"], "account", "Password Updated", "Your AgriNEX account password was changed successfully."))
    conn.commit()
    conn.close()
    return {"message": "Password updated successfully"}


@app.post("/api/v1/profile/crops")
def add_user_crop(req: CropItemRequest, current_user: dict = Depends(get_current_user)):
    crop = req.crop_name.lower().strip()
    if crop not in ("wheat", "rice", "potato", "onion"):
        raise HTTPException(status_code=400, detail="Crop must be one of: wheat, rice, potato, onion")
    conn = get_connection()
    conn.execute(
        "INSERT INTO user_crops (user_id, crop_name, quantity_quintals, expected_sell_window) VALUES (?,?,?,?)",
        (current_user["id"], crop, req.quantity_quintals, req.expected_sell_window)
    )
    conn.commit()
    conn.close()
    return serialize_user(current_user)


@app.delete("/api/v1/profile/crops/{crop_id}")
def delete_user_crop(crop_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_connection()
    conn.execute("DELETE FROM user_crops WHERE id = ? AND user_id = ?", (crop_id, current_user["id"]))
    conn.commit()
    conn.close()
    return serialize_user(current_user)


# ==================== MODULE 1: AI CROP PRICE PREDICTION (FR-03, FR-04) ====================
@app.get("/api/v1/predictions")
def get_price_prediction(
    crop: str = Query(default="wheat"),
    mandi_id: str = Query(default="MND-LDH"),
    horizon_days: int = Query(default=14, ge=7, le=14),
    user: Optional[dict] = Depends(get_optional_user)
):
    try:
        result = predict_crop_prices(crop=crop, mandi_id=mandi_id, horizon_days=horizon_days)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    conn = get_connection()
    conn.execute(
        """INSERT INTO forecast_records (user_id, crop, mandi_id, horizon_days, best_selling_date, predicted_peak_price, model_used, mape_pct, forecast_json)
           VALUES (?,?,?,?,?,?,?,?,?)""",
        (
            user["id"] if user else None,
            result["crop"],
            result["mandi_id"],
            horizon_days,
            result["best_selling_day"]["date"],
            result["best_selling_day"]["predicted_modal_price"],
            "PyTorch LSTM + Bahdanau Attention",
            result["evaluation_metrics"].get("lstm_mape_pct", 2.9),
            json.dumps(result["forecast"])
        )
    )
    conn.commit()
    conn.close()
    return result


# ==================== MODULE 2: SMART MANDI INTELLIGENCE (FR-05, FR-06, FR-07) ====================
@app.get("/api/v1/mandis")
def list_mandis():
    conn = get_connection()
    rows = [dict(r) for r in conn.execute("SELECT * FROM mandis").fetchall()]
    conn.close()
    return {"mandis": rows, "source": "Punjab Mandi Board / Agmarknet"}


@app.get("/api/v1/mandis/compare")
def compare_mandis(
    crop: str = Query(default="wheat"),
    quantity_quintals: float = Query(default=100.0, gt=0),
    origin_village: str = Query(default="Kharar"),
    diesel_price_inr: float = Query(default=87.65, gt=0)
):
    crop = crop.lower().strip()
    if crop not in ("wheat", "rice", "potato", "onion"):
        raise HTTPException(status_code=400, detail="Unsupported crop")

    origin_coords = PUNJAB_LOCATIONS.get(origin_village, (30.7446, 76.6468))
    conn = get_connection()
    mandis = [dict(r) for r in conn.execute("SELECT * FROM mandis").fetchall()]
    comparisons = []

    for m in mandis:
        latest = conn.execute(
            "SELECT * FROM mandi_prices WHERE mandi_id = ? AND crop = ? ORDER BY price_date DESC LIMIT 1",
            (m["id"], crop)
        ).fetchone()
        prev = conn.execute(
            "SELECT modal_price FROM mandi_prices WHERE mandi_id = ? AND crop = ? ORDER BY price_date DESC LIMIT 1 OFFSET 7",
            (m["id"], crop)
        ).fetchone()
        if not latest:
            continue
        latest = dict(latest)
        modal_price = float(latest["modal_price"])
        prev_price = float(prev["modal_price"]) if prev else modal_price
        week_change_pct = round(((modal_price - prev_price) / max(prev_price, 1.0)) * 100.0, 2)

        route = get_osrm_route(origin_coords[0], origin_coords[1], m["latitude"], m["longitude"])
        dist_km = route["distance_km"]
        # Tractor-trolley fuel consumption ~ 4.2 km/L round-trip factor
        fuel_cost = round(((dist_km * 2.0) / 4.2) * diesel_price_inr, 2)
        labour_and_toll = round(quantity_quintals * 12.0 + (150.0 if dist_km > 45 else 50.0), 2)
        transport_cost = round(fuel_cost + labour_and_toll, 2)

        gross_revenue = round(modal_price * quantity_quintals, 2)
        # Punjab APMC statutory charges: Arhti commission (2.5%), Market Fee (2%), RDF (2%)
        # Note: For MSP wheat/paddy procured by govt agencies, statutory fees are borne by buyer/agency; for private/horticulture trade, transparent breakdown is shown.
        msp_info = MSP_SCHEDULE[crop]
        statutory_deduction = 0.0 if msp_info["statutory"] else round(gross_revenue * ((m["arhti_commission_pct"] + m["market_fee_pct"] + m["rural_dev_fee_pct"]) / 100.0), 2)
        net_profit = round(gross_revenue - transport_cost - statutory_deduction, 2)
        net_per_qtl = round(net_profit / quantity_quintals, 2)

        comparisons.append({
            "mandi_id": m["id"],
            "mandi_name": m["name"],
            "district": m["district"],
            "latitude": m["latitude"],
            "longitude": m["longitude"],
            "price_date": latest["price_date"],
            "min_price": latest["min_price"],
            "modal_price": modal_price,
            "max_price": latest["max_price"],
            "arrivals_qtls": latest["arrivals_qtls"],
            "week_change_pct": week_change_pct,
            "distance_km": dist_km,
            "route_provider": route["provider"],
            "gross_revenue_inr": gross_revenue,
            "transport_cost_inr": transport_cost,
            "apmc_charges_inr": statutory_deduction,
            "net_profit_inr": net_profit,
            "net_realization_per_qtl": net_per_qtl,
            "avg_unloading_wait_hrs": m["avg_unloading_wait_hrs"],
            "arhti_transparency_note": f"Arhti Commission: {m['arhti_commission_pct']}% | Market Fee: {m['market_fee_pct']}% | RDF: {m['rural_dev_fee_pct']}% ({'Borne by Govt Agency on MSP Procurement' if msp_info['statutory'] else 'Applicable on Open Auction'})",
            "data_source": latest["source_name"]
        })

    conn.close()
    comparisons.sort(key=lambda x: x["net_profit_inr"], reverse=True)
    best = comparisons[0] if comparisons else None

    return {
        "crop": crop,
        "quantity_quintals": quantity_quintals,
        "origin_village": origin_village,
        "msp_reference": MSP_SCHEDULE[crop],
        "festival_signals": FESTIVAL_CALENDAR,
        "best_mandi": best,
        "comparisons": comparisons,
        "last_updated": datetime.utcnow().isoformat()
    }


# ==================== MODULE 3: TRANSPORTATION OPTIMIZATION & POOLING (FR-08, FR-14) ====================
@app.post("/api/v1/transport/calculate")
def calculate_transport(req: TransportCalcRequest):
    conn = get_connection()
    mandi = conn.execute("SELECT * FROM mandis WHERE id = ?", (req.destination_mandi_id,)).fetchone()
    latest = conn.execute(
        "SELECT modal_price FROM mandi_prices WHERE mandi_id = ? AND crop = ? ORDER BY price_date DESC LIMIT 1",
        (req.destination_mandi_id, req.crop.lower())
    ).fetchone()
    conn.close()
    if not mandi:
        raise HTTPException(status_code=404, detail="Destination mandi not found")

    mandi = dict(mandi)
    origin_coords = PUNJAB_LOCATIONS.get(req.origin_village, (30.7446, 76.6468))
    route = get_osrm_route(origin_coords[0], origin_coords[1], mandi["latitude"], mandi["longitude"])
    dist_km = route["distance_km"]

    mileage_map = {
        "Tractor-Trolley (80 Qtl)": 4.2,
        "Mini-Truck 407 (45 Qtl)": 7.5,
        "Pickup Bolero (20 Qtl)": 11.5,
        "Heavy Truck (160 Qtl)": 3.6
    }
    km_per_l = mileage_map.get(req.vehicle_type, 4.5)
    round_trip_km = round(dist_km * 2.0, 2)
    fuel_litres = round(round_trip_km / km_per_l, 2)
    fuel_cost = round(fuel_litres * req.diesel_price_inr, 2)
    total_transport_cost = round(fuel_cost + req.labour_cost_inr + req.toll_cost_inr, 2)
    cost_per_qtl = round(total_transport_cost / req.quantity_quintals, 2)

    modal_price = float(latest["modal_price"]) if latest else 2425.0
    gross_revenue = round(modal_price * req.quantity_quintals, 2)
    net_profit = round(gross_revenue - total_transport_cost, 2)

    # Pooled savings estimate (sharing 80 Qtl trolley at 85% utilization)
    pooled_cost_per_qtl = round(total_transport_cost / max(req.quantity_quintals, 68.0), 2)
    pooling_savings = round(max(0.0, (cost_per_qtl - pooled_cost_per_qtl) * req.quantity_quintals), 2)

    return {
        "origin_village": req.origin_village,
        "origin_coords": {"lat": origin_coords[0], "lon": origin_coords[1]},
        "destination_mandi": mandi,
        "distance_km": dist_km,
        "round_trip_km": round_trip_km,
        "estimated_duration_min": route["duration_min"],
        "route_provider": route["provider"],
        "vehicle_type": req.vehicle_type,
        "fuel_litres_required": fuel_litres,
        "diesel_price_inr": req.diesel_price_inr,
        "fuel_cost_inr": fuel_cost,
        "labour_cost_inr": req.labour_cost_inr,
        "toll_cost_inr": req.toll_cost_inr,
        "total_transport_cost_inr": total_transport_cost,
        "cost_per_quintal_inr": cost_per_qtl,
        "modal_price_inr": modal_price,
        "gross_revenue_inr": gross_revenue,
        "net_profit_inr": net_profit,
        "shared_pooling_potential_savings_inr": pooling_savings
    }


@app.get("/api/v1/transport/pools")
def list_transport_pools():
    conn = get_connection()
    pools = [dict(r) for r in conn.execute("SELECT * FROM transport_pools ORDER BY created_at DESC").fetchall()]
    for p in pools:
        members = [dict(m) for m in conn.execute("SELECT farmer_name, reserved_qtls, cost_share FROM transport_pool_members WHERE pool_id = ?", (p["id"],)).fetchall()]
        p["members"] = members
    conn.close()
    return {"pools": pools}


@app.post("/api/v1/transport/pools")
def create_transport_pool(req: PoolCreateRequest, current_user: dict = Depends(get_current_user)):
    if req.creator_reserved_qtls > req.total_capacity_qtls:
        raise HTTPException(status_code=400, detail="Reserved quantity cannot exceed total vehicle capacity")
    conn = get_connection()
    mandi = conn.execute("SELECT * FROM mandis WHERE id = ?", (req.destination_mandi_id,)).fetchone()
    if not mandi:
        conn.close()
        raise HTTPException(status_code=404, detail="Mandi not found")
    mandi = dict(mandi)
    origin_coords = PUNJAB_LOCATIONS.get(req.origin_village, (30.7446, 76.6468))
    route = get_osrm_route(origin_coords[0], origin_coords[1], mandi["latitude"], mandi["longitude"])
    total_cost = round(((route["distance_km"] * 2.0) / 4.2) * req.diesel_price_inr + 800.0, 2)
    cost_per_qtl = round(total_cost / req.total_capacity_qtls, 2)
    avail = round(req.total_capacity_qtls - req.creator_reserved_qtls, 2)

    cur = conn.execute(
        """INSERT INTO transport_pools (creator_id, creator_name, origin_village, destination_mandi_id, destination_mandi_name, crop, vehicle_type, total_capacity_qtls, available_capacity_qtls, departure_date, estimated_total_cost, cost_per_quintal, distance_km, route_provider, status)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (current_user["id"], current_user["full_name"], req.origin_village, mandi["id"], mandi["name"], req.crop.lower(), req.vehicle_type, req.total_capacity_qtls, avail, req.departure_date, total_cost, cost_per_qtl, route["distance_km"], route["provider"], "open" if avail > 0 else "full")
    )
    pool_id = cur.lastrowid
    conn.execute(
        "INSERT INTO transport_pool_members (pool_id, user_id, farmer_name, reserved_qtls, cost_share) VALUES (?,?,?,?,?)",
        (pool_id, current_user["id"], current_user["full_name"], req.creator_reserved_qtls, round(req.creator_reserved_qtls * cost_per_qtl, 2))
    )
    conn.commit()
    conn.close()
    return {"message": "Shared transport pool created", "pool_id": pool_id}


@app.post("/api/v1/transport/pools/{pool_id}/join")
def join_transport_pool(pool_id: int, req: PoolJoinRequest, current_user: dict = Depends(get_current_user)):
    conn = get_connection()
    pool = conn.execute("SELECT * FROM transport_pools WHERE id = ?", (pool_id,)).fetchone()
    if not pool:
        conn.close()
        raise HTTPException(status_code=404, detail="Transport pool not found")
    pool = dict(pool)
    if req.reserved_qtls > pool["available_capacity_qtls"]:
        conn.close()
        raise HTTPException(status_code=400, detail=f"Only {pool['available_capacity_qtls']} quintals space left in this trolley")

    new_avail = round(pool["available_capacity_qtls"] - req.reserved_qtls, 2)
    new_status = "full" if new_avail <= 0 else "open"
    cost_share = round(req.reserved_qtls * pool["cost_per_quintal"], 2)

    conn.execute("UPDATE transport_pools SET available_capacity_qtls = ?, status = ? WHERE id = ?", (new_avail, new_status, pool_id))
    conn.execute(
        "INSERT INTO transport_pool_members (pool_id, user_id, farmer_name, reserved_qtls, cost_share) VALUES (?,?,?,?,?)",
        (pool_id, current_user["id"], current_user["full_name"], req.reserved_qtls, cost_share)
    )
    conn.execute(
        "INSERT INTO notifications (user_id, category, title, message) VALUES (?,?,?,?)",
        (current_user["id"], "transport", "Joined Shared Tractor-Trolley Pool", f"Reserved {req.reserved_qtls} Qtl to {pool['destination_mandi_name']} (Est. share: ₹{cost_share}).")
    )
    conn.commit()
    conn.close()
    return {"message": "Joined transport pool successfully", "cost_share_inr": cost_share, "remaining_capacity_qtls": new_avail}


# ==================== MODULE 4: AI CROP QUALITY ASSESSMENT (FR-10) ====================
@app.post("/api/v1/quality/assess")
async def assess_crop_quality(
    crop: str = Form(default="wheat"),
    moisture_pct: float = Form(default=11.8),
    foreign_matter_pct: float = Form(default=0.8),
    image: UploadFile = File(...),
    current_user: dict = Depends(get_current_user)
):
    allowed_ext = {".jpg", ".jpeg", ".png", ".webp"}
    ext = os.path.splitext(image.filename or "sample.png")[1].lower()
    if ext not in allowed_ext:
        raise HTTPException(status_code=400, detail="Only JPG, PNG, or WEBP grain images are accepted")

    safe_name = f"{uuid.uuid4().hex}{ext}"
    file_path = os.path.join(UPLOAD_DIR, safe_name)
    content = await image.read()
    if len(content) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Image size exceeds 8 MB limit")
    with open(file_path, "wb") as f:
        f.write(content)

    try:
        assessment = assess_grain_image_quality(file_path, crop=crop, moisture_pct=moisture_pct, foreign_matter_pct=foreign_matter_pct)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Image analysis failed: {str(e)}")

    conn = get_connection()
    cur = conn.execute(
        """INSERT INTO quality_reports (user_id, crop, image_filename, measured_moisture_pct, foreign_matter_pct, visual_quality_score, assigned_grade, total_dockage_pct, report_json)
           VALUES (?,?,?,?,?,?,?,?,?)""",
        (
            current_user["id"],
            assessment["crop"],
            safe_name,
            assessment["measured_moisture_pct"],
            assessment["foreign_matter_pct"],
            assessment["visual_quality_score"],
            assessment["grade"],
            assessment["dockage_breakdown"]["total_dockage_pct"],
            json.dumps(assessment)
        )
    )
    report_id = cur.lastrowid
    conn.commit()
    conn.close()

    assessment["report_id"] = report_id
    assessment["image_url"] = f"/uploads/quality/{safe_name}"
    return assessment


@app.get("/api/v1/quality/reports")
def list_quality_reports(current_user: dict = Depends(get_current_user)):
    conn = get_connection()
    rows = [dict(r) for r in conn.execute("SELECT * FROM quality_reports WHERE user_id = ? ORDER BY created_at DESC", (current_user["id"],)).fetchall()]
    conn.close()
    for r in rows:
        r["details"] = json.loads(r["report_json"])
        r["image_url"] = f"/uploads/quality/{r['image_filename']}"
    return {"reports": rows}


# ==================== MODULE 5: SMART STORAGE MANAGEMENT (FR-11, FR-16) ====================
@app.get("/api/v1/storage/facilities")
def list_storage_facilities(crop: Optional[str] = None, district: Optional[str] = None):
    conn = get_connection()
    query = "SELECT * FROM storage_facilities WHERE 1=1"
    params = []
    if crop:
        query += " AND supported_crops LIKE ?"
        params.append(f"%{crop.lower().strip()}%")
    if district:
        query += " AND district LIKE ?"
        params.append(f"%{district.strip()}%")
    facilities = [dict(r) for r in conn.execute(query, params).fetchall()]
    for f in facilities:
        f["occupancy_pct"] = round(((f["total_capacity_qtls"] - f["available_capacity_qtls"]) / max(f["total_capacity_qtls"], 1.0)) * 100.0, 1)
    conn.close()
    return {"facilities": facilities}


@app.post("/api/v1/storage/bookings")
def create_storage_booking(req: StorageBookingRequest, current_user: dict = Depends(get_current_user)):
    conn = get_connection()
    fac = conn.execute("SELECT * FROM storage_facilities WHERE id = ?", (req.facility_id,)).fetchone()
    if not fac:
        conn.close()
        raise HTTPException(status_code=404, detail="Storage facility not found")
    fac = dict(fac)
    if req.quantity_qtls > fac["available_capacity_qtls"]:
        conn.close()
        raise HTTPException(status_code=400, detail=f"Requested quantity exceeds available capacity ({fac['available_capacity_qtls']} Qtl)")

    est_cost = round(req.quantity_qtls * fac["rate_per_qtl_month"] * req.duration_months, 2)
    cur = conn.execute(
        """INSERT INTO storage_bookings (user_id, facility_id, facility_name, crop, quantity_qtls, duration_months, estimated_cost, status)
           VALUES (?,?,?,?,?,?,?,?)""",
        (current_user["id"], fac["id"], fac["name"], req.crop.lower(), req.quantity_qtls, req.duration_months, est_cost, "requested")
    )
    booking_id = cur.lastrowid
    conn.execute("UPDATE storage_facilities SET available_capacity_qtls = available_capacity_qtls - ? WHERE id = ?", (req.quantity_qtls, fac["id"]))
    conn.execute(
        "INSERT INTO notifications (user_id, category, title, message) VALUES (?,?,?,?)",
        (current_user["id"], "storage", "Storage Booking Request Submitted", f"Requested {req.quantity_qtls} Qtl of {req.crop.title()} at {fac['name']} for {req.duration_months} month(s) (Est. ₹{est_cost}).")
    )
    conn.commit()
    conn.close()
    return {"message": "Storage booking request submitted", "booking_id": booking_id, "estimated_cost_inr": est_cost}


@app.get("/api/v1/storage/bookings")
def list_user_bookings(current_user: dict = Depends(get_current_user)):
    conn = get_connection()
    rows = [dict(r) for r in conn.execute("SELECT * FROM storage_bookings WHERE user_id = ? ORDER BY created_at DESC", (current_user["id"],)).fetchall()]
    conn.close()
    return {"bookings": rows}


# ==================== MODULE 6 & DASHBOARD: EXTERNAL DATA + PERSONALIZED OVERVIEW ====================
@app.get("/api/v1/external/intel")
def external_intel(district: str = "Sahibzada Ajit Singh Nagar"):
    coords = PUNJAB_LOCATIONS.get(district, (30.7446, 76.6468))
    return get_weather_and_fire_intel(district, coords[0], coords[1])


@app.get("/api/v1/dashboard")
def get_dashboard(current_user: dict = Depends(get_current_user)):
    user_data = serialize_user(current_user)
    primary_crop = user_data["crops"][0]["crop_name"] if user_data["crops"] else "wheat"
    primary_qty = user_data["crops"][0]["quantity_quintals"] if user_data["crops"] else 100.0

    mandi_cmp = compare_mandis(crop=primary_crop, quantity_quintals=primary_qty, origin_village=user_data["village"])
    best_mandi = mandi_cmp["best_mandi"]
    forecast = predict_crop_prices(crop=primary_crop, mandi_id=best_mandi["mandi_id"] if best_mandi else "MND-LDH", horizon_days=7)
    intel = get_weather_and_fire_intel(user_data["district"], user_data["latitude"], user_data["longitude"])

    conn = get_connection()
    notifs = [dict(r) for r in conn.execute("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 6", (current_user["id"],)).fetchall()]
    bookings = [dict(r) for r in conn.execute("SELECT * FROM storage_bookings WHERE user_id = ? ORDER BY created_at DESC LIMIT 3", (current_user["id"],)).fetchall()]
    pools = [dict(r) for r in conn.execute("SELECT * FROM transport_pools WHERE status = 'open' ORDER BY created_at DESC LIMIT 3").fetchall()]
    conn.close()

    return {
        "user": user_data,
        "primary_crop": primary_crop,
        "primary_quantity_qtls": primary_qty,
        "best_mandi": best_mandi,
        "top_mandis": mandi_cmp["comparisons"][:4],
        "forecast_7d": forecast,
        "weather_and_fire": intel,
        "active_storage_bookings": bookings,
        "open_transport_pools": pools,
        "notifications": notifs
    }


# ==================== SEARCH BAR & NOTIFICATIONS ====================
@app.get("/api/v1/search")
def global_search(q: str = Query(..., min_length=1)):
    term = q.lower().strip()
    conn = get_connection()
    mandis = [dict(r) for r in conn.execute("SELECT id, name, district FROM mandis WHERE LOWER(name) LIKE ? OR LOWER(district) LIKE ?", (f"%{term}%", f"%{term}%")).fetchall()]
    storages = [dict(r) for r in conn.execute("SELECT id, name, facility_type, district, supported_crops FROM storage_facilities WHERE LOWER(name) LIKE ? OR LOWER(district) LIKE ? OR LOWER(supported_crops) LIKE ?", (f"%{term}%", f"%{term}%", f"%{term}%")).fetchall()]
    conn.close()

    crops_catalog = [
        {"id": "wheat", "name": "Wheat (ਕਣਕ / गेहूं)", "msp": 2425.0, "route": "/price-prediction?crop=wheat"},
        {"id": "rice", "name": "Rice / Paddy (ਝੋਨਾ / धान)", "msp": 2320.0, "route": "/price-prediction?crop=rice"},
        {"id": "potato", "name": "Potato (ਆਲੂ / आलू)", "msp": 0.0, "route": "/price-prediction?crop=potato"},
        {"id": "onion", "name": "Onion (ਪਿਆਜ਼ / प्याज)", "msp": 0.0, "route": "/price-prediction?crop=onion"},
    ]
    matched_crops = [c for c in crops_catalog if term in c["id"] or term in c["name"].lower()]

    services_catalog = [
        {"name": "AI Crop Price Prediction (7–14 Days)", "route": "/price-prediction"},
        {"name": "Smart Mandi Net-Profit Comparison", "route": "/mandi-intelligence"},
        {"name": "OSRM Transportation & Tractor-Trolley Pooling", "route": "/transportation"},
        {"name": "AI Grain Quality & Moisture Assessment", "route": "/quality-assessment"},
        {"name": "Cold Storage & Warehouse Discovery", "route": "/storage"},
        {"name": "Multilingual Farmer Voice & WhatsApp Assistant", "route": "/assistant"},
    ]
    matched_services = [s for s in services_catalog if term in s["name"].lower()]

    return {
        "query": q,
        "crops": matched_crops,
        "mandis": mandis,
        "storage_facilities": storages,
        "services": matched_services
    }


@app.get("/api/v1/notifications")
def list_notifications(current_user: dict = Depends(get_current_user)):
    conn = get_connection()
    rows = [dict(r) for r in conn.execute("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC", (current_user["id"],)).fetchall()]
    conn.close()
    return {"notifications": rows}


@app.post("/api/v1/notifications/{notif_id}/read")
def mark_notification_read(notif_id: int, current_user: dict = Depends(get_current_user)):
    conn = get_connection()
    conn.execute("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?", (notif_id, current_user["id"]))
    conn.commit()
    conn.close()
    return {"status": "read"}


# ==================== MODULE 7: FARMER ASSISTANT, WHATSAPP & IVR WEBHOOKS (FR-12, FR-13) ====================
@app.post("/api/v1/assistant/chat")
def farmer_assistant_chat(req: AssistantQueryRequest, user: Optional[dict] = Depends(get_optional_user)):
    msg = req.message.lower().strip()
    lang = req.language if req.language in ("en", "hi", "pa") else "en"
    village = user["village"] if user else "Kharar"

    detected_crop = "wheat"
    for c, kws in [
        ("wheat", ["wheat", "kanak", "ਕਣਕ", "गेहूं"]),
        ("rice", ["rice", "paddy", "basmati", "jhona", "ਝੋਨਾ", "धान"]),
        ("potato", ["potato", "aloo", "ਆਲੂ", "आलू"]),
        ("onion", ["onion", "pyaz", "ਪਿਆਜ਼", "प्याज"]),
    ]:
        if any(k in msg for k in kws):
            detected_crop = c
            break

    cmp_data = compare_mandis(crop=detected_crop, quantity_quintals=100.0, origin_village=village)
    best = cmp_data["best_mandi"]
    fc = predict_crop_prices(crop=detected_crop, mandi_id=best["mandi_id"] if best else "MND-LDH", horizon_days=7)

    if lang == "pa":
        reply = "\n".join([
            f"ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! {detected_crop.upper()} ਲਈ ਤਾਜ਼ਾ ਪੰਜਾਬ ਮੰਡੀ ਵਿਸ਼ਲੇਸ਼ਣ:",
            f"• ਸਭ ਤੋਂ ਵਧੀਆ ਮੰਡੀ: {best['mandi_name']} — ਮੌਜੂਦਾ ਭਾਅ ₹{best['modal_price']}/ਕੁਇੰਟਲ (100 ਕੁਇੰਟਲ 'ਤੇ ਅਨੁਮਾਨਿਤ ਸ਼ੁੱਧ ਮੁਨਾਫ਼ਾ ₹{best['net_profit_inr']:,})।",
            f"• AI 7-ਦਿਨ ਭਵਿੱਖਬਾਣੀ: {fc['best_selling_day']['date']} ਨੂੰ ਸਭ ਤੋਂ ਵੱਧ ₹{fc['best_selling_day']['predicted_modal_price']}/ਕੁਇੰਟਲ ਰਹਿਣ ਦੀ ਉਮੀਦ ਹੈ।",
            "• ਸਲਾਹ: ਜੇਕਰ ਨਮੀ 12% ਤੋਂ ਘੱਟ ਹੈ ਤਾਂ ਸਿੱਧੀ ਵਿਕਰੀ ਜਾਂ ਸਾਂਝੀ ਟਰਾਲੀ ਪੂਲਿੰਗ ਨਾਲ ₹1,200+ ਤੱਕ ਬਚਤ ਹੋ ਸਕਦੀ ਹੈ।"
        ])
    elif lang == "hi":
        reply = "\n".join([
            f"नमस्ते किसान भाई! {detected_crop.upper()} के लिए ताज़ा पंजाब मंडी विश्लेषण:",
            f"• सर्वश्रेष्ठ मंडी: {best['mandi_name']} — वर्तमान भाव ₹{best['modal_price']}/क्विंटल (100 क्विंटल पर अनुमानित शुद्ध लाभ ₹{best['net_profit_inr']:,})।",
            f"• AI 7-दिन पूर्वानुमान: {fc['best_selling_day']['date']} को अधिकतम ₹{fc['best_selling_day']['predicted_modal_price']}/क्विंटल तक जाने का अनुमान है।",
            "• सुझाव: मंडी ले जाने से पहले नमी की जांच करें और साझा ट्रैक्टर-ट्रॉली पूल से परिवहन खर्च बचाएं।"
        ])
    else:
        reply = "\n".join([
            f"Here is your live AgriNEX intelligence for {detected_crop.upper()} from {village}:",
            f"• Top Net-Profit Mandi: {best['mandi_name']} at ₹{best['modal_price']}/Quintal (Estimated Net Profit for 100 Qtl: ₹{best['net_profit_inr']:,} after ₹{best['transport_cost_inr']:,} transport).",
            f"• 7-Day AI Forecast Peak: ₹{fc['best_selling_day']['predicted_modal_price']}/Quintal projected on {fc['best_selling_day']['date']}.",
            "• Actionable Tip: Check grain moisture before dispatch and use Shared Tractor-Trolley Pooling to cut freight costs."
        ])

    return {
        "reply": reply,
        "language": lang,
        "detected_crop": detected_crop,
        "recommended_mandi": best["mandi_name"] if best else None,
        "recommended_sell_date": fc["best_selling_day"]["date"],
        "channels": {
            "web_voice": "Active (Browser Web Speech API)",
            "whatsapp_webhook": "/api/v1/webhooks/whatsapp",
            "ivr_webhook": "/api/v1/webhooks/ivr"
        }
    }


@app.post("/api/v1/webhooks/whatsapp")
def whatsapp_bot_webhook(Body: str = Form(default="wheat"), From: str = Form(default="+910000000000")):
    """Twilio-compatible WhatsApp Chatbot Webhook for low-literacy & field farmer queries."""
    res = farmer_assistant_chat(AssistantQueryRequest(message=Body, language="pa"), user=None)
    return {"to": From, "channel": "whatsapp", "message": res["reply"], "configured": bool(settings.TWILIO_ACCOUNT_SID)}


@app.post("/api/v1/webhooks/ivr")
def ivr_voice_webhook(Digits: str = Form(default="1")):
    """TwiML-compatible IVR menu (Press 1: Wheat, 2: Rice, 3: Potato, 4: Onion)."""
    crop_map = {"1": "wheat", "2": "rice", "3": "potato", "4": "onion"}
    crop = crop_map.get(Digits, "wheat")
    cmp_data = compare_mandis(crop=crop, quantity_quintals=100.0)
    best = cmp_data["best_mandi"]
    prompt_text = f"AgriNEX Punjab IVR: Top mandi for {crop} today is {best['mandi_name']} at Rupees {best['modal_price']} per quintal."
    return {"digits": Digits, "crop": crop, "ivr_spoken_response": prompt_text}
