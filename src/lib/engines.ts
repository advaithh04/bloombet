/**
 * Arbitrage and +EV detection engines.
 * Operates on normalized OddsEvent[] data.
 */

import {
  americanToImplied,
  americanToDecimal,
  calcEV,
  kellyStake,
} from "./odds";
import { OddsEvent, ArbOpportunity, EVOpportunity } from "./types";

// ─── Arbitrage Engine ─────────────────────────────────────────────────────────

type ArbLegCandidate = { book: string; bookTitle: string; side: string; odds: number; point?: number };

// Near-arb ceiling: totalImplied up to 1.02 — shows as manual-check signal
const NEAR_ARB_CEILING = 1.02;

// Spread/total market prefixes to scan
const SPREAD_PREFIXES = ["spreads__"];
const TOTAL_PREFIXES = ["totals__"];

function parseMarketKey(key: string, point?: number): string {
  if (key === "h2h") return "Moneyline";
  if (key === "spreads" || key === "alternate_spreads")
    return `${key === "alternate_spreads" ? "Alt " : ""}Spread ${point !== undefined ? (point > 0 ? `+${point}` : point) : ""}`;
  if (key === "totals" || key === "alternate_totals")
    return `${key === "alternate_totals" ? "Alt " : ""}Total`;
  return key;
}

// Detect spread/total arbs for any market prefix group (spreads or alternate_spreads, etc.)
function scanSpreadBuckets(
  marketMap: Map<string, ArbLegCandidate[]>,
  prefix: string,
  event: OddsEvent,
  bankroll: number,
  minProfitPct: number,
  out: ArbOpportunity[]
) {
  const keys = [...marketMap.keys()].filter((k) => k.startsWith(prefix));
  const usedPairs = new Set<string>();
  for (const keyA of keys) {
    const pointA = parseFloat(keyA.replace(prefix, ""));
    if (isNaN(pointA) || pointA >= 0) continue;
    const keyB = `${prefix}${-pointA}`;
    if (!marketMap.has(keyB)) continue;
    const pairId = `${keyA}|${keyB}`;
    if (usedPairs.has(pairId)) continue;
    usedPairs.add(pairId);

    const bucketA = marketMap.get(keyA)!;
    const bucketB = marketMap.get(keyB)!;

    const sidesA = [...new Set(bucketA.map((l) => l.side))];
    const sidesB = [...new Set(bucketB.map((l) => l.side))];
    if (sidesA.some((s) => sidesB.includes(s))) continue; // team overlap → bad data

    const bestA = bucketA.reduce((best, cur) =>
      americanToDecimal(cur.odds) > americanToDecimal(best.odds) ? cur : best
    );
    const bestB = bucketB.reduce((best, cur) =>
      americanToDecimal(cur.odds) > americanToDecimal(best.odds) ? cur : best
    );
    checkAndPushArb([bestA, bestB], keyA, event, bankroll, minProfitPct, out);
  }
}

function scanTotalBuckets(
  marketMap: Map<string, ArbLegCandidate[]>,
  prefix: string,
  event: OddsEvent,
  bankroll: number,
  minProfitPct: number,
  out: ArbOpportunity[]
) {
  const keys = [...marketMap.keys()].filter((k) => k.startsWith(prefix));
  for (const key of keys) {
    const bucket = marketMap.get(key)!;
    const overLines = bucket.filter((l) => l.side.toLowerCase().includes("over"));
    const underLines = bucket.filter((l) => l.side.toLowerCase().includes("under"));
    if (overLines.length === 0 || underLines.length === 0) continue;

    const bestOver = overLines.reduce((best, cur) =>
      americanToDecimal(cur.odds) > americanToDecimal(best.odds) ? cur : best
    );
    const bestUnder = underLines.reduce((best, cur) =>
      americanToDecimal(cur.odds) > americanToDecimal(best.odds) ? cur : best
    );
    checkAndPushArb([bestOver, bestUnder], key, event, bankroll, minProfitPct, out);
  }
}

// High-liquidity sports for session mode — these have tight lines and fast execution
const HIGH_LIQUIDITY_SPORT_KEYS = new Set([
  "basketball_nba", "baseball_mlb", "icehockey_nhl",
]);

export function findArbOpportunities(
  events: OddsEvent[],
  bankroll: number,
  minProfitPct = 0.005,
  sessionMode = false // when true, only high-liquidity sports
): ArbOpportunity[] {
  const opportunities: ArbOpportunity[] = [];

  const targetEvents = sessionMode
    ? events.filter((e) => HIGH_LIQUIDITY_SPORT_KEYS.has(e.sport_key))
    : events;

  for (const event of targetEvents) {
    const marketMap = new Map<string, ArbLegCandidate[]>();

    for (const book of event.bookmakers) {
      for (const market of book.markets) {
        for (const outcome of market.outcomes) {
          const key = `${market.key}__${outcome.point ?? ""}`;
          if (!marketMap.has(key)) marketMap.set(key, []);
          marketMap.get(key)!.push({
            book: book.key,
            bookTitle: book.title,
            side: outcome.name,
            odds: outcome.price,
            point: outcome.point,
          });
        }
      }
    }

    // Moneyline
    const h2hBucket = marketMap.get("h2h__") ?? [];
    if (h2hBucket.length >= 2) {
      const sides = [...new Set(h2hBucket.map((l) => l.side))];
      if (sides.length === 2) {
        const bestPerSide = sides.map((side) => {
          const candidates = h2hBucket.filter((l) => l.side === side);
          return candidates.reduce((best, cur) =>
            americanToDecimal(cur.odds) > americanToDecimal(best.odds) ? cur : best
          );
        });
        checkAndPushArb(bestPerSide, "h2h__", event, bankroll, minProfitPct, opportunities);
      }
    }

    // Spreads + alternate spreads
    for (const prefix of SPREAD_PREFIXES) {
      scanSpreadBuckets(marketMap, prefix, event, bankroll, minProfitPct, opportunities);
    }

    // Totals + alternate totals
    for (const prefix of TOTAL_PREFIXES) {
      scanTotalBuckets(marketMap, prefix, event, bankroll, minProfitPct, opportunities);
    }
  }

  // Real arbs first (by profitPct), then near-arbs (by proximity to 1.00)
  return opportunities.sort((a, b) => {
    if (a.isNearArb !== b.isNearArb) return a.isNearArb ? 1 : -1;
    if (a.isNearArb && b.isNearArb) return a.totalImplied - b.totalImplied; // closer to 1.00 first
    return b.profitPct - a.profitPct;
  });
}

function checkAndPushArb(
  legs: ArbLegCandidate[],
  marketKey: string,
  event: OddsEvent,
  bankroll: number,
  minProfitPct: number,
  out: ArbOpportunity[]
) {
  const totalImplied = legs.reduce((sum, leg) => sum + americanToImplied(leg.odds), 0);

  const isRealArb = totalImplied < 1.0;
  const isNearArb = !isRealArb && totalImplied <= NEAR_ARB_CEILING;

  if (!isRealArb && !isNearArb) return;
  if (isRealArb) {
    const profitPct = 1 / totalImplied - 1;
    if (profitPct < minProfitPct) return;
  }

  const profitPct = isRealArb ? 1 / totalImplied - 1 : 0;
  const arbBankroll = bankroll * 0.30;

  const arbLegs = legs.map((leg) => {
    const impliedProb = americanToImplied(leg.odds);
    // For near-arbs, use equal stake as a neutral suggestion
    const stake = isRealArb
      ? arbBankroll * (impliedProb / totalImplied)
      : arbBankroll / legs.length;
    const decimal = americanToDecimal(leg.odds);
    return { book: leg.book, bookTitle: leg.bookTitle, side: leg.side, odds: leg.odds, stake, payout: stake * decimal };
  });

  const [rawMarket, rawPoint] = marketKey.split("__");
  const point = rawPoint ? parseFloat(rawPoint) : undefined;

  const suspicious = isRealArb && profitPct > 0.10;
  const suspicionReason = suspicious
    ? `${(profitPct * 100).toFixed(1)}% profit exceeds 10% — likely a data error or stale line`
    : undefined;

  out.push({
    id: `arb_${event.id}_${marketKey}_${Date.now()}`,
    event: `${event.away_team} @ ${event.home_team}`,
    sport: event.sport_title,
    market: parseMarketKey(rawMarket, point),
    profitPct,
    guaranteedProfit: isRealArb ? arbBankroll * profitPct : 0,
    totalStake: arbBankroll,
    totalImplied,
    legs: arbLegs,
    detectedAt: new Date().toISOString(),
    expiresWarning: false,
    suspicious,
    suspicionReason,
    isNearArb,
  });
}

// ─── +EV Engine ───────────────────────────────────────────────────────────────

// Sharp reference books ordered by priority — only Pinnacle/Circa are truly sharp
const SHARP_BOOK_PRIORITY = ["pinnacle", "circa", "betrivers", "draftkings", "fanduel"];
const TRULY_SHARP = new Set(["pinnacle", "circa"]);

function getFairProbability(
  side: string,
  lines: Array<{ book: string; odds: number }>
): { prob: number; hasSharpReference: boolean } {
  for (const sharpBook of SHARP_BOOK_PRIORITY) {
    const line = lines.find((l) => l.book === sharpBook);
    if (line) {
      return {
        prob: americanToImplied(line.odds),
        hasSharpReference: TRULY_SHARP.has(sharpBook),
      };
    }
  }

  // Fallback: average of all books' implied probabilities (soft-book consensus, unreliable)
  const probs = lines.map((l) => americanToImplied(l.odds));
  return {
    prob: probs.reduce((a, b) => a + b, 0) / probs.length,
    hasSharpReference: false,
  };
}

export function findEVOpportunities(
  events: OddsEvent[],
  bankroll: number,
  minEVPct = 0.02,
  maxBetSize?: number
): EVOpportunity[] {
  const opportunities: EVOpportunity[] = [];

  for (const event of events) {
    for (const book of event.bookmakers) {
      for (const market of book.markets) {
        if (market.key !== "h2h" && market.key !== "spreads" && market.key !== "totals") continue;

        for (const outcome of market.outcomes) {
          // Collect all book lines for the same side
          const peerLines = event.bookmakers
            .flatMap((b) =>
              b.markets
                .filter((m) => m.key === market.key)
                .flatMap((m) =>
                  m.outcomes
                    .filter((o) => o.name === outcome.name)
                    .map((o) => ({ book: b.key, odds: o.price }))
                )
            );
          const bookCount = peerLines.length;

          const { prob: fairProb, hasSharpReference } = getFairProbability(outcome.name, peerLines);

          // Remove vig from fair probability
          const allSideProbs = market.outcomes.map((o) => {
            const peerOdds = event.bookmakers.flatMap((b) =>
              b.markets
                .filter((m) => m.key === market.key)
                .flatMap((m) =>
                  m.outcomes
                    .filter((x) => x.name === o.name)
                    .map((x) => ({ book: b.key, odds: x.price }))
                )
            );
            return getFairProbability(o.name, peerOdds).prob;
          });

          const totalProb = allSideProbs.reduce((a, b) => a + b, 0);
          const noVigProb = fairProb / totalProb;

          const { evPct, isPositive, fairOdds } = calcEV(noVigProb, outcome.price);

          if (!isPositive || evPct < minEVPct) continue;

          const recommendedStake = Math.min(
            kellyStake(noVigProb, outcome.price, bankroll),
            maxBetSize ?? bankroll * 0.02
          );

          const confidence: EVOpportunity["confidence"] =
            evPct > 0.06 ? "high" : evPct > 0.03 ? "medium" : "low";

          const [rawMarket] = market.key.split("__");
          opportunities.push({
            id: `ev_${event.id}_${market.key}_${outcome.name}_${Date.now()}`,
            event: `${event.away_team} @ ${event.home_team}`,
            sport: event.sport_title,
            market: parseMarketKey(rawMarket, outcome.point),
            side: outcome.name,
            book: book.key,
            bookTitle: book.title,
            bookOdds: outcome.price,
            fairOdds,
            evPct,
            kellyStake: recommendedStake,
            confidence,
            detectedAt: new Date().toISOString(),
            bookCount,
            hasSharpReference,
          });
        }
      }
    }
  }

  // Deduplicate — keep highest EV per side per event
  const deduped = new Map<string, EVOpportunity>();
  for (const opp of opportunities) {
    const key = `${opp.event}__${opp.market}__${opp.side}__${opp.book}`;
    const existing = deduped.get(key);
    if (!existing || opp.evPct > existing.evPct) {
      deduped.set(key, opp);
    }
  }

  return [...deduped.values()].sort((a, b) => b.evPct - a.evPct);
}
