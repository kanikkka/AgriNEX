"use client";
import React, { useState } from "react";
import { Mic, MicOff, Send, PhoneCall, MessageCircle } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

export default function AssistantPage() {
  const { t, lang } = useApp();
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "bot"; text: string }[]>([]);
  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);

  const sendQuery = async (textToSend?: string) => {
    const queryText = (textToSend ?? input).trim();
    if (!queryText) return;
    setMessages((prev) => [...prev, { role: "user", text: queryText }]);
    setInput("");
    setLoading(true);
    try {
      const res = await apiFetch("/assistant/chat", {
        method: "POST",
        body: JSON.stringify({ message: queryText, language: lang })
      });
      setMessages((prev) => [...prev, { role: "bot", text: res.reply }]);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(res.reply);
        utter.lang = lang === "pa" ? "pa-IN" : lang === "hi" ? "hi-IN" : "en-IN";
        window.speechSynthesis.speak(utter);
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Browser Web Speech Recognition is not supported in this browser; please type your question below.");
      return;
    }
    const recog = new SpeechRecognition();
    recog.lang = lang === "pa" ? "pa-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    setListening(true);
    recog.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setListening(false);
      sendQuery(transcript);
    };
    recog.onerror = () => setListening(false);
    recog.onend = () => setListening(false);
    recog.start();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#176B3A] dark:text-[#6EE79E]">{t("assistant.title")}</h1>
        <p className="text-sm text-[#24352A]/75 dark:text-[#DCECE0]/75">{t("assistant.subtitle")}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 agri-card p-6 flex flex-col justify-between min-h-[420px] space-y-4">
          <div className="space-y-3 overflow-y-auto max-h-80">
            {messages.length === 0 && (
              <div className="text-xs text-[#24352A]/70 dark:text-[#DCECE0]/70 space-y-2">
                <p>Quick sample prompts (click to test in your active language):</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "ਕਣਕ ਦਾ ਸਭ ਤੋਂ ਵਧੀਆ ਮੰਡੀ ਭਾਅ ਕੀ ਹੈ?",
                    "गेहूं बेचने का सबसे अच्छा दिन कौन सा है?",
                    "Compare potato and onion mandi net profit"
                  ].map((sample, i) => (
                    <button key={i} onClick={() => sendQuery(sample)} className="px-3 py-1.5 rounded-lg bg-[#EAF5ED] dark:bg-[#0D1A12] text-[#176B3A] font-semibold">
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m, idx) => (
              <div key={idx} className={`p-3.5 rounded-xl text-sm whitespace-pre-line ${m.role === "user" ? "bg-[#176B3A] text-white ml-10" : "bg-[#EAF5ED] dark:bg-[#0D1A12] mr-10"}`}>
                {m.text}
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-3 border-t border-[#D4E8DA] dark:border-[#233D2D]">
            <button type="button" onClick={toggleVoice} className="btn-orange px-3" title={t("assistant.voice_start")}>
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendQuery()}
              placeholder={t("assistant.ask_placeholder")}
              className="agri-input flex-1"
            />
            <button onClick={() => sendQuery()} disabled={loading} className="btn-primary">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div className="agri-card p-5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#176B3A]"><MessageCircle className="w-4 h-4" /> WhatsApp Bot Webhook</div>
            <p className="text-xs">Endpoint: <code>POST /api/v1/webhooks/whatsapp</code>. Connect Twilio WhatsApp Sandbox credentials in <code>.env</code> for live farmer SMS/WhatsApp replies.</p>
          </div>
          <div className="agri-card p-5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-[#F28C28]"><PhoneCall className="w-4 h-4" /> Voice IVR Menu</div>
            <p className="text-xs">Endpoint: <code>POST /api/v1/webhooks/ivr</code>. Keypad DTMF routing: Press 1 (Wheat), 2 (Rice), 3 (Potato), 4 (Onion).</p>
          </div>
        </div>
      </div>
    </div>
  );
}
