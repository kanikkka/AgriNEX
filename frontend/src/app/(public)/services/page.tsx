"use client";
import React from "react";
export default function Page() {
  return (
    <div className="max-w-4xl mx-auto my-12 px-6">
      <div className="agri-card p-8 space-y-4">
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">AgriNEX Platform Services</h1>
        <p className="text-sm leading-relaxed text-[#24352A]/85 dark:text-[#DCECE0]/85">1. AI Crop Price Prediction (7–14 days via PyTorch LSTM + Bahdanau Attention). 2. Smart Mandi Net-Profit Comparison across Punjab APMC markets. 3. OSRM Transportation Cost & Shared Tractor-Trolley Pooling. 4. AI Crop Quality Grading & Digital Moisture Dockage Transparency. 5. Smart Cold-Storage & Warehouse Booking. 6. Punjabi, Hindi & English Voice/WhatsApp/IVR Farmer Assistant.</p>
      </div>
    </div>
  );
}
