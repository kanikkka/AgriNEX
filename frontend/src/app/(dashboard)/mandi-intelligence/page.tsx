"use client";
import React, { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function MandiIntelligencePage() {
  const { t, user } = useApp();
  const [crop, setCrop] = useState("wheat");
  const [qty, setQty] = useState(100);
  const [data, setData] = useState<any | null>(null);

  useEffect(() => {
    const village = encodeURIComponent(user?.village || "Kharar");
    apiFetch(`/mandis/compare?crop=${crop}&quantity_quintals=${qty}&origin_village=${village}`).then(setData);
  }, [crop, qty, user]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("mandi.title")}</h1>
        <p className="text-sm text-[#24352A]/75 dark:text-[#DCECE0]/75">{t("mandi.subtitle")}</p>
      </div>

      <div className="agri-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1">{t("prediction.select_crop")}</label>
          <select value={crop} onChange={(e) => setCrop(e.target.value)} className="agri-input">
            <option value="wheat">{t("crops.wheat")}</option>
            <option value="rice">{t("crops.rice")}</option>
            <option value="potato">{t("crops.potato")}</option>
            <option value="onion">{t("crops.onion")}</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("mandi.quantity_qtl")}</label>
          <input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value) || 1)} className="agri-input" />
        </div>
        {data && (
          <div className="p-3 rounded-lg bg-[#EAF5ED] dark:bg-[#0D1A12]">
            <div className="text-xs font-bold text-[#176B3A]">{t("mandi.msp_reference")}</div>
            <div className="text-sm font-extrabold mt-0.5">
              {data.msp_reference.statutory ? `₹${data.msp_reference.msp_inr}/Qtl (${data.msp_reference.marketing_season})` : data.msp_reference.marketing_season}
            </div>
          </div>
        )}
      </div>

      {data && (
        <div className="agri-card p-5 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#D4E8DA] dark:border-[#233D2D] text-xs uppercase text-[#176B3A]">
              <tr>
                <th className="py-2.5">Rank & Mandi</th>
                <th className="py-2.5">Modal Price</th>
                <th className="py-2.5">7d Trend</th>
                <th className="py-2.5">OSRM Distance</th>
                <th className="py-2.5">Transport + APMC</th>
                <th className="py-2.5">{t("mandi.net_profit")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF5ED] dark:divide-[#233D2D]">
              {data.comparisons.map((m: any, i: number) => (
                <tr key={m.mandi_id} className={i === 0 ? "bg-[#EAF5ED]/50 dark:bg-[#193022]" : ""}>
                  <td className="py-3 font-semibold">
                    #{i + 1} {m.mandi_name}
                    <div className="text-[11px] font-normal text-[#24352A]/70 dark:text-[#DCECE0]/70">{m.arhti_transparency_note}</div>
                  </td>
                  <td className="py-3 font-bold">₹{m.modal_price}/Qtl</td>
                  <td className={`py-3 font-semibold ${m.week_change_pct >= 0 ? "text-[#176B3A]" : "text-[#F28C28]"}`}>
                    {m.week_change_pct >= 0 ? `+${m.week_change_pct}%` : `${m.week_change_pct}%`}
                  </td>
                  <td className="py-3">{m.distance_km} km</td>
                  <td className="py-3">₹{(m.transport_cost_inr + m.apmc_charges_inr).toLocaleString("en-IN")}</td>
                  <td className="py-3 font-extrabold text-[#176B3A]">₹{m.net_profit_inr.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-xs text-[#24352A]/60 dark:text-[#DCECE0]/60 mt-3">
            {t("common.source")}: Agmarknet / Punjab Mandi Board • {t("common.updated")}: {data.last_updated}
          </div>
        </div>
      )}
    </div>
  );
}
