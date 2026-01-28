-- Baseball Stats Database Schema

-- Players table (hydrated from external API on first startup)
CREATE TABLE IF NOT EXISTS players (
  id SERIAL PRIMARY KEY,
  player_name VARCHAR(100) NOT NULL UNIQUE,
  position VARCHAR(10),
  games INTEGER,
  at_bat INTEGER,
  runs INTEGER,
  hits INTEGER,
  doubles INTEGER,
  triples INTEGER,
  home_runs INTEGER,
  rbi INTEGER,
  walks INTEGER,
  strikeouts INTEGER,
  stolen_bases INTEGER,
  caught_stealing INTEGER,
  avg DECIMAL(4,3),
  obp DECIMAL(4,3),
  slg DECIMAL(4,3),
  ops DECIMAL(4,3),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Cached Gemini descriptions (one per player, regenerated daily)
CREATE TABLE IF NOT EXISTS player_descriptions (
  id SERIAL PRIMARY KEY,
  player_name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT NOT NULL,
  generated_date DATE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Index for faster lookups
CREATE INDEX IF NOT EXISTS idx_players_hits ON players(hits DESC);
CREATE INDEX IF NOT EXISTS idx_players_home_runs ON players(home_runs DESC);
CREATE INDEX IF NOT EXISTS idx_player_descriptions_name ON player_descriptions(player_name);
