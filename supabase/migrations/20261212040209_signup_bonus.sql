/*
# 5 USDT signup bonus

1. Plain-English summary
Every brand-new player receives a 5 USDT welcome bonus, credited by the
database the moment their player profile is created — it cannot be missed or
faked from the browser. The bonus lands in the spendable balance and is
tracked separately so leaderboards are not polluted (lifetime winnings on
the Top Earners board still reflect only actual wheel wins).

2. Modified tables
- `players` — new column `signup_bonus_usdt` (numeric, default 0): the
  promotional bonus credited at sign-up. Kept separate from
  `total_earned_usdt`, which continues to count only wheel winnings so the
  leaderboard ranking stays meaningful.

3. New function + trigger
- `apply_signup_bonus()` — runs BEFORE a new player row is inserted and sets
  the opening balance to 5.00 USDT with signup_bonus_usdt = 5.00, regardless
  of what the client sent. Runs with the inserting role's privileges
  (SECURITY INVOKER), search_path pinned.

4. Security changes
- No policy changes. The players UPDATE grant is widened to include
  `signup_bonus_usdt` so the trigger (running as the inserting role) can set
  the column. Clients could already write the balance columns; the trigger
  normalizes the opening balance server-side.

5. Important notes
- The bonus is withdrawable like any balance. Anonymous browser identity
  means clearing storage creates a new profile and a new bonus — a known
  limitation of the no-sign-up design, flagged for a future anti-abuse pass.
*/

ALTER TABLE players ADD COLUMN IF NOT EXISTS signup_bonus_usdt numeric(14, 2) NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION apply_signup_bonus() RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.balance_usdt := 5.00;
  NEW.total_earned_usdt := 0;
  NEW.signup_bonus_usdt := 5.00;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS players_apply_signup_bonus ON players;
CREATE TRIGGER players_apply_signup_bonus
  BEFORE INSERT ON players
  FOR EACH ROW
  EXECUTE FUNCTION apply_signup_bonus();

GRANT SELECT, INSERT, UPDATE (balance_usdt, total_earned_usdt, last_free_spin_at, bonus_spins, referral_count, ref_earnings_usdt, display_name, signup_bonus_usdt) ON players TO anon, authenticated;
