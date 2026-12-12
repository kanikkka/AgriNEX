from typing import List, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5, max_length=160)
    phone: str = Field(..., min_length=8, max_length=24)
    password: str = Field(..., min_length=6, max_length=128)
    role: str = Field(default="farmer")
    village: str = Field(default="Kharar")
    district: str = Field(default="Sahibzada Ajit Singh Nagar")
    land_acres: float = Field(default=5.0, ge=0.1, le=5000.0)
    preferred_language: str = Field(default="en")
    crops: List[str] = Field(default=["wheat"])


class LoginRequest(BaseModel):
    email: str
    password: str


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    phone: Optional[str] = None
    village: Optional[str] = None
    district: Optional[str] = None
    land_acres: Optional[float] = None
    preferred_language: Optional[str] = None
    theme_preference: Optional[str] = None
    low_bandwidth_mode: Optional[bool] = None
    whatsapp_opt_in: Optional[bool] = None


class PasswordChangeRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=6)


class CropItemRequest(BaseModel):
    crop_name: str
    quantity_quintals: float = Field(..., gt=0)
    expected_sell_window: str = "Next 14 Days"


class TransportCalcRequest(BaseModel):
    origin_village: str = "Kharar"
    destination_mandi_id: str = "MND-LDH"
    crop: str = "wheat"
    quantity_quintals: float = Field(default=50.0, gt=0)
    diesel_price_inr: float = Field(default=87.65, gt=0)
    vehicle_type: str = "Tractor-Trolley (80 Qtl)"
    labour_cost_inr: float = Field(default=650.0, ge=0)
    toll_cost_inr: float = Field(default=150.0, ge=0)


class PoolCreateRequest(BaseModel):
    origin_village: str
    destination_mandi_id: str
    crop: str
    vehicle_type: str = "Tractor-Trolley (80 Qtl)"
    total_capacity_qtls: float = Field(default=80.0, gt=0)
    creator_reserved_qtls: float = Field(default=40.0, gt=0)
    departure_date: str
    diesel_price_inr: float = 87.65


class PoolJoinRequest(BaseModel):
    reserved_qtls: float = Field(..., gt=0)


class StorageBookingRequest(BaseModel):
    facility_id: str
    crop: str
    quantity_qtls: float = Field(..., gt=0)
    duration_months: int = Field(default=2, ge=1, le=12)


class AssistantQueryRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    language: str = Field(default="en")
