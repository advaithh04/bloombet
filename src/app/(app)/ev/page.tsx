"use client";

import { useState, useEffect, useCallback } from "react";
import { Topbar } from "@/components/topbar";
import { EVCard } from "@/components/opportunity-card";
import { ExplainPanel } from "@/components/explain-panel";
import { EVOpportunity } from "@/lib/types";
import { formatPct, cn } from "@/lib/utils";
import { TrendingUp, SlidersHorizontal, ShieldAlert, AlertTriangle } from "lucide-react";

function loadEVBankroll(): number {
  if (typeof window === "undefined") return 500;
  try {
    const raw = localStorage.getItem("bloombet_bankroll");
    if (raw) return (JSON.parse(raw) as { bankroll: number }).bankroll;
  } catch {}
  return 500;
}

export default function EVPage() {
  const [evOpps, setEVOpps] = useState<EVOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [minEVPct, setMinEVPct] = useState(0.02);
  const [confidenceFilter, setConfidenceFilter] = useState<"all" | "medium" | "high">("all");
  const [strictMode, setStrictMode] = useState(false);
  const [explaining, setExplaining] = useState<EVOpportunity | null>(null);
  const [bankroll] = useState(loadEVBankroll);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const oddsRes = await fetch("/api/odds");
      const { events } = await oddsRes.json();
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events, bankroll, minEVPct }),
      });
      const data = await res.json();
      setEVOpps(data.ev ?? []);
    } finally {
      setLoading(false);
    }
  }, [bankroll, minEVPct]);

  useEffect(() => { refresh(); }, [refresh]);

  const filtered = evOpps.filter((e) => {
    if (strictMode) {
      if (e.evPct < 0.04) return false;
      if (e.bookCount < 2) return false;
    }
    if (confidenceFilter === "high") return e.confidence === "high";
    if (confidenceFilter === "medium") return e.confidence !== "low";
    return true;
  });

  return (
    <div className="flex flex-col min-h-full">
      <Topbar
        title="+EV Scanner"
        subtitle="Find mispriced lines where book odds exceed fair probability"
        onRefresh={refresh}
        isRefreshing={loading}
        paperMode={true}
        alerts={evOpps.filter((e) => e.confidence === "high").length}
      />

      <div className="p-5 space-y-4 max-w-4xl">

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl"
          style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" style={{ color: "#4a5568" }} />
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#4a5568" }}>Min EV</label>
            <select value={minEVPct} onChange={(e) => setMinEVPct(Number(e.target.value))}
              className="text-[11px] rounded-lg px-2 py-1.5 outline-none"
              style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }}>
              <option value={0.01}>1%+</option>
              <option value={0.02}>2%+</option>
              <option value={0.04}>4%+</option>
              <option value={0.06}>6%+</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#4a5568" }}>Confidence</label>
            <select value={confidenceFilter} onChange={(e) => setConfidenceFilter(e.target.value as typeof confidenceFilter)}
              className="text-[11px] rounded-lg px-2 py-1.5 outline-none"
              style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }}>
              <option value="all">All</option>
              <option value="medium">Medium+</option>
              <option value="high">High only</option>
            </select>
          </div>
          <button
            onClick={() => setStrictMode((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all"
            style={strictMode
              ? { background: "rgba(251,146,60,0.12)", border: "1px solid rgba(251,146,60,0.3)", color: "#fb923c" }
              : { background: "rgba(255,255,255,0.03)", border: "1px solid #1a2030", color: "#4a5568" }}>
            <ShieldAlert className="w-3 h-3" />
            STRICT
          </button>
          <span className="ml-auto text-[10px] font-mono" style={{ color: "#2d3d50" }}>{filtered.length} opps</span>
        </div>

        {/* Strict mode banner */}
        {strictMode && (
          <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl"
            style={{ background: "rgba(251,146,60,0.05)", border: "1px solid rgba(251,146,60,0.2)" }}>
            <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#fb923c" }} />
            <p className="text-[11px]" style={{ color: "rgba(253,186,116,0.8)" }}>
              <strong style={{ color: "#fb923c" }}>STRICT MODE:</strong> Only showing bets with {">"}4% EV where 2+ books have priced this market. Reduces false positives from single-book pricing errors.
            </p>
          </div>
        )}

        {/* EV explanation */}
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl"
          style={{ background: "rgba(59,130,246,0.04)", border: "1px solid rgba(59,130,246,0.12)" }}>
          <TrendingUp className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#60a5fa" }} />
          <p className="text-[11px] leading-relaxed" style={{ color: "rgba(147,197,253,0.7)" }}>
            <strong style={{ color: "#60a5fa" }}>How +EV works:</strong> True 50% win prob + book at +120 (45.5% implied) = <strong style={{ color: "#60a5fa" }}>+10% EV</strong> per dollar wagered. Requires 500+ bets to converge. Never size above 0.25× Kelly.
          </p>
        </div>

        {/* Results */}
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-14 rounded-xl shimmer" style={{ opacity: 1 - i * 0.2 }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-xl"
            style={{ border: "1px dashed #1a2030" }}>
            <div className="p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)" }}>
              <TrendingUp className="w-7 h-7" style={{ color: "#1a2d3d" }} />
            </div>
            <p className="text-[13px] font-medium" style={{ color: "#4a5568" }}>No +EV opportunities</p>
            <p className="text-[11px] max-w-xs text-center" style={{ color: "#2d3d50" }}>
              Try lowering EV threshold or confidence filter. Connect The Odds API for live detection.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((ev) => (
              <EVCard key={ev.id} opp={ev} onExplain={() => setExplaining(ev)} />
            ))}
          </div>
        )}

        {/* Variance warning */}
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl"
          style={{ background: "rgba(245,158,11,0.04)", border: "1px solid rgba(245,158,11,0.12)" }}>
          <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#f59e0b" }} />
          <p className="text-[11px] leading-relaxed" style={{ color: "rgba(253,230,138,0.5)" }}>
            <strong style={{ color: "#f59e0b" }}>Variance warning:</strong> Even at 5% EV, you can lose 10 bets in a row (15% probability). Positive expectation only converges after 500+ bets. Size at 0.25× Kelly or less.
          </p>
        </div>
      </div>

      {explaining && (
        <ExplainPanel
          opportunity={explaining as unknown as Record<string, unknown>}
          type="ev"
          onClose={() => setExplaining(null)}
        />
      )}
    </div>
  );
}
