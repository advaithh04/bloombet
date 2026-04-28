"use client";

import { useState, useEffect } from "react";
import { Topbar } from "@/components/topbar";
import { defaultBankrollLimits, validateBetSize, kellyStake, americanToImplied } from "@/lib/odds";
import { formatCurrency, formatPct } from "@/lib/utils";
import { Wallet, Shield, AlertTriangle, TrendingDown, Calculator, CheckCircle2 } from "lucide-react";

function loadBankrollState() {
  if (typeof window === "undefined") return { bankroll: 500, dailyLoss: 0 };
  try {
    const raw = localStorage.getItem("bloombet_bankroll");
    if (raw) return JSON.parse(raw) as { bankroll: number; dailyLoss: number };
  } catch {}
  return { bankroll: 500, dailyLoss: 0 };
}

export default function BankrollPage() {
  const initial = loadBankrollState();
  const [bankroll, setBankroll] = useState(initial.bankroll);
  const [dailyLoss, setDailyLoss] = useState(initial.dailyLoss);
  const [kellyOdds, setKellyOdds] = useState(-110);
  const [kellyFairProb, setKellyFairProb] = useState(0.53);
  const [kellyFraction, setKellyFraction] = useState(0.25);

  useEffect(() => {
    localStorage.setItem("bloombet_bankroll", JSON.stringify({ bankroll, dailyLoss }));
  }, [bankroll, dailyLoss]);

  const limits = defaultBankrollLimits(bankroll);
  const kellyResult = kellyStake(kellyFairProb, kellyOdds, bankroll, kellyFraction);
  const kellyValidation = validateBetSize(kellyResult, limits, dailyLoss);
  const lossRatio = dailyLoss / limits.maxDailyLoss;
  const stopLossHit = lossRatio >= 1;

  const barColor = lossRatio > 0.8 ? "#ef4444" : lossRatio > 0.5 ? "#f59e0b" : "#10b981";

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Bankroll Manager" subtitle="Risk limits, Kelly sizing, and stop-loss controls" paperMode={true} />

      <div className="p-5 space-y-4 max-w-3xl">

        {/* Bankroll input */}
        <div className="px-5 py-5 rounded-xl" style={{ background: "#0d1117", border: "1px solid rgba(16,185,129,0.2)", boxShadow: "0 4px 24px rgba(16,185,129,0.06)" }}>
          <div className="flex items-center gap-3 mb-1">
            <div className="p-2 rounded-lg" style={{ background: "rgba(16,185,129,0.1)" }}>
              <Wallet className="w-4 h-4" style={{ color: "#10b981" }} />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "#4a5568" }}>Current Bankroll</p>
          </div>
          <div className="flex items-baseline gap-1 mt-2">
            <span className="text-[18px] font-bold" style={{ color: "#10b981" }}>$</span>
            <input
              type="number"
              value={bankroll}
              onChange={(e) => setBankroll(Number(e.target.value))}
              className="bg-transparent text-[28px] font-bold text-white border-b outline-none w-36 pb-0.5 transition-colors"
              style={{ borderColor: "#1a2333", fontFamily: "Geist Mono, monospace" }}
            />
          </div>
        </div>

        {/* Rules grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            {
              label: "Max Bet Size",
              value: formatCurrency(limits.maxBetSize),
              sub: `${(limits.maxBetPct * 100).toFixed(0)}% of bankroll`,
              icon: Shield,
              color: "#60a5fa",
              bg: "rgba(59,130,246,0.1)",
            },
            {
              label: "Max Daily Loss",
              value: formatCurrency(limits.maxDailyLoss),
              sub: `${(limits.maxDailyLossPct * 100).toFixed(0)}% stop-loss`,
              icon: TrendingDown,
              color: "#f87171",
              bg: "rgba(239,68,68,0.1)",
            },
            {
              label: "Daily Loss Used",
              value: formatCurrency(dailyLoss),
              sub: `${formatCurrency(limits.maxDailyLoss - dailyLoss)} remaining`,
              icon: AlertTriangle,
              color: lossRatio > 0.7 ? "#f87171" : "#f59e0b",
              bg: lossRatio > 0.7 ? "rgba(239,68,68,0.1)" : "rgba(245,158,11,0.1)",
            },
          ].map((rule) => (
            <div key={rule.label} className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
              <div className="flex items-center gap-2 mb-2.5">
                <div className="p-1.5 rounded-lg" style={{ background: rule.bg }}>
                  <rule.icon className="w-3.5 h-3.5" style={{ color: rule.color }} />
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#4a5568" }}>{rule.label}</p>
              </div>
              <p className="text-[18px] font-bold tabular-nums" style={{ color: rule.color }}>{rule.value}</p>
              <p className="text-[11px] mt-0.5" style={{ color: "#4a5568" }}>{rule.sub}</p>
            </div>
          ))}
        </div>

        {/* Daily loss tracker */}
        <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-[12.5px] font-semibold text-white">Daily Loss Tracker</p>
            <button onClick={() => setDailyLoss(0)}
              className="text-[11px] transition-colors hover:text-white"
              style={{ color: "#4a5568" }}>
              Reset
            </button>
          </div>
          <div className="flex items-center gap-3 mb-4">
            <span className="text-[11px]" style={{ color: "#4a5568" }}>Today's losses:</span>
            <input
              type="number"
              value={dailyLoss}
              onChange={(e) => setDailyLoss(Number(e.target.value))}
              className="rounded-lg px-2 py-1.5 text-[12px] outline-none w-24"
              style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }}
              min={0}
            />
          </div>
          {/* Progress bar */}
          <div className="h-2 rounded-full overflow-hidden" style={{ background: "#080b10" }}>
            <div className="h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(lossRatio * 100, 100)}%`, background: barColor }} />
          </div>
          <div className="flex justify-between text-[10px] mt-1.5" style={{ color: "#2d3d50" }}>
            <span>$0</span>
            <span>Stop loss: {formatCurrency(limits.maxDailyLoss)}</span>
          </div>
          {stopLossHit && (
            <div className="mt-3 flex items-center gap-2 px-3 py-2.5 rounded-lg"
              style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
              <TrendingDown className="w-4 h-4" style={{ color: "#ef4444" }} />
              <span className="text-[12px] font-bold" style={{ color: "#f87171" }}>STOP LOSS HIT — No more bets today</span>
            </div>
          )}
        </div>

        {/* Kelly Calculator */}
        <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <div className="flex items-center gap-2 mb-4">
            <div className="p-1.5 rounded-lg" style={{ background: "rgba(139,92,246,0.1)" }}>
              <Calculator className="w-3.5 h-3.5" style={{ color: "#a78bfa" }} />
            </div>
            <h3 className="text-[12.5px] font-semibold text-white">Kelly Criterion Calculator</h3>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-3">
              {[
                { label: "Book Odds (American)", val: kellyOdds, set: setKellyOdds, step: 1, hint: "" },
                { label: "Your Fair Probability (0–1)", val: kellyFairProb, set: setKellyFairProb, step: 0.01, hint: `Book implied: ${formatPct(americanToImplied(kellyOdds))}` },
              ].map(({ label, val, set, step, hint }) => (
                <div key={label}>
                  <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: "#4a5568" }}>{label}</label>
                  <input type="number" value={val} step={step} min={step} max={step > 0.1 ? undefined : 0.99}
                    onChange={(e) => set(Number(e.target.value))}
                    className="w-full rounded-lg px-3 py-2 text-[12px] outline-none"
                    style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }} />
                  {hint && <p className="text-[10px] mt-0.5" style={{ color: "#2d3d50" }}>{hint}</p>}
                </div>
              ))}
              <div>
                <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: "#4a5568" }}>Kelly Fraction</label>
                <select value={kellyFraction} onChange={(e) => setKellyFraction(Number(e.target.value))}
                  className="w-full rounded-lg px-3 py-2 text-[12px] outline-none"
                  style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }}>
                  <option value={0.1}>10% Kelly — very conservative</option>
                  <option value={0.25}>25% Kelly — recommended</option>
                  <option value={0.5}>50% Kelly — aggressive</option>
                  <option value={1.0}>Full Kelly — not recommended</option>
                </select>
              </div>
            </div>

            <div className="rounded-lg p-4 space-y-3" style={{ background: "#080b10", border: "1px solid #1a2333" }}>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: "#4a5568" }}>Recommended Stake</p>
                <p className="text-[24px] font-bold tabular-nums" style={{ color: "#a78bfa" }}>{formatCurrency(kellyResult)}</p>
                <p className="text-[11px] mt-0.5" style={{ color: "#4a5568" }}>{formatPct(kellyResult / bankroll)} of bankroll</p>
              </div>
              <div className={`flex items-center gap-1.5 text-[11px] font-medium`}
                style={{ color: kellyValidation.allowed ? "#10b981" : "#f87171" }}>
                {kellyValidation.allowed
                  ? <><CheckCircle2 className="w-3.5 h-3.5" /> Within risk limits</>
                  : <><AlertTriangle className="w-3.5 h-3.5" /> {kellyValidation.reason}</>}
              </div>
              <hr style={{ borderColor: "#1a2333" }} />
              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span style={{ color: "#4a5568" }}>EV direction</span>
                  <span className="font-semibold" style={{ color: kellyFairProb > americanToImplied(kellyOdds) ? "#10b981" : "#f87171" }}>
                    {kellyFairProb > americanToImplied(kellyOdds) ? "+EV" : "-EV — do not bet"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: "#4a5568" }}>Max allowed</span>
                  <span className="font-semibold text-white">{formatCurrency(limits.maxBetSize)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Rules */}
        <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <h3 className="text-[12.5px] font-semibold text-white mb-3">Non-Negotiable Rules</h3>
          <div className="space-y-2">
            {[
              "Never bet more than 2% of bankroll on a single +EV bet",
              "Never bet more than 5% of bankroll on any single event total",
              "Stop all betting when daily loss exceeds 5% of bankroll",
              "Never chase losses by increasing bet size",
              "Always use fractional Kelly (0.25×) — never full Kelly",
              "Arb bets only: can exceed 2% limit since risk is hedged",
              "After 3 consecutive losses, take a 24-hour break",
            ].map((rule, i) => (
              <div key={i} className="flex items-start gap-2.5 text-[11px]" style={{ color: "#64748b" }}>
                <Shield className="w-3 h-3 mt-0.5 shrink-0" style={{ color: "#2d3d50" }} />
                {rule}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
