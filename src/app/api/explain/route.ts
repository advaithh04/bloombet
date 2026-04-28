import { NextRequest, NextResponse } from "next/server";
import { formatCurrency, formatPct, formatOdds } from "@/lib/utils";

// AI explanation layer — conservative, math-first, no guarantee of outcome.
// Falls back to rule-based explanation if no Anthropic key is configured.

export async function POST(req: NextRequest) {
  const { opportunity, type } = await req.json();

  const ruleBasedExplanation = generateRuleBasedExplanation(opportunity, type);

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ explanation: ruleBasedExplanation });
  }

  try {
    const prompt = buildPrompt(opportunity, type);
    const { Anthropic } = await import("@anthropic-ai/sdk");
    const anthropic = new Anthropic({ apiKey });

    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 400,
      messages: [{ role: "user", content: prompt }],
    });

    const text =
      message.content[0].type === "text" ? message.content[0].text : ruleBasedExplanation;

    return NextResponse.json({ explanation: text });
  } catch (err) {
    console.error("AI explanation error:", err);
    return NextResponse.json({ explanation: ruleBasedExplanation });
  }
}

function buildPrompt(opp: Record<string, unknown>, type: string): string {
  return `You are a quant sports betting analyst. Explain this ${type} opportunity concisely and conservatively in 3-4 sentences. Include: what the edge is, the math behind it, what can go wrong, and execution steps. Never guarantee profit. Be direct and practical.

Opportunity data: ${JSON.stringify(opp, null, 2)}`;
}

function generateRuleBasedExplanation(opp: Record<string, unknown>, type: string): string {
  if (type === "arb") {
    const profitPct = ((opp.profitPct as number) * 100).toFixed(2);
    const profit = (opp.guaranteedProfit as number).toFixed(2);
    const legs = opp.legs as Array<{ bookTitle: string; side: string; odds: number; stake: number }>;
    const legsText = legs
      .map((l) => `${formatOdds(l.odds)} on ${l.side} at ${l.bookTitle} ($${l.stake.toFixed(2)})`)
      .join(", ");

    return `**Arbitrage detected: ${profitPct}% guaranteed profit**

This is a market inefficiency between sportsbooks. By betting ${legsText}, you lock in $${profit} profit regardless of outcome.

**What can go wrong:**
- Odds move before you place both legs (act within 60 seconds)
- One book rejects or limits your bet
- You fail to place both legs (never place just one leg)

**Execution:** Place the largest-stake leg first (hardest to take). Then immediately place the other leg. Confirm odds match exactly before confirming.`;
  }

  if (type === "ev") {
    const evPct = ((opp.evPct as number) * 100).toFixed(2);
    const fairOdds = formatOdds(opp.fairOdds as number);
    const bookOdds = formatOdds(opp.bookOdds as number);

    return `**+EV bet: ${evPct}% expected value**

The market consensus (or sharpest available book) prices this at ${fairOdds}, but ${opp.bookTitle} is offering ${bookOdds}. That pricing gap is your edge — over a large sample, this bet returns ${evPct} cents per dollar wagered above breakeven.

**Important:** +EV does not mean this bet wins. Short-term, you can lose many +EV bets. This edge only manifests reliably over 500+ bets. Recommended stake: $${(opp.kellyStake as number).toFixed(2)} (fractional Kelly).

**What can go wrong:** Book closes the line before you bet. You over-bet and variance wipes your bankroll. Book limits your account after a few wins.`;
  }

  return "No explanation available for this opportunity type.";
}
