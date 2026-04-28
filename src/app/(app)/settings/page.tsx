"use client";

import { useState, useEffect } from "react";
import { Topbar } from "@/components/topbar";
import { Settings, Book, Bell, Database, Eye, Key, CheckCircle2 } from "lucide-react";
import { INDIANA_BOOKS } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

function loadSettings() {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("bloombet_settings");
    if (raw) return JSON.parse(raw);
  } catch {}
  return null;
}

function Toggle({ value, onChange }: { value: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange}
      className="relative w-10 h-5 rounded-full transition-colors shrink-0"
      style={{ background: value ? "#10b981" : "#1a2030" }}>
      <span className={cn("absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform",
        value ? "translate-x-5" : "translate-x-0.5")} />
    </button>
  );
}

function SectionHeader({ icon: Icon, label, color }: { icon: React.ElementType; label: string; color: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <div className="p-1.5 rounded-lg" style={{ background: `rgba(${color},0.1)` }}>
        <Icon className="w-3.5 h-3.5" style={{ color: `rgb(${color})` }} />
      </div>
      <h3 className="text-[12.5px] font-semibold text-white">{label}</h3>
    </div>
  );
}

export default function SettingsPage() {
  const saved = loadSettings();
  const [paperMode, setPaperMode] = useState<boolean>(saved?.paperMode ?? true);
  const [enabledBooks, setEnabledBooks] = useState<string[]>(saved?.enabledBooks ?? INDIANA_BOOKS.map((b) => b.key));
  const [bankroll, setBankroll] = useState<number>(saved?.bankroll ?? 500);
  const [alertMinArb, setAlertMinArb] = useState<number>(saved?.alertMinArb ?? 0.5);
  const [alertMinEV, setAlertMinEV] = useState<number>(saved?.alertMinEV ?? 3);
  const [oddsApiKey, setOddsApiKey] = useState<string>(saved?.oddsApiKey ?? "");
  const [anthropicKey, setAnthropicKey] = useState<string>(saved?.anthropicKey ?? "");
  const [saved_, setSaved_] = useState(false);

  useEffect(() => {
    localStorage.setItem("bloombet_settings", JSON.stringify({
      paperMode, enabledBooks, bankroll, alertMinArb, alertMinEV, oddsApiKey, anthropicKey,
    }));
    setSaved_(true);
    const t = setTimeout(() => setSaved_(false), 1200);
    return () => clearTimeout(t);
  }, [paperMode, enabledBooks, bankroll, alertMinArb, alertMinEV, oddsApiKey, anthropicKey]);

  function toggleBook(key: string) {
    setEnabledBooks((prev) => prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]);
  }

  const inputStyle = { background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" };

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Settings" subtitle="Configure books, API keys, and alert thresholds" />

      <div className="p-5 max-w-2xl space-y-4">

        {/* Paper mode */}
        <div className="px-5 py-5 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <div className="flex items-start gap-3">
            <div className="p-1.5 rounded-lg shrink-0" style={{ background: "rgba(245,158,11,0.1)" }}>
              <Eye className="w-3.5 h-3.5" style={{ color: "#f59e0b" }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[13px] font-semibold text-white">Paper Mode</p>
                  <p className="text-[11px] mt-1 leading-relaxed" style={{ color: "#64748b" }}>
                    Track bets without real money. All opportunities calculated normally but flagged as paper.
                    Turn off only when ready to bet real capital.
                  </p>
                </div>
                <Toggle value={paperMode} onChange={() => setPaperMode((v) => !v)} />
              </div>
              {paperMode && (
                <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg"
                  style={{ background: "rgba(245,158,11,0.06)", border: "1px solid rgba(245,158,11,0.15)" }}>
                  <span className="text-[11px]" style={{ color: "rgba(245,158,11,0.8)" }}>
                    Paper trading active — no real money at risk
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bankroll */}
        <div className="px-5 py-5 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <SectionHeader icon={Database} label="Bankroll" color="16,185,129" />
          <div className="flex items-baseline gap-2">
            <span className="text-[18px] font-bold" style={{ color: "#10b981" }}>$</span>
            <input type="number" value={bankroll} onChange={(e) => setBankroll(Number(e.target.value))}
              className="rounded-lg px-3 py-2 text-[14px] font-bold outline-none w-36"
              style={inputStyle} />
          </div>
          <p className="text-[10px] mt-2" style={{ color: "#2d3d50" }}>
            Used to calculate Kelly stakes and daily loss limits across all pages
          </p>
        </div>

        {/* Enabled books */}
        <div className="px-5 py-5 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <SectionHeader icon={Book} label="Sportsbooks (Indiana)" color="59,130,246" />
          <div className="grid grid-cols-2 gap-2">
            {INDIANA_BOOKS.map((book) => {
              const active = enabledBooks.includes(book.key);
              return (
                <label key={book.key}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg cursor-pointer transition-all"
                  style={{
                    background: active ? "rgba(59,130,246,0.06)" : "rgba(255,255,255,0.02)",
                    border: active ? "1px solid rgba(59,130,246,0.2)" : "1px solid #1a2030",
                  }}>
                  <div className="w-3.5 h-3.5 rounded flex items-center justify-center shrink-0"
                    style={{ background: active ? "#3b82f6" : "#1a2030", border: active ? "1px solid #3b82f6" : "1px solid #2d3d50" }}>
                    {active && <CheckCircle2 className="w-2.5 h-2.5 text-white" />}
                  </div>
                  <input type="checkbox" checked={active} onChange={() => toggleBook(book.key)} className="sr-only" />
                  <span className="text-[12px]" style={{ color: active ? "#e2e8f0" : "#64748b" }}>{book.title}</span>
                </label>
              );
            })}
          </div>
          <p className="text-[10px] mt-3" style={{ color: "#2d3d50" }}>
            Only bets from enabled books are shown in the scanners
          </p>
        </div>

        {/* Alert thresholds */}
        <div className="px-5 py-5 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <SectionHeader icon={Bell} label="Alert Thresholds" color="139,92,246" />
          <div className="space-y-4">
            {[
              { label: "Arb alert min profit", value: alertMinArb, set: setAlertMinArb, step: 0.1, min: 0.1, suffix: "%" },
              { label: "+EV alert minimum", value: alertMinEV, set: setAlertMinEV, step: 0.5, min: 0.5, suffix: "%" },
            ].map(({ label, value, set, step, min, suffix }) => (
              <div key={label} className="flex items-center justify-between gap-4">
                <label className="text-[12px]" style={{ color: "#94a3b8" }}>{label}</label>
                <div className="flex items-center gap-1.5">
                  <input type="number" value={value} step={step} min={min}
                    onChange={(e) => set(Number(e.target.value))}
                    className="rounded-lg px-3 py-1.5 text-[12px] outline-none w-20 text-right"
                    style={inputStyle} />
                  <span className="text-[12px]" style={{ color: "#4a5568" }}>{suffix}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* API Keys */}
        <div className="px-5 py-5 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <SectionHeader icon={Key} label="API Keys" color="100,116,139" />
          <div className="space-y-4">
            {[
              {
                label: "The Odds API Key",
                value: oddsApiKey,
                set: setOddsApiKey,
                placeholder: "Get free key at the-odds-api.com",
                hint: "Free tier: 500 requests/month. Set in .env.local as ODDS_API_KEY.",
              },
              {
                label: "Anthropic API Key (AI explanations)",
                value: anthropicKey,
                set: setAnthropicKey,
                placeholder: "sk-ant-...",
                hint: "Optional. Set as ANTHROPIC_API_KEY in .env.local. Falls back to rule-based explanations.",
              },
            ].map(({ label, value, set, placeholder, hint }) => (
              <div key={label}>
                <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1.5" style={{ color: "#4a5568" }}>
                  {label}
                </label>
                <input type="password" value={value} placeholder={placeholder}
                  onChange={(e) => set(e.target.value)}
                  className="w-full rounded-lg px-3 py-2 text-[12px] outline-none"
                  style={inputStyle} />
                <p className="text-[10px] mt-1" style={{ color: "#2d3d50" }}>{hint}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg px-4 py-3" style={{ background: "#080b10", border: "1px solid #1a2333" }}>
            <div className="flex items-start gap-2">
              <Settings className="w-3 h-3 mt-0.5 shrink-0" style={{ color: "#2d3d50" }} />
              <p className="text-[10px]" style={{ color: "#4a5568" }}>
                API keys are stored in your browser only and never transmitted to any server
                except the official API endpoints. This app runs entirely locally.
              </p>
            </div>
          </div>
        </div>

        {/* Auto-save indicator */}
        <div className="flex items-center justify-end gap-1.5 pb-2">
          {saved_ && <CheckCircle2 className="w-3 h-3" style={{ color: "#10b981" }} />}
          <p className="text-[10px]" style={{ color: saved_ ? "#10b981" : "#2d3d50" }}>
            {saved_ ? "Settings saved" : "Changes save automatically"}
          </p>
        </div>

      </div>
    </div>
  );
}
