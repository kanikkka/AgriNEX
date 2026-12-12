"use client";
import React, { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function TransportationPage() {
  const { t, user } = useApp();
  const [mandis, setMandis] = useState<any[]>([]);
  const [pools, setPools] = useState<any[]>([]);
  const [calc, setCalc] = useState<any | null>(null);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    origin_village: user?.village || "Kharar",
    destination_mandi_id: "MND-LDH",
    crop: "wheat",
    quantity_quintals: 50,
    diesel_price_inr: 87.65,
    vehicle_type: "Tractor-Trolley (80 Qtl)",
    labour_cost_inr: 650,
    toll_cost_inr: 150
  });
  const [poolForm, setPoolForm] = useState({
    origin_village: user?.village || "Kharar",
    destination_mandi_id: "MND-LDH",
    crop: "wheat",
    vehicle_type: "Tractor-Trolley (80 Qtl)",
    total_capacity_qtls: 80,
    creator_reserved_qtls: 45,
    departure_date: "2026-12-18",
    diesel_price_inr: 87.65
  });

  const loadPools = () => apiFetch("/transport/pools").then((r) => setPools(r.pools || []));

  useEffect(() => {
    apiFetch("/mandis").then((r) => setMandis(r.mandis || []));
    loadPools();
  }, []);

  const calculateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/transport/calculate", { method: "POST", body: JSON.stringify(form) });
    setCalc(res);
  };

  const createPool = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/transport/pools", { method: "POST", body: JSON.stringify(poolForm) });
    setMsg("Shared tractor-trolley pool posted successfully.");
    loadPools();
  };

  const joinPool = async (poolId: number) => {
    await apiFetch(`/transport/pools/${poolId}/join`, { method: "POST", body: JSON.stringify({ reserved_qtls: 15 }) });
    setMsg("Joined shared transport pool (+15 Quintals).");
    loadPools();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("transport.title")}</h1>
        <p className="text-sm text-[#24352A]/75 dark:text-[#DCECE0]/75">{t("transport.subtitle")}</p>
      </div>

      {msg && <div className="p-3 rounded-lg bg-[#EAF5ED] text-[#176B3A] text-xs font-bold">{msg}</div>}

      <form onSubmit={calculateRoute} className="agri-card p-6 grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">{t("transport.origin")}</label>
          <input value={form.origin_village} onChange={(e) => setForm({ ...form, origin_village: e.target.value })} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("transport.destination")}</label>
          <select value={form.destination_mandi_id} onChange={(e) => setForm({ ...form, destination_mandi_id: e.target.value })} className="agri-input">
            {mandis.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("transport.quantity")}</label>
          <input type="number" value={form.quantity_quintals} onChange={(e) => setForm({ ...form, quantity_quintals: Number(e.target.value) })} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("transport.vehicle_type")}</label>
          <select value={form.vehicle_type} onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })} className="agri-input">
            <option>Tractor-Trolley (80 Qtl)</option>
            <option>Mini-Truck 407 (45 Qtl)</option>
            <option>Pickup Bolero (20 Qtl)</option>
            <option>Heavy Truck (160 Qtl)</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("transport.diesel_price")}</label>
          <input type="number" step="0.01" value={form.diesel_price_inr} onChange={(e) => setForm({ ...form, diesel_price_inr: Number(e.target.value) })} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("transport.labour_cost")}</label>
          <input type="number" value={form.labour_cost_inr} onChange={(e) => setForm({ ...form, labour_cost_inr: Number(e.target.value) })} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("transport.toll_cost")}</label>
          <input type="number" value={form.toll_cost_inr} onChange={(e) => setForm({ ...form, toll_cost_inr: Number(e.target.value) })} className="agri-input" />
        </div>
        <div className="flex items-end">
          <button type="submit" className="btn-primary w-full">{t("transport.calculate_route")}</button>
        </div>
      </form>

      {calc && (
        <div className="agri-card p-6 grid grid-cols-1 md:grid-cols-4 gap-4 border-l-4 border-l-[#176B3A]">
          <div><div className="text-xs text-[#176B3A] font-bold">Distance ({calc.route_provider})</div><div className="text-xl font-extrabold">{calc.distance_km} km ({calc.estimated_duration_min} min)</div></div>
          <div><div className="text-xs text-[#F28C28] font-bold">Total Transport Cost</div><div className="text-xl font-extrabold">₹{calc.total_transport_cost_inr} (₹{calc.cost_per_quintal_inr}/Qtl)</div></div>
          <div><div className="text-xs text-[#176B3A] font-bold">Estimated Net Profit</div><div className="text-xl font-extrabold text-[#176B3A]">₹{calc.net_profit_inr.toLocaleString("en-IN")}</div></div>
          <div><div className="text-xs text-[#F28C28] font-bold">Shared Trolley Savings</div><div className="text-xl font-extrabold">Save ₹{calc.shared_pooling_potential_savings_inr}</div></div>
        </div>
      )}

      <div className="agri-card p-6 space-y-4">
        <h2 className="font-bold text-lg text-[#176B3A] dark:text-[#6EE79E]">{t("transport.pooling_title")}</h2>
        <form onSubmit={createPool} className="grid grid-cols-1 sm:grid-cols-5 gap-3 pb-4 border-b border-[#EAF5ED] dark:border-[#233D2D]">
          <input placeholder="Origin Village" value={poolForm.origin_village} onChange={(e) => setPoolForm({ ...poolForm, origin_village: e.target.value })} className="agri-input text-xs" />
          <select value={poolForm.destination_mandi_id} onChange={(e) => setPoolForm({ ...poolForm, destination_mandi_id: e.target.value })} className="agri-input text-xs">
            {mandis.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
          <input type="number" placeholder="Your Qtl" value={poolForm.creator_reserved_qtls} onChange={(e) => setPoolForm({ ...poolForm, creator_reserved_qtls: Number(e.target.value) })} className="agri-input text-xs" />
          <input type="date" value={poolForm.departure_date} onChange={(e) => setPoolForm({ ...poolForm, departure_date: e.target.value })} className="agri-input text-xs" />
          <button type="submit" className="btn-primary text-xs">{t("transport.create_pool")}</button>
        </form>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pools.map((p) => (
            <div key={p.id} className="p-4 rounded-xl border border-[#C3DEC9] dark:border-[#2C4B38] space-y-2">
              <div className="flex justify-between font-bold">
                <span>{p.origin_village} → {p.destination_mandi_name}</span>
                <span className="text-[#F28C28]">₹{p.cost_per_quintal}/Qtl</span>
              </div>
              <div className="text-xs">Vehicle: {p.vehicle_type} • Available: <strong>{p.available_capacity_qtls} / {p.total_capacity_qtls} Qtl</strong> • Date: {p.departure_date}</div>
              {p.available_capacity_qtls >= 15 && (
                <button onClick={() => joinPool(p.id)} className="btn-orange text-xs py-1.5 px-3">{t("transport.join_pool")} (+15 Qtl)</button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
