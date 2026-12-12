-- AgriNEX Relational Database Schema (PostgreSQL & SQLite Compatible)
-- Covers PRD Functional Requirements FR-01 through FR-16

CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) UNIQUE NOT NULL,
    phone VARCHAR(24) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'farmer', -- farmer | fpo | transporter | warehouse_operator | admin
    village VARCHAR(120) NOT NULL DEFAULT 'Kharar',
    district VARCHAR(80) NOT NULL DEFAULT 'Sahibzada Ajit Singh Nagar',
    state VARCHAR(60) NOT NULL DEFAULT 'Punjab',
    latitude REAL NOT NULL DEFAULT 30.7446,
    longitude REAL NOT NULL DEFAULT 76.6468,
    land_acres REAL NOT NULL DEFAULT 5.0,
    preferred_language VARCHAR(8) NOT NULL DEFAULT 'en', -- en | hi | pa
    theme_preference VARCHAR(12) NOT NULL DEFAULT 'light', -- light | dark
    low_bandwidth_mode INTEGER NOT NULL DEFAULT 0,
    whatsapp_opt_in INTEGER NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_crops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    crop_name VARCHAR(40) NOT NULL, -- wheat | rice | potato | onion
    quantity_quintals REAL NOT NULL DEFAULT 50.0,
    expected_sell_window VARCHAR(40) DEFAULT 'Next 14 Days',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mandis (
    id VARCHAR(24) PRIMARY KEY,
    name VARCHAR(140) NOT NULL,
    district VARCHAR(80) NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    arhti_commission_pct REAL NOT NULL DEFAULT 2.5,
    market_fee_pct REAL NOT NULL DEFAULT 2.0,
    rural_dev_fee_pct REAL NOT NULL DEFAULT 2.0,
    avg_unloading_wait_hrs REAL NOT NULL DEFAULT 3.0,
    source_label VARCHAR(120) DEFAULT 'Punjab Mandi Board / Agmarknet'
);

CREATE TABLE IF NOT EXISTS mandi_prices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mandi_id VARCHAR(24) NOT NULL REFERENCES mandis(id) ON DELETE CASCADE,
    crop VARCHAR(40) NOT NULL,
    price_date DATE NOT NULL,
    min_price REAL NOT NULL,
    modal_price REAL NOT NULL,
    max_price REAL NOT NULL,
    arrivals_qtls REAL NOT NULL DEFAULT 0,
    msp_reference REAL NOT NULL DEFAULT 0,
    source_name VARCHAR(100) DEFAULT 'Agmarknet Official Feed',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mandi_prices_lookup ON mandi_prices(crop, mandi_id, price_date);

CREATE TABLE IF NOT EXISTS forecast_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    crop VARCHAR(40) NOT NULL,
    mandi_id VARCHAR(24) NOT NULL,
    horizon_days INTEGER NOT NULL,
    best_selling_date DATE NOT NULL,
    predicted_peak_price REAL NOT NULL,
    model_used VARCHAR(80) NOT NULL,
    mape_pct REAL NOT NULL,
    forecast_json TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transport_pools (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    creator_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    creator_name VARCHAR(120) NOT NULL,
    origin_village VARCHAR(120) NOT NULL,
    destination_mandi_id VARCHAR(24) NOT NULL REFERENCES mandis(id),
    destination_mandi_name VARCHAR(140) NOT NULL,
    crop VARCHAR(40) NOT NULL,
    vehicle_type VARCHAR(60) NOT NULL, -- Tractor-Trolley (80 Qtl) | Mini-Truck 407 (45 Qtl) | Heavy Truck (160 Qtl)
    total_capacity_qtls REAL NOT NULL,
    available_capacity_qtls REAL NOT NULL,
    departure_date DATE NOT NULL,
    estimated_total_cost REAL NOT NULL,
    cost_per_quintal REAL NOT NULL,
    distance_km REAL NOT NULL,
    route_provider VARCHAR(60) NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'open', -- open | full | completed
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transport_pool_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pool_id INTEGER NOT NULL REFERENCES transport_pools(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    farmer_name VARCHAR(120) NOT NULL,
    reserved_qtls REAL NOT NULL,
    cost_share REAL NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS quality_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    crop VARCHAR(40) NOT NULL,
    image_filename VARCHAR(255) NOT NULL,
    measured_moisture_pct REAL NOT NULL,
    foreign_matter_pct REAL NOT NULL,
    visual_quality_score REAL NOT NULL,
    assigned_grade VARCHAR(80) NOT NULL,
    total_dockage_pct REAL NOT NULL,
    report_json TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS storage_facilities (
    id VARCHAR(24) PRIMARY KEY,
    name VARCHAR(140) NOT NULL,
    facility_type VARCHAR(40) NOT NULL, -- Cold Storage | Dry Scientific Warehouse | FPO Silo
    district VARCHAR(80) NOT NULL,
    address VARCHAR(200) NOT NULL,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    supported_crops VARCHAR(120) NOT NULL,
    total_capacity_qtls REAL NOT NULL,
    available_capacity_qtls REAL NOT NULL,
    rate_per_qtl_month REAL NOT NULL,
    iot_enabled INTEGER NOT NULL DEFAULT 0,
    iot_temp_c REAL,
    iot_humidity_pct REAL,
    telemetry_status VARCHAR(80) NOT NULL,
    last_verified_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS storage_bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    facility_id VARCHAR(24) NOT NULL REFERENCES storage_facilities(id) ON DELETE CASCADE,
    facility_name VARCHAR(140) NOT NULL,
    crop VARCHAR(40) NOT NULL,
    quantity_qtls REAL NOT NULL,
    duration_months INTEGER NOT NULL,
    estimated_cost REAL NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'requested', -- requested | confirmed | cancelled
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(32) NOT NULL, -- price_alert | forecast | weather | storage | transport | account
    title VARCHAR(160) NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
