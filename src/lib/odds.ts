/**
 * Core odds math utilities.
 * All functions are pure — no side effects, fully testable.
 */

// ─── Conversion ───────────────────────────────────────────────────────────────

/** American odds (e.g. -110, +150) → decimal odds (e.g. 1.909, 2.5) */
export function americanToDecimal(american: number): number {
  if (american > 0) return american / 100 + 1;
  return 100 / Math.abs(american) + 1;
}

/** Decimal odds → American odds */
export function decimalToAmerican(decimal: number): number {
  if (decimal >= 2) return Math.round((decimal - 1) * 100);
  return Math.round(-100 / (decimal - 1));
}

/** Decimal odds → implied probability (0–1) */
export function decimalToImplied(decimal: number): number {
  if (decimal <= 0) return 0;
  return 1 / decimal;
}

/** American odds → implied probability (0–1) */
export function americanToImplied(american: number): number {
  return decimalToImplied(americanToDecimal(american));
}

/** Implied probability (0–1) → decimal odds */
export function impliedToDecimal(prob: number): number {
  if (prob <= 0 || prob >= 1) return 0;
  return 1 / prob;
}

/** Implied probability (0–1) → American odds */
export function impliedToAmerican(prob: number): number {
  return decimalToAmerican(impliedToDecimal(prob));
}

// ─── Display ──────────────────────────────────────────────────────────────────

/** Format odds for display: always show sign for American (+150 / -110) */
export function formatAmerican(american: number): string {
  return american > 0 ? `+${american}` : `${american}`;
}

/** Format probability as percent string: 0.4521 → "45.2%" */
export function formatProb(prob: number): string {
  return `${(prob * 100).toFixed(1)}%`;
}

// ─── Arbitrage ────────────────────────────────────────────────────────────────

export interface ArbLeg {
  book: string;
  side: string;
  odds: number; // American
  impliedProb: number;
  stake: number;
}

export interface ArbResult {
  isArb: boolean;
  /** Sum of best implied probabilities across legs. < 1.0 means arb exists. */
  totalImplied: number;
  /** e.g. 0.023 means 2.3% guaranteed profit */
  profitPct: number;
  legs: ArbLeg[];
}

/**
 * Two-way arb detector.
 * Legs: array of { book, side, odds (American) }
 * Stakes are calculated to return equal profit regardless of outcome.
 */
export function detectArb(
  legs: Array<{ book: string; side: string; odds: number }>,
  bankroll: number
): ArbResult {
  const withProbs = legs.map((leg) => ({
    ...leg,
    impliedProb: americanToImplied(leg.odds),
    decimal: americanToDecimal(leg.odds),
  }));

  const totalImplied = withProbs.reduce((sum, l) => sum + l.impliedProb, 0);
  const isArb = totalImplied < 1.0;
  const profitPct = isArb ? (1 / totalImplied - 1) : 0;

  // Stake sizing: stake_i = bankroll * (impliedProb_i / totalImplied)
  // This normalizes stakes so all outcomes return the same payout.
  const stakedLegs: ArbLeg[] = withProbs.map((leg) => ({
    book: leg.book,
    side: leg.side,
    odds: leg.odds,
    impliedProb: leg.impliedProb,
    stake: bankroll * (leg.impliedProb / totalImplied),
  }));

  return { isArb, totalImplied, profitPct, legs: stakedLegs };
}

// ─── Expected Value ───────────────────────────────────────────────────────────

export interface EVResult {
  ev: number;        // absolute EV per unit staked (e.g. 0.05 = 5 cents per $1)
  evPct: number;     // EV as percentage
  isPositive: boolean;
  fairOdds: number;  // American fair value
}

/**
 * +EV calculation.
 * fairProb: your estimate of true win probability (from sharp lines/consensus).
 * bookOdds: American odds offered by the retail book.
 */
export function calcEV(fairProb: number, bookOdds: number): EVResult {
  const decimal = americanToDecimal(bookOdds);
  // EV per $1 staked: win_prob * net_win - lose_prob * stake
  const ev = fairProb * (decimal - 1) - (1 - fairProb) * 1;
  const evPct = ev; // already per unit
  const fairOdds = impliedToAmerican(fairProb);

  return { ev, evPct, isPositive: ev > 0, fairOdds };
}

// ─── Kelly Criterion ──────────────────────────────────────────────────────────

/**
 * Fractional Kelly bet sizing.
 * Returns recommended stake as a fraction of bankroll.
 * Defaults to 0.25 Kelly (conservative for small bankrolls).
 */
export function kellyStake(
  fairProb: number,
  bookOdds: number,
  bankroll: number,
  fraction = 0.25
): number {
  const b = americanToDecimal(bookOdds) - 1; // net odds
  const p = fairProb;
  const q = 1 - p;

  const fullKelly = (b * p - q) / b;
  if (fullKelly <= 0) return 0;

  return bankroll * fullKelly * fraction;
}

// ─── Free Bet Optimizer ───────────────────────────────────────────────────────

export interface FreeBetResult {
  hedgeStake: number;    // cash stake on the opposite side
  expectedValue: number; // expected cash profit from the free bet
  conversionRate: number; // e.g. 0.72 means free bet is worth 72 cents on the dollar
}

/**
 * Free bet conversion calculator.
 * freeBetAmount: the face value of the free bet.
 * freeBetOdds: American odds for the free bet leg (should be high + odds).
 * hedgeOdds: American odds for the hedge leg on a different book.
 *
 * Free bets pay WINNINGS ONLY (not stake back), unlike cash bets.
 */
export function calcFreeBetConversion(
  freeBetAmount: number,
  freeBetOdds: number,
  hedgeOdds: number
): FreeBetResult {
  const freeBetDecimal = americanToDecimal(freeBetOdds);
  const hedgeDecimal = americanToDecimal(hedgeOdds);

  // Free bet wins: we get (decimal - 1) * freeBetAmount (no stake returned)
  const freeBetWin = (freeBetDecimal - 1) * freeBetAmount;

  // Hedge stake to break even if free bet wins:
  // hedgeStake * hedgeDecimal = freeBetWin → hedgeStake = freeBetWin / hedgeDecimal
  const hedgeStake = freeBetWin / hedgeDecimal;

  // If free bet loses: we lose nothing (it was free), hedge wins hedgeStake * (hedgeDecimal - 1)
  const hedgeWin = hedgeStake * (hedgeDecimal - 1);

  // If free bet wins: freeBetWin - hedgeStake
  const freeBetScenarioProfit = freeBetWin - hedgeStake;

  // EV = average of both scenarios (roughly 50/50 on perfectly efficient line)
  const expectedValue = (freeBetScenarioProfit + hedgeWin) / 2;
  const conversionRate = expectedValue / freeBetAmount;

  return { hedgeStake, expectedValue, conversionRate };
}

// ─── Bankroll Rules ───────────────────────────────────────────────────────────

export interface BankrollLimits {
  bankroll: number;
  maxBetSize: number;          // absolute dollar amount
  maxBetPct: number;           // e.g. 0.02 = 2%
  maxDailyLoss: number;
  maxDailyLossPct: number;
}

export function defaultBankrollLimits(bankroll: number): BankrollLimits {
  return {
    bankroll,
    maxBetSize: bankroll * 0.02,
    maxBetPct: 0.02,
    maxDailyLoss: bankroll * 0.05,
    maxDailyLossPct: 0.05,
  };
}

export function validateBetSize(
  stake: number,
  limits: BankrollLimits,
  dailyLossToDate: number
): { allowed: boolean; reason?: string } {
  if (stake > limits.maxBetSize) {
    return {
      allowed: false,
      reason: `Stake $${stake.toFixed(2)} exceeds max bet size $${limits.maxBetSize.toFixed(2)} (${(limits.maxBetPct * 100).toFixed(0)}% of bankroll)`,
    };
  }
  if (dailyLossToDate + stake > limits.maxDailyLoss) {
    return {
      allowed: false,
      reason: `Would exceed daily loss limit $${limits.maxDailyLoss.toFixed(2)}`,
    };
  }
  return { allowed: true };
}
