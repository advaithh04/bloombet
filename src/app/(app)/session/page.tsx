"use client";

import { useState, useEffect, useCallback } from "react";
import { Topbar } from "@/components/topbar";
import { ArbOpportunity, EVOpportunity } from "@/lib/types";
import { formatCurrency, formatPct, formatOdds, cn } from "@/lib/utils";
import { defaultBankrollLimits } from "@/lib/odds";
import {
  CheckCircle2, XCircle, AlertTriangle, GitMerge, TrendingUp, Gift, Wallet,
  ThumbsUp, ThumbsDown, BookOpen, ShieldAlert, Flame, Clock,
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
    if (raw) return (JSON.parse(raw) as { dailyLoss: number }).dailyLoss ?? 0;
  } catch {}
  return 0;
}

type Decision = "placed" | "skipped" | "logged";
const DECISIONS_KEY = "bloombet_session_decisions";

function loadDecisions(): Record<string, Decision> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(DECISIONS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Decision>) : {};
  } catch {}
  return {};
}

function saveDecision(fingerprint: string, decision: Decision) {
  try {
    const d = loadDecisions();
    d[fingerprint] = decision;
    localStorage.setItem(DECISIONS_KEY, JSON.stringify(d));
  } catch {}
}

function clearDecisions() {
  try { localStorage.removeItem(DECISIONS_KEY); } catch {}
}

function fingerprint(type: "arb" | "ev" | "promo", id: string): string {
  return `${type}::${id}`;
}

const PROMO_KEY = "bloombet_promos_dismissed";

function getBestPromoHedge(): { id: string; book: string; amount: number; estimatedValue: number } | null {
  if (typeof window === "undefined") return null;
  try {
    const dismissed = JSON.parse(localStorage.getItem(PROMO_KEY) ?? "[]") as string[];
    if (dismissed.includes("draftkings_signup")) return null;
  } catch {}
  return { id: "draftkings_signup", book: "DraftKings", amount: 200, estimatedValue: 150 };
}

function dismissPromo(id: string) {
  try {
    const dismissed = JSON.parse(localStorage.getItem(PROMO_KEY) ?? "[]") as string[];
    if (!dismissed.includes(id)) {
      localStorage.setItem(PROMO_KEY, JSON.stringify([...dismissed, id]));
    }
  } catch {}
}

interface ActionStripProps {
  fp: string;
  decisions: Record<string, Decision>;
  onDecide: (fp: string, d: Decision | undefined) => void;
}

function ActionStrip({ fp, decisions, onDecide }: ActionStripProps) {
  const current = decisions[fp];

  if (current) {
    const badge = {
      placed: { label: "Placed", bg: "rgba(16,185,129,0.1)", color: "#10b981", border: "rgba(16,185,129,0.2)" },
      skipped: { label: "Skipped", bg: "rgba(100,116,139,0.1)", color: "#64748b", border: "rgba(100,116,139,0.2)" },
      logged: { label: "Logged", bg: "rgba(59,130,246,0.1)", color: "#60a5fa", border: "rgba(59,130,246,0.2)" },
    }[current];
    return (
      <div className="flex items-center gap-2 mt-3">
        <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase"
          style={{ background: badge.bg, color: badge.color, border: `1px solid ${badge.border}` }}>
          {badge.label}
        </span>
        <button onClick={() => onDecide(fp, undefined)}
          className="text-[10px] transition-colors hover:text-white" style={{ color: "#4a5568" }}>
          undo
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 mt-3">
      {[
        { d: "placed" as Decision, icon: ThumbsUp, label: "Place", color: "#10b981", bg: "rgba(16,185,129,0.1)", border: "rgba(16,185,129,0.2)" },
        { d: "skipped" as Decision, icon: ThumbsDown, label: "Skip", color: "#64748b", bg: "rgba(100,116,139,0.1)", border: "rgba(100,116,139,0.2)" },
        { d: "logged" as Decision, icon: BookOpen, label: "Log", color: "#60a5fa", bg: "rgba(59,130,246,0.1)", border: "rgba(59,130,246,0.2)" },
      ].map(({ d, icon: Icon, label, color, bg, border }) => (
        <button key={d} onClick={() => onDecide(fp, d)}
          className="flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium transition-all"
          style={{ background: bg, border: `1px solid ${border}`, color }}>
          <Icon className="w-3 h-3" />
          {label}
        </button>
      ))}
    </div>
  );
}

function WarningBox({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg px-3 py-2 mt-2"
      style={{ background: "rgba(239,68,68,0.07)", border: "1px solid rgba(239,68,68,0.2)" }}>
      <ShieldAlert className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#ef4444" }} />
      <p className="text-[11px]" style={{ color: "#f87171" }}>{message}</p>
    </div>
  );
}

function FreshnessBadge({ detectedAt }: { detectedAt: string }) {
  const ageS = Math.floor((Date.now() - new Date(detectedAt).getTime()) / 1000);
  if (ageS < 10) return (
    <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full"
      style={{ background: "rgba(251,146,60,0.12)", color: "#fb923c", border: "1px solid rgba(251,146,60,0.25)" }}>
      <Flame className="w-2.5 h-2.5" /> HOT {ageS}s
    </span>
  );
  if (ageS <= 20) return <span className="text-[10px] font-mono" style={{ color: "#4a5568" }}>{ageS}s old</span>;
  return (
    <span className="flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full"
      style={{ background: "rgba(245,158,11,0.1)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.2)" }}>
      <Clock className="w-2.5 h-2.5" /> EXPIRING {ageS}s
    </span>
  );
}

export default function SessionPage() {
  const [arbs, setArbs] = useState<ArbOpportunity[]>([]);
  const [evOpps, setEVOpps] = useState<EVOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState<string>("mock");
  const [mockReason, setMockReason] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [promoVersion, setPromoVersion] = useState(0);
  const [decisions, setDecisions] = useState<Record<string, Decision>>(loadDecisions);

  const bankroll = loadStoredBankroll();
  const dailyLoss = loadStoredDailyLoss();
  const limits = defaultBankrollLimits(bankroll);
  const stopLossHit = dailyLoss >= limits.maxDailyLoss;

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const oddsRes = await fetch("/api/odds");
      const oddsData = await oddsRes.json();
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: oddsData.events, bankroll, minArbPct: 0.003, minEVPct: 0.02, sessionMode: true }),
      });
      const data = await res.json();
      setArbs(data.arb ?? []);
      setEVOpps(data.ev ?? []);
      setDataSource(oddsData.source ?? "mock");
      setMockReason(oddsData.mockReason ?? null);
      setLastRefresh(new Date());
    } finally {
      setLoading(false);
    }
  }, [bankroll]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 15_000);
    return () => clearInterval(interval);
  }, [refresh]);

  function decide(fp: string, d: Decision | undefined) {
    setDecisions((prev) => {
      const next = { ...prev };
      if (d === undefined) {
        delete next[fp];
        const stored = loadDecisions();
        delete stored[fp];
        try { localStorage.setItem(DECISIONS_KEY, JSON.stringify(stored)); } catch {}
      } else {
        next[fp] = d;
        saveDecision(fp, d);
      }
      return next;
    });
  }

  const now = Date.now();
  const freshArbs = arbs.filter((a) => !a.isNearArb && (now - new Date(a.detectedAt).getTime()) / 1000 <= 30);
  const validatedArbs = freshArbs.filter((a) => !a.suspicious);
  const freshNearArbs = arbs.filter((a) => a.isNearArb && (now - new Date(a.detectedAt).getTime()) / 1000 <= 30);
  const strictEV = evOpps.filter((e) => e.evPct >= 0.04 && e.bookCount >= 2);
  const bestArb = validatedArbs[0] ?? null;
  const bestEV = strictEV[0] ?? null;
  const bestPromo = promoVersion >= 0 ? getBestPromoHedge() : null;
  const hasActionable = !stopLossHit && (bestArb !== null || bestEV !== null || bestPromo !== null);
  const staleSuspiciousArbs = arbs.filter((a) => !a.isNearArb && ((now - new Date(a.detectedAt).getTime()) / 1000 > 30 || a.suspicious));
  const decidedCount = Object.keys(decisions).length;
  const placedCount = Object.values(decisions).filter((d) => d === "placed").length;

  return (
    <div className="flex flex-col min-h-full">
      <Topbar
        title="Session Mode"
        subtitle={`Last scan ${lastRefresh.toLocaleTimeString()} · refreshes every 15s`}
        onRefresh={refresh}
        isRefreshing={loading}
        paperMode={true}
      />

      <div className="p-5 space-y-4 max-w-2xl">

        {/* Data source */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg w-fit"
          style={dataSource === "live"
            ? { background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.2)", color: "#10b981" }
            : { background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)", color: "#f59e0b" }}>
          <span className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{ background: dataSource === "live" ? "#10b981" : "#f59e0b",
              boxShadow: dataSource === "live" ? "0 0 6px rgba(16,185,129,0.6)" : "none" }} />
          <span className="text-[11px] font-bold">{dataSource === "live" ? "LIVE DATA" : "MOCK DATA"}</span>
          {mockReason && <span className="text-[11px] font-normal ml-1" style={{ color: "#4a5568" }}>— {mockReason}</span>}
        </div>

        {dataSource !== "live" && (
          <WarningBox message="Mock data active — these are not real odds. Set ODDS_API_KEY to see live markets." />
        )}

        {/* GO / STOP status */}
        <div className="px-5 py-4 rounded-xl flex items-center justify-between gap-4"
          style={hasActionable
            ? { background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.3)", boxShadow: "0 4px 24px rgba(16,185,129,0.08)" }
            : { background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.25)" }}>
          <div className="flex items-center gap-4">
            {hasActionable
              ? <CheckCircle2 className="w-7 h-7 shrink-0" style={{ color: "#10b981" }} />
              : <XCircle className="w-7 h-7 shrink-0" style={{ color: "#ef4444" }} />}
            <div>
              <p className="text-[18px] font-bold" style={{ color: hasActionable ? "#10b981" : "#ef4444" }}>
                {hasActionable ? "GO — Actionable bets found"
                  : stopLossHit ? "STOP — Daily loss limit hit"
                  : "WAIT — Nothing actionable right now"}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: "#64748b" }}>
                {hasActionable
                  ? [bestArb ? "validated arb" : null, bestEV ? "strict +EV" : null, bestPromo ? "promo" : null].filter(Boolean).join(" · ") + " available"
                  : stopLossHit
                  ? `Down ${formatCurrency(dailyLoss)} today · limit is ${formatCurrency(limits.maxDailyLoss)}`
                  : staleSuspiciousArbs.length > 0
                  ? `${staleSuspiciousArbs.length} arb(s) rejected — stale or suspicious`
                  : "No validated arb or strict +EV · check promos below"}
              </p>
            </div>
          </div>
          {decidedCount > 0 && (
            <div className="shrink-0 text-right">
              <p className="text-[11px]" style={{ color: "#64748b" }}>{placedCount} placed · {decidedCount - placedCount} skipped/logged</p>
              <button onClick={() => { clearDecisions(); setDecisions({}); }}
                className="text-[10px] transition-colors hover:text-white" style={{ color: "#2d3d50" }}>
                clear session
              </button>
            </div>
          )}
        </div>

        {/* Bankroll snapshot */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { icon: Wallet, label: "Bankroll", value: formatCurrency(bankroll), color: "#e2e8f0" },
            { icon: null, label: "Today's Loss", value: dailyLoss > 0 ? `-${formatCurrency(dailyLoss)}` : "$0", color: dailyLoss > 0 ? "#f87171" : "#64748b" },
            { icon: null, label: "Budget Left", value: stopLossHit ? "STOPPED" : formatCurrency(limits.maxDailyLoss - dailyLoss), color: stopLossHit ? "#ef4444" : "#10b981" },
          ].map(({ label, value, color }) => (
            <div key={label} className="px-4 py-3.5 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
              <p className="text-[10px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: "#4a5568" }}>{label}</p>
              <p className="text-[17px] font-bold tabular-nums" style={{ color, fontFamily: "Geist Mono, monospace" }}>{value}</p>
            </div>
          ))}
        </div>

        {/* Best validated arb */}
        <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-lg" style={{ background: "rgba(16,185,129,0.1)" }}>
              <GitMerge className="w-3.5 h-3.5" style={{ color: "#10b981" }} />
            </div>
            <h3 className="text-[12.5px] font-semibold text-white">Arbitrage</h3>
            {bestArb && <span className="ml-auto"><FreshnessBadge detectedAt={bestArb.detectedAt} /></span>}
          </div>

          {loading ? (
            <div className="h-12 rounded-lg shimmer" />
          ) : bestArb ? (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-white truncate">{bestArb.event}</p>
                  <p className="text-[11px]" style={{ color: "#4a5568" }}>{bestArb.sport} · {bestArb.market}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[15px] font-bold tabular-nums" style={{ color: "#10b981" }}>+{formatPct(bestArb.profitPct)}</p>
                  <p className="text-[11px]" style={{ color: "#4a5568" }}>{formatCurrency(bestArb.guaranteedProfit, true)} profit</p>
                </div>
              </div>
              <div className="space-y-1">
                {bestArb.legs.map((leg, i) => (
                  <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg text-[11px]"
                    style={{ background: "#080b10", border: "1px solid #1a2333" }}>
                    <div className="min-w-0 mr-2">
                      <span className="text-[9px] font-mono mr-2" style={{ color: "#2d3d50" }}>Step {i + 1}</span>
                      <span style={{ color: "#94a3b8" }}>{leg.bookTitle}</span>
                      <span className="mx-1" style={{ color: "#2d3d50" }}>·</span>
                      <span className="font-medium text-white">{leg.side}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono font-bold" style={{ color: "#10b981" }}>{formatOdds(leg.odds)}</span>
                      <span className="font-medium" style={{ color: "#e2e8f0" }}>{formatCurrency(leg.stake)}</span>
                    </div>
                  </div>
                ))}
              </div>
              <ActionStrip fp={fingerprint("arb", bestArb.id)} decisions={decisions} onDecide={decide} />
            </div>
          ) : (
            <>
              <p className="text-[12px]" style={{ color: "#4a5568" }}>No validated arb — market efficient or odds expired</p>
              {freshArbs.filter((a) => a.suspicious).map((a) => (
                <WarningBox key={a.id} message={`Rejected arb on ${a.event}: ${a.suspicionReason ?? "suspicious"}`} />
              ))}
              {arbs.filter((a) => (now - new Date(a.detectedAt).getTime()) / 1000 > 30).map((a) => (
                <WarningBox key={a.id} message={`Stale arb on ${a.event}: odds are >30s old, likely expired`} />
              ))}
            </>
          )}
        </div>

        {/* Best strict-mode EV */}
        <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-lg" style={{ background: "rgba(59,130,246,0.1)" }}>
              <TrendingUp className="w-3.5 h-3.5" style={{ color: "#60a5fa" }} />
            </div>
            <h3 className="text-[12.5px] font-semibold text-white">+EV Bet</h3>
            <span className="text-[10px] font-normal ml-1" style={{ color: "#fb923c" }}>strict (&gt;4%, 2+ books)</span>
          </div>

          {loading ? (
            <div className="h-12 rounded-lg shimmer" />
          ) : bestEV ? (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-white truncate">{bestEV.event}</p>
                  <p className="text-[11px]" style={{ color: "#4a5568" }}>
                    {bestEV.sport} · {bestEV.market} · <span style={{ color: "#94a3b8" }}>{bestEV.side}</span>
                  </p>
                  <p className="text-[11px] mt-0.5" style={{ color: "#4a5568" }}>
                    {bestEV.bookTitle} · {formatOdds(bestEV.bookOdds)} · {bestEV.bookCount} books priced
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-[15px] font-bold tabular-nums" style={{ color: "#60a5fa" }}>+{formatPct(bestEV.evPct)} EV</p>
                  <p className="text-[11px]" style={{ color: "#4a5568" }}>Kelly: {formatCurrency(bestEV.kellyStake)}</p>
                </div>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-lg text-[11px]"
                style={{ background: "#080b10", border: "1px solid #1a2333" }}>
                <div className="min-w-0 mr-2">
                  <span className="text-[9px] font-mono mr-2" style={{ color: "#2d3d50" }}>Step 1</span>
                  <span style={{ color: "#94a3b8" }}>{bestEV.bookTitle}</span>
                  <span className="mx-1" style={{ color: "#2d3d50" }}>·</span>
                  <span className="font-medium text-white">{bestEV.side}</span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono font-bold" style={{ color: "#60a5fa" }}>{formatOdds(bestEV.bookOdds)}</span>
                  <span className="font-medium" style={{ color: "#e2e8f0" }}>{formatCurrency(bestEV.kellyStake)}</span>
                </div>
              </div>
              {!bestEV.hasSharpReference && (
                <WarningBox message="No Pinnacle/Circa reference — fair line computed from soft books only. EV signal is unreliable." />
              )}
              {bestEV.evPct > 0.15 && (
                <WarningBox message={`+${formatPct(bestEV.evPct)} EV exceeds 15% — likely a data error or stale line. Do not place.`} />
              )}
              <ActionStrip fp={fingerprint("ev", bestEV.id)} decisions={decisions} onDecide={decide} />
            </div>
          ) : (
            <p className="text-[12px]" style={{ color: "#4a5568" }}>No strict-mode EV detected right now</p>
          )}
        </div>

        {/* Promo Action */}
        <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <div className="flex items-center gap-2 mb-3">
            <div className="p-1.5 rounded-lg" style={{ background: "rgba(245,158,11,0.1)" }}>
              <Gift className="w-3.5 h-3.5" style={{ color: "#f59e0b" }} />
            </div>
            <h3 className="text-[12.5px] font-semibold text-white">Promo Action</h3>
            <span className="text-[10px] font-normal ml-1" style={{ color: "rgba(245,158,11,0.6)" }}>safest current move</span>
          </div>
          {bestPromo ? (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-white">{bestPromo.book} signup bonus</p>
                  <p className="text-[11px]" style={{ color: "#4a5568" }}>
                    {formatCurrency(bestPromo.amount)} in free bets · ~{formatCurrency(bestPromo.estimatedValue)} est. value
                  </p>
                </div>
                <button onClick={() => { dismissPromo(bestPromo.id); setPromoVersion((v) => v + 1); }}
                  className="text-[10px] transition-colors hover:text-red-400 mt-1 shrink-0" style={{ color: "#2d3d50" }}>
                  Dismiss (claimed)
                </button>
              </div>
              <div className="space-y-1">
                {[
                  `Open ${bestPromo.book} and find a game with odds +400 or better`,
                  `Place ${formatCurrency(bestPromo.amount * 0.1)} of your free bet on that side`,
                  "Find the same game on a second book and hedge the opposite side at −110",
                  "Lock in ~75% of the free bet value regardless of outcome",
                ].map((step, i) => (
                  <div key={i} className="flex gap-2 rounded-lg px-3 py-2 text-[11px]"
                    style={{ background: "#080b10", border: "1px solid #1a2333" }}>
                    <span className="text-[9px] font-mono shrink-0 mt-0.5" style={{ color: "#2d3d50" }}>Step {i + 1}</span>
                    <span style={{ color: "#94a3b8" }}>{step}</span>
                  </div>
                ))}
              </div>
              <ActionStrip fp={fingerprint("promo", bestPromo.id)} decisions={decisions} onDecide={decide} />
            </div>
          ) : (
            <p className="text-[12px]" style={{ color: "#4a5568" }}>All Indiana promos claimed or dismissed</p>
          )}
        </div>

        {/* Near-Arb Monitor */}
        {!loading && freshNearArbs.length > 0 && (
          <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid rgba(245,158,11,0.2)" }}>
            <div className="flex items-center gap-2 mb-3">
              <GitMerge className="w-3.5 h-3.5" style={{ color: "#f59e0b" }} />
              <h3 className="text-[12.5px] font-semibold" style={{ color: "#f59e0b" }}>Near-Arb — Manual Check Required</h3>
              <span className="ml-auto text-[10px]" style={{ color: "#4a5568" }}>{freshNearArbs.length} found</span>
            </div>
            <p className="text-[11px] mb-3" style={{ color: "#4a5568" }}>
              Total implied 100–102% — not guaranteed profit, but books disagree. Check for enhanced-odds promos to tip these into profit.
            </p>
            <div className="space-y-2">
              {freshNearArbs.slice(0, 3).map((arb) => (
                <div key={arb.id} className="rounded-lg px-3 py-2" style={{ background: "#080b10", border: "1px solid #1a2333" }}>
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-white truncate">{arb.event}</p>
                      <p className="text-[10px]" style={{ color: "#4a5568" }}>{arb.sport} · {arb.market}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-bold tabular-nums" style={{ color: "#f59e0b" }}>
                        {((arb.totalImplied - 1) * 100).toFixed(2)}% gap
                      </p>
                      <p className="text-[10px]" style={{ color: "#4a5568" }}>implied {(arb.totalImplied * 100).toFixed(1)}%</p>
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

        {/* Rejected Arbs Summary */}
        {staleSuspiciousArbs.length > 0 && (
          <div className="px-4 py-3 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-3.5 h-3.5" style={{ color: "#fb923c" }} />
              <h3 className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#fb923c" }}>
                Rejected Arbs ({staleSuspiciousArbs.length})
              </h3>
            </div>
            <div className="space-y-1.5">
              {staleSuspiciousArbs.map((a) => {
                const ageS = Math.floor((now - new Date(a.detectedAt).getTime()) / 1000);
                const isStale = ageS > 30;
                return (
                  <div key={a.id} className="flex items-center justify-between text-[11px] gap-2">
                    <span className="truncate" style={{ color: "#4a5568" }}>{a.event} · {a.market}</span>
                    <span className="shrink-0 font-mono" style={{ color: "#f87171" }}>
                      {isStale ? `stale ${ageS}s` : a.suspicionReason ? "SUSPICIOUS" : "REJECTED"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
