"use client";
import React from "react";
import Link from "next/link";
import { ArrowRight, TrendingUp, Store, Truck, ShieldCheck, Warehouse, MessageSquareCode } from "lucide-react";
import { useApp } from "@/context/AppContext";

export default function HomePage() {
  const { t, user } = useApp();

  const modules = [
    { icon: TrendingUp, title: t("sidebar.price_prediction"), desc: "PyTorch LSTM + Attention 7–14 day forecasts with MAE/RMSE validation.", href: "/price-prediction" },
    { icon: Store, title: t("sidebar.mandi_intelligence"), desc: "Compare Khanna, Amritsar, Jalandhar, Patiala, Bathinda & Moga net profits.", href: "/mandi-intelligence" },
    { icon: Truck, title: t("sidebar.transportation"), desc: "OSRM road distance, diesel cost calculator & shared tractor-trolley pooling.", href: "/transportation" },
    { icon: ShieldCheck, title: t("sidebar.quality_assessment"), desc: "Grain image visual grading + digital moisture dockage transparency.", href: "/quality-assessment" },
    { icon: Warehouse, title: t("sidebar.storage"), desc: "Punjab cold storage & silo availability, booking requests & IoT status.", href: "/storage" },
    { icon: MessageSquareCode, title: t("sidebar.assistant"), desc: "Punjabi, Hindi & English voice/text advisor with WhatsApp & IVR support.", href: "/assistant" },
  ];

  return (
    <div className="bg-white dark:bg-[#0D1A12]">
      <section className="max-w-[1440px] mx-auto px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <span className="inline-block px-3.5 py-1.5 rounded-full text-xs font-bold bg-[#EAF5ED] text-[#176B3A] border border-[#176B3A]/20">
            {t("home.hero_badge")}
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-[#24352A] dark:text-white leading-tight">
            {t("home.hero_title")}
          </h1>
          <p className="text-base sm:text-lg text-[#24352A]/80 dark:text-[#DCECE0]/80 max-w-2xl">
            {t("home.hero_desc")}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href={user ? "/dashboard" : "/register"} className="btn-primary text-base px-6 py-3">
              {t("home.cta_start")} <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/login" className="btn-orange text-base px-6 py-3">
              Demo Farmer Login
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[#EAF5ED] dark:border-[#233D2D]">
            <div><div className="text-2xl font-extrabold text-[#176B3A]">6+</div><div className="text-xs">{t("home.stats_mandis")}</div></div>
            <div><div className="text-2xl font-extrabold text-[#176B3A]">4</div><div className="text-xs">{t("home.stats_crops")}</div></div>
            <div><div className="text-2xl font-extrabold text-[#F28C28]">7–14d</div><div className="text-xs">{t("home.stats_horizon")}</div></div>
            <div><div className="text-2xl font-extrabold text-[#176B3A]">EN/HI/PA</div><div className="text-xs">{t("home.stats_languages")}</div></div>
          </div>
        </div>
        <div className="lg:col-span-5 space-y-4">
          <img src="/assets/images/wheat-field.svg" alt="Punjab Harvest Intelligence" className="w-full rounded-2xl border border-[#D4E8DA]" />
          <img src="/assets/images/supply-chain-flow.svg" alt="Farm to Mandi Workflow" className="w-full rounded-xl" />
        </div>
      </section>

      <section className="bg-[#EAF5ED]/60 dark:bg-[#14261B] py-14 px-6">
        <div className="max-w-[1440px] mx-auto space-y-8">
          <h2 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("home.journey_title")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {modules.map((m, idx) => {
              const Icon = m.icon;
              return (
                <Link key={idx} href={user ? m.href : "/login"} className="agri-card p-6 hover:border-[#176B3A] transition-all space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-[#EAF5ED] dark:bg-[#0D1A12] flex items-center justify-center text-[#176B3A]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-lg text-[#24352A] dark:text-white">{m.title}</h3>
                  <p className="text-sm text-[#24352A]/75 dark:text-[#DCECE0]/75">{m.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
