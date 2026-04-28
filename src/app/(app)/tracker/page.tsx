"use client";

import { useState, useEffect } from "react";
import { Topbar } from "@/components/topbar";
import { Bet, BetStatus, BetType } from "@/lib/types";
import { formatCurrency, formatOdds, formatDateTime, cn } from "@/lib/utils";
import { BookOpen, Plus, CheckCircle2, XCircle, Clock, Minus, TrendingUp, TrendingDown } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

const SEED_BETS: Bet[] = [
  {
    id: "b1",
    date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    book: "DraftKings", sport: "NBA", event: "Pacers @ Bucks",
    market: "Moneyline", side: "Indiana Pacers", odds: 140, stake: 25,
    potentialPayout: 60, type: "ev", evPct: 0.045, status: "won", profitLoss: 35,
  },
  {
    id: "b2",
    date: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    book: "FanDuel", sport: "MLB", event: "Cubs @ Cardinals",
    market: "Spread", side: "St. Louis Cardinals +1.5", odds: -110, stake: 20,
    potentialPayout: 38.18, type: "ev", evPct: 0.03, status: "lost", profitLoss: -20,
  },
  {
    id: "b3",
    date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    book: "BetMGM", sport: "NBA", event: "Pacers @ Bucks",
    market: "Arbitrage", side: "Milwaukee Bucks", odds: -165, stake: 15.5,
    potentialPayout: 24.91, type: "arb", arbPct: 0.018, status: "won", profitLoss: 9.41,
  },
  {
    id: "b4",
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    book: "DraftKings", sport: "NFL", event: "Chiefs @ Bills",
    market: "Total Over 47.5", side: "Over", odds: -108, stake: 10,
    potentialPayout: 19.26, type: "ev", evPct: 0.025, status: "pending",
  },
];

function buildCumulativePnL(bets: Bet[]) {
  let cumulative = 0;
  return bets
    .filter((b) => b.status !== "pending")
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map((b, i) => {
      cumulative += b.profitLoss ?? 0;
      return { label: `Bet ${i + 1}`, pnl: parseFloat(cumulative.toFixed(2)) };
    });
}

function loadBets(): Bet[] {
  if (typeof window === "undefined") return SEED_BETS;
  try {
    const raw = localStorage.getItem("bloombet_bets");
    if (raw) return JSON.parse(raw) as Bet[];
  } catch {}
  return SEED_BETS;
}

const TYPE_COLORS: Record<string, { color: string; bg: string; border: string }> = {
  arb:    { color: "#10b981", bg: "rgba(16,185,129,0.1)",  border: "rgba(16,185,129,0.2)" },
  ev:     { color: "#60a5fa", bg: "rgba(59,130,246,0.1)",  border: "rgba(59,130,246,0.2)" },
  promo:  { color: "#f59e0b", bg: "rgba(245,158,11,0.1)",  border: "rgba(245,158,11,0.2)" },
  manual: { color: "#64748b", bg: "rgba(100,116,139,0.1)", border: "rgba(100,116,139,0.2)" },
};

const STATUS_COLORS: Record<BetStatus, { color: string; bg: string }> = {
  pending:  { color: "#f59e0b", bg: "rgba(245,158,11,0.1)" },
  won:      { color: "#10b981", bg: "rgba(16,185,129,0.1)" },
  lost:     { color: "#f87171", bg: "rgba(239,68,68,0.1)" },
  void:     { color: "#64748b", bg: "rgba(100,116,139,0.1)" },
  cashout:  { color: "#60a5fa", bg: "rgba(59,130,246,0.1)" },
};

export default function TrackerPage() {
  const [bets, setBets] = useState<Bet[]>(loadBets);
  const [showAdd, setShowAdd] = useState(false);
  const [newBet, setNewBet] = useState({
    book: "", event: "", sport: "", market: "", side: "", odds: "", stake: "", type: "manual" as BetType,
  });

  useEffect(() => { localStorage.setItem("bloombet_bets", JSON.stringify(bets)); }, [bets]);

  const pnlData = buildCumulativePnL(bets);
  const completedBets = bets.filter((b) => b.status !== "pending");
  const totalPnL = completedBets.reduce((sum, b) => sum + (b.profitLoss ?? 0), 0);
  const wins = completedBets.filter((b) => b.status === "won").length;
  const winRate = completedBets.length > 0 ? wins / completedBets.length : 0;
  const totalStaked = completedBets.reduce((sum, b) => sum + b.stake, 0);
  const roi = totalStaked > 0 ? totalPnL / totalStaked : 0;

  function addBet() {
    const stake = parseFloat(newBet.stake);
    const odds = parseInt(newBet.odds);
    if (!stake || !odds || !newBet.event) return;
    const decimal = odds > 0 ? odds / 100 + 1 : 100 / Math.abs(odds) + 1;
    const bet: Bet = {
      id: `b${Date.now()}`, date: new Date().toISOString(), status: "pending",
      potentialPayout: stake * decimal, ...newBet, odds, stake,
    };
    setBets((prev) => [bet, ...prev]);
    setShowAdd(false);
    setNewBet({ book: "", event: "", sport: "", market: "", side: "", odds: "", stake: "", type: "manual" });
  }

  function updateStatus(id: string, status: BetStatus) {
    setBets((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const decimal = b.odds > 0 ? b.odds / 100 + 1 : 100 / Math.abs(b.odds) + 1;
        const profitLoss = status === "won"
          ? parseFloat(((decimal - 1) * b.stake).toFixed(2))
          : status === "lost" ? -b.stake
          : status === "void" ? 0
          : b.profitLoss;
        return { ...b, status, profitLoss };
      })
    );
  }

  return (
    <div className="flex flex-col min-h-full">
      <Topbar title="Bet Tracker" subtitle="Track every bet, measure your closing line value, watch your edge" paperMode={true}>
        <button onClick={() => setShowAdd(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium transition-all"
          style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.25)", color: "#10b981" }}>
          <Plus className="w-3 h-3" />
          Log Bet
        </button>
      </Topbar>

      <div className="p-5 space-y-4 max-w-5xl">

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Total P/L", value: formatCurrency(totalPnL, true), up: totalPnL >= 0 },
            { label: "ROI", value: `${(roi * 100).toFixed(1)}%`, up: roi >= 0 },
            { label: "Win Rate", value: `${(winRate * 100).toFixed(0)}%`, up: winRate >= 0.5, neutral: true },
            { label: "Bets Tracked", value: String(bets.length), up: true, neutral: true },
          ].map(({ label, value, up, neutral }) => (
            <div key={label} className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#4a5568" }}>{label}</p>
                {!neutral && (up
                  ? <TrendingUp className="w-3 h-3" style={{ color: "#10b981" }} />
                  : <TrendingDown className="w-3 h-3" style={{ color: "#ef4444" }} />)}
              </div>
              <p className="text-[20px] font-bold tabular-nums"
                style={{ color: neutral ? "#e2e8f0" : up ? "#10b981" : "#f87171", fontFamily: "Geist Mono, monospace" }}>
                {value}
              </p>
            </div>
          ))}
        </div>

        {/* P/L Chart */}
        {pnlData.length > 1 && (
          <div className="px-4 py-4 rounded-xl" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
            <h3 className="text-[12.5px] font-semibold text-white mb-4">Cumulative P/L</h3>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={pnlData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1a2030" />
                <XAxis dataKey="label" tick={{ fill: "#4a5568", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#4a5568", fontSize: 10 }} tickFormatter={(v) => `$${v}`} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: "#0d1117", border: "1px solid #1a2030", borderRadius: 8, fontSize: 11, color: "#e2e8f0" }}
                  formatter={(v) => [`$${(v as number).toFixed(2)}`, "P/L"]}
                  cursor={{ stroke: "#1a2030" }}
                />
                <Line type="monotone" dataKey="pnl" stroke="#10b981" strokeWidth={2}
                  dot={{ fill: "#10b981", r: 3, strokeWidth: 0 }}
                  activeDot={{ fill: "#10b981", r: 5, strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Bet table */}
        <div className="rounded-xl overflow-hidden" style={{ background: "#0d1117", border: "1px solid #1a2030" }}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: "1px solid #1a2030" }}>
                  {["Date", "Event", "Side", "Book", "Odds", "Stake", "Type", "EV/Arb", "Status", "P/L", ""].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
                      style={{ color: "#4a5568" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bets.map((bet) => {
                  const tc = TYPE_COLORS[bet.type] ?? TYPE_COLORS.manual;
                  const sc = STATUS_COLORS[bet.status];
                  return (
                    <tr key={bet.id} className="transition-colors" style={{ borderBottom: "1px solid #0f1520" }}>
                      <td className="px-4 py-3 text-[11px] whitespace-nowrap" style={{ color: "#4a5568" }}>{formatDateTime(bet.date)}</td>
                      <td className="px-4 py-3 min-w-[140px]">
                        <p className="text-[12px] text-white">{bet.event}</p>
                        <p className="text-[10px] mt-0.5" style={{ color: "#4a5568" }}>{bet.sport} · {bet.market}</p>
                      </td>
                      <td className="px-4 py-3 text-[12px] text-white whitespace-nowrap">{bet.side}</td>
                      <td className="px-4 py-3 text-[12px] whitespace-nowrap" style={{ color: "#64748b" }}>{bet.book}</td>
                      <td className="px-4 py-3 text-[12px] font-mono whitespace-nowrap" style={{ color: "#e2e8f0" }}>{formatOdds(bet.odds)}</td>
                      <td className="px-4 py-3 text-[12px] whitespace-nowrap" style={{ color: "#e2e8f0" }}>{formatCurrency(bet.stake)}</td>
                      <td className="px-4 py-3">
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded uppercase"
                          style={{ background: tc.bg, color: tc.color, border: `1px solid ${tc.border}` }}>
                          {bet.type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[11px] font-mono whitespace-nowrap" style={{ color: "#64748b" }}>
                        {bet.evPct ? `+${(bet.evPct * 100).toFixed(1)}%` : ""}
                        {bet.arbPct ? `arb +${(bet.arbPct * 100).toFixed(1)}%` : ""}
                        {!bet.evPct && !bet.arbPct ? "—" : ""}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-[9px] font-bold px-2 py-0.5 rounded uppercase"
                          style={{ background: sc.bg, color: sc.color }}>
                          {bet.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[12px] font-bold tabular-nums whitespace-nowrap font-mono"
                        style={{ color: (bet.profitLoss ?? 0) >= 0 ? "#10b981" : "#f87171" }}>
                        {bet.profitLoss !== undefined ? formatCurrency(bet.profitLoss, true) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        {bet.status === "pending" && (
                          <div className="flex gap-1">
                            <button onClick={() => updateStatus(bet.id, "won")}
                              className="p-1 rounded transition-colors hover:bg-green-400/10"
                              style={{ color: "#4a5568" }} title="Won">
                              <CheckCircle2 className="w-3.5 h-3.5 hover:text-green-400" />
                            </button>
                            <button onClick={() => updateStatus(bet.id, "lost")}
                              className="p-1 rounded transition-colors hover:bg-red-400/10"
                              style={{ color: "#4a5568" }} title="Lost">
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => updateStatus(bet.id, "void")}
                              className="p-1 rounded transition-colors hover:bg-slate-400/10"
                              style={{ color: "#4a5568" }} title="Void">
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {bets.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <div className="p-3 rounded-xl" style={{ background: "rgba(255,255,255,0.02)" }}>
                <BookOpen className="w-7 h-7" style={{ color: "#1a2d3d" }} />
              </div>
              <p className="text-[13px] font-medium" style={{ color: "#4a5568" }}>No bets tracked yet</p>
              <p className="text-[11px]" style={{ color: "#2d3d50" }}>Click Log Bet to start recording</p>
            </div>
          )}
        </div>
      </div>

      {/* Add bet modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)" }}>
          <div className="w-full max-w-md rounded-2xl overflow-hidden"
            style={{ background: "#0d1117", border: "1px solid #1a2030", boxShadow: "0 24px 80px rgba(0,0,0,0.6)" }}>
            <div className="flex items-center justify-between px-5 py-4"
              style={{ borderBottom: "1px solid #1a2030" }}>
              <span className="text-[13px] font-bold text-white">Log a Bet</span>
              <button onClick={() => setShowAdd(false)}
                className="text-xl leading-none transition-colors hover:text-white" style={{ color: "#4a5568" }}>×</button>
            </div>
            <div className="p-5 grid grid-cols-2 gap-3">
              {[
                { key: "event", label: "Event", col: 2 },
                { key: "book", label: "Sportsbook" },
                { key: "sport", label: "Sport" },
                { key: "market", label: "Market" },
                { key: "side", label: "Side / Team", col: 2 },
                { key: "odds", label: "Odds (American)" },
                { key: "stake", label: "Stake ($)" },
              ].map(({ key, label, col }) => (
                <div key={key} className={col === 2 ? "col-span-2" : ""}>
                  <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: "#4a5568" }}>{label}</label>
                  <input
                    type={key === "odds" || key === "stake" ? "number" : "text"}
                    value={(newBet as Record<string, string>)[key]}
                    onChange={(e) => setNewBet((prev) => ({ ...prev, [key]: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2 text-[12px] outline-none"
                    style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }}
                  />
                </div>
              ))}
              <div className="col-span-2">
                <label className="text-[10px] font-semibold uppercase tracking-wider block mb-1" style={{ color: "#4a5568" }}>Bet Type</label>
                <select value={newBet.type} onChange={(e) => setNewBet((prev) => ({ ...prev, type: e.target.value as BetType }))}
                  className="w-full rounded-lg px-3 py-2 text-[12px] outline-none"
                  style={{ background: "#080b10", border: "1px solid #1a2333", color: "#94a3b8" }}>
                  <option value="manual">Manual</option>
                  <option value="ev">+EV</option>
                  <option value="arb">Arbitrage</option>
                  <option value="promo">Promo</option>
                </select>
              </div>
            </div>
            <div className="px-5 pb-5 flex justify-end gap-2">
              <button onClick={() => setShowAdd(false)}
                className="px-4 py-2 text-[12px] transition-colors hover:text-white" style={{ color: "#4a5568" }}>
                Cancel
              </button>
              <button onClick={addBet}
                className="px-4 py-2 rounded-lg text-[12px] font-semibold transition-all"
                style={{ background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.3)", color: "#10b981" }}>
                Log Bet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
