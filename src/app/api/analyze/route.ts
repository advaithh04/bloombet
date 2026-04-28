import { NextRequest, NextResponse } from "next/server";
import { findArbOpportunities, findEVOpportunities } from "@/lib/engines";
import { OddsEvent } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const { events, bankroll = 500, minArbPct = 0.005, minEVPct = 0.02, sessionMode = false } =
      await req.json();

    if (!events || !Array.isArray(events)) {
      return NextResponse.json({ error: "events array required" }, { status: 400 });
    }

    const arb = findArbOpportunities(events as OddsEvent[], bankroll, minArbPct, sessionMode);
    const ev = findEVOpportunities(events as OddsEvent[], bankroll, minEVPct);

    return NextResponse.json({
      arb,
      ev,
      summary: {
        arbCount: arb.length,
        evCount: ev.length,
        bestArbPct: arb[0]?.profitPct ?? 0,
        bestEVPct: ev[0]?.evPct ?? 0,
        analyzedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error("Analysis error:", err);
    return NextResponse.json({ error: "Analysis failed" }, { status: 500 });
  }
}
