"use client";
import React, { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function QualityAssessmentPage() {
  const { t } = useApp();
  const [crop, setCrop] = useState("wheat");
  const [moisture, setMoisture] = useState(11.6);
  const [foreignMatter, setForeignMatter] = useState(0.7);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<any | null>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadReports = () => apiFetch("/quality/reports").then((r) => setReports(r.reports || []));
  useEffect(() => { loadReports(); }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("crop", crop);
      fd.append("moisture_pct", String(moisture));
      fd.append("foreign_matter_pct", String(foreignMatter));
      fd.append("image", file);
      const res = await apiFetch("/quality/assess", { method: "POST", body: fd });
      setResult(res);
      loadReports();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("quality.title")}</h1>
        <p className="text-sm text-[#24352A]/75 dark:text-[#DCECE0]/75">{t("quality.subtitle")}</p>
      </div>

      <div className="p-3.5 rounded-xl bg-[#FFF3E5] dark:bg-[#231B12] border border-[#F28C28] text-xs font-medium text-[#7A3B00] dark:text-[#F5C595]">
        {t("quality.moisture_disclaimer")}
      </div>

      <form onSubmit={handleAnalyze} className="agri-card p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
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
          <label className="block text-xs font-semibold mb-1">{t("quality.moisture_pct")}</label>
          <input type="number" step="0.1" value={moisture} onChange={(e) => setMoisture(Number(e.target.value))} className="agri-input" />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1">{t("quality.upload_image")}</label>
          <input type="file" accept="image/png,image/jpeg,image/webp" required onChange={(e) => setFile(e.target.files?.[0] || null)} className="agri-input text-xs" />
        </div>
        <button type="submit" disabled={loading || !file} className="btn-primary">{loading ? t("common.loading") : t("quality.analyze_btn")}</button>
      </form>

      {result && (
        <div className="agri-card p-6 space-y-3 border-l-4 border-l-[#176B3A]">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <span className="text-lg font-extrabold text-[#176B3A]">{t("quality.grade")}: {result.grade}</span>
            <span className="px-3 py-1 rounded-full bg-[#EAF5ED] text-[#176B3A] text-xs font-bold">Visual Score: {result.visual_quality_score}/100</span>
          </div>
          <div className="text-xs">Total Dockage Deduction: <strong>{result.dockage_breakdown.total_dockage_pct}%</strong> (Moisture Cut: {result.dockage_breakdown.moisture_deduction_pct}%, Foreign Matter: {result.dockage_breakdown.foreign_matter_deduction_pct}%, Visual: {result.dockage_breakdown.visual_defect_deduction_pct}%)</div>
          <p className="text-xs text-[#24352A]/80 dark:text-[#DCECE0]/80">{result.official_guideline}</p>
        </div>
      )}

      <div className="agri-card p-6 space-y-3">
        <h2 className="font-bold text-base text-[#176B3A]">{t("quality.records_title")} ({reports.length})</h2>
        {reports.length === 0 && <p className="text-xs text-gray-500">{t("common.no_data")}</p>}
        {reports.map((r) => (
          <div key={r.id} className="p-3 rounded-lg border border-[#D4E8DA] dark:border-[#233D2D] flex justify-between text-xs">
            <span><strong>#{r.id} {r.crop.toUpperCase()}</strong> — {r.assigned_grade} (Moisture: {r.measured_moisture_pct}%)</span>
            <span>Dockage: {r.total_dockage_pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
