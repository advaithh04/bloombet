import {
  americanToDecimal,
  decimalToAmerican,
  americanToImplied,
  decimalToImplied,
  impliedToAmerican,
  calcEV,
  kellyStake,
  calcFreeBetConversion,
  detectArb,
  defaultBankrollLimits,
  validateBetSize,
} from "../odds";

describe("Odds conversion", () => {
  test("americanToDecimal: positive odds", () => {
    expect(americanToDecimal(150)).toBeCloseTo(2.5);
    expect(americanToDecimal(100)).toBeCloseTo(2.0);
    expect(americanToDecimal(300)).toBeCloseTo(4.0);
  });

  test("americanToDecimal: negative odds", () => {
    expect(americanToDecimal(-110)).toBeCloseTo(1.909, 2);
    expect(americanToDecimal(-200)).toBeCloseTo(1.5);
    expect(americanToDecimal(-150)).toBeCloseTo(1.667, 2);
  });

  test("decimalToAmerican: >= 2", () => {
    expect(decimalToAmerican(2.5)).toBe(150);
    expect(decimalToAmerican(4.0)).toBe(300);
  });

  test("decimalToAmerican: < 2", () => {
    expect(decimalToAmerican(1.5)).toBe(-200);
    expect(decimalToAmerican(1.909)).toBe(-110);
  });

  test("americanToImplied", () => {
    expect(americanToImplied(-110)).toBeCloseTo(0.5238, 3);
    expect(americanToImplied(150)).toBeCloseTo(0.4, 3);
    expect(americanToImplied(-200)).toBeCloseTo(0.6667, 3);
  });

  test("decimalToImplied", () => {
    expect(decimalToImplied(2.0)).toBeCloseTo(0.5);
    expect(decimalToImplied(4.0)).toBeCloseTo(0.25);
  });

  test("impliedToAmerican roundtrip", () => {
    expect(impliedToAmerican(0.5)).toBe(100);
    expect(impliedToAmerican(0.4)).toBe(150);
    expect(impliedToAmerican(0.6667)).toBeCloseTo(-200, -1);
  });
});

describe("Arbitrage detection", () => {
  test("detects two-way arb when total implied < 1", () => {
    const result = detectArb(
      [
        { book: "DraftKings", side: "Team A", odds: 140 },
        { book: "FanDuel", side: "Team B", odds: -120 },
      ],
      100
    );
    // Team A implied: 1/2.4 ≈ 0.4167, Team B implied: 1/1.833 ≈ 0.5455
    // Total ≈ 0.962 < 1 → arb exists
    expect(result.isArb).toBe(true);
    expect(result.profitPct).toBeGreaterThan(0);
  });

  test("no arb when total implied >= 1", () => {
    const result = detectArb(
      [
        { book: "DraftKings", side: "Team A", odds: -110 },
        { book: "FanDuel", side: "Team B", odds: -110 },
      ],
      100
    );
    // Both -110 = 52.38% each → total ~1.048 > 1
    expect(result.isArb).toBe(false);
    expect(result.profitPct).toBe(0);
  });

  test("stake splits sum to bankroll", () => {
    const result = detectArb(
      [
        { book: "DraftKings", side: "Team A", odds: 150 },
        { book: "FanDuel", side: "Team B", odds: -130 },
      ],
      100
    );
    const totalStake = result.legs.reduce((s, l) => s + l.stake, 0);
    expect(totalStake).toBeCloseTo(100, 5);
  });
});

describe("EV calculation", () => {
  test("positive EV when fair prob > book implied", () => {
    // Book odds: +120 (implied 45.5%), our fair: 50%
    const result = calcEV(0.5, 120);
    expect(result.isPositive).toBe(true);
    expect(result.ev).toBeGreaterThan(0);
    // EV = 0.5 * 1.2 - 0.5 * 1 = 0.6 - 0.5 = 0.1
    expect(result.ev).toBeCloseTo(0.1, 5);
  });

  test("negative EV when fair prob < book implied", () => {
    const result = calcEV(0.4, -110);
    expect(result.isPositive).toBe(false);
    expect(result.ev).toBeLessThan(0);
  });

  test("zero EV at breakeven", () => {
    // If fair prob equals book implied, EV should be ~0
    const impliedProb = americanToImplied(-110); // ≈ 0.5238
    const result = calcEV(impliedProb, -110);
    expect(result.ev).toBeCloseTo(0, 4);
  });
});

describe("Kelly criterion", () => {
  test("returns positive stake for +EV bet", () => {
    const stake = kellyStake(0.55, -110, 1000, 0.25);
    expect(stake).toBeGreaterThan(0);
  });

  test("returns 0 for -EV bet", () => {
    const stake = kellyStake(0.4, -200, 1000, 0.25);
    expect(stake).toBe(0);
  });

  test("fractional kelly is less than full kelly", () => {
    const fullKelly = kellyStake(0.55, 150, 1000, 1.0);
    const fractional = kellyStake(0.55, 150, 1000, 0.25);
    expect(fractional).toBeLessThan(fullKelly);
    expect(fractional).toBeCloseTo(fullKelly * 0.25, 5);
  });

  test("kelly scales linearly with bankroll", () => {
    const stake500 = kellyStake(0.55, -110, 500, 0.25);
    const stake1000 = kellyStake(0.55, -110, 1000, 0.25);
    expect(stake1000).toBeCloseTo(stake500 * 2, 5);
  });
});

describe("Free bet conversion", () => {
  test("expected value is positive and conversion rate > 0 for typical odds", () => {
    const result = calcFreeBetConversion(100, 300, -110);
    expect(result.expectedValue).toBeGreaterThan(0);
    expect(result.conversionRate).toBeGreaterThan(0);
  });

  test("higher free bet odds improve conversion rate", () => {
    const low = calcFreeBetConversion(100, 200, -200);
    const high = calcFreeBetConversion(100, 500, -200);
    expect(high.conversionRate).toBeGreaterThan(low.conversionRate);
  });

  test("expected value is positive", () => {
    const result = calcFreeBetConversion(200, 300, -200);
    expect(result.expectedValue).toBeGreaterThan(0);
  });
});

describe("Bankroll rules", () => {
  test("default limits", () => {
    const limits = defaultBankrollLimits(500);
    expect(limits.maxBetSize).toBeCloseTo(10, 5); // 2% of 500
    expect(limits.maxDailyLoss).toBeCloseTo(25, 5); // 5% of 500
  });

  test("validateBetSize allows within limits", () => {
    const limits = defaultBankrollLimits(500);
    const result = validateBetSize(8, limits, 10);
    expect(result.allowed).toBe(true);
  });

  test("validateBetSize blocks oversized bet", () => {
    const limits = defaultBankrollLimits(500);
    const result = validateBetSize(20, limits, 0);
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("max bet size");
  });

  test("validateBetSize blocks when daily loss limit would be exceeded", () => {
    const limits = defaultBankrollLimits(500);
    const result = validateBetSize(5, limits, 22); // 22 + 5 = 27 > 25
    expect(result.allowed).toBe(false);
    expect(result.reason).toContain("daily loss");
  });
});
