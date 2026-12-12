"use client";
import React, { useEffect, useState } from "react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function NotificationsPage() {
  const { t, refreshNotifications } = useApp();
  const [items, setItems] = useState<any[]>([]);

  const load = () => {
    apiFetch("/notifications").then((r) => setItems(r.notifications || []));
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id: number) => {
    await apiFetch(`/notifications/${id}/read`, { method: "POST" });
    load();
    refreshNotifications();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("sidebar.notifications")}</h1>
      <div className="space-y-3">
        {items.length === 0 && <div className="agri-card p-6 text-sm">{t("common.no_data")}</div>}
        {items.map((n) => (
          <div key={n.id} className={`agri-card p-4 flex items-start justify-between gap-4 ${!n.is_read ? "border-l-4 border-l-[#F28C28]" : "opacity-80"}`}>
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#EAF5ED] text-[#176B3A]">{n.category}</span>
              <h3 className="font-bold text-sm">{n.title}</h3>
              <p className="text-xs text-[#24352A]/80 dark:text-[#DCECE0]/80">{n.message}</p>
            </div>
            {!n.is_read && (
              <button onClick={() => markRead(n.id)} className="btn-outline text-xs py-1 px-2.5 shrink-0">Mark Read</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
