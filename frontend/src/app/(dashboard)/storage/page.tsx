"use client";
import React, { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function StoragePage() {
  const { t } = useApp();
  const [facilities, setFacilities] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [cropFilter, setCropFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [bookingForm, setBookingForm] = useState({ facility_id: "STR-01", crop: "potato", quantity_qtls: 50, duration_months: 2 });
  const [msg, setMsg] = useState("");

  const loadData = () => {
    const params = new URLSearchParams();
    if (cropFilter) params.set("crop", cropFilter);
    if (districtFilter) params.set("district", districtFilter);
    apiFetch(`/storage/facilities?${params.toString()}`).then((r) => setFacilities(r.facilities || []));
    apiFetch("/storage/bookings").then((r) => setBookings(r.bookings || []));
  };

  useEffect(() => { loadData(); }, [cropFilter, districtFilter]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/storage/bookings", { method: "POST", body: JSON.stringify(bookingForm) });
    setMsg(`Booking #${res.booking_id} submitted (Est. ₹${res.estimated_cost_inr}).`);
    loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("storage.title")}</h1>
        <p className="text-sm text-[#24352A]/75 dark:text-[#DCECE0]/75">{t("storage.subtitle")}</p>
      </div>

      {msg && <div className="p-3 rounded-lg bg-[#EAF5ED] text-[#176B3A] text-xs font-bold">{msg}</div>}

      <div className="agri-card p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">{t("storage.crop_filter")}</label>
          <select value={cropFilter} onChange={(e) => setCropFilter(e.target.value)} className="agri-input">
            <option value="">All Crops</option>
            <option value="wheat">{t("crops.wheat")}</option>
            <option value="rice">{t("crops.rice")}</option>
            <option value="potato">{t("crops.potato")}</option>
            <option value="onion">{t("crops.onion")}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("storage.district_filter")}</label>
          <input placeholder="e.g., Ludhiana, Jalandhar, Patiala..." value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)} className="agri-input" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {facilities.map((f) => (
          <div key={f.id} className="agri-card p-5 space-y-2.5">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#EAF5ED] text-[#176B3A]">{f.facility_type}</span>
                <h3 className="font-bold text-base mt-1">{f.name}</h3>
                <p className="text-xs text-[#24352A]/70 dark:text-[#DCECE0]/70">{f.address} ({f.district})</p>
              </div>
              <div className="text-right">
                <div className="font-extrabold text-[#F28C28]">₹{f.rate_per_qtl_month}/Qtl/mo</div>
                <div className="text-xs font-semibold text-[#176B3A]">{f.available_capacity_qtls.toLocaleString()} Qtl Free</div>
              </div>
            </div>
            <div className="w-full bg-[#EAF5ED] dark:bg-[#0D1A12] h-2 rounded-full overflow-hidden">
              <div className="bg-[#176B3A] h-full" style={{ width: `${f.occupancy_pct}%` }} />
            </div>
            <div className="text-[11px] flex justify-between text-[#24352A]/75 dark:text-[#DCECE0]/75">
              <span>Occupancy: {f.occupancy_pct}%</span>
              <span>Crops: {f.supported_crops.toUpperCase()}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-[#FFF3E5]/60 dark:bg-[#231B12] text-[11px]">
              <strong>{t("storage.iot_telemetry")}:</strong> {f.telemetry_status}
              {f.iot_temp_c !== null && ` (${f.iot_temp_c}°C, ${f.iot_humidity_pct}% RH)`}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleBook} className="agri-card p-6 grid grid-cols-1 sm:grid-cols-5 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Facility</label>
          <select value={bookingForm.facility_id} onChange={(e) => setBookingForm({ ...bookingForm, facility_id: e.target.value })} className="agri-input">
            {facilities.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Crop</label>
          <select value={bookingForm.crop} onChange={(e) => setBookingForm({ ...bookingForm, crop: e.target.value })} className="agri-input">
            <option value="wheat">Wheat</option>
            <option value="rice">Rice</option>
            <option value="potato">Potato</option>
            <option value="onion">Onion</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Quantity (Qtl)</label>
          <input type="number" min={1} value={bookingForm.quantity_qtls} onChange={(e) => setBookingForm({ ...bookingForm, quantity_qtls: Number(e.target.value) })} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">Months</label>
          <input type="number" min={1} max={12} value={bookingForm.duration_months} onChange={(e) => setBookingForm({ ...bookingForm, duration_months: Number(e.target.value) })} className="agri-input" />
        </div>
        <button type="submit" className="btn-primary">{t("storage.book_storage")}</button>
      </form>

      {bookings.length > 0 && (
        <div className="agri-card p-5 space-y-2">
          <h2 className="font-bold text-sm text-[#176B3A]">Your Storage Booking Requests</h2>
          {bookings.map((b) => (
            <div key={b.id} className="p-3 rounded-lg border border-[#D4E8DA] dark:border-[#233D2D] flex justify-between text-xs">
              <span><strong>{b.facility_name}</strong> — {b.quantity_qtls} Qtl ({b.crop.toUpperCase()}) × {b.duration_months} mo</span>
              <span className="font-bold text-[#176B3A]">₹{b.estimated_cost.toLocaleString("en-IN")} ({b.status})</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
