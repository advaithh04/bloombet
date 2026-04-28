"use client";

import { useState, useEffect, useCallback } from "react";
import { Topbar } from "@/components/topbar";
import { StatCard } from "@/components/stat-card";
import { ArbCard, EVCard } from "@/components/opportunity-card";
import { ArbOpportunity, EVOpportunity, OddsEvent } from "@/lib/types";
import { formatCurrency, formatPct, formatOdds, formatDateTime, sportEmoji, cn } from "@/lib/utils";
import {
  GitMerge, TrendingUp, DollarSign, BarChart2, Clock, AlertCircle, ArrowRight,
} from "lucide-react";

function loadDashBankroll(): number {
  if (typeof window === "undefined") return 500;
  try {
    const raw = localStorage.getItem("bloombet_bankroll");
    if (raw) return (JSON.parse(raw) as { bankroll: number }).bankroll;
  } catch {}
  return 500;
}

export default function DashboardPage() {
  const [events, setEvents] = useState<OddsEvent[]>([]);
  const [arbs, setArbs] = useState<ArbOpportunity[]>([]);
  const [evOpps, setEVOpps] = useState<EVOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [dataSource, setDataSource] = useState<string>("mock");
  const [mockReason, setMockReason] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [bankroll] = useState(loadDashBankroll);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const oddsRes = await fetch("/api/odds");
      const oddsData = await oddsRes.json();
      setEvents(oddsData.events ?? []);
      setDataSource(oddsData.source ?? "mock");
      setMockReason(oddsData.mockReason ?? null);
      const analyzeRes = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events: oddsData.events, bankroll }),
      });
      const analysis = await analyzeRes.json();
      setArbs(analysis.arb ?? []);
      setEVOpps(analysis.ev ?? []);
      setLastRefresh(new Date());
    } catch (err) {
      console.error("Refresh failed:", err);
    } finally {
      setLoading(false);
    }
  }, [bankroll]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 60_000);
    return () => clearInterval(interval);
  }, [refresh]);

  const totalPromoValue = 1940;
  const isLive = dataSource === "live";

  return (
    <div className="flex flex-col min-h-full">
      <Topbar
        title="Dashboard"
        subtitle={`${isLive ? "Live" : "Demo"} data · Updated ${lastRefresh.toLocaleTimeString()}`}
        onRefresh={refresh}
        isRefreshing={loading}
        paperMode={true}
        alerts={arbs.length + evOpps.filter((e) => e.evPct > 0.04).length}
      />

      <div className="p-5 space-y-6 max-w-7xl">

        {/* Data source banner */}
        <div className={cn(
          "flex items-center gap-2.5 px-3.5 py-2 rounded-lg w-fit text-[11px] font-semibold",
          isLive
            ? "text-emerald-400 border border-emerald-500/20 bg-emerald-500/5"
            : "text-yellow-400 border border-yellow-500/20 bg-yellow-500/5"
        )}>
          <span className={cn("w-1.5 h-1.5 rounded-full", isLive ? "bg-emerald-400 live-dot" : "bg-yellow-400")} />
          {isLive ? "LIVE DATA" : "DEMO MODE"}
          {mockReason && <span className="font-normal ml-1" style={{ color: "#4a5568" }}>— {mockReason}</span>}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Bankroll" value={formatCurrency(bankroll)} sub="Starting capital" icon={DollarSign} highlight="blue" />
          <StatCard
            label="Arb Opportunities"
            value={String(arbs.length)}
            sub={arbs[0] ? `Best: +${formatPct(arbs[0].profitPct)}` : "None detected"}
            icon={GitMerge}
            highlight={arbs.length > 0 ? "green" : undefined}
            trend={arbs.length > 0 ? "up" : "neutral"}
          />
          <StatCard
            label="+EV Opportunities"
            value={String(evOpps.length)}
            sub={evOpps[0] ? `Best: +${formatPct(evOpps[0].evPct)} EV` : "None detected"}
            icon={TrendingUp}
            highlight={evOpps.length > 0 ? "blue" : undefined}
          />
          <StatCard label="Promo Value" value={formatCurrency(totalPromoValue)} sub="Available in Indiana" icon={BarChart2} highlight="yellow" trend="up" />
        </div>

        {/* Two-column scanner preview */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-md" style={{ background: "rgba(16,185,129,0.1)" }}>
                  <GitMerge className="w-3.5 h-3.5" style={{ color: "#10b981" }} />
                </div>
                <h2 className="text-[12.5px] font-semibold text-white">Arbitrage</h2>
                {arbs.length > 0 && (
                  <span className="badge badge-green">{arbs.length} LIVE</span>
                )}
              </div>
              <a href="/arb" className="flex items-center gap-1 text-[11px] transition-colors hover:text-emerald-400" style={{ color: "#4a5568" }}>
                View all <ArrowRight className="w-3 h-3" />
              </a>
            </div>
            <div className="space-y-2">
              {loading ? <LoadingSkeleton rows={3} /> : arbs.length === 0
                ? <EmptyState icon={GitMerge} message="No arb opportunities right now" />
                : arbs.slice(0, 3).map((arb) => <ArbCard key={arb.id} opp={arb} />)}
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-md" style={{ background: "rgba(59,130,246,0.1)" }}>
                  <TrendingUp className="w-3.5 h-3.5" style={{ color: "#60a5fa" }} />
                </div>
                <h2 className="text-[12.5px] font-semibold text-white">+EV Bets</h2>
                {evOpps.length > 0 && (
                  <span className="badge badge-blue">{evOpps.length} FOUND</span>
                )}
              </div>
              <a href="/ev" className="flex items-center gap-1 text-[11px] transition-colors hover:text-blue-400" style={{ color: "#4a5568" }}>
                View all <ArrowRight className="w-3 h-3" />
              </a>
            </div>
            <div className="space-y-2">
              {loading ? <LoadingSkeleton rows={3} /> : evOpps.length === 0
                ? <EmptyState icon={TrendingUp} message="No +EV opportunities found" />
                : evOpps.slice(0, 4).map((ev) => <EVCard key={ev.id} opp={ev} />)}
            </div>
          </section>
        </div>

        {/* Live Odds Table */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-md" style={{ background: "rgba(100,116,139,0.1)" }}>
                <Clock className="w-3.5 h-3.5" style={{ color: "#64748b" }} />
              </div>
              <h2 className="text-[12.5px] font-semibold text-white">Live Odds</h2>
              <span className="text-[11px]" style={{ color: "#4a5568" }}>{events.length} events</span>
            </div>
          </div>
          <div className="rounded-xl overflow-hidden" style={{ border: "1px solid #1a2030" }}>
            {loading ? (
              <div className="p-10 text-center text-sm" style={{ color: "#4a5568" }}>Loading odds…</div>
            ) : events.length === 0 ? (
              <div className="p-10 text-center text-sm" style={{ color: "#4a5568" }}>No events found</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>Sport</th>
                      <th>Time</th>
                      {["DraftKings", "FanDuel", "BetMGM", "Caesars"].map((b) => <th key={b}>{b}</th>)}
                      <th>Best ML</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((event) => {
                      const books = ["draftkings", "fanduel", "betmgm", "caesars"];
                      return (
                        <tr key={event.id}>
                          <td>
                            <p className="font-semibold text-white">{event.away_team}</p>
                            <p className="text-[11px] mt-0.5" style={{ color: "#4a5568" }}>@ {event.home_team}</p>
                          </td>
                          <td>
                            <span style={{ color: "#64748b" }}>{sportEmoji(event.sport_key)} {event.sport_title}</span>
                          </td>
                          <td className="text-[11px]" style={{ color: "#64748b" }}>
                            {formatDateTime(event.commence_time)}
                          </td>
                          {books.map((bk) => {
                            const book = event.bookmakers.find((b) => b.key === bk);
                            const ml = book?.markets.find((m) => m.key === "h2h");
                            const home = ml?.outcomes.find((o) => o.name === event.home_team);
                            const away = ml?.outcomes.find((o) => o.name === event.away_team);
                            return (
                              <td key={bk}>
                                {home && away ? (
                                  <div className="text-[11px] tabular-nums space-y-0.5">
                                    <p style={{ color: "#94a3b8" }}>{formatOdds(away.price)}</p>
                                    <p style={{ color: "#94a3b8" }}>{formatOdds(home.price)}</p>
                                  </div>
                                ) : (
                                  <span style={{ color: "#1e2d45" }}>—</span>
                                )}
                              </td>
                            );
                          })}
                          <td>
                            {(() => {
                              const allML = event.bookmakers.flatMap((b) =>
                                b.markets.filter((m) => m.key === "h2h").flatMap((m) => m.outcomes)
                              );
                              const bestAway = allML.filter((o) => o.name === event.away_team).sort((a, b) => b.price - a.price)[0];
                              return bestAway ? (
                                <span className="tabular-nums font-bold" style={{ color: "#10b981" }}>{formatOdds(bestAway.price)}</span>
                              ) : <span style={{ color: "#1e2d45" }}>—</span>;
                            })()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Disclaimer */}
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl" style={{ background: "rgba(245,158,11,0.04)", border: "1px solid rgba(245,158,11,0.1)" }}>
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "#f59e0b" }} />
          <p className="text-[11px]" style={{ color: "rgba(253,230,138,0.5)" }}>
            BloomBet is an odds intelligence tool for personal use. It does not guarantee profits. +EV signals have positive expectation over large samples but lose frequently short-term. Arb opportunities may disappear before you execute. Bet responsibly. Indiana residents only.
          </p>
        </div>
      </div>
    </div>
  );
}

function LoadingSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-14 rounded-xl shimmer" style={{ opacity: 1 - i * 0.2 }} />
      ))}
    </div>
  );
}

function EmptyState({ icon: Icon, message }: { icon: React.ElementType; message: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 rounded-xl" style={{ border: "1px dashed #1a2030", color: "#4a5568" }}>
      <Icon className="w-4 h-4" />
      <span className="text-[12px]">{message}</span>
    </div>
  );
}
