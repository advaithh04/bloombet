"use client";

import { useState } from "react";
import { Topbar } from "@/components/topbar";
import { MOCK_PROMOS } from "@/lib/mock-data";
import { Promo } from "@/lib/types";
import { formatCurrency, formatOdds, formatDateTime, cn } from "@/lib/utils";
import { calcFreeBetConversion } from "@/lib/odds";
import { Gift, Calculator, CheckCircle2, Clock, AlertTriangle } from "lucide-react";

export default function PromosPage() {
  const [promos] = useState<Promo[]>(MOCK_PROMOS);
  const [calcFreeBet, setCalcFreeBet] = useState(200);
  const [calcFreeBetOdds, setCalcFreeBetOdds] = useState(400);
  const [calcHedgeOdds, setCalcHedgeOdds] = useState(-110);

  const calcResult = calcFreeBetConversion(calcFreeBet, calcFreeBetOdds, calcHedgeOdds);
  const totalEV = promos.filter((p) => p.status === "available").reduce((s, p) => s + p.estimatedValue, 0);

  const TYPE_STYLE: Record<string, { bg: string; color: string; border: string }> = {
    "Bonus Bets": { bg: "rgba(59,130,246,0.1)", color: "#60a5fa", border: "rgba(59,130,246,0.2)" },
    "Risk-Free Bet": { bg: "rgba(16,185,129,0.1)", color: "#10b981", border: "rgba(16,185,129,0.2)" },
    "Deposit Match": { bg: "rgba(245,158,11,0.1)", color: "#f59e0b", border: "rgba(245,158,11,0.2)" },
    "Reload": { bg: "rgba(139,92,246,0.1)", color: "#a78bfa", border: "rgba(139,92,246,0.2)" },
    "Enhanced Odds": { bg: "rgba(6,182,212,0.1)", color: "#22d3ee", border: "rgba(6,182,212,0.2)" },
  };

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Promo Optimizer" subtitle="Phase 0: extract guaranteed EV from signup bonuses before risking real capital" paperMode={true} />

      <div className="p-5 space-y-5 max-w-5xl">

        {/* Summary */}
        <div className="flex items-start gap-4 px-5 py-4 rounded-xl"
          style={{ background: "rgba(245,158,11,0.05)", border: "1px solid rgba(245,158,11,0.2)", boxShadow: "0 4px 24px rgba(245,158,11,0.05)" }}>
          <div className="p-2.5 rounded-xl shrink-0" style={{ background: "rgba(245,158,11,0.1)" }}>
            <Gift className="w-5 h-5" style={{ color: "#f59e0b" }} />
          </div>
          <div>
            <p className="text-[13px] font-bold text-white">
              ~{formatCurrency(totalEV)} in promo EV available in Indiana
            </p>
            <p className="text-[11px] mt-1 leading-relaxed" style={{ color: "#64748b" }}>
              Lowest-risk path to growing a sub-$500 bankroll. Sign up for each book, hit the promo requirement, hedge using the calculator, extract 70–80¢ per bonus dollar.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Promo list */}
          <div className="xl:col-span-2 space-y-2">
            <h2 className="text-[12.5px] font-semibold text-white mb-3">Indiana Sportsbook Promotions</h2>
            {promos.map((promo) => {
              const ts = TYPE_STYLE[promo.type] ?? TYPE_STYLE["Reload"];
              return (
                <div key={promo.id} className="px-4 py-3.5 rounded-xl transition-all"
                  style={{ background: "#0d1117", border: promo.status === "available" ? "1px solid #1a2030" : "1px solid #0f1520" }}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="mt-1 shrink-0">
                        {promo.status === "available"
                          ? <span className="w-2 h-2 rounded-full block" style={{ background: "#10b981", boxShadow: "0 0 6px rgba(16,185,129,0.5)" }} />
                          : promo.status === "active"
                          ? <span className="w-2 h-2 rounded-full block" style={{ background: "#60a5fa" }} />
                          : promo.status === "completed"
                          ? <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "#4a5568" }} />
                          : <Clock className="w-3.5 h-3.5" style={{ color: "#2d3d50" }} />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          <span className="text-[13px] font-bold text-white">{promo.book}</span>
                          <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded"
                            style={{ background: ts.bg, color: ts.color, border: `1px solid ${ts.border}` }}>
                            {promo.type}
                          </span>
                        </div>
                        <p className="text-[11px]" style={{ color: "#64748b" }}>{promo.description}</p>
                        <div className="flex flex-wrap gap-3 mt-1.5">
                          {[
                            { l: "Amount", v: formatCurrency(promo.amount) },
                            { l: "Min odds", v: formatOdds(promo.minOdds) },
                            { l: "Rollover", v: `${promo.rollover}×` },
                            { l: "Expires", v: formatDateTime(promo.expiresAt) },
                          ].map(({ l, v }) => (
                            <span key={l} className="text-[10px]" style={{ color: "#4a5568" }}>
                              {l}: <span style={{ color: "#94a3b8" }}>{v}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[14px] font-bold" style={{ color: "#10b981" }}>~{formatCurrency(promo.estimatedValue)}</p>
                      <p className="text-[10px]" style={{ color: "#4a5568" }}>est. value</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right column */}
          <div className="space-y-4">
            {/* Free bet calculator */}
            <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 rounded-lg" style={{ background: "rgba(245,158,11,0.1)" }}>
                  <Calculator className="w-3.5 h-3.5" style={{ color: "#f59e0b" }} />
                </div>
                <h3 className="text-[12.5px] font-semibold text-white">Free Bet Calculator</h3>
              </div>

              <div className="space-y-3">
                {[
                  { label: "Free Bet Amount ($)", val: calcFreeBet, set: setCalcFreeBet, hint: "" },
                  { label: "Free Bet Odds (American)", val: calcFreeBetOdds, set: setCalcFreeBetOdds, hint: "Use +300 to +500 for best conversion" },
                  { label: "Hedge Odds (different book)", val: calcHedgeOdds, set: setCalcHedgeOdds, hint: "" },
                ].map(({ label, val, set, hint }) => (
                  <div key={label}>
                    <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: "#4a5568" }}>{label}</label>
                    <input type="number" value={val} onChange={(e) => set(Number(e.target.value))}
                      className="w-full rounded-lg px-3 py-2 text-[12px] outline-none transition-colors"
                      style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }} />
                    {hint && <p className="text-[10px] mt-0.5" style={{ color: "#2d3d50" }}>{hint}</p>}
                  </div>
                ))}

                {/* Results */}
                <div className="rounded-lg px-3 py-3 space-y-2" style={{ background: "#080b10", border: "1px solid #1a2333" }}>
                  {[
                    { label: "Hedge stake", value: formatCurrency(calcResult.hedgeStake), color: "#e2e8f0" },
                    { label: "Expected value", value: formatCurrency(calcResult.expectedValue, true), color: "#10b981" },
                    { label: "Conversion rate", value: `${(calcResult.conversionRate * 100).toFixed(1)}%`, color: "#f59e0b" },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="flex justify-between text-[12px]">
                      <span style={{ color: "#4a5568" }}>{label}</span>
                      <span className="font-bold tabular-nums" style={{ color }}>{value}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-start gap-1.5 text-[10px]" style={{ color: "#4a5568" }}>
                  <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0" style={{ color: "#f59e0b" }} />
                  Free bets pay winnings only — stake not returned. Hedge the opposite to lock EV.
                </div>
              </div>
            </div>

            {/* Strategy */}
            <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
              <h3 className="text-[12.5px] font-semibold text-white mb-3">Optimal Strategy</h3>
              <ol className="space-y-2">
                {[
                  "Sign up for every Indiana book (2–3 days total)",
                  "Hit promo requirement with minimum deposit",
                  "Place free bets on high plus-odds (+300 to +500)",
                  "Hedge opposite side on a different book immediately",
                  "Extract ~75¢ per dollar of bonus in expected value",
                  "Repeat across all ~9 Indiana books → $1,200–2,000 EV",
                ].map((rule, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[11px]" style={{ color: "#64748b" }}>
                    <span className="shrink-0 font-bold" style={{ color: "#10b981" }}>{i + 1}.</span>
                    {rule}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
