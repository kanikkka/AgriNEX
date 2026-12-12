"use client";
import React, { createContext, useContext, useEffect, useState } from "react";
import en from "@/locales/en.json";
import hi from "@/locales/hi.json";
import pa from "@/locales/pa.json";
import { apiFetch } from "@/lib/api";

export type Language = "en" | "hi" | "pa";
export type Theme = "light" | "dark";

const DICTS: Record<Language, typeof en> = { en, hi, pa };

interface AppContextValue {
  lang: Language;
  setLang: (l: Language) => void;
  t: (path: string) => string;
  theme: Theme;
  toggleTheme: () => void;
  user: any | null;
  setUser: (u: any | null) => void;
  login: (token: string, userData: any) => void;
  logout: () => void;
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
  unreadCount: number;
  refreshNotifications: () => Promise<void>;
  loadingAuth: boolean;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");
  const [theme, setThemeState] = useState<Theme>("light");
  const [user, setUser] = useState<any | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);

  useEffect(() => {
    const savedLang = (localStorage.getItem("agrinex_lang") as Language) || "en";
    const savedTheme = (localStorage.getItem("agrinex_theme") as Theme) || "light";
    setLangState(savedLang in DICTS ? savedLang : "en");
    setThemeState(savedTheme === "dark" ? "dark" : "light");
    document.documentElement.classList.toggle("dark", savedTheme === "dark");

    const token = localStorage.getItem("agrinex_token");
    if (token) {
      apiFetch("/auth/me")
        .then((u) => {
          setUser(u);
          if (u.preferred_language && u.preferred_language in DICTS) {
            setLangState(u.preferred_language);
            localStorage.setItem("agrinex_lang", u.preferred_language);
          }
          if (u.theme_preference === "dark" || u.theme_preference === "light") {
            setThemeState(u.theme_preference);
            localStorage.setItem("agrinex_theme", u.theme_preference);
            document.documentElement.classList.toggle("dark", u.theme_preference === "dark");
          }
          refreshNotifications();
        })
        .catch(() => {
          localStorage.removeItem("agrinex_token");
          setUser(null);
        })
        .finally(() => setLoadingAuth(false));
    } else {
      setLoadingAuth(false);
    }
  }, []);

  const refreshNotifications = async () => {
    try {
      const res = await apiFetch("/notifications");
      const unread = (res.notifications || []).filter((n: any) => !n.is_read).length;
      setUnreadCount(unread);
    } catch {
      // ignore if unauthenticated
    }
  };

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem("agrinex_lang", newLang);
    if (localStorage.getItem("agrinex_token")) {
      apiFetch("/profile", {
        method: "PUT",
        body: JSON.stringify({ preferred_language: newLang })
      }).catch(() => {});
    }
  };

  const toggleTheme = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    setThemeState(next);
    localStorage.setItem("agrinex_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
    if (localStorage.getItem("agrinex_token")) {
      apiFetch("/profile", {
        method: "PUT",
        body: JSON.stringify({ theme_preference: next })
      }).catch(() => {});
    }
  };

  const login = (token: string, userData: any) => {
    localStorage.setItem("agrinex_token", token);
    setUser(userData);
    if (userData?.preferred_language) setLang(userData.preferred_language);
    if (userData?.theme_preference) {
      setThemeState(userData.theme_preference);
      localStorage.setItem("agrinex_theme", userData.theme_preference);
      document.documentElement.classList.toggle("dark", userData.theme_preference === "dark");
    }
    refreshNotifications();
  };

  const logout = () => {
    localStorage.removeItem("agrinex_token");
    setUser(null);
    setUnreadCount(0);
    window.location.href = "/login";
  };

  const t = (path: string): string => {
    const parts = path.split(".");
    let cur: any = DICTS[lang] || DICTS.en;
    for (const p of parts) {
      cur = cur?.[p];
    }
    if (typeof cur === "string") return cur;
    let fallback: any = DICTS.en;
    for (const p of parts) fallback = fallback?.[p];
    return typeof fallback === "string" ? fallback : path;
  };

  return (
    <AppContext.Provider
      value={{
        lang, setLang, t, theme, toggleTheme, user, setUser, login, logout,
        sidebarOpen, setSidebarOpen, unreadCount, refreshNotifications, loadingAuth
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
