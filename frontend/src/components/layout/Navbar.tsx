"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Sun, Moon, Search, Menu, Globe, User, LogOut } from "lucide-react";
import { useApp, Language } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export function Navbar() {
  const { lang, setLang, t, theme, toggleTheme, user, logout, sidebarOpen, setSidebarOpen, unreadCount } = useApp();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any | null>(null);
  const router = useRouter();

  const handleSearch = async (val: string) => {
    setQuery(val);
    if (val.trim().length < 2) {
      setResults(null);
      return;
    }
    try {
      const data = await apiFetch(`/search?q=${encodeURIComponent(val.trim())}`);
      setResults(data);
    } catch {
      setResults(null);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-[#14261B] border-b border-[#D4E8DA] dark:border-[#233D2D]">
      <div className="max-w-[1440px] mx-auto px-4 h-16 flex items-center justify-between gap-3">
        {/* Left: Sidebar Toggle + AgriNEX Brand Logo */}
        <div className="flex items-center gap-3">
          {user && (
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Toggle Sidebar"
              className="p-2 rounded-lg text-[#24352A] dark:text-white hover:bg-[#EAF5ED] dark:hover:bg-[#1E3828]"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <img
              src={theme === "dark" ? "/assets/logo/agrinex-logo-dark.svg" : "/assets/logo/agrinex-logo-light.svg"}
              alt="AgriNEX Logo"
              className="h-10 w-auto"
            />
          </Link>
        </div>

        {/* Center: Live Global Search Bar */}
        <div className="relative flex-1 max-w-md hidden md:block">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#176B3A]" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={t("nav.search_placeholder")}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#C3DEC9] dark:border-[#2C4B38] bg-[#F8FCF9] dark:bg-[#0D1A12] text-[#24352A] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#176B3A]"
            />
          </div>
          {results && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#14261B] border border-[#C3DEC9] dark:border-[#2C4B38] rounded-xl shadow-lg p-3 z-50 max-h-80 overflow-y-auto text-sm">
              {results.crops?.length > 0 && (
                <div className="mb-2">
                  <div className="text-xs font-bold uppercase text-[#176B3A] mb-1">Crops</div>
                  {results.crops.map((c: any) => (
                    <button key={c.id} onClick={() => { setResults(null); router.push(c.route); }} className="block w-full text-left px-2 py-1.5 rounded hover:bg-[#EAF5ED] dark:hover:bg-[#1E3828]">
                      {c.name}
                    </button>
                  ))}
                </div>
              )}
              {results.mandis?.length > 0 && (
                <div className="mb-2">
                  <div className="text-xs font-bold uppercase text-[#176B3A] mb-1">Punjab Mandis</div>
                  {results.mandis.map((m: any) => (
                    <button key={m.id} onClick={() => { setResults(null); router.push("/mandi-intelligence"); }} className="block w-full text-left px-2 py-1.5 rounded hover:bg-[#EAF5ED] dark:hover:bg-[#1E3828]">
                      {m.name} ({m.district})
                    </button>
                  ))}
                </div>
              )}
              {results.storage_facilities?.length > 0 && (
                <div className="mb-2">
                  <div className="text-xs font-bold uppercase text-[#F28C28] mb-1">Storage & Cold Stores</div>
                  {results.storage_facilities.map((s: any) => (
                    <button key={s.id} onClick={() => { setResults(null); router.push("/storage"); }} className="block w-full text-left px-2 py-1.5 rounded hover:bg-[#EAF5ED] dark:hover:bg-[#1E3828]">
                      {s.name} — {s.district}
                    </button>
                  ))}
                </div>
              )}
              {results.services?.length > 0 && (
                <div>
                  <div className="text-xs font-bold uppercase text-[#176B3A] mb-1">Modules</div>
                  {results.services.map((srv: any, i: number) => (
                    <button key={i} onClick={() => { setResults(null); router.push(srv.route); }} className="block w-full text-left px-2 py-1.5 rounded hover:bg-[#EAF5ED] dark:hover:bg-[#1E3828]">
                      {srv.name}
                    </button>
                  ))}
                </div>
              )}
              {!results.crops?.length && !results.mandis?.length && !results.storage_facilities?.length && !results.services?.length && (
                <div className="text-gray-500 py-2 text-center">{t("common.no_data")}</div>
              )}
            </div>
          )}
        </div>

        {/* Right: Primary Navigation + Language Selector + Theme Switcher + Auth */}
        <nav className="flex items-center gap-2 lg:gap-4 text-sm font-medium">
          <div className="hidden xl:flex items-center gap-4 text-[#24352A] dark:text-[#ECF5EE]">
            <Link href="/" className="hover:text-[#176B3A]">{t("nav.home")}</Link>
            <Link href="/about" className="hover:text-[#176B3A]">{t("nav.about")}</Link>
            <Link href="/services" className="hover:text-[#176B3A]">{t("nav.services")}</Link>
            <Link href="/contact" className="hover:text-[#176B3A]">{t("nav.contact")}</Link>
          </div>

          {/* 3-Language Selector: English | हिन्दी | ਪੰਜਾਬੀ */}
          <div className="flex items-center gap-1 border border-[#C3DEC9] dark:border-[#2C4B38] rounded-lg px-2 py-1 bg-[#EAF5ED]/60 dark:bg-[#0D1A12]">
            <Globe className="w-4 h-4 text-[#176B3A]" />
            <select
              aria-label={t("nav.language")}
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="bg-transparent text-xs font-semibold text-[#24352A] dark:text-white focus:outline-none cursor-pointer"
            >
              <option value="en" className="text-black">English</option>
              <option value="hi" className="text-black">हिन्दी (Hindi)</option>
              <option value="pa" className="text-black">ਪੰਜਾਬੀ (Punjabi)</option>
            </select>
          </div>

          {/* Light / Dark Mode Switch */}
          <button
            onClick={toggleTheme}
            title={theme === "light" ? t("nav.dark_mode") : t("nav.light_mode")}
            aria-label="Toggle Light/Dark Theme"
            className="p-2 rounded-lg border border-[#C3DEC9] dark:border-[#2C4B38] text-[#176B3A] dark:text-[#F28C28] hover:bg-[#EAF5ED] dark:hover:bg-[#1E3828]"
          >
            {theme === "light" ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <Link href="/notifications" className="relative p-2 rounded-lg hover:bg-[#EAF5ED] dark:hover:bg-[#1E3828]" aria-label={t("nav.notifications")}>
                <Bell className="w-4 h-4 text-[#176B3A] dark:text-white" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#F28C28] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link href="/profile" className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EAF5ED] dark:bg-[#1E3828] text-[#176B3A] dark:text-white font-semibold text-xs">
                <User className="w-3.5 h-3.5" />
                <span>{user.full_name.split(" ")[0]}</span>
              </Link>
              <button onClick={logout} title={t("nav.logout")} className="p-2 rounded-lg text-[#F28C28] hover:bg-[#FFF3E5] dark:hover:bg-[#2A2118]">
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="btn-outline text-xs py-1.5 px-3">{t("nav.login")}</Link>
              <Link href="/register" className="btn-primary text-xs py-1.5 px-3">{t("nav.register")}</Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
