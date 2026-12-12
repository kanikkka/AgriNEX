"""
AgriNEX End-to-End Automated QA & Integration Test Suite
Tests Database CRUD, Auth/Security, AI/ML LSTM+Attention Inference,
Mandi Net-Profit Engine, OSRM Transport & Pooling, CV Quality Assessment,
Storage Bookings, Global Search, and Multilingual Farmer Assistant.
"""
import os, sys, json, tempfile, unittest
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
sys.path.insert(0, os.path.join(ROOT, "ai-ml"))

os.environ["AGRINEX_DB_PATH"] = os.path.join(tempfile.gettempdir(), "agrinex_qa_test.db")
if os.path.exists(os.environ["AGRINEX_DB_PATH"]):
    os.remove(os.environ["AGRINEX_DB_PATH"])

from backend.app.db.database import init_and_seed_db, get_connection
from backend.app.core.security import hash_password, verify_password, create_access_token, decode_access_token
from backend.app.schemas.models import (
    RegisterRequest, LoginRequest, ProfileUpdateRequest, PasswordChangeRequest,
    CropItemRequest, TransportCalcRequest, PoolCreateRequest, PoolJoinRequest,
    StorageBookingRequest, AssistantQueryRequest
)
from backend.app import main as api
from models.inference import predict_crop_prices, assess_grain_image_quality


class TestAgriNEXEndToEnd(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        init_and_seed_db()

    def test_01_database_seed_and_schema(self):
        conn = get_connection()
        mandi_cnt = conn.execute("SELECT COUNT(*) FROM mandis").fetchone()[0]
        price_cnt = conn.execute("SELECT COUNT(*) FROM mandi_prices").fetchone()[0]
        storage_cnt = conn.execute("SELECT COUNT(*) FROM storage_facilities").fetchone()[0]
        conn.close()
        self.assertEqual(mandi_cnt, 6)
        self.assertGreaterEqual(price_cnt, 700)
        self.assertEqual(storage_cnt, 5)

    def test_02_password_hashing_and_jwt_tokens(self):
        h = hash_password("SecurePass@2026")
        self.assertTrue(verify_password("SecurePass@2026", h))
        self.assertFalse(verify_password("WrongPass", h))
        tok = create_access_token(99, "qa@agrinex.in", "farmer")
        decoded = decode_access_token(tok)
        self.assertIsNotNone(decoded)
        self.assertEqual(decoded["sub"], 99)

    def test_03_registration_login_and_profile_crud(self):
        reg = api.register_user(RegisterRequest(
            full_name="Harpreet Kaur",
            email="harpreet.qa@agrinex.in",
            phone="+919876543210",
            password="Password123",
            village="Ludhiana",
            district="Ludhiana",
            land_acres=12.0,
            preferred_language="pa",
            crops=["wheat", "onion"]
        ))
        self.assertIn("access_token", reg)
        user = reg["user"]
        self.assertEqual(user["preferred_language"], "pa")
        self.assertEqual(len(user["crops"]), 2)

        login_res = api.login_user(LoginRequest(email="harpreet.qa@agrinex.in", password="Password123"))
        self.assertEqual(login_res["user"]["email"], "harpreet.qa@agrinex.in")

        conn = get_connection()
        db_user = dict(conn.execute("SELECT * FROM users WHERE id = ?", (user["id"],)).fetchone())
        conn.close()

        updated = api.update_profile(ProfileUpdateRequest(theme_preference="dark", land_acres=14.5), current_user=db_user)
        self.assertEqual(updated["theme_preference"], "dark")
        self.assertEqual(updated["land_acres"], 14.5)

        after_crop = api.add_user_crop(CropItemRequest(crop_name="potato", quantity_quintals=90.0), current_user=db_user)
        self.assertEqual(len(after_crop["crops"]), 3)

    def test_04_ai_lstm_attention_forecasting(self):
        for crop in ["wheat", "rice", "potato", "onion"]:
            res = api.get_price_prediction(crop=crop, mandi_id="MND-LDH", horizon_days=14, user=None)
            self.assertEqual(len(res["forecast"]), 14)
            self.assertIn("best_selling_day", res)
            self.assertLess(res["evaluation_metrics"]["lstm_mape_pct"], 5.0)

    def test_05_smart_mandi_net_profit_comparison(self):
        cmp_res = api.compare_mandis(crop="wheat", quantity_quintals=100.0, origin_village="Kharar", diesel_price_inr=87.65)
        self.assertEqual(len(cmp_res["comparisons"]), 6)
        profits = [m["net_profit_inr"] for m in cmp_res["comparisons"]]
        self.assertEqual(profits, sorted(profits, reverse=True))
        self.assertEqual(cmp_res["msp_reference"]["msp_inr"], 2425.0)

    def test_06_transport_calculation_and_pooling(self):
        calc = api.calculate_transport(TransportCalcRequest(
            origin_village="Kharar", destination_mandi_id="MND-PAT", crop="wheat", quantity_quintals=50.0
        ))
        self.assertGreater(calc["distance_km"], 0)
        self.assertGreater(calc["net_profit_inr"], 0)

        conn = get_connection()
        demo_user = dict(conn.execute("SELECT * FROM users WHERE email = ?", ("gurpreet.farmer@agrinex.in",)).fetchone())
        conn.close()

        created = api.create_transport_pool(PoolCreateRequest(
            origin_village="Kharar", destination_mandi_id="MND-LDH", crop="wheat",
            total_capacity_qtls=80.0, creator_reserved_qtls=40.0, departure_date="2026-12-20"
        ), current_user=demo_user)
        joined = api.join_transport_pool(created["pool_id"], PoolJoinRequest(reserved_qtls=20.0), current_user=demo_user)
        self.assertEqual(joined["remaining_capacity_qtls"], 20.0)

    def test_07_quality_assessment_cv_and_moisture_dockage(self):
        tmp_img = os.path.join(tempfile.gettempdir(), "golden_wheat_sample.png")
        Image.new("RGB", (224, 224), color=(212, 175, 95)).save(tmp_img)
        res = assess_grain_image_quality(tmp_img, crop="wheat", moisture_pct=11.5, foreign_matter_pct=0.6)
        self.assertIn("FAQ Grade", res["grade"])
        self.assertEqual(res["dockage_breakdown"]["moisture_deduction_pct"], 0.0)
        self.assertIn("Not Estimated from Camera", res["moisture_input_method"])

    def test_08_storage_discovery_and_booking(self):
        facs = api.list_storage_facilities(crop="potato", district="Ludhiana")
        self.assertGreaterEqual(len(facs["facilities"]), 1)

        conn = get_connection()
        demo_user = dict(conn.execute("SELECT * FROM users WHERE email = ?", ("gurpreet.farmer@agrinex.in",)).fetchone())
        conn.close()

        book = api.create_storage_booking(StorageBookingRequest(facility_id="STR-01", crop="potato", quantity_qtls=40.0, duration_months=2), current_user=demo_user)
        self.assertEqual(book["estimated_cost_inr"], 9200.0)

    def test_09_search_notifications_and_multilingual_assistant(self):
        srch = api.global_search(q="Khanna")
        self.assertGreaterEqual(len(srch["mandis"]), 1)

        for lang_code in ["en", "hi", "pa"]:
            ans = api.farmer_assistant_chat(AssistantQueryRequest(message="wheat rate", language=lang_code), user=None)
            self.assertEqual(ans["language"], lang_code)
            self.assertTrue(len(ans["reply"]) > 20)


if __name__ == "__main__":
    unittest.main(verbosity=2)
