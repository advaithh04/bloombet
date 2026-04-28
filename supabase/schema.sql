-- BloomBet Supabase Schema
-- Run this in the Supabase SQL editor to initialize your database.

-- ─── Extensions ───────────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ─── Users (extends Supabase auth.users) ─────────────────────────────────────
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  bankroll numeric(10, 2) default 500.00,
  paper_mode boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;
create policy "Users can manage their own profile"
  on public.profiles for all using (auth.uid() = id);

-- ─── Sportsbooks ──────────────────────────────────────────────────────────────
create table public.sportsbooks (
  key text primary key,
  title text not null,
  state_availability text[] default '{}',
  active boolean default true
);

insert into public.sportsbooks (key, title, state_availability) values
  ('draftkings', 'DraftKings', array['IN', 'NJ', 'PA', 'IL']),
  ('fanduel', 'FanDuel', array['IN', 'NJ', 'PA', 'IL']),
  ('betmgm', 'BetMGM', array['IN', 'NJ', 'PA', 'IL']),
  ('caesars', 'Caesars', array['IN', 'NJ', 'PA', 'IL']),
  ('betrivers', 'BetRivers', array['IN', 'NJ', 'PA', 'IL']),
  ('fanatics', 'Fanatics', array['IN', 'NJ', 'PA']),
  ('espnbet', 'ESPN BET', array['IN', 'NJ', 'PA']),
  ('bet365', 'Bet365', array['IN', 'NJ', 'CO']),
  ('hardrock', 'Hard Rock', array['IN', 'NJ', 'FL']);

-- ─── User Books (which books the user has accounts on) ────────────────────────
create table public.user_books (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  book_key text references public.sportsbooks(key),
  balance numeric(10, 2) default 0,
  bonus_balance numeric(10, 2) default 0,
  is_limited boolean default false,
  created_at timestamptz default now()
);

alter table public.user_books enable row level security;
create policy "Users can manage their own books"
  on public.user_books for all using (auth.uid() = user_id);

-- ─── Odds Snapshots ───────────────────────────────────────────────────────────
create table public.odds_snapshots (
  id uuid default uuid_generate_v4() primary key,
  event_id text not null,
  sport_key text not null,
  sport_title text not null,
  home_team text not null,
  away_team text not null,
  commence_time timestamptz not null,
  raw_data jsonb not null,
  snapped_at timestamptz default now()
);

create index idx_odds_snapshots_event_id on public.odds_snapshots(event_id);
create index idx_odds_snapshots_snapped_at on public.odds_snapshots(snapped_at desc);
create index idx_odds_snapshots_sport on public.odds_snapshots(sport_key);

-- ─── Opportunities ────────────────────────────────────────────────────────────
create table public.opportunities (
  id text primary key,
  type text check (type in ('arb', 'ev', 'promo')) not null,
  event text not null,
  sport text not null,
  market text not null,
  data jsonb not null,
  profit_pct numeric(6, 4),
  ev_pct numeric(6, 4),
  detected_at timestamptz default now(),
  expires_at timestamptz,
  is_active boolean default true
);

create index idx_opp_type on public.opportunities(type);
create index idx_opp_detected on public.opportunities(detected_at desc);

-- ─── Promos ───────────────────────────────────────────────────────────────────
create table public.promos (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  book_key text references public.sportsbooks(key),
  promo_type text check (promo_type in ('Deposit Match', 'Bonus Bets', 'Risk-Free Bet', 'Enhanced Odds', 'Reload')) not null,
  amount numeric(10, 2) not null,
  description text,
  status text check (status in ('available', 'active', 'completed', 'expired')) default 'available',
  min_odds integer,
  expires_at timestamptz,
  rollover numeric(5, 2),
  estimated_value numeric(10, 2),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.promos enable row level security;
create policy "Users can manage their own promos"
  on public.promos for all using (auth.uid() = user_id);

-- ─── Bets ─────────────────────────────────────────────────────────────────────
create table public.bets (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  date timestamptz default now(),
  book_key text,
  sport text,
  event text not null,
  market text,
  side text,
  odds integer not null,
  stake numeric(10, 2) not null,
  potential_payout numeric(10, 2) not null,
  ev_pct numeric(6, 4),
  arb_pct numeric(6, 4),
  promo_id uuid references public.promos(id),
  status text check (status in ('pending', 'won', 'lost', 'void', 'cashout')) default 'pending',
  bet_type text check (bet_type in ('arb', 'ev', 'promo', 'manual')) default 'manual',
  profit_loss numeric(10, 2),
  closing_line_odds integer,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.bets enable row level security;
create policy "Users can manage their own bets"
  on public.bets for all using (auth.uid() = user_id);

create index idx_bets_user_date on public.bets(user_id, date desc);
create index idx_bets_status on public.bets(status);

-- ─── Bankroll Rules ───────────────────────────────────────────────────────────
create table public.bankroll_rules (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade unique,
  max_bet_pct numeric(5, 4) default 0.02,
  max_daily_loss_pct numeric(5, 4) default 0.05,
  kelly_fraction numeric(5, 4) default 0.25,
  stop_loss_pct numeric(5, 4) default 0.15,
  cooldown_after_loss_count integer default 3,
  max_exposure_per_book_pct numeric(5, 4) default 0.30,
  max_exposure_per_sport_pct numeric(5, 4) default 0.40,
  updated_at timestamptz default now()
);

alter table public.bankroll_rules enable row level security;
create policy "Users can manage their own bankroll rules"
  on public.bankroll_rules for all using (auth.uid() = user_id);

-- ─── Alerts ───────────────────────────────────────────────────────────────────
create table public.alerts (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade,
  type text check (type in ('arb', 'ev', 'promo', 'bankroll', 'stale_odds', 'limit_warning')) not null,
  severity text check (severity in ('info', 'warning', 'critical', 'success')) default 'info',
  message text not null,
  detail text,
  read boolean default false,
  created_at timestamptz default now()
);

alter table public.alerts enable row level security;
create policy "Users can manage their own alerts"
  on public.alerts for all using (auth.uid() = user_id);

create index idx_alerts_user_unread on public.alerts(user_id, read, created_at desc);

-- ─── Audit Logs ───────────────────────────────────────────────────────────────
create table public.audit_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  data jsonb,
  created_at timestamptz default now()
);

create index idx_audit_user on public.audit_logs(user_id, created_at desc);
