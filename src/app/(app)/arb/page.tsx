"use client";

import { useState, useEffect, useCallback } from "react";
import { Topbar } from "@/components/topbar";
import { ArbCard } from "@/components/opportunity-card";
import { ExplainPanel } from "@/components/explain-panel";
import { ArbOpportunity } from "@/lib/types";
import { formatCurrency, formatPct, formatOdds, cn } from "@/lib/utils";
import { GitMerge, SlidersHorizontal, Flame, Clock, Lock } from "lucide-react";

function loadArbBankroll(): number {
  if (typeof window === "undefined") return 500;
  try {
    const raw = localStorage.getItem("bloombet_bankroll");
    if (raw) return (JSON.parse(raw) as { bankroll: number }).bankroll;
  } catch {}
  return 500;
}

function FreshnessBadge({ detectedAt }: { detectedAt: string }) {
  const ageS = Math.floor((Date.now() - new Date(detectedAt).getTime()) / 1000);
  if (ageS < 10) return (
    <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full"
      style={{ background: "rgba(251,146,60,0.12)", color: "#fb923c", border: "1px solid rgba(251,146,60,0.25)" }}>
      <Flame className="w-2.5 h-2.5" /> HOT {ageS}s
    </span>
  );
  if (ageS > 20) return (
    <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full"
      style={{ background: "rgba(245,158,11,0.1)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.2)" }}>
      <Clock className="w-2.5 h-2.5" /> EXPIRING {ageS}s
    </span>
  );
  return <span className="text-[10px] font-mono" style={{ color: "#4a5568" }}>{ageS}s</span>;
}

export default function ArbPage() {
  const [arbs, setArbs] = useState<ArbOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [minProfitPct, setMinProfitPct] = useState(0.005);
  const [bankroll, setBankroll] = useState(loadArbBankroll);
  const [explaining, setExplaining] = useState<ArbOpportunity | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const oddsRes = await fetch("/api/odds");
      const { events } = await oddsRes.json();
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events, bankroll, minArbPct: minProfitPct }),
      });
      const data = await res.json();
      setArbs(data.arb ?? []);
    } finally {
      setLoading(false);
    }
  }, [bankroll, minProfitPct]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 12_000);
    return () => clearInterval(interval);
  }, [refresh]);

  const realArbs = arbs.filter((a) => !a.isNearArb);
  const nearArbs = arbs.filter((a) => a.isNearArb);

  return (
    <div className="flex flex-col min-h-full">
      <Topbar
        title="Arbitrage Scanner"
        subtitle="Lock guaranteed profit by betting both sides across sportsbooks"
        onRefresh={refresh}
        isRefreshing={loading}
        paperMode={true}
        alerts={realArbs.length}
      />

      <div className="p-5 space-y-4 max-w-4xl">

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-xl"
          style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" style={{ color: "#4a5568" }} />
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#4a5568" }}>Min Profit</label>
            <select value={minProfitPct} onChange={(e) => setMinProfitPct(Number(e.target.value))}
              className="text-[11px] rounded-lg px-2 py-1.5 outline-none"
              style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }}>
              <option value={0.001}>0.1%+</option>
              <option value={0.005}>0.5%+</option>
              <option value={0.01}>1%+</option>
              <option value={0.02}>2%+</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#4a5568" }}>Bankroll</label>
            <input type="number" value={bankroll} onChange={(e) => setBankroll(Number(e.target.value))}
              className="text-[11px] rounded-lg px-2 py-1.5 outline-none w-24"
              style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }}
              min={10} max={100000} />
          </div>
          <span className="ml-auto text-[10px] font-mono" style={{ color: "#2d3d50" }}>{arbs.length} opps · 12s scan</span>
        </div>

        {/* How it works */}
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl"
          style={{ background: "rgba(16,185,129,0.04)", border: "1px solid rgba(16,185,129,0.12)" }}>
          <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#10b981" }} />
          <p className="text-[11px] leading-relaxed" style={{ color: "rgba(52,211,153,0.7)" }}>
            <strong style={{ color: "#10b981" }}>How arb works:</strong> When the sum of implied probabilities {"<"} 100%, you can bet both sides and guarantee profit. Example: +150 / -120 = 94.5% implied → <strong style={{ color: "#10b981" }}>+5.8% guaranteed</strong>. Place the larger leg first.
          </p>
        </div>

        {/* Stats row */}
        {realArbs.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Real Arbs", value: String(realArbs.length), color: "#10b981" },
              { label: "Best Profit", value: `+${formatPct(realArbs[0].profitPct)}`, color: "#10b981" },
              { label: "Max Guaranteed", value: formatCurrency(realArbs[0].guaranteedProfit, true), color: "#10b981" },
            ].map(({ label, value, color }) => (
              <div key={label} className="px-4 py-3 rounded-xl text-center"
                style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
                <p className="text-[9px] font-bold uppercase tracking-widest mb-1.5" style={{ color: "#4a5568" }}>{label}</p>
                <p className="text-[15px] font-bold tabular-nums" style={{ color }}>{value}</p>
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {loading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => <div key={i} className="h-14 rounded-xl shimmer" style={{ opacity: 1 - i * 0.2 }} />)}
          </div>
        ) : realArbs.length === 0 && nearArbs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-xl"
            style={{ border: "1px dashed #1a2030" }}>
            <div className="p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.03)" }}>
              <GitMerge className="w-7 h-7" style={{ color: "#1a2d3d" }} />
            </div>
            <p className="text-[13px] font-medium" style={{ color: "#4a5568" }}>No arbitrage opportunities</p>
            <p className="text-[11px] max-w-xs text-center" style={{ color: "#2d3d50" }}>
              Markets are efficient right now. Arbs disappear in seconds — auto-scanning every 12s.
            </p>
          </div>
        ) : (
          <>
            {realArbs.length > 0 && (
              <div className="space-y-2">
                {realArbs.map((arb) => (
                  <div key={arb.id} className="relative">
                    <div className="absolute top-3 right-10 z-10">
                      <FreshnessBadge detectedAt={arb.detectedAt} />
                    </div>
                    <ArbCard opp={arb} onExplain={() => setExplaining(arb)} />
                  </div>
                ))}
              </div>
            )}

            {nearArbs.length > 0 && (
              <div className="rounded-xl p-4"
                style={{ background: "#0d1117", border: "1px solid rgba(245,158,11,0.2)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <GitMerge className="w-3.5 h-3.5" style={{ color: "#f59e0b" }} />
                  <h3 className="text-[12.5px] font-semibold" style={{ color: "#f59e0b" }}>Near-Arb Monitor</h3>
                  <span className="ml-auto text-[10px]" style={{ color: "#4a5568" }}>{nearArbs.length} markets · 100–102% implied</span>
                </div>
                <p className="text-[11px] mb-3" style={{ color: "#4a5568" }}>
                  Not guaranteed profit — but tightest price gaps across books. Combine with a free bet or enhanced-odds promo to convert.
                </p>
                <div className="space-y-2">
                  {nearArbs.slice(0, 5).map((arb) => (
                    <div key={arb.id} className="px-3 py-2.5 rounded-lg"
                      style={{ background: "#080b10", border: `1px solid ${arb.suspicious ? "rgba(239,68,68,0.2)" : "#1a2333"}` }}>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className="text-[12px] font-semibold text-white truncate">{arb.event}</p>
                          <p className="text-[10px]" style={{ color: "#4a5568" }}>{arb.sport} · {arb.market}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-[11px] font-bold tabular-nums" style={{ color: "#f59e0b" }}>
                            {((arb.totalImplied - 1) * 100).toFixed(2)}% over
                          </p>
                          <FreshnessBadge detectedAt={arb.detectedAt} />
                        </div>
                      </div>
                      <div className="space-y-1">
                        {arb.legs.map((leg, i) => (
                          <div key={i} className="flex items-center justify-between text-[11px]">
                            <span style={{ color: "#64748b" }}>{leg.bookTitle} · <span style={{ color: "#94a3b8" }}>{leg.side}</span></span>
                            <span className="tabular-nums font-mono" style={{ color: "#f59e0b" }}>{formatOdds(leg.odds)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {explaining && (
        <ExplainPanel
          opportunity={explaining as unknown as Record<string, unknown>}
          type="arb"
          onClose={() => setExplaining(null)}
        />
      )}
    </div>
  );
}
