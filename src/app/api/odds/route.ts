import { NextRequest, NextResponse } from "next/server";
import { MOCK_EVENTS } from "@/lib/mock-data";
import { OddsEvent } from "@/lib/types";

const ODDS_API_KEY = process.env.ODDS_API_KEY;
const ODDS_API_BASE = process.env.ODDS_API_BASE_URL ?? "https://api.the-odds-api.com/v4";

const INDIANA_BOOKS = [
  "draftkings", "fanduel", "betmgm", "caesars", "betrivers",
  "fanatics", "espnbet", "bet365", "hardrock",
];

const DEFAULT_SPORTS = [
  "basketball_nba",
  "americanfootball_nfl",
  "baseball_mlb",
  "icehockey_nhl",
  "basketball_ncaab",
  "americanfootball_ncaaf",
];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sport = searchParams.get("sport") ?? "upcoming";
  const markets = searchParams.get("markets") ?? "h2h,spreads,totals";

  // Use mock data when no real API key is set
  if (!ODDS_API_KEY || ODDS_API_KEY === "demo") {
    const reason = !ODDS_API_KEY ? "ODDS_API_KEY is not set" : "ODDS_API_KEY is set to 'demo'";
    console.warn(`[BloomBet] ⚠️  MOCK DATA FALLBACK ACTIVE — ${reason}`);
    return NextResponse.json({
      events: MOCK_EVENTS,
      source: "mock",
      mockReason: reason,
      timestamp: new Date().toISOString(),
      remainingRequests: null,
    });
  }

  console.log("[BloomBet] ✅ LIVE ODDS API ACTIVE — fetching", DEFAULT_SPORTS.length, "sports");

  try {
    const events: OddsEvent[] = [];
    const sportsToFetch = sport === "upcoming" ? DEFAULT_SPORTS : [sport];

    for (const s of sportsToFetch) {
      const url = new URL(`${ODDS_API_BASE}/sports/${s}/odds`);
      url.searchParams.set("apiKey", ODDS_API_KEY);
      url.searchParams.set("regions", "us");
      url.searchParams.set("markets", markets);
      url.searchParams.set("oddsFormat", "american");
      url.searchParams.set("bookmakers", INDIANA_BOOKS.join(","));

      const res = await fetch(url.toString(), {
        next: { revalidate: 30 },
      });

      if (!res.ok) {
        const body = await res.text();
        console.error(`[BloomBet] ❌ Odds API error for ${s}: HTTP ${res.status} — ${body}`);
        continue;
      }

      const remaining = res.headers.get("x-requests-remaining");
      const used = res.headers.get("x-requests-used");
      console.log(`[BloomBet] ✅ ${s} fetched — requests used: ${used}, remaining: ${remaining}`);

      const data = await res.json();
      events.push(...(data as OddsEvent[]));
    }

    console.log(`[BloomBet] ✅ LIVE ODDS API — ${events.length} events loaded`);

    return NextResponse.json({
      events,
      source: "live",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[BloomBet] ❌ MOCK DATA FALLBACK ACTIVE — fetch threw:", err);
    return NextResponse.json({
      events: MOCK_EVENTS,
      source: "mock_fallback",
      mockReason: "API fetch threw an exception — check server logs",
      timestamp: new Date().toISOString(),
    });
  }
}
