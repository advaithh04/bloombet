/**
 * Multi-agent evaluator for "Today's Betting Decision."
 * Agents only evaluate opportunities already found by the math engines —
 * they never invent bets.
 */

import { ArbOpportunity, EVOpportunity, Promo } from "./types";
import { defaultBankrollLimits } from "./odds";

// ─── Shared Types ─────────────────────────────────────────────────────────────

export type AgentDecision = "PASS" | "FAIL" | "REVIEW";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface AgentResult {
  agent: string;
  decision: AgentDecision;
  reason: string;
  risk: RiskLevel;
}

export type Verdict = "PLACE" | "SKIP" | "WAIT" | "PROMO_ONLY";
export type BetType = "ARB" | "EV" | "PROMO" | "NONE";

export interface FinalVerdict {
  verdict: Verdict;
  confidence: number; // 0–100
  betType: BetType;
  sportsbook: string;
  market: string;
  selection: string;
  stake: string;
  expectedReturn: string;
  reason: string;
  steps: string[];
  warnings: string[];
  agentResults: AgentResult[];
}

// ─── Hard-Fail Guard ──────────────────────────────────────────────────────────

interface HardFailResult {
  failed: boolean;
  reasons: string[];
}

function hardFailGuardArb(opp: ArbOpportunity, isMock: boolean): HardFailResult {
  const reasons: string[] = [];

  if (isMock) reasons.push("Running on mock/demo data — not real odds.");
  if (opp.isNearArb) reasons.push("This is a near-arb, not a confirmed locked profit.");
  if (opp.suspicious) reasons.push(opp.suspicionReason ?? "Arb profit looks suspicious.");
  if (opp.profitPct > 0.10) reasons.push(`Profit of ${(opp.profitPct * 100).toFixed(1)}% is over 10% — likely stale data.`);
  if (opp.legs.length < 2) reasons.push("Missing bet legs — cannot place.");

  const staleLegs = opp.legs.filter((leg) => {
    // We don't have live timestamp on legs, so rely on expiresWarning
    return false;
  });
  if (opp.expiresWarning) reasons.push("Odds may have changed — detected as expiring.");

  // Check for invalid stakes
  if (opp.legs.some((l) => l.stake <= 0)) reasons.push("One or more legs have a zero or negative stake.");

  return { failed: reasons.length > 0, reasons };
}

function hardFailGuardEV(opp: EVOpportunity, isMock: boolean): HardFailResult {
  const reasons: string[] = [];

  if (isMock) reasons.push("Running on mock/demo data — not real odds.");
  if (opp.evPct > 0.15) reasons.push(`EV of ${(opp.evPct * 100).toFixed(1)}% is over 15% — unrealistically high, likely bad data.`);
  if (!opp.hasSharpReference)
    reasons.push("No sharp reference book (like Pinnacle) found. EV is based on soft books only — not reliable enough to bet.");
  if (opp.kellyStake <= 0) reasons.push("Kelly sizing returned zero — no edge after vig.");

  return { failed: reasons.length > 0, reasons };
}

// ─── Agent 1: Math Agent ──────────────────────────────────────────────────────

export function mathAgent(
  opp: ArbOpportunity | EVOpportunity | Promo,
  type: BetType
): AgentResult {
  const agent = "Math Agent";

  if (type === "ARB") {
    const arb = opp as ArbOpportunity;
    if (arb.isNearArb) {
      return { agent, decision: "FAIL", reason: "Both sides do not lock in profit safely — this is not a true arb.", risk: "HIGH" };
    }
    if (arb.suspicious) {
      return { agent, decision: "FAIL", reason: arb.suspicionReason ?? "The profit looks too high — likely a data error.", risk: "HIGH" };
    }
    if (arb.profitPct > 0.10) {
      return { agent, decision: "FAIL", reason: `${(arb.profitPct * 100).toFixed(1)}% profit is unrealistically high — skip this.`, risk: "HIGH" };
    }
    if (arb.profitPct > 0.05) {
      return { agent, decision: "REVIEW", reason: `${(arb.profitPct * 100).toFixed(1)}% profit — double-check odds before placing.`, risk: "MEDIUM" };
    }
    return {
      agent,
      decision: "PASS",
      reason: `Arb math checks out. Guaranteed ${(arb.profitPct * 100).toFixed(2)}% profit if both legs are placed.`,
      risk: "LOW",
    };
  }

  if (type === "EV") {
    const ev = opp as EVOpportunity;
    if (ev.evPct > 0.15) {
      return { agent, decision: "FAIL", reason: "EV over 15% is not realistic — likely a pricing error.", risk: "HIGH" };
    }
    if (!ev.hasSharpReference) {
      return {
        agent,
        decision: "FAIL",
        reason: "This bet may be mispriced, but we do not have a sharp reference, so the math is not reliable.",
        risk: "HIGH",
      };
    }
    if (ev.evPct < 0.03) {
      return { agent, decision: "REVIEW", reason: `EV is only ${(ev.evPct * 100).toFixed(1)}% — very thin edge, not worth the risk.`, risk: "MEDIUM" };
    }
    return {
      agent,
      decision: "PASS",
      reason: `${(ev.evPct * 100).toFixed(1)}% edge confirmed against a sharp reference book.`,
      risk: ev.evPct > 0.06 ? "LOW" : "MEDIUM",
    };
  }

  if (type === "PROMO") {
    const promo = opp as Promo;
    if (promo.estimatedValue <= 0) {
      return { agent, decision: "FAIL", reason: "Promo has no estimated value.", risk: "HIGH" };
    }
    return {
      agent,
      decision: "PASS",
      reason: `Promo estimated value is $${promo.estimatedValue.toFixed(0)}.`,
      risk: "LOW",
    };
  }

  return { agent, decision: "FAIL", reason: "Unknown opportunity type.", risk: "HIGH" };
}

// ─── Agent 2: Market Agent ────────────────────────────────────────────────────

export function marketAgent(
  opp: ArbOpportunity | EVOpportunity | Promo,
  type: BetType,
  isMock: boolean
): AgentResult {
  const agent = "Market Agent";

  if (isMock) {
    return {
      agent,
      decision: "REVIEW",
      reason: "Using demo data — real odds have not been fetched. Check back once live odds are loaded.",
      risk: "MEDIUM",
    };
  }

  if (type === "ARB") {
    const arb = opp as ArbOpportunity;
    if (arb.expiresWarning) {
      return { agent, decision: "FAIL", reason: "Odds may have moved. Stale odds detected.", risk: "HIGH" };
    }
    if (arb.legs.length < 2) {
      return { agent, decision: "FAIL", reason: "Could not find valid opposite sides on different books.", risk: "HIGH" };
    }
    const bookSet = new Set(arb.legs.map((l) => l.book));
    if (bookSet.size < 2) {
      return { agent, decision: "FAIL", reason: "Both legs are on the same book — that is not a real arb.", risk: "HIGH" };
    }
    return { agent, decision: "PASS", reason: "Both sides are on different books with valid opposing lines.", risk: "LOW" };
  }

  if (type === "EV") {
    const ev = opp as EVOpportunity;
    if (!ev.hasSharpReference) {
      return {
        agent,
        decision: "FAIL",
        reason: "No sharp reference book available. Without Pinnacle or Circa, we cannot trust the fair price.",
        risk: "HIGH",
      };
    }
    if (ev.bookCount < 3) {
      return {
        agent,
        decision: "REVIEW",
        reason: `Only ${ev.bookCount} books have this line — thin market, odds may shift quickly.`,
        risk: "MEDIUM",
      };
    }
    return { agent, decision: "PASS", reason: "Line has sharp reference and good market depth.", risk: "LOW" };
  }

  if (type === "PROMO") {
    return { agent, decision: "PASS", reason: "Promos are not subject to market risk.", risk: "LOW" };
  }

  return { agent, decision: "FAIL", reason: "Unknown type.", risk: "HIGH" };
}

// ─── Agent 3: Risk Agent ──────────────────────────────────────────────────────

export function riskAgent(
  opp: ArbOpportunity | EVOpportunity | Promo,
  type: BetType,
  bankroll: number,
  dailyLoss: number
): AgentResult {
  const agent = "Risk Agent";
  const limits = defaultBankrollLimits(bankroll);

  if (dailyLoss >= limits.maxDailyLoss) {
    return {
      agent,
      decision: "FAIL",
      reason: `You have already lost $${dailyLoss.toFixed(0)} today, which hits your daily stop-loss. Stop betting for today.`,
      risk: "HIGH",
    };
  }

  if (type === "ARB") {
    const arb = opp as ArbOpportunity;
    const maxLeg = Math.max(...arb.legs.map((l) => l.stake));
    if (arb.totalStake > bankroll * 0.5) {
      return {
        agent,
        decision: "FAIL",
        reason: `Total stake of $${arb.totalStake.toFixed(0)} is over 50% of your bankroll. Too risky.`,
        risk: "HIGH",
      };
    }
    if (maxLeg > limits.maxBetSize * 10) {
      return {
        agent,
        decision: "REVIEW",
        reason: `Individual leg stake is large relative to bankroll. Consider splitting or reducing.`,
        risk: "MEDIUM",
      };
    }
    return {
      agent,
      decision: "PASS",
      reason: `Total stake of $${arb.totalStake.toFixed(0)} is within safe bankroll limits.`,
      risk: arb.totalStake > bankroll * 0.3 ? "MEDIUM" : "LOW",
    };
  }

  if (type === "EV") {
    const ev = opp as EVOpportunity;
    if (ev.kellyStake > bankroll * 0.05) {
      return {
        agent,
        decision: "REVIEW",
        reason: `Kelly stake of $${ev.kellyStake.toFixed(0)} is over 5% of your bankroll. Reduce to $${(bankroll * 0.02).toFixed(0)}.`,
        risk: "MEDIUM",
      };
    }
    if (bankroll < 200) {
      return {
        agent,
        decision: "REVIEW",
        reason: "Your bankroll is under $200. EV betting requires 500+ bets to show results — proceed carefully.",
        risk: "MEDIUM",
      };
    }
    return {
      agent,
      decision: "PASS",
      reason: `Stake of $${ev.kellyStake.toFixed(0)} is within safe limits for your bankroll.`,
      risk: "LOW",
    };
  }

  if (type === "PROMO") {
    const promo = opp as Promo;
    if (promo.amount > bankroll) {
      return {
        agent,
        decision: "REVIEW",
        reason: `This promo requires a deposit of $${promo.amount} which exceeds your bankroll. Only use what you can afford.`,
        risk: "MEDIUM",
      };
    }
    return { agent, decision: "PASS", reason: "Promo deposit is within bankroll range.", risk: "LOW" };
  }

  return { agent, decision: "FAIL", reason: "Unknown type.", risk: "HIGH" };
}

// ─── Agent 4: Execution Agent ─────────────────────────────────────────────────

export function executionAgent(
  opp: ArbOpportunity | EVOpportunity | Promo,
  type: BetType
): AgentResult {
  const agent = "Execution Agent";

  if (type === "ARB") {
    const arb = opp as ArbOpportunity;
    const books = arb.legs.map((l) => l.bookTitle);
    const uniqueBooks = [...new Set(books)];
    if (uniqueBooks.length < 2) {
      return { agent, decision: "FAIL", reason: "Cannot identify two separate sportsbooks for legs.", risk: "HIGH" };
    }
    if (arb.legs.length > 3) {
      return {
        agent,
        decision: "REVIEW",
        reason: `This arb has ${arb.legs.length} legs, which is hard to execute manually in time.`,
        risk: "MEDIUM",
      };
    }
    return {
      agent,
      decision: "PASS",
      reason: `Place leg with lowest odds first (${arb.legs[0]?.bookTitle}), then the other leg immediately after.`,
      risk: "LOW",
    };
  }

  if (type === "EV") {
    const ev = opp as EVOpportunity;
    return {
      agent,
      decision: "PASS",
      reason: `Place $${ev.kellyStake.toFixed(0)} on ${ev.side} at ${ev.bookTitle}. Single bet, straightforward.`,
      risk: "LOW",
    };
  }

  if (type === "PROMO") {
    return {
      agent,
      decision: "PASS",
      reason: "Follow the deposit and hedge instructions below step by step.",
      risk: "LOW",
    };
  }

  return { agent, decision: "FAIL", reason: "Unknown type.", risk: "HIGH" };
}

// ─── Agent 5: Final Verdict Agent ─────────────────────────────────────────────

function allPass(results: AgentResult[]): boolean {
  return results.every((r) => r.decision === "PASS" || r.decision === "REVIEW");
}

function anyFail(results: AgentResult[]): boolean {
  return results.some((r) => r.decision === "FAIL");
}

function buildArbVerdict(
  arb: ArbOpportunity,
  agentResults: AgentResult[],
  hardFails: string[]
): FinalVerdict {
  const blocked = hardFails.length > 0 || anyFail(agentResults);

  if (blocked) {
    return {
      verdict: "SKIP",
      confidence: 0,
      betType: "ARB",
      sportsbook: arb.legs.map((l) => l.bookTitle).join(" + "),
      market: arb.market,
      selection: arb.event,
      stake: `$${arb.totalStake.toFixed(0)}`,
      expectedReturn: `$${(arb.guaranteedProfit).toFixed(2)} profit`,
      reason: hardFails[0] ?? agentResults.find((r) => r.decision === "FAIL")?.reason ?? "One or more checks failed.",
      steps: [],
      warnings: [...hardFails, ...agentResults.filter((r) => r.decision !== "PASS").map((r) => r.reason)],
      agentResults,
    };
  }

  const hasReview = agentResults.some((r) => r.decision === "REVIEW");
  const confidence = hasReview ? 65 : 85;

  const legs = arb.legs;
  const sortedLegs = [...legs].sort((a, b) => a.odds - b.odds); // place biggest (most negative) leg first

  const steps = [
    `Open ${sortedLegs[0].bookTitle} first.`,
    `Place $${sortedLegs[0].stake.toFixed(2)} on ${sortedLegs[0].side} at ${sortedLegs[0].odds > 0 ? "+" : ""}${sortedLegs[0].odds}.`,
    `Immediately open ${sortedLegs[1]?.bookTitle ?? "the second book"}.`,
    `Place $${sortedLegs[1]?.stake.toFixed(2) ?? "—"} on ${sortedLegs[1]?.side ?? "—"} at ${(sortedLegs[1]?.odds ?? 0) > 0 ? "+" : ""}${sortedLegs[1]?.odds ?? "—"}.`,
    `Guaranteed profit: $${arb.guaranteedProfit.toFixed(2)} regardless of outcome.`,
  ];

  return {
    verdict: "PLACE",
    confidence,
    betType: "ARB",
    sportsbook: legs.map((l) => l.bookTitle).join(" + "),
    market: arb.market,
    selection: arb.event,
    stake: `$${arb.totalStake.toFixed(0)} total (split across legs)`,
    expectedReturn: `$${arb.guaranteedProfit.toFixed(2)} guaranteed profit`,
    reason: `Arb locked: ${(arb.profitPct * 100).toFixed(2)}% guaranteed profit on ${arb.event}.`,
    steps,
    warnings: agentResults.filter((r) => r.decision === "REVIEW").map((r) => r.reason),
    agentResults,
  };
}

function buildEVVerdict(
  ev: EVOpportunity,
  agentResults: AgentResult[],
  hardFails: string[]
): FinalVerdict {
  const blocked = hardFails.length > 0 || anyFail(agentResults);

  if (blocked) {
    return {
      verdict: "SKIP",
      confidence: 0,
      betType: "EV",
      sportsbook: ev.bookTitle,
      market: ev.market,
      selection: ev.side,
      stake: `$${ev.kellyStake.toFixed(0)}`,
      expectedReturn: `${(ev.evPct * 100).toFixed(1)}% edge`,
      reason: hardFails[0] ?? agentResults.find((r) => r.decision === "FAIL")?.reason ?? "Check failed.",
      steps: [],
      warnings: [...hardFails, ...agentResults.filter((r) => r.decision !== "PASS").map((r) => r.reason)],
      agentResults,
    };
  }

  const hasReview = agentResults.some((r) => r.decision === "REVIEW");
  const confidence = hasReview ? 55 : 70;

  return {
    verdict: "PLACE",
    confidence,
    betType: "EV",
    sportsbook: ev.bookTitle,
    market: ev.market,
    selection: `${ev.side} at ${ev.bookTitle}`,
    stake: `$${ev.kellyStake.toFixed(0)}`,
    expectedReturn: `${(ev.evPct * 100).toFixed(1)}% edge (not guaranteed — needs many bets over time)`,
    reason: `${(ev.evPct * 100).toFixed(1)}% edge confirmed with sharp reference. Small bet recommended.`,
    steps: [
      `Open ${ev.bookTitle}.`,
      `Find the ${ev.market} market for ${ev.event}.`,
      `Bet ${ev.side} at odds ${ev.bookOdds > 0 ? "+" : ""}${ev.bookOdds}.`,
      `Stake: $${ev.kellyStake.toFixed(0)}.`,
      "Record this bet in your tracker.",
    ],
    warnings: agentResults.filter((r) => r.decision === "REVIEW").map((r) => r.reason),
    agentResults,
  };
}

function buildPromoVerdict(
  promo: Promo,
  agentResults: AgentResult[],
  hardFails: string[]
): FinalVerdict {
  const blocked = hardFails.length > 0 || anyFail(agentResults);

  if (blocked) {
    return {
      verdict: "SKIP",
      confidence: 0,
      betType: "PROMO",
      sportsbook: promo.book,
      market: promo.type,
      selection: promo.description,
      stake: `$${promo.amount}`,
      expectedReturn: `$${promo.estimatedValue.toFixed(0)} estimated`,
      reason: hardFails[0] ?? agentResults.find((r) => r.decision === "FAIL")?.reason ?? "Check failed.",
      steps: [],
      warnings: [...hardFails],
      agentResults,
    };
  }

  const steps = [
    `Open ${promo.book}.`,
    `Claim the promo: "${promo.description}".`,
    promo.type === "Bonus Bets"
      ? `Place your bonus bet on an event with odds near +200 or higher.`
      : `Deposit $${promo.amount} to activate the offer.`,
    `Hedge the opposite side on a different sportsbook to lock in a guaranteed return.`,
    `Expected value: $${promo.estimatedValue.toFixed(0)} after hedging.`,
  ];

  return {
    verdict: "PROMO_ONLY",
    confidence: 80,
    betType: "PROMO",
    sportsbook: promo.book,
    market: promo.type,
    selection: promo.description,
    stake: `$${promo.amount} deposit`,
    expectedReturn: `~$${promo.estimatedValue.toFixed(0)} after hedging`,
    reason: `${promo.book} has a promo worth $${promo.estimatedValue.toFixed(0)} if you hedge correctly.`,
    steps,
    warnings: agentResults.filter((r) => r.decision === "REVIEW").map((r) => r.reason),
    agentResults,
  };
}

// ─── Main Entry: Evaluate All Opportunities ────────────────────────────────────

export interface EvaluateInput {
  arbs: ArbOpportunity[];
  evOpps: EVOpportunity[];
  promos: Promo[];
  bankroll: number;
  dailyLoss: number;
  isMock: boolean;
}

export function evaluateOpportunities(input: EvaluateInput): FinalVerdict {
  const { arbs, evOpps, promos, bankroll, dailyLoss, isMock } = input;

  // Priority 1: Promos — always low-risk if available
  const availablePromos = promos.filter((p) => p.status === "available");
  for (const promo of availablePromos) {
    const results = [
      mathAgent(promo, "PROMO"),
      marketAgent(promo, "PROMO", isMock),
      riskAgent(promo, "PROMO", bankroll, dailyLoss),
      executionAgent(promo, "PROMO"),
    ];
    if (!anyFail(results)) {
      return buildPromoVerdict(promo, results, []);
    }
  }

  // Priority 2: Valid arbs (not suspicious, not near-arb)
  const realArbs = arbs.filter((a) => !a.isNearArb && !a.suspicious);
  for (const arb of realArbs) {
    const hardFails = hardFailGuardArb(arb, isMock);
    const results = [
      mathAgent(arb, "ARB"),
      marketAgent(arb, "ARB", isMock),
      riskAgent(arb, "ARB", bankroll, dailyLoss),
      executionAgent(arb, "ARB"),
    ];
    if (!hardFails.failed && !anyFail(results)) {
      return buildArbVerdict(arb, results, hardFails.reasons);
    }
    // Return the failed arb verdict if it was the best candidate but failed checks
    if (realArbs.indexOf(arb) === 0) {
      return buildArbVerdict(arb, results, hardFails.reasons);
    }
  }

  // Priority 3: EV with sharp reference
  const sharpEV = evOpps.filter((e) => e.hasSharpReference && e.evPct >= 0.03);
  for (const ev of sharpEV) {
    const hardFails = hardFailGuardEV(ev, isMock);
    const results = [
      mathAgent(ev, "EV"),
      marketAgent(ev, "EV", isMock),
      riskAgent(ev, "EV", bankroll, dailyLoss),
      executionAgent(ev, "EV"),
    ];
    if (!hardFails.failed && !anyFail(results)) {
      return buildEVVerdict(ev, results, hardFails.reasons);
    }
  }

  // Priority 4: Promo with REVIEW warnings still better than nothing
  for (const promo of availablePromos) {
    const results = [
      mathAgent(promo, "PROMO"),
      marketAgent(promo, "PROMO", isMock),
      riskAgent(promo, "PROMO", bankroll, dailyLoss),
      executionAgent(promo, "PROMO"),
    ];
    // Accept even if some REVIEW warnings exist
    if (results.filter((r) => r.decision === "FAIL").length === 0) {
      return buildPromoVerdict(promo, results, []);
    }
  }

  // Wait — nothing passed
  const waitWarnings: string[] = [];
  if (isMock) waitWarnings.push("App is running on demo data. Add a real odds API key to see live opportunities.");
  if (arbs.length === 0 && evOpps.length === 0) waitWarnings.push("No arbitrage or +EV opportunities found right now.");
  if (arbs.some((a) => a.suspicious)) waitWarnings.push("Some arbs were found but flagged as suspicious — likely stale data.");
  if (evOpps.length > 0 && evOpps.every((e) => !e.hasSharpReference))
    waitWarnings.push("EV opportunities found but none have a sharp reference — not safe to bet.");

  const nextCheck = isMock ? "Add a live odds API key to get real data." : "Check again in 15–30 minutes.";

  return {
    verdict: "WAIT",
    confidence: 0,
    betType: "NONE",
    sportsbook: "—",
    market: "—",
    selection: "—",
    stake: "—",
    expectedReturn: "—",
    reason: "No safe bet right now. Do not place anything.",
    steps: [nextCheck],
    warnings: waitWarnings,
    agentResults: [],
  };
}
