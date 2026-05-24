# BloomBet — Sports Betting Intelligence Terminal

A Bloomberg-style terminal for identifying and executing on sports betting market inefficiencies. Built for serious bettors who want a systematic, math-first approach to bankroll management and edge extraction.

**Not financial advice. Past edge does not guarantee future results. Bet responsibly.**

---

## Why I built this

Most betting tools are either too simplistic (basic odds converters) or locked behind expensive subscriptions. I wanted a local-first platform that treated sports betting the way quant traders treat financial markets — with rigorous probability math, disciplined sizing, and no emotional decision-making.

The core thesis: sportsbooks misprice lines. The edge isn't in prediction, it's in finding where book A offers +120 and book B offers -105 on opposite sides of the same event, or where the market consensus implies a true probability that a single book hasn't caught up to yet.

---

## Architecture

```
Next.js 15 App Router (local-first, no required backend)
├── Arb Scanner      — real-time arbitrage detection across books
├── +EV Scanner      — consensus-line positive expected value detection
├── Promo Optimizer  — signup bonus EV calculator (Indiana market)
├── Bet Tracker      — P/L logging, ROI charting, CLV measurement
├── Bankroll Manager — Kelly criterion sizing, stop-loss enforcement
└── AI Analyst       — quant-style opportunity explanations (optional)

Data layer
├── The Odds API     — live odds from 40+ books
├── Supabase         — optional persistent bet history
└── localStorage     — settings, paper bets (zero-config default)
```

---

## Features

### Arbitrage Scanner
Detects guaranteed-profit opportunities across books by finding mispriced opposing sides. Calculates optimal stake splits and generates execution tickets with step-by-step instructions.

### +EV Scanner
Uses consensus pricing (or sharp book lines) as the implied true probability. When a soft book offers odds that exceed that benchmark, the bet has positive expected value. Surfaces these with Kelly-sized stakes.

### Promo Optimizer
Indiana-specific signup bonus tracker. Calculates the extractable EV from free bet conversions, deposit matches, and risk-free bets — the highest-EV activity for a new bettor in the market.

### Bet Tracker
Log every bet with odds, stake, result, and closing line. Tracks P/L over time and measures closing line value (CLV) as a proxy for long-run edge — the metric sharp bettors use to evaluate whether their process is correct, independent of short-term results.

### Bankroll Manager
Kelly criterion calculator with configurable fractional multiplier. Enforces daily stop-loss limits to prevent tilt-driven ruin. All sizing is parameterized on your configured bankroll.

### AI Analyst
Optional. Provide an AI API key and each opportunity gets a 3-4 sentence quant-style breakdown: what the edge is, the math behind it, what can go wrong, and exact execution steps. Falls back to rule-based explanations without a key.

---

## Setup

### 1. Install

```bash
npm install
```

### 2. Environment

```bash
cp .env.example .env.local
```

```env
# Live odds — free tier at the-odds-api.com (500 req/month)
ODDS_API_KEY=your_key_here

# Optional — Supabase for persistent bet history
NEXT_PUBLIC_SUPABASE_URL=your_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# Optional — AI Analyst explanations
AI_API_KEY=sk-...
```

Without `ODDS_API_KEY` the app runs on realistic mock data automatically — useful for evaluation.

### 3. Database (optional)

To persist bet history across sessions, create a Supabase project and run `supabase/schema.sql` in the SQL editor.

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Strategy notes (sub-$500 bankroll)

**Priority order:**

1. **Promo farming** — ~$1,200–2,000 in extractable EV from Indiana signup bonuses. Zero edge required, just execution. Do this first.
2. **Arbitrage** — guaranteed profit per bet, but books limit winning accounts quickly. Treat as a sprint, not a marathon.
3. **+EV betting** — the only long-term sustainable approach, but requires 500+ bets to overcome variance. Use fractional Kelly (0.25x) to survive the swings.

---

## Running tests

```bash
npm test
```

---

## Books covered (Indiana)

DraftKings, FanDuel, BetMGM, Caesars, BetRivers, Fanatics, ESPN BET, Bet365, Hard Rock

---

## Disclaimer

This tool identifies statistical inefficiencies in betting markets. It does not guarantee profits. Lines move — act fast or the edge disappears. Accounts that win consistently get limited by books. Only risk capital you can afford to lose entirely. If gambling is causing problems, contact the National Problem Gambling Helpline: 1-800-522-4700.
