import { cn } from "@/lib/utils";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  sub?: string;
  trend?: "up" | "down" | "neutral";
  icon?: LucideIcon;
  highlight?: "green" | "red" | "yellow" | "blue";
}

const HIGHLIGHT = {
  green: {
    border: "rgba(16,185,129,0.25)",
    glow: "0 0 0 1px rgba(16,185,129,0.05), 0 4px 24px rgba(16,185,129,0.08)",
    icon: "rgba(16,185,129,0.1)",
    iconColor: "#10b981",
    value: "#10b981",
    bar: "#10b981",
  },
  red: {
    border: "rgba(239,68,68,0.25)",
    glow: "0 0 0 1px rgba(239,68,68,0.04), 0 4px 24px rgba(239,68,68,0.08)",
    icon: "rgba(239,68,68,0.1)",
    iconColor: "#ef4444",
    value: "#ef4444",
    bar: "#ef4444",
  },
  yellow: {
    border: "rgba(245,158,11,0.25)",
    glow: "0 0 0 1px rgba(245,158,11,0.04), 0 4px 24px rgba(245,158,11,0.08)",
    icon: "rgba(245,158,11,0.1)",
    iconColor: "#f59e0b",
    value: "#f59e0b",
    bar: "#f59e0b",
  },
  blue: {
    border: "rgba(59,130,246,0.25)",
    glow: "0 0 0 1px rgba(59,130,246,0.04), 0 4px 24px rgba(59,130,246,0.08)",
    icon: "rgba(59,130,246,0.1)",
    iconColor: "#60a5fa",
    value: "#60a5fa",
    bar: "#3b82f6",
  },
};

export function StatCard({ label, value, sub, trend, icon: Icon, highlight }: StatCardProps) {
  const h = highlight ? HIGHLIGHT[highlight] : null;

  return (
    <div
      className="relative p-4 rounded-xl overflow-hidden"
      style={{
        background: "#0d1117",
        border: `1px solid ${h?.border ?? "#1a2030"}`,
        boxShadow: h?.glow ?? "none",
      }}
    >
      {/* Top accent bar */}
      {h && (
        <div className="absolute top-0 left-0 right-0 h-[2px] rounded-t-xl"
          style={{ background: `linear-gradient(90deg, transparent, ${h.bar}, transparent)`, opacity: 0.6 }} />
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.1em] mb-2" style={{ color: "#4a5568" }}>
            {label}
          </p>
          <p className="stat-value" style={{ color: h?.value ?? "#e2e8f0" }}>
            {value}
          </p>
          {sub && (
            <p className="text-[11px] mt-1.5 flex items-center gap-1" style={{ color: "#4a5568" }}>
              {trend === "up" && <TrendingUp className="w-2.5 h-2.5" style={{ color: "#10b981" }} />}
              {trend === "down" && <TrendingDown className="w-2.5 h-2.5" style={{ color: "#ef4444" }} />}
              {sub}
            </p>
          )}
        </div>
        {Icon && (
          <div className="p-2 rounded-lg shrink-0"
            style={{ background: h?.icon ?? "rgba(255,255,255,0.04)" }}>
            <Icon className="w-4 h-4" style={{ color: h?.iconColor ?? "#4a5568" }} />
          </div>
        )}
      </div>
    </div>
  );
}
