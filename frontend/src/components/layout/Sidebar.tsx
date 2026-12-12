"use client";
import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, TrendingUp, Store, Truck, ShieldCheck,
  Warehouse, MessageSquareCode, Bell, Settings
} from "lucide-react";
import { useApp } from "@/context/AppContext";

export function Sidebar() {
  const pathname = usePathname();
  const { t, sidebarOpen, user } = useApp();

  if (!user) return null;

  const navItems = [
    { href: "/dashboard", label: t("sidebar.dashboard"), icon: LayoutDashboard },
    { href: "/price-prediction", label: t("sidebar.price_prediction"), icon: TrendingUp },
    { href: "/mandi-intelligence", label: t("sidebar.mandi_intelligence"), icon: Store },
    { href: "/transportation", label: t("sidebar.transportation"), icon: Truck },
    { href: "/quality-assessment", label: t("sidebar.quality_assessment"), icon: ShieldCheck },
    { href: "/storage", label: t("sidebar.storage"), icon: Warehouse },
    { href: "/assistant", label: t("sidebar.assistant"), icon: MessageSquareCode },
    { href: "/notifications", label: t("sidebar.notifications"), icon: Bell },
    { href: "/profile", label: t("sidebar.profile"), icon: Settings },
  ];

  return (
    <aside
      className={`${
        sidebarOpen ? "w-64" : "w-16"
      } shrink-0 bg-white dark:bg-[#14261B] border-r border-[#D4E8DA] dark:border-[#233D2D] transition-all duration-200 min-h-[calc(100vh-4rem)] flex flex-col justify-between`}
    >
      <div className="p-3 space-y-1">
        {sidebarOpen && (
          <div className="px-3 py-2 mb-2 rounded-lg bg-[#EAF5ED] dark:bg-[#0D1A12] border border-[#C3DEC9] dark:border-[#233D2D]">
            <div className="text-xs font-bold text-[#176B3A] dark:text-[#6EE79E] uppercase">{user.role}</div>
            <div className="text-sm font-semibold truncate">{user.village}, {user.district}</div>
          </div>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-[#176B3A] text-white shadow-sm"
                  : "text-[#24352A] dark:text-[#DCECE0] hover:bg-[#EAF5ED] dark:hover:bg-[#1E3828]"
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#F28C28]" : "text-[#176B3A] dark:text-[#6EE79E]"}`} />
              {sidebarOpen && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </div>

      {sidebarOpen && (
        <div className="p-3 m-3 rounded-xl bg-[#FFF3E5] dark:bg-[#231B12] border border-[#F28C28]/40 text-xs">
          <div className="font-bold text-[#F28C28] mb-0.5">MSP & Mandi Sync</div>
          <p className="text-[#24352A] dark:text-[#E5D5C3]">Punjab APMC & Agmarknet Dataset Active</p>
        </div>
      )}
    </aside>
  );
}
