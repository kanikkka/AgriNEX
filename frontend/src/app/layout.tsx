import "./globals.css";
import React from "react";
import { AppProvider } from "@/context/AppContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";

export const metadata = {
  title: "AgriNEX — Smarter Farming. Better Markets. Higher Profits.",
  description: "AI-Powered Agriculture Intelligence and Smart Supply Chain Platform for Punjab"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <AppProvider>
          <Navbar />
          <div className="flex-1">{children}</div>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
