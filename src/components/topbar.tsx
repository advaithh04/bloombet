"use client";

import { RefreshCw, Bell, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";

interface TopbarProps {
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  paperMode?: boolean;
  alerts?: number;
  children?: React.ReactNode;
}

export function Topbar({
  title,
  subtitle,
  onRefresh,
  isRefreshing,
  paperMode = true,
  alerts = 0,
  children,
}: TopbarProps) {
  return (
    <header className="flex items-center gap-3 px-5 py-3 sticky top-0 z-10"
      style={{
        background: "rgba(8,10,13,0.92)",
        backdropFilter: "blur(12px)",
        borderBottom: "1px solid #13192a",
        boxShadow: "0 1px 0 rgba(255,255,255,0.02)"
      }}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2.5">
          <h1 className="text-[13px] font-semibold text-white tracking-tight">{title}</h1>
          {paperMode && (
            <span className="flex items-center gap-1 text-[9px] font-bold tracking-widest px-2 py-0.5 rounded"
              style={{ background: "rgba(245,158,11,0.08)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.18)" }}>
              <FlaskConical className="w-2 h-2" />
              PAPER
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-[11px] mt-0.5 truncate" style={{ color: "#4a5568" }}>{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {children}

        {/* Live indicator */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full"
          style={{ background: "rgba(16,185,129,0.07)", border: "1px solid rgba(16,185,129,0.15)" }}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 live-dot" />
          <span className="text-[10px] font-medium" style={{ color: "#10b981" }}>LIVE</span>
        </div>

        {/* Alerts */}
        <button className="relative p-1.5 rounded-lg hover:bg-white/5 transition-colors" style={{ color: "#4a5568" }}>
          <Bell className="w-3.5 h-3.5" />
          {alerts > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-[14px] rounded-full flex items-center justify-center text-[9px] font-bold text-white"
              style={{ background: "#ef4444", padding: "0 2px" }}>
              {alerts > 9 ? "9+" : alerts}
            </span>
          )}
        </button>

        {/* Refresh */}
        {onRefresh && (
          <button
            onClick={onRefresh}
            className="p-1.5 rounded-lg hover:bg-white/5 transition-all"
            style={{ color: isRefreshing ? "#10b981" : "#4a5568" }}
          >
            <RefreshCw className={cn("w-3.5 h-3.5 transition-transform", isRefreshing && "animate-spin")} />
          </button>
        )}
      </div>
    </header>
  );
}
