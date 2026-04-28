# BloomBet — Betting Intelligence Terminal

A Bloomberg-style sports betting intelligence terminal for finding market inefficiencies, calculating risk-adjusted bet sizing, and generating manual execution tickets.

**Not financial advice. Does not guarantee profits. Bet responsibly.**

---

## Features

| Module | Description |
|--------|-------------|
| **Dashboard** | Live odds table, arb/EV summary, bankroll snapshot |
| **Arb Scanner** | Real-time arbitrage detection with stake splits and execution tickets |
| **+EV Scanner** | Positive expected value detection using consensus/sharp lines as reference |
| **Promo Optimizer** | Indiana signup bonus tracker + free bet conversion calculator |
| **Bet Tracker** | Log bets, track P/L, chart ROI, measure closing line value |
| **Bankroll Manager** | Kelly sizing calculator, daily stop-loss, risk limits |
| **AI Analyst** | Conservative math-first explanation of each opportunity |

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
# Required for live odds (free tier at the-odds-api.com)
ODDS_API_KEY=your_key_here

# Required for Supabase (optional for local dev — app works without it)
NEXT_PUBLIC_SUPABASE_URL=your_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# Optional — AI explanation panel
ANTHROPIC_API_KEY=sk-ant-...
```

Without `ODDS_API_KEY`, the app runs on realistic mock data automatically.

### 3. Set up database (optional)

If you want to persist bets and promos, create a Supabase project and run:

```bash
# In Supabase SQL editor, paste the contents of:
supabase/schema.sql
```

### 4. Run

```bash
npm run dev
```

Open http://localhost:3000.

---

## The Odds API

Get a free key at the-odds-api.com. Free tier: 500 requests/month.
Paid tiers start at ~$10/month for real-time polling.

---

## Running tests

```bash
npm test
```

---

## Indiana sportsbooks covered

DraftKings, FanDuel, BetMGM, Caesars, BetRivers, Fanatics, ESPN BET, Bet365, Hard Rock

---

## Strategy priority (for sub-$500 bankroll)

1. **Promo farming first** — ~$1,200-2,000 in extractable EV from Indiana signup bonuses. Zero edge required.
2. **Arbitrage** — guaranteed per-bet profit, but accounts get limited fast.
3. **+EV betting** — long-term edge but requires 500+ bets to converge. Heavy variance.

---

## Disclaimer

This tool identifies statistical inefficiencies in betting markets. It does not guarantee profits.
Sportsbooks can change lines at any time. Accounts that win consistently get limited.
Only bet amounts you can afford to lose. Gambling can be addictive — gamble responsibly.
