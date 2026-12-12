/*
# Add referral system to players

1. Plain-English summary
Players can invite friends with a personal link (?ref=<friend's player id>).
When a brand-new player joins through that link, the inviter is credited
automatically by the database with a referral reward: 0.10 USDT commission
added to their balance and one bonus wheel spin. The inviter's row also keeps
a running count of friends invited and total referral earnings.

2. Modified tables
- `players` — new columns:
  - `ref_code` (text, unique) — short code used in the referral link
    (first block of the player id; backfilled for existing players).
  - `referred_by` (uuid, nullable) — player id of the inviter, set once at
    sign-up time via the referral link.
  - `bonus_spins` (integer, default 0) — extra wheel spins earned from referrals.
  - `referral_count` (integer, default 0) — how many friends joined via the link.
  - `ref_earnings_usdt` (numeric, default 0) — lifetime referral commission.

3. New function + trigger
- `credit_referrer()` — runs AFTER a new player row is inserted. If the new
  row has `referred_by`, the inviter's `balance_usdt` and `ref_earnings_usdt`
  go up by 0.10, `bonus_spins` and `referral_count` go up by 1. The trigger
  runs with the inserting role's privileges (SECURITY INVOKER).

4. Security changes
- RLS stays enabled; existing policies are unchanged (no new table).
- The UPDATE grant for `anon, authenticated` is widened to include the new
  mutable columns (`bonus_spins`, `referral_count`, `ref_earnings_usdt`)
  because the trigger, running as the inserting role, must be able to update
  the inviter's row.

5. Important notes
- The referral link carries the inviter's player id directly, so the browser
  never needs to look up another player's row.
- Backfill uses the first segment of the player id, which is practically
  collision-free for this scale.
*/

ALTER TABLE players ADD COLUMN IF NOT EXISTS ref_code text;
ALTER TABLE players ADD COLUMN IF NOT EXISTS referred_by uuid REFERENCES players(id);
ALTER TABLE players ADD COLUMN IF NOT EXISTS bonus_spins integer NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS referral_count integer NOT NULL DEFAULT 0;
ALTER TABLE players ADD COLUMN IF NOT EXISTS ref_earnings_usdt numeric(14, 2) NOT NULL DEFAULT 0;

UPDATE players SET ref_code = split_part(id::text, '-', 1) WHERE ref_code IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_players_ref_code ON players(ref_code) WHERE ref_code IS NOT NULL;

CREATE OR REPLACE FUNCTION credit_referrer() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.referred_by IS NOT NULL AND NEW.referred_by <> NEW.id THEN
    UPDATE players
    SET balance_usdt = balance_usdt + 0.10,
        ref_earnings_usdt = ref_earnings_usdt + 0.10,
        bonus_spins = bonus_spins + 1,
        referral_count = referral_count + 1
    WHERE id = NEW.referred_by;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS players_credit_referrer ON players;
CREATE TRIGGER players_credit_referrer
  AFTER INSERT ON players
  FOR EACH ROW
  EXECUTE FUNCTION credit_referrer();

GRANT SELECT, INSERT, UPDATE (balance_usdt, total_earned_usdt, last_free_spin_at, bonus_spins, referral_count, ref_earnings_usdt) ON players TO anon, authenticated;
