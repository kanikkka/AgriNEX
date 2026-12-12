"use client";
import React from "react";
import Link from "next/link";
import { useApp } from "@/context/AppContext";

export function Footer() {
  const { t, theme } = useApp();
  return (
    <footer className="bg-white dark:bg-[#14261B] border-t border-[#D4E8DA] dark:border-[#233D2D] mt-12">
      <div className="max-w-[1440px] mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm">
        <div className="md:col-span-2 space-y-3">
          <img
            src={theme === "dark" ? "/assets/logo/agrinex-logo-dark.svg" : "/assets/logo/agrinex-logo-light.svg"}
            alt="AgriNEX"
            className="h-9 w-auto"
          />
          <p className="text-[#24352A]/80 dark:text-[#DCECE0]/80 max-w-md">{t("footer.about_text")}</p>
          <p className="text-xs font-semibold text-[#176B3A] dark:text-[#6EE79E]">{t("app.tagline")}</p>
        </div>
        <div className="space-y-2">
          <div className="font-bold text-[#176B3A] dark:text-[#6EE79E]">Platform</div>
          <ul className="space-y-1.5">
            <li><Link href="/about" className="hover:underline">{t("nav.about")}</Link></li>
            <li><Link href="/services" className="hover:underline">{t("nav.services")}</Link></li>
            <li><Link href="/contact" className="hover:underline">{t("nav.contact")}</Link></li>
            <li><Link href="/privacy" className="hover:underline">{t("footer.privacy")}</Link></li>
            <li><Link href="/terms" className="hover:underline">{t("footer.terms")}</Link></li>
          </ul>
        </div>
        <div className="space-y-2">
          <div className="font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("footer.contact_heading")}</div>
          <p className="text-xs text-[#24352A]/75 dark:text-[#DCECE0]/75">{t("footer.contact_note")}</p>
          <p className="text-xs text-[#F28C28] font-medium">Region: Sahibzada Ajit Singh Nagar & All 23 Punjab Districts</p>
        </div>
      </div>
      <div className="border-t border-[#EAF5ED] dark:border-[#233D2D] py-4 px-6 text-center text-xs text-[#24352A]/70 dark:text-[#DCECE0]/70">
        © {new Date().getFullYear()} {t("footer.rights")}
      </div>
    </footer>
  );
}
