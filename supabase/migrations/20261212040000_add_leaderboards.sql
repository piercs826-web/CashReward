/*
# Add display names and leaderboard function

1. Plain-English summary
Adds a Leaderboard experience. Players get a public display name column kept
in sync from the app (the name they already pick for the wins feed). A single
database function aggregates three top-10 lists server-side — top earners,
biggest wheel wins, and most active referrers — so the site can show other
players' stats without opening the whole players table to the public.

2. Modified tables
- `players` — new column `display_name` (text, nullable): the public name
  shown on leaderboards and the wins feed. Backfilled for existing players
  from their most recent entry in the activity feed.

3. New function
- `get_leaderboards()` (SECURITY DEFINER, pinned search_path) returns one
  JSON object with three arrays:
  - `top_earners`: name + lifetime earnings (total_earned_usdt), top 10.
  - `biggest_wins`: name + prize label + USDT value of the ten largest
    individual cash wheel spins.
  - `top_referrers`: name + friends invited (referral_count), top 10 among
    players with at least one referral.
  SECURITY DEFINER lets the aggregation read rows RLS would otherwise hide
  from other visitors, while exposing ONLY anonymized aggregates — no ids,
  balances, or wallet data leave the function.

4. Security changes
- RLS on players is unchanged; the table itself stays hidden from other
  visitors. The function is the only public window into leaderboard data.
- Grants: anon + authenticated get EXECUTE on the function; PUBLIC's
  implicit execute grant is revoked first. The players UPDATE grant is
  widened to include `display_name` so the app can keep names in sync.

5. Important notes
- Names are player-chosen and self-moderated; the app truncates to 24 chars.
- Empty lists are returned as empty JSON arrays so the UI can show friendly
  empty states instead of errors.
*/

ALTER TABLE players ADD COLUMN IF NOT EXISTS display_name text;

UPDATE players p
SET display_name = a.display_name
FROM (
  SELECT DISTINCT ON (player_id) player_id, display_name
  FROM activity
  WHERE player_id IS NOT NULL
  ORDER BY player_id, created_at DESC
) a
WHERE p.id = a.player_id AND p.display_name IS NULL;

CREATE OR REPLACE FUNCTION get_leaderboards() RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RETURN jsonb_build_object(
    'top_earners', (
      SELECT COALESCE(
        jsonb_agg(jsonb_build_object('name', t.display_name, 'value', t.total_earned_usdt) ORDER BY t.total_earned_usdt DESC),
        '[]'::jsonb
      )
      FROM (
        SELECT display_name, total_earned_usdt
        FROM public.players
        ORDER BY total_earned_usdt DESC, created_at ASC
        LIMIT 10
      ) t
    ),
    'biggest_wins', (
      SELECT COALESCE(
        jsonb_agg(
          jsonb_build_object('name', p.display_name, 'label', s.prize_label, 'value', s.prize_value_usdt)
          ORDER BY s.prize_value_usdt DESC, s.created_at DESC
        ),
        '[]'::jsonb
      )
      FROM (
        SELECT player_id, prize_label, prize_value_usdt, created_at
        FROM public.spins
        WHERE prize_type = 'usdt'
        ORDER BY prize_value_usdt DESC, created_at DESC
        LIMIT 10
      ) s
      JOIN public.players p ON p.id = s.player_id
    ),
    'top_referrers', (
      SELECT COALESCE(
        jsonb_agg(jsonb_build_object('name', t.display_name, 'value', t.referral_count) ORDER BY t.referral_count DESC, t.ref_earnings_usdt DESC),
        '[]'::jsonb
      )
      FROM (
        SELECT display_name, referral_count, ref_earnings_usdt
        FROM public.players
        WHERE referral_count > 0
        ORDER BY referral_count DESC, ref_earnings_usdt DESC
        LIMIT 10
      ) t
    )
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION get_leaderboards() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_leaderboards() TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE (balance_usdt, total_earned_usdt, last_free_spin_at, bonus_spins, referral_count, ref_earnings_usdt, display_name) ON players TO anon, authenticated;
