"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { TrendingUp, Store, CloudSun, Flame, ArrowUpRight } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function DashboardPage() {
  const { t, user } = useApp();
  const [data, setData] = useState<any | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    apiFetch("/dashboard").then(setData).catch((e) => setErr(e.message));
  }, []);

  if (err) return <div className="p-4 rounded-xl bg-[#FFF3E5] text-[#9A4D00] text-sm">{err}</div>;
  if (!data) return <div className="p-8 text-sm text-[#176B3A]">{t("common.loading")}</div>;

  const best = data.best_mandi;
  const peak = data.forecast_7d?.best_selling_day;
  const weather = data.weather_and_fire?.weather;
  const firms = data.weather_and_fire?.nasa_firms;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">
            {t("dashboard.welcome")}, {user?.full_name}
          </h1>
          <p className="text-sm text-[#24352A]/75 dark:text-[#DCECE0]/75">{t("dashboard.overview")}</p>
        </div>
        <span className="text-xs px-3 py-1.5 rounded-lg bg-[#EAF5ED] dark:bg-[#14261B] text-[#176B3A] font-semibold">
          {t("common.source")}: Agmarknet + Punjab Mandi Board
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="agri-card p-5 space-y-1">
          <div className="text-xs font-semibold text-[#176B3A] flex items-center gap-1.5"><Store className="w-4 h-4" /> {t("dashboard.kpi_best_mandi")}</div>
          <div className="text-lg font-extrabold truncate">{best?.mandi_name}</div>
          <div className="text-xs text-[#24352A]/70 dark:text-[#DCECE0]/70">₹{best?.modal_price}/Qtl • {best?.distance_km} km</div>
        </div>
        <div className="agri-card p-5 space-y-1">
          <div className="text-xs font-semibold text-[#F28C28] flex items-center gap-1.5"><TrendingUp className="w-4 h-4" /> {t("dashboard.kpi_predicted_peak")}</div>
          <div className="text-lg font-extrabold">₹{peak?.predicted_modal_price}/Qtl</div>
          <div className="text-xs text-[#176B3A] font-semibold">{peak?.date} ({peak?.change_vs_today_pct >= 0 ? `+${peak?.change_vs_today_pct}%` : `${peak?.change_vs_today_pct}%`})</div>
        </div>
        <div className="agri-card p-5 space-y-1 border-l-4 border-l-[#176B3A]">
          <div className="text-xs font-semibold text-[#176B3A]">{t("dashboard.kpi_est_profit")} ({data.primary_quantity_qtls} Qtl)</div>
          <div className="text-2xl font-extrabold text-[#176B3A]">₹{best?.net_profit_inr?.toLocaleString("en-IN")}</div>
          <div className="text-xs text-[#24352A]/70 dark:text-[#DCECE0]/70">After ₹{best?.transport_cost_inr} transport</div>
        </div>
        <div className="agri-card p-5 space-y-1">
          <div className="text-xs font-semibold text-[#F28C28] flex items-center gap-1.5"><CloudSun className="w-4 h-4" /> {t("dashboard.kpi_weather")}</div>
          <div className="text-lg font-extrabold">{weather?.temp_c}°C • {weather?.humidity_pct}% RH</div>
          <div className="text-xs flex items-center gap-1 text-[#24352A]/70 dark:text-[#DCECE0]/70"><Flame className="w-3.5 h-3.5 text-[#F28C28]" /> NASA FIRMS Fire Risk: {firms?.risk_level}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 agri-card p-5 overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-base text-[#176B3A] dark:text-[#6EE79E]">Top Mandis for {t(`crops.${data.primary_crop}`)}</h2>
            <Link href="/mandi-intelligence" className="text-xs font-bold text-[#F28C28] inline-flex items-center gap-1">Full Comparison <ArrowUpRight className="w-3.5 h-3.5" /></Link>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="border-b border-[#D4E8DA] dark:border-[#233D2D] text-xs uppercase text-[#176B3A]">
              <tr>
                <th className="py-2">Mandi</th>
                <th className="py-2">Modal (₹/Qtl)</th>
                <th className="py-2">Distance</th>
                <th className="py-2">Net Profit (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EAF5ED] dark:divide-[#233D2D]">
              {data.top_mandis?.map((m: any) => (
                <tr key={m.mandi_id}>
                  <td className="py-2.5 font-medium">{m.mandi_name}</td>
                  <td className="py-2.5 font-bold">₹{m.modal_price}</td>
                  <td className="py-2.5">{m.distance_km} km</td>
                  <td className="py-2.5 font-bold text-[#176B3A]">₹{m.net_profit_inr.toLocaleString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="agri-card p-5 space-y-3">
          <h2 className="font-bold text-base text-[#176B3A] dark:text-[#6EE79E]">{t("dashboard.recent_activities")}</h2>
          {data.notifications?.map((n: any) => (
            <div key={n.id} className="p-3 rounded-lg bg-[#EAF5ED]/60 dark:bg-[#0D1A12] border border-[#D4E8DA] dark:border-[#233D2D] text-xs space-y-1">
              <div className="font-bold text-[#176B3A] dark:text-[#6EE79E]">{n.title}</div>
              <p className="text-[#24352A]/80 dark:text-[#DCECE0]/80">{n.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
