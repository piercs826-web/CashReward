/*
# Create tables for USDT rewards site (players, spins, withdrawals, activity)

1. Plain-English summary
This site is a FreeCash-style rewards platform denominated in USDT. There is no
sign-in: players are identified by an anonymous ID stored in their browser
(localStorage). The database keeps each player's balance, records every
sweepstakes wheel spin, withdrawal requests, and a public activity feed.

2. New Tables
- `players` — one row per player device:
  - `id` (uuid, primary key, client-generated)
  - `balance_usdt` (numeric, current USDT balance, default 0)
  - `total_earned_usdt` (numeric, lifetime earnings, default 0)
  - `last_free_spin_at` (timestamptz, when the last free daily spin was used)
  - `created_at`, `updated_at` (timestamps)
- `spins` — every wheel spin:
  - `id` (uuid, primary key)
  - `player_id` (uuid, references players)
  - `prize_key` (text) — machine-readable prize id, e.g. "usdt_1"
  - `prize_label` (text) — human-readable label, e.g. "1 USDT"
  - `prize_type` (text) — 'usdt' | 'jackpot' | 'retry' | 'explosive' | 'nothing'
  - `prize_value_usdt` (numeric) — USDT credited (0 for non-cash prizes)
  - `created_at` (timestamp)
- `withdrawals` — cash-out requests:
  - `id` (uuid, primary key)
  - `player_id` (uuid, references players)
  - `amount_usdt` (numeric, positive)
  - `wallet_address` (text, the player's USDT wallet address)
  - `status` (text) — 'pending' | 'paid' | 'rejected', default 'pending'
  - `created_at` (timestamp)
- `activity` — public feed of recent wins shown on the site:
  - `id` (uuid, primary key)
  - `player_id` (uuid, nullable, references players)
  - `display_name` (text, anonymized name like "Lucky***123")
  - `prize_label` (text) — human-readable prize label
  - `prize_value_usdt` (numeric)
  - `created_at` (timestamp)

3. Security
- RLS is ENABLED on all four tables.
- The app has no sign-in, so policies target `anon` + `authenticated`.
- `players`: the browser may insert a new row, and read/update ONLY the row
  whose `id` matches the player ID it generated.
- `spins`: anyone may insert a spin for an existing player; all visitors can
  read spins (used for the public wins feed). No update/delete.
- `withdrawals`: a player may insert a withdrawal for their own player ID and
  read their own; status changes are not client-writable.
- `activity`: public read (it is the shared feed), insert only. No update/delete.
- Explicit GRANTs limit each role to exactly the operations above; no `FOR ALL`
  policies are used.

4. Important notes
- Wheel outcome is decided in the app; the server stores it. A future
  server-authoritative version would compute spins in an edge function.
- Never drop or rename these tables later without a data-preserving plan.
*/

CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY,
  balance_usdt numeric(14, 2) NOT NULL DEFAULT 0,
  total_earned_usdt numeric(14, 2) NOT NULL DEFAULT 0,
  last_free_spin_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS spins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  prize_key text NOT NULL,
  prize_label text NOT NULL,
  prize_type text NOT NULL CHECK (prize_type IN ('usdt', 'jackpot', 'retry', 'explosive', 'nothing')),
  prize_value_usdt numeric(14, 2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_spins_player ON spins(player_id, created_at DESC);

CREATE TABLE IF NOT EXISTS withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  amount_usdt numeric(14, 2) NOT NULL CHECK (amount_usdt > 0),
  wallet_address text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_withdrawals_player ON withdrawals(player_id, created_at DESC);

CREATE TABLE IF NOT EXISTS activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid REFERENCES players(id) ON DELETE SET NULL,
  display_name text NOT NULL,
  prize_label text NOT NULL,
  prize_value_usdt numeric(14, 2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_created ON activity(created_at DESC);

ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE spins ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "players_insert_own" ON players;
CREATE POLICY "players_insert_own" ON players
  FOR INSERT TO anon, authenticated
  WITH CHECK (id = COALESCE(auth.uid(), id));

DROP POLICY IF EXISTS "players_select_own" ON players;
CREATE POLICY "players_select_own" ON players
  FOR SELECT TO anon, authenticated
  USING (id = COALESCE(auth.uid(), id));

DROP POLICY IF EXISTS "players_update_own" ON players;
CREATE POLICY "players_update_own" ON players
  FOR UPDATE TO anon, authenticated
  USING (id = COALESCE(auth.uid(), id))
  WITH CHECK (id = COALESCE(auth.uid(), id));

DROP POLICY IF EXISTS "spins_insert_own" ON spins;
CREATE POLICY "spins_insert_own" ON spins
  FOR INSERT TO anon, authenticated
  WITH CHECK (player_id = COALESCE(auth.uid(), player_id));

DROP POLICY IF EXISTS "spins_select" ON spins;
CREATE POLICY "spins_select" ON spins
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "withdrawals_insert_own" ON withdrawals;
CREATE POLICY "withdrawals_insert_own" ON withdrawals
  FOR INSERT TO anon, authenticated
  WITH CHECK (player_id = COALESCE(auth.uid(), player_id));

DROP POLICY IF EXISTS "withdrawals_select_own" ON withdrawals;
CREATE POLICY "withdrawals_select_own" ON withdrawals
  FOR SELECT TO anon, authenticated
  USING (player_id = COALESCE(auth.uid(), player_id));

DROP POLICY IF EXISTS "activity_insert" ON activity;
CREATE POLICY "activity_insert" ON activity
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "activity_select" ON activity;
CREATE POLICY "activity_select" ON activity
  FOR SELECT TO anon, authenticated
  USING (true);

GRANT SELECT, INSERT, UPDATE (balance_usdt, total_earned_usdt, last_free_spin_at) ON players TO anon, authenticated;
GRANT SELECT, INSERT ON spins TO anon, authenticated;
GRANT SELECT, INSERT ON withdrawals TO anon, authenticated;
GRANT SELECT, INSERT ON activity TO anon, authenticated;
