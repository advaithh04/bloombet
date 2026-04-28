/**
 * Mock data for demo/paper mode when no API key is configured.
 * Mirrors the shape of The Odds API v4 response.
 */

import { OddsEvent, ArbOpportunity, EVOpportunity } from "./types";

export const MOCK_EVENTS: OddsEvent[] = [
  {
    id: "mock_nba_001",
    sport_key: "basketball_nba",
    sport_title: "NBA",
    commence_time: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
    home_team: "Indiana Pacers",
    away_team: "Milwaukee Bucks",
    bookmakers: [
      {
        key: "draftkings",
        title: "DraftKings",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Indiana Pacers", price: 140 },
              { name: "Milwaukee Bucks", price: -165 },
            ],
          },
          {
            key: "spreads",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Indiana Pacers", price: -110, point: 3.5 },
              { name: "Milwaukee Bucks", price: -110, point: -3.5 },
            ],
          },
          {
            key: "totals",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Over", price: -112, point: 227.5 },
              { name: "Under", price: -108, point: 227.5 },
            ],
          },
        ],
      },
      {
        key: "fanduel",
        title: "FanDuel",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Indiana Pacers", price: 148 },
              { name: "Milwaukee Bucks", price: -174 },
            ],
          },
          {
            key: "totals",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Over", price: -115, point: 227.5 },
              { name: "Under", price: -105, point: 227.5 },
            ],
          },
        ],
      },
      {
        key: "betmgm",
        title: "BetMGM",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Indiana Pacers", price: 135 },
              { name: "Milwaukee Bucks", price: -160 },
            ],
          },
        ],
      },
      {
        key: "caesars",
        title: "Caesars",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Indiana Pacers", price: 155 },
              { name: "Milwaukee Bucks", price: -185 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mock_mlb_001",
    sport_key: "baseball_mlb",
    sport_title: "MLB",
    commence_time: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
    home_team: "Chicago Cubs",
    away_team: "St. Louis Cardinals",
    bookmakers: [
      {
        key: "draftkings",
        title: "DraftKings",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Chicago Cubs", price: -120 },
              { name: "St. Louis Cardinals", price: 102 },
            ],
          },
          {
            key: "totals",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Over", price: -110, point: 8.5 },
              { name: "Under", price: -110, point: 8.5 },
            ],
          },
        ],
      },
      {
        key: "fanduel",
        title: "FanDuel",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Chicago Cubs", price: -125 },
              { name: "St. Louis Cardinals", price: 108 },
            ],
          },
        ],
      },
      {
        key: "betrivers",
        title: "BetRivers",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Chicago Cubs", price: -115 },
              { name: "St. Louis Cardinals", price: 112 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "mock_nfl_001",
    sport_key: "americanfootball_nfl",
    sport_title: "NFL",
    commence_time: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
    home_team: "Kansas City Chiefs",
    away_team: "Buffalo Bills",
    bookmakers: [
      {
        key: "draftkings",
        title: "DraftKings",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Kansas City Chiefs", price: -145 },
              { name: "Buffalo Bills", price: 122 },
            ],
          },
          {
            key: "spreads",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Kansas City Chiefs", price: -110, point: -3 },
              { name: "Buffalo Bills", price: -110, point: 3 },
            ],
          },
          {
            key: "totals",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Over", price: -108, point: 47.5 },
              { name: "Under", price: -112, point: 47.5 },
            ],
          },
        ],
      },
      {
        key: "fanduel",
        title: "FanDuel",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Kansas City Chiefs", price: -148 },
              { name: "Buffalo Bills", price: 125 },
            ],
          },
          {
            key: "spreads",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Kansas City Chiefs", price: -108, point: -3 },
              { name: "Buffalo Bills", price: -112, point: 3 },
            ],
          },
        ],
      },
      {
        key: "betmgm",
        title: "BetMGM",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Kansas City Chiefs", price: -140 },
              { name: "Buffalo Bills", price: 118 },
            ],
          },
        ],
      },
      {
        key: "espnbet",
        title: "ESPN BET",
        last_update: new Date().toISOString(),
        markets: [
          {
            key: "h2h",
            last_update: new Date().toISOString(),
            outcomes: [
              { name: "Kansas City Chiefs", price: -142 },
              { name: "Buffalo Bills", price: 130 },
            ],
          },
        ],
      },
    ],
  },
];

export const INDIANA_BOOKS = [
  { key: "draftkings", title: "DraftKings", available: true },
  { key: "fanduel", title: "FanDuel", available: true },
  { key: "betmgm", title: "BetMGM", available: true },
  { key: "caesars", title: "Caesars", available: true },
  { key: "betrivers", title: "BetRivers", available: true },
  { key: "fanatics", title: "Fanatics", available: true },
  { key: "espnbet", title: "ESPN BET", available: true },
  { key: "bet365", title: "Bet365", available: true },
  { key: "hardrock", title: "Hard Rock", available: true },
];

export const MOCK_PROMOS = [
  {
    id: "promo_dk_001",
    book: "DraftKings",
    type: "Deposit Match" as const,
    amount: 200,
    description: "20% deposit bonus up to $200",
    status: "available" as const,
    minOdds: -300,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    rollover: 25,
    estimatedValue: 40,
  },
  {
    id: "promo_fd_001",
    book: "FanDuel",
    type: "Bonus Bets" as const,
    amount: 200,
    description: "Bet $5 get $200 in bonus bets",
    status: "available" as const,
    minOdds: -200,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    rollover: 1,
    estimatedValue: 140,
  },
  {
    id: "promo_mgm_001",
    book: "BetMGM",
    type: "Risk-Free Bet" as const,
    amount: 1500,
    description: "First bet insurance up to $1500",
    status: "available" as const,
    minOdds: -200,
    expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    rollover: 1,
    estimatedValue: 750,
  },
  {
    id: "promo_czr_001",
    book: "Caesars",
    type: "Bonus Bets" as const,
    amount: 1000,
    description: "First bet match up to $1000",
    status: "available" as const,
    minOdds: -200,
    expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    rollover: 1,
    estimatedValue: 700,
  },
  {
    id: "promo_br_001",
    book: "BetRivers",
    type: "Bonus Bets" as const,
    amount: 500,
    description: "2nd chance bet up to $500",
    status: "available" as const,
    minOdds: -200,
    expiresAt: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
    rollover: 1,
    estimatedValue: 350,
  },
];
