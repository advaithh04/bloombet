"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  GitMerge,
  TrendingUp,
  Gift,
  BookOpen,
  Wallet,
  Settings,
  Zap,
  Radio,
  Target,
  ChevronRight,
} from "lucide-react";

const NAV = [
  { href: "/today", label: "Today's Decision", icon: Target, accent: "green" },
  { href: "/session", label: "Session", icon: Radio, accent: "green" },
  { href: "/", label: "Dashboard", icon: LayoutDashboard, accent: "blue" },
  { href: "/arb", label: "Arb Scanner", icon: GitMerge, accent: "green" },
  { href: "/ev", label: "+EV Scanner", icon: TrendingUp, accent: "blue" },
  { href: "/promos", label: "Promos", icon: Gift, accent: "yellow" },
  { href: "/tracker", label: "Bet Tracker", icon: BookOpen, accent: "blue" },
  { href: "/bankroll", label: "Bankroll", icon: Wallet, accent: "green" },
  { href: "/settings", label: "Settings", icon: Settings, accent: "slate" },
];

const ACCENT_ACTIVE: Record<string, string> = {
  green: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  blue: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  yellow: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  slate: "bg-slate-500/10 text-slate-300 border-slate-500/20",
};

const ACCENT_ICON: Record<string, string> = {
  green: "text-emerald-400",
  blue: "text-blue-400",
  yellow: "text-yellow-400",
  slate: "text-slate-400",
};

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex flex-col w-56 shrink-0 h-screen sticky top-0"
      style={{ background: "linear-gradient(180deg, #090c11 0%, #080b0f 100%)", borderRight: "1px solid #13192400" }}>

      {/* Hairline border */}
      <div className="absolute inset-y-0 right-0 w-px" style={{ background: "linear-gradient(180deg, transparent 0%, #1a2333 20%, #1a2333 80%, transparent 100%)" }} />

      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-[18px]" style={{ borderBottom: "1px solid #12192a" }}>
        <div className="relative">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "linear-gradient(135deg, #10b981 0%, #059669 100%)", boxShadow: "0 0 12px rgba(16,185,129,0.4)" }}>
            <Zap className="w-3.5 h-3.5 text-white" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <span className="text-[13px] font-bold text-white tracking-tight">BloomBet</span>
        </div>
        <span className="text-[9px] font-bold tracking-widest px-1.5 py-0.5 rounded" style={{ background: "rgba(16,185,129,0.1)", color: "#10b981", border: "1px solid rgba(16,185,129,0.2)" }}>
          BETA
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon, accent }) => {
          const isActive = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "group flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12.5px] font-medium transition-all duration-150 border",
                isActive
                  ? cn("border", ACCENT_ACTIVE[accent])
                  : "text-slate-500 border-transparent hover:text-slate-200 hover:bg-white/[0.04]"
              )}
            >
              <Icon className={cn("w-3.5 h-3.5 shrink-0 transition-colors",
                isActive ? ACCENT_ICON[accent] : "text-slate-600 group-hover:text-slate-400"
              )} />
              <span className="flex-1 truncate">{label}</span>
              {isActive && (
                <ChevronRight className={cn("w-3 h-3 shrink-0 opacity-60", ACCENT_ICON[accent])} />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3" style={{ borderTop: "1px solid #12192a" }}>
        <div className="flex items-center gap-1.5 mb-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 live-dot" />
          <p className="text-[10px] text-slate-600 font-medium">Indiana · Paper Mode</p>
        </div>
        <p className="text-[10px] text-slate-700">Not financial advice</p>
      </div>
    </aside>
  );
}
