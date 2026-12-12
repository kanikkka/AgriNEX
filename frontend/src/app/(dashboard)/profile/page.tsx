"use client";
import React, { useState } from "react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function ProfilePage() {
  const { t, user, setUser, logout } = useApp();
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    village: user?.village || "",
    district: user?.district || "",
    land_acres: user?.land_acres || 5,
    low_bandwidth_mode: Boolean(user?.low_bandwidth_mode)
  });
  const [newCrop, setNewCrop] = useState({ crop_name: "wheat", quantity_quintals: 50 });
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "" });
  const [statusMsg, setStatusMsg] = useState("");

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await apiFetch("/profile", { method: "PUT", body: JSON.stringify(form) });
    setUser(updated);
    setStatusMsg("Profile settings saved to database.");
  };

  const addCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated = await apiFetch("/profile/crops", { method: "POST", body: JSON.stringify(newCrop) });
    setUser(updated);
    setStatusMsg("Crop added to your portfolio.");
  };

  const removeCrop = async (id: number) => {
    const updated = await apiFetch(`/profile/crops/${id}`, { method: "DELETE" });
    setUser(updated);
  };

  const updatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/profile/password", { method: "POST", body: JSON.stringify(pwForm) });
    setPwForm({ current_password: "", new_password: "" });
    setStatusMsg("Password updated securely.");
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("sidebar.profile")}</h1>
        <button onClick={logout} className="btn-orange text-xs">{t("nav.logout")}</button>
      </div>

      {statusMsg && <div className="p-3 rounded-lg bg-[#EAF5ED] text-[#176B3A] text-xs font-bold">{statusMsg}</div>}

      <form onSubmit={saveProfile} className="agri-card p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">{t("auth.full_name")}</label>
          <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("auth.village")}</label>
          <input value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("auth.district")}</label>
          <input value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("auth.land_acres")}</label>
          <input type="number" step="0.5" value={form.land_acres} onChange={(e) => setForm({ ...form, land_acres: Number(e.target.value) })} className="agri-input" />
        </div>
        <div className="sm:col-span-2 flex items-center gap-2">
          <input type="checkbox" checked={form.low_bandwidth_mode} onChange={(e) => setForm({ ...form, low_bandwidth_mode: e.target.checked })} id="lbMode" />
          <label htmlFor="lbMode" className="text-xs font-semibold">{t("assistant.low_bandwidth")}</label>
        </div>
        <div className="sm:col-span-2">
          <button type="submit" className="btn-primary">{t("common.save")}</button>
        </div>
      </form>

      <div className="agri-card p-6 space-y-4">
        <h2 className="font-bold text-base text-[#176B3A]">Your Active Crops</h2>
        <div className="space-y-2">
          {user?.crops?.map((c: any) => (
            <div key={c.id} className="flex justify-between items-center p-3 rounded-lg border border-[#D4E8DA] dark:border-[#233D2D] text-xs">
              <span><strong>{c.crop_name.toUpperCase()}</strong> — {c.quantity_quintals} Quintals</span>
              <button onClick={() => removeCrop(c.id)} className="text-[#F28C28] font-bold">{t("common.delete")}</button>
            </div>
          ))}
        </div>
        <form onSubmit={addCrop} className="flex flex-wrap gap-3 pt-2">
          <select value={newCrop.crop_name} onChange={(e) => setNewCrop({ ...newCrop, crop_name: e.target.value })} className="agri-input w-40">
            <option value="wheat">Wheat</option>
            <option value="rice">Rice</option>
            <option value="potato">Potato</option>
            <option value="onion">Onion</option>
          </select>
          <input type="number" min={1} value={newCrop.quantity_quintals} onChange={(e) => setNewCrop({ ...newCrop, quantity_quintals: Number(e.target.value) })} className="agri-input w-36" />
          <button type="submit" className="btn-primary text-xs">+ Add Crop</button>
        </form>
      </div>

      <form onSubmit={updatePassword} className="agri-card p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold mb-1">Current Password</label>
          <input type="password" required value={pwForm.current_password} onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">New Password</label>
          <input type="password" required minLength={6} value={pwForm.new_password} onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })} className="agri-input" />
        </div>
        <button type="submit" className="btn-outline">Update Password</button>
      </form>
    </div>
  );
}
