"use client";
import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/layout/Sidebar";
import { useApp } from "@/context/AppContext";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loadingAuth, t } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!loadingAuth && !user) {
      router.push("/login");
    }
  }, [loadingAuth, user, router]);

  if (loadingAuth) {
    return <div className="p-12 text-center text-sm text-[#176B3A]">{t("common.loading")}</div>;
  }
  if (!user) return null;

  return (
    <div className="max-w-[1440px] mx-auto flex">
      <Sidebar />
      <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0 bg-[#F8FCF9] dark:bg-[#0D1A12]">
        {children}
      </main>
    </div>
  );
}
