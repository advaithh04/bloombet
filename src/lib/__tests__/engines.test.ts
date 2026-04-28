import { findArbOpportunities } from "../engines";
import { OddsEvent } from "../types";

const BANKROLL = 500;

function makeEvent(overrides: Partial<OddsEvent> = {}): OddsEvent {
  return {
    id: "test_event",
    sport_key: "baseball_mlb",
    sport_title: "MLB",
    commence_time: new Date().toISOString(),
    home_team: "Yankees",
    away_team: "Red Sox",
    bookmakers: [],
    ...overrides,
  };
}

// ─── Moneyline ────────────────────────────────────────────────────────────────

test("valid moneyline arb: totalImplied < 1 → detected, not suspicious", () => {
  // Yankees +105 on DK  → implied 0.4878
  // Red Sox +108 on FD  → implied 0.4808
  // Total 0.9686 < 1.0 → arb profit ~3.2%  (well under 10% → not suspicious)
  const event = makeEvent({
    bookmakers: [
      {
        key: "draftkings", title: "DraftKings", last_update: "",
        markets: [{ key: "h2h", last_update: "", outcomes: [
          { name: "Yankees", price: 105 },
          { name: "Red Sox", price: -115 },
        ]}],
      },
      {
        key: "fanduel", title: "FanDuel", last_update: "",
        markets: [{ key: "h2h", last_update: "", outcomes: [
          { name: "Yankees", price: -120 },
          { name: "Red Sox", price: 108 },
        ]}],
      },
    ],
  });

  const arbs = findArbOpportunities([event], BANKROLL, 0.0);
  expect(arbs.length).toBeGreaterThan(0);
  expect(arbs[0].suspicious).toBe(false);
});

// ─── Spreads ──────────────────────────────────────────────────────────────────

test("invalid same-side spread: both books at same point, overlapping teams → NOT detected", () => {
  // Bug scenario: two books both list Yankees -1.5 AND Red Sox -1.5.
  // spreads__-1.5 bucket: Yankees (DK) + Yankees (FD) + Red Sox (DK) + Red Sox (FD)
  // spreads__1.5 bucket would be empty or also contain both teams.
  // Overlap check: sidesA ∩ sidesB is non-empty → rejected.
  const event = makeEvent({
    bookmakers: [
      {
        key: "draftkings", title: "DraftKings", last_update: "",
        markets: [{ key: "spreads", last_update: "", outcomes: [
          { name: "Yankees", price: 200, point: -1.5 },
          { name: "Red Sox", price: 200, point: -1.5 },
        ]}],
      },
      {
        key: "fanduel", title: "FanDuel", last_update: "",
        markets: [{ key: "spreads", last_update: "", outcomes: [
          { name: "Yankees", price: 200, point: 1.5 },
          { name: "Red Sox", price: 200, point: 1.5 },
        ]}],
      },
    ],
  });

  // spreads__-1.5 sides: [Yankees, Red Sox]
  // spreads__1.5  sides: [Yankees, Red Sox]
  // Overlap (Yankees in both, Red Sox in both) → rejected
  const arbs = findArbOpportunities([event], BANKROLL, 0.0);
  const spreadArbs = arbs.filter((a) => a.market.startsWith("Spread"));
  expect(spreadArbs.length).toBe(0);
});

test("valid spread arb: Team A -1.5 vs Team B +1.5 → detected", () => {
  // DraftKings: Yankees -1.5 at -110  → bucket spreads__-1.5
  // FanDuel:    Red Sox  +1.5 at +130  → bucket spreads__1.5
  // Engine pairs spreads__-1.5 with spreads__1.5 (points sum to 0, no team overlap)
  // Yankees -1.5 -110 (imp 0.5238) + Red Sox +1.5 +130 (imp 0.4348) = 0.9586 < 1 → arb ~4.3%
  const event = makeEvent({
    bookmakers: [
      {
        key: "draftkings", title: "DraftKings", last_update: "",
        markets: [{ key: "spreads", last_update: "", outcomes: [
          { name: "Yankees", price: -110, point: -1.5 },
          { name: "Red Sox", price: -110, point: 1.5 },
        ]}],
      },
      {
        key: "fanduel", title: "FanDuel", last_update: "",
        markets: [{ key: "spreads", last_update: "", outcomes: [
          { name: "Yankees", price: -120, point: -1.5 },
          { name: "Red Sox", price: 130, point: 1.5 },
        ]}],
      },
    ],
  });

  const arbs = findArbOpportunities([event], BANKROLL, 0.0);
  const spreadArbs = arbs.filter((a) => a.market.startsWith("Spread"));
  expect(spreadArbs.length).toBeGreaterThan(0);
});

// ─── Totals ───────────────────────────────────────────────────────────────────

test("valid total arb: Over 8.5 vs Under 8.5 → detected", () => {
  const event = makeEvent({
    bookmakers: [
      {
        key: "draftkings", title: "DraftKings", last_update: "",
        markets: [{ key: "totals", last_update: "", outcomes: [
          { name: "Over", price: -110, point: 8.5 },
          { name: "Under", price: -110, point: 8.5 },
        ]}],
      },
      {
        key: "fanduel", title: "FanDuel", last_update: "",
        markets: [{ key: "totals", last_update: "", outcomes: [
          { name: "Over", price: 300, point: 8.5 },
          { name: "Under", price: 300, point: 8.5 },
        ]}],
      },
    ],
  });

  // Over +300 (0.25) + Under +300 (0.25) = 0.5 < 1 → arb
  const arbs = findArbOpportunities([event], BANKROLL, 0.0);
  const totalArbs = arbs.filter((a) => a.market === "Total");
  expect(totalArbs.length).toBeGreaterThan(0);
});

test("invalid same-side total: Over 8.5 vs Over 8.5 → NOT detected", () => {
  const event = makeEvent({
    bookmakers: [
      {
        key: "draftkings", title: "DraftKings", last_update: "",
        markets: [{ key: "totals", last_update: "", outcomes: [
          { name: "Over", price: -110, point: 8.5 },
          { name: "Under", price: -110, point: 8.5 },
        ]}],
      },
      {
        key: "fanduel", title: "FanDuel", last_update: "",
        markets: [{ key: "totals", last_update: "", outcomes: [
          { name: "Over", price: 999, point: 8.5 },
          // No Under listed — forces the bucket to hold only Over outcomes
        ]}],
      },
    ],
  });

  // totals__8.5 bucket: two Over entries at -110 and +999.
  // Best per side = only one distinct side ("Over") → sides.length < 2 → skipped.
  // Secondary check (hadOver && hadUnder) also guards if somehow two sides appeared.
  const arbs = findArbOpportunities([event], BANKROLL, 0.0);
  const totalArbs = arbs.filter(
    (a) => a.market === "Total" && a.legs.every((l) => l.side.toLowerCase().includes("over"))
  );
  expect(totalArbs.length).toBe(0);
});
