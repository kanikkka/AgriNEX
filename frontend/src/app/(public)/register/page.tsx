"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function RegisterPage() {
  const { t, login, lang } = useApp();
  const router = useRouter();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "+91",
    password: "",
    role: "farmer",
    village: "Kharar",
    district: "Sahibzada Ajit Singh Nagar",
    land_acres: 5,
    preferred_language: lang,
    crops: ["wheat", "rice"]
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const toggleCrop = (c: string) => {
    setForm((prev) => ({
      ...prev,
      crops: prev.crops.includes(c) ? prev.crops.filter((x) => x !== c) : [...prev.crops, c]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch("/auth/register", { method: "POST", body: JSON.stringify(form) });
      login(res.access_token, res.user);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto my-10 px-4">
      <div className="agri-card p-8 space-y-5">
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("auth.register_title")}</h1>
        {error && <div className="p-3 rounded-lg bg-[#FFF3E5] border border-[#F28C28] text-xs font-semibold text-[#9A4D00]">{error}</div>}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.full_name")}</label>
            <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="agri-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.phone")}</label>
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="agri-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.email")}</label>
            <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="agri-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.password")}</label>
            <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="agri-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.village")}</label>
            <input required value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} className="agri-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.district")}</label>
            <select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} className="agri-input">
              <option>Sahibzada Ajit Singh Nagar</option>
              <option>Ludhiana</option>
              <option>Amritsar</option>
              <option>Jalandhar</option>
              <option>Patiala</option>
              <option>Bathinda</option>
              <option>Moga</option>
              <option>Sangrur</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.role")}</label>
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="agri-input">
              <option value="farmer">Farmer</option>
              <option value="fpo">Farmer Producer Organization (FPO)</option>
              <option value="transporter">Transport Provider</option>
              <option value="warehouse_operator">Warehouse / Cold Storage Operator</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.land_acres")}</label>
            <input type="number" step="0.5" min="0.5" value={form.land_acres} onChange={(e) => setForm({ ...form, land_acres: Number(e.target.value) })} className="agri-input" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold mb-1.5">Select Crops</label>
            <div className="flex flex-wrap gap-2">
              {["wheat", "rice", "potato", "onion"].map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => toggleCrop(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${form.crops.includes(c) ? "bg-[#176B3A] text-white border-[#176B3A]" : "border-[#C3DEC9]"}`}
                >
                  {t(`crops.${c}`)}
                </button>
              ))}
            </div>
          </div>
          <div className="sm:col-span-2 pt-2">
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? t("common.loading") : t("auth.submit_register")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
