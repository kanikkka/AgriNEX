"use client";
import React from "react";
export default function Page() {
  return (
    <div className="max-w-4xl mx-auto my-12 px-6">
      <div className="agri-card p-8 space-y-4">
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">Privacy Policy</h1>
        <p className="text-sm leading-relaxed text-[#24352A]/85 dark:text-[#DCECE0]/85">AgriNEX protects farmer identity, land records, crop quantities, and quality certificates using PBKDF2-SHA256 credential hashing, signed JWT sessions, and strict user-scoped database queries. Farmer records are never sold to third parties.</p>
      </div>
    </div>
  );
}
