"use client";

import { useState } from "react";
import { ArbOpportunity, EVOpportunity } from "@/lib/types";
import { formatCurrency, formatPct, formatOdds, cn } from "@/lib/utils";
import { defaultBankrollLimits } from "@/lib/odds";
import {
  ChevronDown, ChevronUp, Zap, TrendingUp, AlertTriangle, Copy, XCircle, Check, Lock
} from "lucide-react";

function loadStoredBankroll(): number {
  if (typeof window === "undefined") return 500;
  try {
    const raw = localStorage.getItem("bloombet_bankroll");
    if (raw) return (JSON.parse(raw) as { bankroll: number }).bankroll;
  } catch {}
  return 500;
}

function loadStoredDailyLoss(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem("bloombet_bankroll");
    if (raw) return (JSON.parse(raw) as { dailyLoss: number }).dailyLoss;
  } catch {}
  return 0;
}

interface ArbCardProps {
  opp: ArbOpportunity;
  onExplain?: () => void;
}

export function ArbCard({ opp, onExplain }: ArbCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const ageSeconds = Math.floor((Date.now() - new Date(opp.detectedAt).getTime()) / 1000);
  const isStale = ageSeconds > 30;

  const bankroll = loadStoredBankroll();
  const dailyLoss = loadStoredDailyLoss();
  const limits = defaultBankrollLimits(bankroll);
  const safetyWarnings: string[] = [];
  if (isStale) safetyWarnings.push(`Odds are ${ageSeconds}s old — verify before placing`);
  if (dailyLoss >= limits.maxDailyLoss) safetyWarnings.push("Daily stop-loss reached — no more bets today");
  if (opp.suspicious) safetyWarnings.push(opp.suspicionReason ?? "Suspicious odds detected");

  const profitColor = isStale ? "#ef4444" : opp.suspicious ? "#f59e0b" : "#10b981";

  function handleCopy() {
    navigator.clipboard.writeText(
      opp.legs.map((l) => `${l.bookTitle}: ${l.side} ${formatOdds(l.odds)} $${l.stake.toFixed(2)}`).join("\n")
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div
      className="overflow-hidden rounded-xl transition-all duration-200"
      style={{
        background: "#0d1117",
        border: `1px solid ${isStale ? "rgba(239,68,68,0.2)" : expanded ? "rgba(16,185,129,0.2)" : "#1a2030"}`,
        boxShadow: expanded ? "0 4px 24px rgba(16,185,129,0.06)" : "none",
      }}
    >
      {/* Profit bar indicator */}
      <div className="h-[2px]" style={{
        background: `linear-gradient(90deg, transparent, ${profitColor}55, transparent)`,
        opacity: isStale ? 0.3 : 0.8
      }} />

      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors"
        style={{ background: expanded ? "rgba(16,185,129,0.02)" : undefined }}
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="p-1.5 rounded-lg shrink-0" style={{ background: isStale ? "rgba(239,68,68,0.1)" : "rgba(16,185,129,0.1)" }}>
            <Zap className="w-3 h-3" style={{ color: isStale ? "#ef4444" : "#10b981" }} />
          </div>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-white truncate">{opp.event}</p>
            <p className="text-[11px] mt-0.5" style={{ color: "#4a5568" }}>
              {opp.sport} · {opp.market}
              {opp.isNearArb && <span className="ml-1.5 text-yellow-500">Near-arb</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span className="text-[10px] font-mono" style={{ color: "#4a5568" }}>{ageSeconds}s</span>
          <div className="text-right">
            <p className="text-[13px] font-bold tabular-nums" style={{ color: profitColor }}>
              +{formatPct(opp.profitPct)}
            </p>
            <p className="text-[10px] tabular-nums" style={{ color: "#4a5568" }}>
              {formatCurrency(opp.guaranteedProfit, true)} profit
            </p>
          </div>
          <div className="hidden sm:block text-right">
            <p className="text-[11px] tabular-nums" style={{ color: "#4a5568" }}>
              {formatCurrency(opp.totalStake)}
            </p>
          </div>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" style={{ color: "#4a5568" }} /> : <ChevronDown className="w-3.5 h-3.5" style={{ color: "#4a5568" }} />}
        </div>
      </div>

      {/* Warnings */}
      {safetyWarnings.length > 0 && (
        <div className="px-4 py-2 space-y-1.5" style={{ borderTop: "1px solid rgba(239,68,68,0.12)", background: "rgba(239,68,68,0.04)" }}>
          {safetyWarnings.map((w, i) => (
            <div key={i} className="flex items-center gap-2">
              <XCircle className="w-3 h-3 shrink-0" style={{ color: "#ef4444" }} />
              <p className="text-[11px]" style={{ color: "#fca5a5" }}>{w}</p>
            </div>
          ))}
        </div>
      )}

      {/* Expanded execution panel */}
      {expanded && (
        <div className="px-4 pb-4 pt-3 space-y-3 slide-in" style={{ borderTop: "1px solid #1a2030" }}>
          {/* Legs */}
          <div className="space-y-2">
            {opp.legs.map((leg, i) => (
              <div key={i} className="exec-ticket flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0"
                    style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}>
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <span className="text-[12px] font-semibold text-white">{leg.bookTitle}</span>
                    <span className="text-[11px] mx-1.5" style={{ color: "#4a5568" }}>·</span>
                    <span className="text-[11px]" style={{ color: "#94a3b8" }}>{leg.side}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="tabular-nums text-[12px] font-bold" style={{ color: "#10b981" }}>
                    {formatOdds(leg.odds)}
                  </span>
                  <span className="tabular-nums text-[12px] font-semibold text-white">
                    {formatCurrency(leg.stake)}
                  </span>
                  <span className="tabular-nums text-[11px] hidden sm:block" style={{ color: "#4a5568" }}>
                    → {formatCurrency(leg.payout)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Profit summary */}
          <div className="flex items-center justify-between px-3 py-2.5 rounded-lg"
            style={{ background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.15)" }}>
            <div className="flex items-center gap-2">
              <Lock className="w-3 h-3" style={{ color: "#10b981" }} />
              <span className="text-[11px] font-medium" style={{ color: "#10b981" }}>Guaranteed profit</span>
            </div>
            <span className="tabular-nums text-[13px] font-bold" style={{ color: "#10b981" }}>
              {formatCurrency(opp.guaranteedProfit)}
            </span>
          </div>

          {/* Warning */}
          <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg"
            style={{ background: "rgba(245,158,11,0.04)", border: "1px solid rgba(245,158,11,0.15)" }}>
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#f59e0b" }} />
            <p className="text-[11px]" style={{ color: "#fcd34d" }}>
              Place the larger stake leg first. Confirm odds match before the second leg. Never place only one leg.
            </p>
          </div>

          {/* Footer actions */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-[11px] cursor-pointer select-none" style={{ color: confirmed ? "#10b981" : "#4a5568" }}>
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="w-3 h-3 accent-emerald-500" />
              Confirmed current odds
            </label>
            <div className="flex items-center gap-2">
              {onExplain && (
                <button onClick={onExplain} className="text-[11px] transition-colors" style={{ color: "#60a5fa" }}>
                  AI explain
                </button>
              )}
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all"
                style={{
                  background: copied ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.04)",
                  border: `1px solid ${copied ? "rgba(16,185,129,0.2)" : "#1a2030"}`,
                  color: copied ? "#10b981" : "#94a3b8",
                }}
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface EVCardProps {
  opp: EVOpportunity;
  onExplain?: () => void;
}

export function EVCard({ opp, onExplain }: EVCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const confidenceStyle = {
    high: { bg: "rgba(16,185,129,0.1)", color: "#10b981", border: "rgba(16,185,129,0.2)" },
    medium: { bg: "rgba(245,158,11,0.1)", color: "#f59e0b", border: "rgba(245,158,11,0.2)" },
    low: { bg: "rgba(100,116,139,0.1)", color: "#94a3b8", border: "rgba(100,116,139,0.2)" },
  }[opp.confidence];

  const bankroll = loadStoredBankroll();
  const dailyLoss = loadStoredDailyLoss();
  const limits = defaultBankrollLimits(bankroll);
  const ageSeconds = Math.floor((Date.now() - new Date(opp.detectedAt).getTime()) / 1000);
  const isStale = ageSeconds > 30;
  const safetyWarnings: string[] = [];
  if (isStale) safetyWarnings.push(`Odds are ${ageSeconds}s old — verify on the book`);
  if (opp.kellyStake > limits.maxBetSize) safetyWarnings.push(`Kelly ${formatCurrency(opp.kellyStake)} exceeds max bet — size down`);
  if (dailyLoss >= limits.maxDailyLoss) safetyWarnings.push("Daily stop-loss reached — no bets today");
  if (!opp.hasSharpReference) safetyWarnings.push("No sharp reference — EV is soft-book only");

  const evColor = opp.confidence === "high" ? "#10b981" : opp.confidence === "medium" ? "#f59e0b" : "#60a5fa";

  return (
    <div
      className="overflow-hidden rounded-xl transition-all duration-200"
      style={{
        background: "#0d1117",
        border: `1px solid ${expanded ? "rgba(59,130,246,0.2)" : "#1a2030"}`,
        boxShadow: expanded ? "0 4px 24px rgba(59,130,246,0.06)" : "none",
      }}
    >
      <div className="h-[2px]" style={{
        background: `linear-gradient(90deg, transparent, ${evColor}55, transparent)`,
        opacity: 0.7
      }} />

      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors"
        style={{ background: expanded ? "rgba(59,130,246,0.02)" : undefined }}
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="p-1.5 rounded-lg shrink-0" style={{ background: "rgba(59,130,246,0.1)" }}>
            <TrendingUp className="w-3 h-3" style={{ color: "#60a5fa" }} />
          </div>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-white truncate">{opp.event}</p>
            <p className="text-[11px] mt-0.5" style={{ color: "#4a5568" }}>
              {opp.sport} · {opp.market} ·{" "}
              <span style={{ color: "#94a3b8" }}>{opp.side}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
            style={{ background: confidenceStyle.bg, color: confidenceStyle.color, border: `1px solid ${confidenceStyle.border}` }}>
            {opp.confidence}
          </span>
          <div className="text-right">
            <p className="text-[13px] font-bold tabular-nums" style={{ color: evColor }}>
              +{formatPct(opp.evPct)} EV
            </p>
            <p className="text-[10px]" style={{ color: "#4a5568" }}>{opp.bookTitle}</p>
          </div>
          {expanded ? <ChevronUp className="w-3.5 h-3.5" style={{ color: "#4a5568" }} /> : <ChevronDown className="w-3.5 h-3.5" style={{ color: "#4a5568" }} />}
        </div>
      </div>

      {safetyWarnings.length > 0 && (
        <div className="px-4 py-2 space-y-1.5" style={{ borderTop: "1px solid rgba(239,68,68,0.12)", background: "rgba(239,68,68,0.04)" }}>
          {safetyWarnings.map((w, i) => (
            <div key={i} className="flex items-center gap-2">
              <XCircle className="w-3 h-3 shrink-0" style={{ color: "#ef4444" }} />
              <p className="text-[11px]" style={{ color: "#fca5a5" }}>{w}</p>
            </div>
          ))}
        </div>
      )}

      {expanded && (
        <div className="px-4 pb-4 pt-3 space-y-3 slide-in" style={{ borderTop: "1px solid #1a2030" }}>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Book Odds", value: formatOdds(opp.bookOdds), sub: opp.bookTitle, color: "#e2e8f0" },
              { label: "Fair Odds", value: formatOdds(opp.fairOdds), sub: "consensus", color: "#10b981" },
              { label: "Kelly Stake", value: formatCurrency(opp.kellyStake), sub: "0.25× Kelly", color: "#e2e8f0" },
            ].map(({ label, value, sub, color }) => (
              <div key={label} className="exec-ticket text-center">
                <p className="text-[9px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: "#4a5568" }}>{label}</p>
                <p className="tabular-nums text-[13px] font-bold" style={{ color }}>{value}</p>
                <p className="text-[10px] mt-0.5" style={{ color: "#4a5568" }}>{sub}</p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg"
            style={{ background: "rgba(59,130,246,0.04)", border: "1px solid rgba(59,130,246,0.15)" }}>
            <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#60a5fa" }} />
            <p className="text-[11px]" style={{ color: "#93c5fd" }}>
              +EV bets lose frequently short-term. This edge materializes over 500+ bets. Size conservatively.
            </p>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-[11px] cursor-pointer select-none" style={{ color: confirmed ? "#60a5fa" : "#4a5568" }}>
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="w-3 h-3 accent-blue-500" />
              Odds confirmed as of now
            </label>
            {onExplain && (
              <button onClick={onExplain} className="text-[11px] transition-colors" style={{ color: "#60a5fa" }}>
                AI explain
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
