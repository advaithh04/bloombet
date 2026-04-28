// ─── Odds API Types ───────────────────────────────────────────────────────────

export interface OddsOutcome {
  name: string;
  price: number; // American odds
  point?: number;
}

export interface OddsMarket {
  key: "h2h" | "spreads" | "totals" | "player_props" | string;
  last_update: string;
  outcomes: OddsOutcome[];
}

export interface OddsBookmaker {
  key: string;
  title: string;
  last_update: string;
  markets: OddsMarket[];
}

export interface OddsEvent {
  id: string;
  sport_key: string;
  sport_title: string;
  commence_time: string;
  home_team: string;
  away_team: string;
  bookmakers: OddsBookmaker[];
}

// ─── Arbitrage Types ──────────────────────────────────────────────────────────

export interface ArbLeg {
  book: string;
  bookTitle: string;
  side: string;
  odds: number;
  stake: number;
  payout: number;
}

export interface ArbOpportunity {
  id: string;
  event: string;
  sport: string;
  market: string;
  profitPct: number;
  guaranteedProfit: number;
  totalStake: number;
  totalImplied: number;
  legs: ArbLeg[];
  detectedAt: string;
  expiresWarning: boolean;
  suspicious: boolean;
  suspicionReason?: string;
  isNearArb: boolean;
}

// ─── +EV Types ────────────────────────────────────────────────────────────────

export interface EVOpportunity {
  id: string;
  event: string;
  sport: string;
  market: string;
  side: string;
  book: string;
  bookTitle: string;
  bookOdds: number;
  fairOdds: number;
  evPct: number;
  kellyStake: number;
  confidence: "low" | "medium" | "high";
  detectedAt: string;
  bookCount: number; // how many books have this side's market (used for strict mode)
  hasSharpReference: boolean; // true only if Pinnacle or Circa is in peer lines
}

// ─── Bet Tracker ──────────────────────────────────────────────────────────────

export type BetStatus = "pending" | "won" | "lost" | "void" | "cashout";
export type BetType = "arb" | "ev" | "promo" | "manual";

export interface Bet {
  id: string;
  date: string;
  book: string;
  sport: string;
  event: string;
  market: string;
  side: string;
  odds: number;
  stake: number;
  potentialPayout: number;
  evPct?: number;
  arbPct?: number;
  promoId?: string;
  status: BetStatus;
  type: BetType;
  profitLoss?: number;
  closingLineOdds?: number;
  notes?: string;
}

// ─── Promo Types ──────────────────────────────────────────────────────────────

export type PromoType = "Deposit Match" | "Bonus Bets" | "Risk-Free Bet" | "Enhanced Odds" | "Reload";
export type PromoStatus = "available" | "active" | "completed" | "expired";

export interface Promo {
  id: string;
  book: string;
  type: PromoType;
  amount: number;
  description: string;
  status: PromoStatus;
  minOdds: number;
  expiresAt: string;
  rollover: number;
  estimatedValue: number;
}

// ─── Bankroll Types ───────────────────────────────────────────────────────────

export interface BankrollState {
  starting: number;
  current: number;
  dailyPnl: number;
  totalPnl: number;
  roi: number;
  maxDailyLoss: number;
  maxBetSize: number;
  dailyLossUsed: number;
  isStopLossHit: boolean;
}

// ─── Alert Types ──────────────────────────────────────────────────────────────

export type AlertSeverity = "info" | "warning" | "critical" | "success";
export type AlertType = "arb" | "ev" | "promo" | "bankroll" | "stale_odds" | "limit_warning";

export interface Alert {
  id: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  detail?: string;
  timestamp: string;
  read: boolean;
}
