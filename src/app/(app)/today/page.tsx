"use client";

import { useEffect, useState, useCallback } from "react";
import { cn } from "@/lib/utils";
import { evaluateOpportunities, FinalVerdict } from "@/lib/agents";
import { ArbOpportunity, EVOpportunity, Promo } from "@/lib/types";
import { MOCK_PROMOS } from "@/lib/mock-data";
import {
  CheckCircle2, XCircle, AlertCircle, RefreshCw, Clock,
  ShieldCheck, TrendingUp, GitMerge, Gift, ChevronRight,
  Lock, Zap,
} from "lucide-react";

// ─── Verdict config ───────────────────────────────────────────────────────────

const VERDICT_CONFIG = {
  PLACE: {
    label: "PLACE THIS BET",
    topColor: "#10b981",
    bg: "rgba(16,185,129,0.06)",
    border: "rgba(16,185,129,0.25)",
    glow: "0 0 0 1px rgba(16,185,129,0.05), 0 8px 32px rgba(16,185,129,0.1)",
    badgeBg: "#10b981",
    badgeText: "#000",
    textColor: "#10b981",
    icon: CheckCircle2,
  },
  PROMO_ONLY: {
    label: "PROMO OPPORTUNITY",
    topColor: "#3b82f6",
    bg: "rgba(59,130,246,0.06)",
    border: "rgba(59,130,246,0.25)",
    glow: "0 0 0 1px rgba(59,130,246,0.05), 0 8px 32px rgba(59,130,246,0.1)",
    badgeBg: "#3b82f6",
    badgeText: "#fff",
    textColor: "#60a5fa",
    icon: Gift,
  },
  SKIP: {
    label: "SKIP — NOT SAFE",
    topColor: "#ef4444",
    bg: "rgba(239,68,68,0.06)",
    border: "rgba(239,68,68,0.2)",
    glow: "0 0 0 1px rgba(239,68,68,0.04), 0 8px 32px rgba(239,68,68,0.08)",
    badgeBg: "#ef4444",
    badgeText: "#fff",
    textColor: "#f87171",
    icon: XCircle,
  },
  WAIT: {
    label: "WAIT — NO BET NOW",
    topColor: "#f59e0b",
    bg: "rgba(245,158,11,0.05)",
    border: "rgba(245,158,11,0.2)",
    glow: "0 0 0 1px rgba(245,158,11,0.04), 0 8px 32px rgba(245,158,11,0.07)",
    badgeBg: "#f59e0b",
    badgeText: "#000",
    textColor: "#fbbf24",
    icon: Clock,
  },
} as const;

const BET_ICON = { ARB: GitMerge, EV: TrendingUp, PROMO: Gift, NONE: ShieldCheck } as const;

// ─── Mini components ──────────────────────────────────────────────────────────

function AgentRow({ name, decision, reason }: { name: string; decision: string; reason: string }) {
  const isPass = decision === "PASS";
  const isFail = decision === "FAIL";
  return (
    <div className="flex items-start gap-3 py-3" style={{ borderBottom: "1px solid #0f1520" }}>
      <div className="mt-0.5 shrink-0">
        {isPass
          ? <CheckCircle2 className="w-4 h-4" style={{ color: "#10b981" }} />
          : isFail
          ? <XCircle className="w-4 h-4" style={{ color: "#ef4444" }} />
          : <AlertCircle className="w-4 h-4" style={{ color: "#f59e0b" }} />}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-semibold" style={{ color: "#94a3b8" }}>{name}</p>
        <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: "#4a5568" }}>{reason}</p>
      </div>
      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shrink-0"
        style={isPass
          ? { background: "rgba(16,185,129,0.1)", color: "#10b981", border: "1px solid rgba(16,185,129,0.2)" }
          : isFail
          ? { background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" }
          : { background: "rgba(245,158,11,0.1)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.2)" }}>
        {decision}
      </span>
    </div>
  );
}

function StepList({ steps }: { steps: string[] }) {
  if (!steps.length) return null;
  return (
    <ol className="space-y-2.5">
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="shrink-0 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center mt-0.5"
            style={{ background: "rgba(16,185,129,0.12)", color: "#10b981" }}>
            {i + 1}
          </span>
          <p className="text-[12px] leading-relaxed" style={{ color: "#94a3b8" }}>{step}</p>
        </li>
      ))}
    </ol>
  );
}

function WarningList({ warnings }: { warnings: string[] }) {
  if (!warnings.length) return null;
  return (
    <div className="space-y-2 mt-3">
      {warnings.map((w, i) => (
        <div key={i} className="flex items-start gap-2 text-[11px]" style={{ color: "rgba(251,191,36,0.7)" }}>
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>{w}</span>
        </div>
      ))}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-start gap-4 py-2.5"
      style={{ borderBottom: "1px solid #0f1520" }}>
      <span className="text-[11px]" style={{ color: "#4a5568" }}>{label}</span>
      <span className="text-[12px] font-semibold text-right" style={{ color: "#e2e8f0" }}>{value}</span>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function TodayPage() {
  const [verdict, setVerdict] = useState<FinalVerdict | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isMock, setIsMock] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const getBankroll = () => {
    if (typeof window === "undefined") return 500;
    try {
      const s = localStorage.getItem("bloombet_bankroll");
      if (s) return JSON.parse(s).current ?? JSON.parse(s).bankroll ?? 500;
    } catch {}
    return 500;
  };

  const getDailyLoss = () => {
    if (typeof window === "undefined") return 0;
    try {
      const s = localStorage.getItem("bloombet_bankroll");
      if (s) return JSON.parse(s).dailyLossUsed ?? JSON.parse(s).dailyLoss ?? 0;
    } catch {}
    return 0;
  };

  const evaluate = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const oddsRes = await fetch("/api/odds");
      if (!oddsRes.ok) throw new Error("Could not fetch odds.");
      const oddsData = await oddsRes.json();

      const bankroll = getBankroll();
      const analyzeRes = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: oddsData.events, bankroll }),
      });
      if (!analyzeRes.ok) throw new Error("Analysis failed.");
      const analyzeData = await analyzeRes.json();

      const mockMode = oddsData.source === "mock" || oddsData.source === "mock_fallback";
      setIsMock(mockMode);

      const result = evaluateOpportunities({
        arbs: (analyzeData.arb ?? []) as ArbOpportunity[],
        evOpps: (analyzeData.ev ?? []) as EVOpportunity[],
        promos: MOCK_PROMOS as Promo[],
        bankroll,
        dailyLoss: getDailyLoss(),
        isMock: mockMode,
      });

      setVerdict(result);
      setLastRefresh(new Date());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { evaluate(); }, [evaluate]);

  const cfg = verdict ? VERDICT_CONFIG[verdict.verdict] : null;
  const VerdictIcon = cfg?.icon ?? Clock;
  const BetIcon = verdict ? BET_ICON[verdict.betType] : ShieldCheck;
  const isActionable = verdict?.verdict === "PLACE" || verdict?.verdict === "PROMO_ONLY";

  return (
    <div className="flex flex-col min-h-full">
      {/* Hero header */}
      <div className="px-6 pt-8 pb-6" style={{ borderBottom: "1px solid #0f1520" }}>
        <div className="flex items-start justify-between max-w-2xl">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="p-1.5 rounded-lg" style={{ background: "rgba(16,185,129,0.1)" }}>
                <Zap className="w-3.5 h-3.5" style={{ color: "#10b981" }} />
              </div>
              <h1 className="text-[15px] font-bold text-white tracking-tight">Today&apos;s Betting Decision</h1>
            </div>
            <p className="text-[11px] mt-1" style={{ color: "#4a5568" }}>
              {isMock && <span style={{ color: "#f59e0b", fontWeight: 600 }}>Demo data · </span>}
              {lastRefresh ? `Evaluated ${lastRefresh.toLocaleTimeString()}` : "Evaluating…"}
            </p>
          </div>
          <button
            onClick={evaluate}
            disabled={refreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all disabled:opacity-40"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid #1a2030", color: "#64748b" }}
          >
            <RefreshCw className={cn("w-3 h-3", refreshing && "animate-spin")} />
            Refresh
          </button>
        </div>
      </div>

      <div className="p-6 space-y-4 max-w-2xl">

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center gap-3 py-16 rounded-xl" style={{ border: "1px dashed #1a2030" }}>
            <RefreshCw className="w-5 h-5 animate-spin" style={{ color: "#10b981" }} />
            <p className="text-[12px]" style={{ color: "#4a5568" }}>Scanning markets…</p>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="px-4 py-4 rounded-xl" style={{ background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.2)" }}>
            <p className="text-[12px] font-semibold" style={{ color: "#f87171" }}>Failed to load</p>
            <p className="text-[11px] mt-1" style={{ color: "rgba(248,113,113,0.6)" }}>{error}</p>
            <button onClick={evaluate} className="mt-3 text-[11px] underline" style={{ color: "#64748b" }}>Retry</button>
          </div>
        )}

        {/* Verdict card */}
        {!loading && verdict && cfg && (
          <>
            <div
              className="rounded-xl p-5 slide-in"
              style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, boxShadow: cfg.glow }}
            >
              {/* Top accent line */}
              <div className="absolute top-0 left-0 right-0 h-[2px] rounded-t-xl" style={{ background: `linear-gradient(90deg, transparent, ${cfg.topColor}, transparent)` }} />

              <div className="flex items-start gap-4">
                <div className="p-2.5 rounded-xl shrink-0" style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                  <VerdictIcon className="w-5 h-5" style={{ color: cfg.textColor }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-[10px] font-black tracking-widest px-3 py-1 rounded-full" style={{ background: cfg.badgeBg, color: cfg.badgeText }}>
                      {cfg.label}
                    </span>
                    {verdict.confidence > 0 && (
                      <span className="text-[11px]" style={{ color: "#4a5568" }}>{verdict.confidence}% confidence</span>
                    )}
                  </div>
                  <p className="text-[12.5px] mt-2.5 leading-relaxed" style={{ color: "#94a3b8" }}>{verdict.reason}</p>
                </div>
              </div>
            </div>

            {/* Action card */}
            {isActionable && (
              <div className="rounded-xl p-5 slide-in" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
                <div className="flex items-center gap-2 mb-4">
                  <div className="p-1.5 rounded-lg" style={{ background: "rgba(255,255,255,0.04)" }}>
                    <BetIcon className="w-3.5 h-3.5" style={{ color: "#64748b" }} />
                  </div>
                  <h2 className="text-[12.5px] font-semibold text-white">
                    {verdict.verdict === "PROMO_ONLY" ? "Promo Details" : "Bet Details"}
                  </h2>
                  {verdict.betType !== "NONE" && (
                    <span className={cn("badge", verdict.betType === "ARB" ? "badge-green" : verdict.betType === "EV" ? "badge-blue" : "badge-purple")}>
                      {verdict.betType}
                    </span>
                  )}
                </div>

                <div>
                  <DetailRow label="Sportsbook" value={verdict.sportsbook} />
                  <DetailRow label={verdict.verdict === "PROMO_ONLY" ? "Promo type" : "Market"} value={verdict.market} />
                  <DetailRow label={verdict.verdict === "PROMO_ONLY" ? "Offer" : "Selection"} value={verdict.selection} />
                  <DetailRow label={verdict.verdict === "PROMO_ONLY" ? "Deposit" : "Stake"} value={verdict.stake} />
                  <DetailRow label="Expected return" value={verdict.expectedReturn} />
                </div>

                {verdict.betType === "ARB" && (
                  <div className="mt-4 flex items-center justify-between px-4 py-3 rounded-lg"
                    style={{ background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.15)" }}>
                    <div className="flex items-center gap-2">
                      <Lock className="w-3.5 h-3.5" style={{ color: "#10b981" }} />
                      <span className="text-[11px] font-medium" style={{ color: "#10b981" }}>Guaranteed profit if both legs placed</span>
                    </div>
                  </div>
                )}

                {verdict.steps.length > 0 && (
                  <div className="mt-5">
                    <p className="text-[10px] font-bold uppercase tracking-widest mb-3" style={{ color: "#4a5568" }}>Step-by-step</p>
                    <StepList steps={verdict.steps} />
                  </div>
                )}

                <WarningList warnings={verdict.warnings} />
              </div>
            )}

            {/* Wait card */}
            {verdict.verdict === "WAIT" && (
              <div className="rounded-xl p-5 slide-in" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-3.5 h-3.5" style={{ color: "#f59e0b" }} />
                  <h2 className="text-[12.5px] font-semibold text-white">Recommended action</h2>
                </div>
                <p className="text-[12px] leading-relaxed mb-4" style={{ color: "#64748b" }}>
                  No safe bet exists right now. Placing anything without an edge is pure gambling — the app will tell you when something real appears.
                </p>
                <StepList steps={verdict.steps} />
                <WarningList warnings={verdict.warnings} />
              </div>
            )}

            {/* Skip card */}
            {verdict.verdict === "SKIP" && (
              <div className="rounded-xl p-5 slide-in" style={{ background: "rgba(239,68,68,0.03)", border: "1px solid rgba(239,68,68,0.15)" }}>
                <div className="flex items-center gap-2 mb-3">
                  <XCircle className="w-3.5 h-3.5" style={{ color: "#ef4444" }} />
                  <h2 className="text-[12.5px] font-semibold text-white">Why to skip</h2>
                </div>
                <p className="text-[12px] leading-relaxed mb-3" style={{ color: "#64748b" }}>
                  An opportunity was found but failed safety checks. Do not place it.
                </p>
                <WarningList warnings={verdict.warnings} />
              </div>
            )}

            {/* Agent checklist */}
            {(verdict.agentResults.length > 0 || verdict.verdict === "WAIT") && (
              <div className="rounded-xl p-5 slide-in" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
                <div className="flex items-center gap-2 mb-1">
                  <ShieldCheck className="w-3.5 h-3.5" style={{ color: "#4a5568" }} />
                  <h2 className="text-[12.5px] font-semibold text-white">Agent safety review</h2>
                </div>
                <p className="text-[11px] mb-3" style={{ color: "#4a5568" }}>Four independent agents evaluated this opportunity.</p>
                {verdict.agentResults.length > 0 ? (
                  <div>
                    {verdict.agentResults.map((r) => (
                      <AgentRow key={r.agent} name={r.agent} decision={r.decision} reason={r.reason} />
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px]" style={{ color: "#4a5568" }}>No opportunities evaluated — nothing to check.</p>
                )}
              </div>
            )}

            {/* Footer nav */}
            <div className="flex items-center justify-between pt-1">
              <p className="text-[10px]" style={{ color: "#2d3d50" }}>
                BloomBet · Indiana · Paper mode
              </p>
              <a href="/arb" className="flex items-center gap-1 text-[11px] transition-colors hover:text-emerald-400" style={{ color: "#4a5568" }}>
                Full scanner <ChevronRight className="w-3 h-3" />
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
