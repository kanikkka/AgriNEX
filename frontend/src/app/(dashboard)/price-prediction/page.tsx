"use client";
import React, { useEffect, useState } from "react";
import { Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, ComposedChart } from "recharts";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function PricePredictionPage() {
  const { t } = useApp();
  const [crop, setCrop] = useState("wheat");
  const [mandiId, setMandiId] = useState("MND-LDH");
  const [horizon, setHorizon] = useState(14);
  const [mandis, setMandis] = useState<any[]>([]);
  const [result, setResult] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch("/mandis").then((r) => setMandis(r.mandis || []));
  }, []);

  const runForecast = async () => {
    setLoading(true);
    try {
      const data = await apiFetch(`/predictions?crop=${crop}&mandi_id=${mandiId}&horizon_days=${horizon}`);
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { runForecast(); }, [crop, mandiId, horizon]);

  const chartData = result
    ? [
        ...result.historical_14d.slice(-7).map((h: any) => ({ date: h.date.slice(5), actual: h.modal_price })),
        ...result.forecast.map((f: any) => ({
          date: f.date.slice(5),
          predicted: f.predicted_modal_price,
          low: f.confidence_low,
          high: f.confidence_high
        }))
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("prediction.title")}</h1>
        <p className="text-sm text-[#24352A]/75 dark:text-[#DCECE0]/75">{t("prediction.subtitle")}</p>
      </div>

      <div className="agri-card p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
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
          <label className="block text-xs font-semibold mb-1">{t("prediction.select_mandi")}</label>
          <select value={mandiId} onChange={(e) => setMandiId(e.target.value)} className="agri-input">
            {mandis.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("prediction.horizon")}</label>
          <select value={horizon} onChange={(e) => setHorizon(Number(e.target.value))} className="agri-input">
            <option value={7}>{t("prediction.days_7")}</option>
            <option value="14">{t("prediction.days_14")}</option>
          </select>
        </div>
        <button onClick={runForecast} disabled={loading} className="btn-primary">
          {loading ? t("common.loading") : t("prediction.run_forecast")}
        </button>
      </div>

      {result && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="agri-card p-5 border-l-4 border-l-[#F28C28]">
              <div className="text-xs font-bold text-[#F28C28]">{t("prediction.best_selling_day")}</div>
              <div className="text-xl font-extrabold mt-1">{result.best_selling_day.date} (Day +{result.best_selling_day.day})</div>
              <div className="text-sm font-bold text-[#176B3A]">₹{result.best_selling_day.predicted_modal_price}/Quintal</div>
            </div>
            <div className="agri-card p-5">
              <div className="text-xs font-bold text-[#176B3A]">{t("prediction.model_metrics")}</div>
              <div className="text-sm font-bold mt-1">MAPE: {result.evaluation_metrics.lstm_mape_pct}% • Dir Acc: {result.evaluation_metrics.directional_accuracy_pct}%</div>
              <div className="text-xs text-[#24352A]/70 dark:text-[#DCECE0]/70">MAE: ₹{result.evaluation_metrics.lstm_mae_inr} | RMSE: ₹{result.evaluation_metrics.lstm_rmse_inr}</div>
            </div>
            <div className="agri-card p-5 bg-[#FFF3E5]/50 dark:bg-[#231B12]">
              <div className="text-xs font-bold text-[#F28C28]">{t("prediction.confidence_note")}</div>
              <p className="text-xs mt-1">{result.limitations}</p>
            </div>
          </div>

          <div className="agri-card p-6">
            <h2 className="font-bold text-base text-[#176B3A] mb-4">Historical (Green) vs. AI Forecast Trajectory (Orange)</h2>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D4E8DA" />
                  <XAxis dataKey="date" />
                  <YAxis domain={["auto", "auto"]} />
                  <Tooltip />
                  <Area type="monotone" dataKey="high" stroke="none" fill="#FFF3E5" />
                  <Line type="monotone" dataKey="actual" stroke="#176B3A" strokeWidth={3} name="Historical Modal (₹)" />
                  <Line type="monotone" dataKey="predicted" stroke="#F28C28" strokeWidth={3} strokeDasharray="5 5" name="AI Predicted (₹)" />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
