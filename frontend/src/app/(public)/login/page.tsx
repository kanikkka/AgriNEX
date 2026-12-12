"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function LoginPage() {
  const { t, login } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("gurpreet.farmer@agrinex.in");
  const [password, setPassword] = useState("Farmer@2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      login(res.access_token, res.user);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-14 px-4">
      <div className="agri-card p-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("auth.login_title")}</h1>
          <p className="text-xs text-[#24352A]/70 dark:text-[#DCECE0]/70 mt-1">{t("app.tagline")}</p>
        </div>
        {error && <div className="p-3 rounded-lg bg-[#FFF3E5] border border-[#F28C28] text-xs font-semibold text-[#9A4D00]">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.email")}</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="agri-input" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t("auth.password")}</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="agri-input" />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? t("common.loading") : t("auth.submit_login")}
          </button>
        </form>
        <p className="text-xs text-center">
          New to AgriNEX? <Link href="/register" className="text-[#176B3A] font-bold underline">{t("nav.register")}</Link>
        </p>
      </div>
    </div>
  );
}
