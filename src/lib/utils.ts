import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow, format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, showSign = false): string {
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));

  if (showSign) {
    if (amount > 0) return `+${formatted}`;
    if (amount < 0) return `-${formatted}`;
  }
  return amount < 0 ? `-${formatted}` : formatted;
}

export function formatPct(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

export function formatOdds(american: number): string {
  return american > 0 ? `+${american}` : `${american}`;
}

export function timeAgo(dateStr: string): string {
  return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
}

export function formatDateTime(dateStr: string): string {
  return format(new Date(dateStr), "MMM d, h:mm a");
}

export function isStaleOdds(lastUpdate: string, thresholdSeconds = 30): boolean {
  const age = (Date.now() - new Date(lastUpdate).getTime()) / 1000;
  return age > thresholdSeconds;
}

export function sportEmoji(sportKey: string): string {
  const map: Record<string, string> = {
    basketball_nba: "🏀",
    basketball_ncaab: "🏀",
    americanfootball_nfl: "🏈",
    americanfootball_ncaaf: "🏈",
    baseball_mlb: "⚾",
    icehockey_nhl: "🏒",
    soccer_epl: "⚽",
    tennis_atp: "🎾",
  };
  return map[sportKey] ?? "🏟️";
}
